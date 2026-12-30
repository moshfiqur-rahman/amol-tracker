import {setLog} from "@/lib/store";
export const dynamic="force-dynamic";
export async function PUT(req:Request){
 const {date,id,value}=await req.json();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||typeof id!=="string"||!Number.isInteger(value)||value<0)return Response.json({error:"ভুল তথ্য"},{status:400});
 return Response.json(await setLog(date,id,value));
}
