import "./env";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12 || password.length > 128) {
    throw new Error("Set ADMIN_EMAIL and a 12–128 character ADMIN_PASSWORD in the local environment.");
  }

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
  if (!user || user.role !== "ADMIN") throw new Error("The configured email is not an existing family administrator.");

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
    prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  console.log("Administrator password updated; existing refresh sessions were revoked.");
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : "Could not update the administrator password.");
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
