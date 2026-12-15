import "./env";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import cookieParser from "cookie-parser";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { jwtVerify } from "jose";
import { api } from "./routes";
import { env } from "./env";
import { prisma } from "./prisma";
import { notifyUpcomingBirthdays } from "./push";

const app=express();
app.disable("x-powered-by");
app.set("trust proxy",1);
app.use(helmet());
app.use(cookieParser());
app.use(cors({origin:env.WEB_ORIGIN,credentials:true,methods:["GET","POST","PUT","PATCH","DELETE","OPTIONS"],allowedHeaders:["Content-Type","Authorization"]}));
app.use(express.json({limit:"32kb"}));
app.get("/health",(_req,res)=>res.json({status:"ok"}));
const authLimiter=rateLimit({windowMs:15*60*1000,limit:12,standardHeaders:"draft-8",legacyHeaders:false,message:{error:"Too many sign-in attempts. Please wait a little and try again."}});
app.use("/api/auth/login",authLimiter);
app.use("/api/auth/register",authLimiter);
app.use("/api",api);
app.use((err:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{console.error(err instanceof Error?err.message:"Unhandled request error");res.status(500).json({error:"Something went wrong. Please try again."})});

const http=createServer(app);
const io=new Server(http,{cors:{origin:env.WEB_ORIGIN,credentials:true},maxHttpBufferSize:64*1024});
const accessKey=new TextEncoder().encode(env.JWT_ACCESS_SECRET);
io.use(async(socket,next)=>{try{const auth=socket.handshake.auth as {token?:unknown};if(typeof auth.token!=="string")return next(new Error("Authentication required"));const {payload}=await jwtVerify(auth.token,accessKey);if(!payload.sub||typeof payload.familyId!=="string")return next(new Error("Invalid session"));socket.data.userId=payload.sub;socket.data.familyId=payload.familyId;next()}catch{next(new Error("Session expired"))}});
io.on("connection",socket=>{socket.join(socket.data.familyId)});
app.set("io",io);

const birthdayTimer=setInterval(()=>{void notifyUpcomingBirthdays().then(families=>{for(const familyId of families)io.to(familyId).emit("notification:created")}).catch(error=>console.error("Could not check upcoming family birthdays.",error instanceof Error?error.message:"unknown error"))},60*60*1000);
birthdayTimer.unref();
void notifyUpcomingBirthdays().then(families=>{for(const familyId of families)io.to(familyId).emit("notification:created")}).catch(error=>console.error("Could not check upcoming family birthdays.",error instanceof Error?error.message:"unknown error"));

const server=http.listen(env.API_PORT,()=>console.log(`Farooquies API listening on port ${env.API_PORT}`));
async function shutdown(){server.close();io.close();await prisma.$disconnect();process.exit(0)}
process.on("SIGINT",()=>void shutdown());process.on("SIGTERM",()=>void shutdown());
