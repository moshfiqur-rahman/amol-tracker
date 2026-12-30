import {update,parseAmal} from "@/lib/store";
type Ctx={params:Promise<{id:string}>};
export async function PUT(req:Request,{params}:Ctx){
 const {id}=await params,a=parseAmal(await req.json());
 if(!a)return Response.json({error:"ভুল তথ্য"},{status:400});
 return Response.json(await update(db=>{db.amals=db.amals.map(x=>x.id===id?{id,...a}:x)}));
}
export async function DELETE(_:Request,{params}:Ctx){
 const {id}=await params;
 return Response.json(await update(db=>{db.amals=db.amals.filter(x=>x.id!==id);for(const d in db.logs){delete db.logs[d][id];if(!Object.keys(db.logs[d]).length)delete db.logs[d]}}));
}
