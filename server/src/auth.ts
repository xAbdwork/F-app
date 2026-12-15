import type { NextFunction, Request, Response } from "express";
import { jwtVerify, SignJWT } from "jose";
import { env } from "./env";

export type Session = { sub: string; familyId: string; role: "ADMIN" | "MEMBER" };
declare global { namespace Express { interface Request { session?: Session } } }
const accessKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
export async function issueAccessToken(session: Session) {
  return new SignJWT({ familyId: session.familyId, role: session.role }).setProtectedHeader({ alg: "HS256" }).setSubject(session.sub).setIssuedAt().setExpirationTime("15m").sign(accessKey);
}
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.header("authorization");
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Authentication required." });
  try {
    const { payload } = await jwtVerify(header.slice(7), accessKey);
    if (!payload.sub || typeof payload.familyId !== "string" || !["ADMIN", "MEMBER"].includes(String(payload.role))) throw new Error("Invalid claims");
    req.session = { sub: payload.sub, familyId: payload.familyId, role: payload.role as Session["role"] };
    next();
  } catch { return res.status(401).json({ error: "Session expired or invalid." }); }
}
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.session?.role !== "ADMIN") return res.status(403).json({ error: "Family administrator access required." });
  next();
}
