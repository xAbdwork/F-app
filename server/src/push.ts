import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { env } from "./env";
import { prisma } from "./prisma";

function pushEnabled(){return !!(env.FIREBASE_PROJECT_ID&&env.FIREBASE_CLIENT_EMAIL&&env.FIREBASE_PRIVATE_KEY)}
export function isPushDeliveryConfigured(){return pushEnabled()}
function setupFirebase(){if(!pushEnabled())return null;const app=getApps()[0]??initializeApp({credential:cert({projectId:env.FIREBASE_PROJECT_ID!,clientEmail:env.FIREBASE_CLIENT_EMAIL!,privateKey:env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g,"\n")})});return getMessaging(app)}
export async function notifyFamily(args:{familyId:string;exceptUserId?:string;title:string;body:string;kind:string;entityId?:string}){
 const users=await prisma.user.findMany({where:{familyId:args.familyId,...(args.exceptUserId?{id:{not:args.exceptUserId}}:{})},select:{id:true,deviceTokens:{select:{token:true}}}});
 if(!users.length)return false;
 const created=await prisma.notification.createMany({data:users.map(user=>({familyId:args.familyId,userId:user.id,title:args.title,body:args.body,kind:args.kind,entityId:args.entityId})),skipDuplicates:true});
 if(!created.count)return false;
 // In-app notifications live in PostgreSQL; Firebase is only an optional
 // delivery channel for devices that have registered for push alerts.
 const messaging=setupFirebase();if(!messaging)return true;
 const tokens=users.flatMap(user=>user.deviceTokens.map(device=>device.token));
 for(let i=0;i<tokens.length;i+=500){const chunk=tokens.slice(i,i+500);try{const result=await messaging.sendEachForMulticast({tokens:chunk,notification:{title:args.title,body:args.body},data:{kind:args.kind,entityId:args.entityId??""}});const invalid=chunk.filter((_token,index)=>["messaging/registration-token-not-registered","messaging/invalid-registration-token"].includes(result.responses[index]?.error?.code??""));if(invalid.length)await prisma.deviceToken.deleteMany({where:{token:{in:invalid}}})}catch(error){console.error("Push notification delivery failed.",error instanceof Error?error.message:"unknown error")}}
 return true;
}

export async function notifyUpcomingBirthdays(){
 const now=new Date();const people=await prisma.user.findMany({where:{privacy:"FAMILY_ONLY",birthday:{not:null}},select:{id:true,name:true,familyId:true,birthday:true}});const notified:string[]=[];
 for(const person of people){if(!person.birthday)continue;const month=person.birthday.getUTCMonth(),day=person.birthday.getUTCDate();let year=now.getUTCFullYear();let birthday=new Date(Date.UTC(year,month,day,12));if(birthday<now)birthday=new Date(Date.UTC(year+1,month,day,12));const days=Math.floor((birthday.getTime()-Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()))/864e5);if(days<0||days>2)continue;const created=await notifyFamily({familyId:person.familyId,exceptUserId:person.id,title:"A family birthday is coming up",body:`${person.name}â€™s birthday ${days===0?"is today":`is in ${days} day${days===1?"":"s"}`}.`,kind:"BIRTHDAY",entityId:`birthday:${person.id}:${birthday.getUTCFullYear()}`});if(created)notified.push(person.familyId)}return[...new Set(notified)];
}
