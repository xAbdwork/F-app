import "./env";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

async function main(){
 const name=process.env.ADMIN_NAME?.trim();const email=process.env.ADMIN_EMAIL?.trim().toLowerCase();const password=process.env.ADMIN_PASSWORD;const familyName=process.env.FAMILY_NAME?.trim()||"Farooqui Family";
 if(!name||!email||!password||password.length<12)throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and a 12+ character ADMIN_PASSWORD in .env before creating the first family administrator.");
 const passwordHash=await bcrypt.hash(password,12);
 const existing=await prisma.user.findUnique({where:{email}});if(existing)throw new Error("That email already belongs to a family member.");
 await prisma.family.create({data:{name:familyName,members:{create:{name,email,passwordHash,role:"ADMIN"}}}});
 console.log(`Created ${familyName} and family administrator ${email}. Remove ADMIN_PASSWORD from .env when finished.`);
}
main().catch(e=>{console.error(e instanceof Error?e.message:"Could not create family administrator.");process.exitCode=1}).finally(()=>prisma.$disconnect());
