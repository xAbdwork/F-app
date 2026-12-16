import "./env";
import express from "express";
import cors, { type CorsOptions } from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import cookieParser from "cookie-parser";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { jwtVerify } from "jose";
import { createAdapter } from "@socket.io/redis-adapter";
import { createClient } from "redis";
import { api } from "./routes";
import { env } from "./env";
import { prisma } from "./prisma";
import { notifyUpcomingBirthdays } from "./push";

const app = express();
let redisReady: Promise<void> = Promise.resolve();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  referrerPolicy: { policy: "no-referrer" },
}));
app.use(cookieParser());

const allowedOrigins = new Set([
  env.WEB_ORIGIN,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
].filter(Boolean));
if (process.env.NODE_ENV !== "production") {
  allowedOrigins.add("http://localhost:3000");
  allowedOrigins.add("http://localhost:3001");
}
const corsOptions: CorsOptions = {
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
app.use(cors(corsOptions));
app.use(express.json({ limit: "32kb" }));
app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  const origin = req.get("origin");
  const changesState = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  if (changesState && origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({ error: "This request origin is not allowed." });
  }
  next();
});
app.use((_req, _res, next) => {
  void redisReady.then(() => next()).catch(next);
});
app.get("/health", (_req, res) => res.json({ status: "ok" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Please wait a little and try again." },
});
const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many failed sign-in attempts. Please wait five minutes and try again." },
});
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 180,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait a moment and try again." },
});
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/login", loginLimiter);
app.use("/api", apiLimiter, api);
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err instanceof Error ? err.message : "Unhandled request error");
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

const http = createServer(app);
const io = new Server(http, {
  path: "/api/socket.io",
  cors: corsOptions,
  maxHttpBufferSize: 64 * 1024,
});
app.set("io", io);

if (env.REDIS_URL) {
  const publisher = createClient({ url: env.REDIS_URL });
  const subscriber = publisher.duplicate();
  publisher.on("error", error => console.error("Socket.IO Redis publisher error.", error.message));
  subscriber.on("error", error => console.error("Socket.IO Redis subscriber error.", error.message));
  redisReady = Promise.all([publisher.connect(), subscriber.connect()])
    .then(() => { io.adapter(createAdapter(publisher, subscriber)); })
    .catch(error => { console.error("Socket.IO Redis adapter unavailable; using instance-local events.", error instanceof Error ? error.message : "unknown error"); });
}

const accessKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
io.use(async (socket, next) => {
  try {
    await redisReady;
    const auth = socket.handshake.auth as { token?: unknown };
    if (typeof auth.token !== "string") return next(new Error("Authentication required"));
    const { payload } = await jwtVerify(auth.token, accessKey);
    if (!payload.sub || typeof payload.familyId !== "string") return next(new Error("Invalid session"));
    socket.data.userId = payload.sub;
    socket.data.familyId = payload.familyId;
    next();
  } catch {
    next(new Error("Session expired"));
  }
});
io.on("connection", socket => socket.join(socket.data.familyId));

// A serverless function cannot keep an hourly timer alive. Vercel Cron calls
// /api/cron/birthdays in production; local API development keeps the timer.
if (process.env.VERCEL !== "1") {
  const birthdayTimer = setInterval(() => {
    void notifyUpcomingBirthdays()
      .then(families => families.forEach(familyId => io.to(familyId).emit("notification:created")))
      .catch(error => console.error("Could not check upcoming family birthdays.", error instanceof Error ? error.message : "unknown error"));
  }, 60 * 60 * 1000);
  birthdayTimer.unref();
  void notifyUpcomingBirthdays()
    .then(families => families.forEach(familyId => io.to(familyId).emit("notification:created")))
    .catch(error => console.error("Could not check upcoming family birthdays.", error instanceof Error ? error.message : "unknown error"));
}

export default http;

if (process.env.VERCEL !== "1") {
  const server = http.listen(env.API_PORT, () => console.log(`Farooquies API listening on port ${env.API_PORT}`));
  async function shutdown() {
    server.close();
    io.close();
    await prisma.$disconnect();
  }
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}
