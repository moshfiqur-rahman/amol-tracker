import {reorderAmals} from "@/lib/store";
export const dynamic="force-dynamic";
export async function PUT(req:Request){
 const body=await req.json().catch(()=>null);
 const ids=body?.ids;
 if(!Array.isArray(ids)||!ids.every((id):id is string=>typeof id==="string"&&id.length>0)){
  return Response.json({error:"ভুল তথ্য"},{status:400});
 }
 return Response.json(await reorderAmals(ids));
}
