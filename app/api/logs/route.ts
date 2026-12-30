import {update} from "@/lib/store";
export async function PUT(req:Request){
 const {date,id,value}=await req.json();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||typeof id!=="string"||!Number.isInteger(value)||value<0)return Response.json({error:"ভুল তথ্য"},{status:400});
 return Response.json(await update(db=>{
  if(!db.amals.some(a=>a.id===id))return;
  if(value===0){if(db.logs[date]){delete db.logs[date][id];if(!Object.keys(db.logs[date]).length)delete db.logs[date]}}
  else (db.logs[date]??={})[id]=value;
 }));
}
