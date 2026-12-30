import {read,update,parseAmal} from "@/lib/store";
export const dynamic="force-dynamic";
export async function GET(){return Response.json(await read())}
export async function POST(req:Request){
 const a=parseAmal(await req.json());
 if(!a)return Response.json({error:"ভুল তথ্য"},{status:400});
 return Response.json(await update(db=>{db.amals.push({id:crypto.randomUUID(),...a})}));
}
