import {updateAmal,deleteAmal,parseAmal} from "@/lib/store";
export const dynamic="force-dynamic";
type Ctx={params:Promise<{id:string}>};
export async function PUT(req:Request,{params}:Ctx){
 const {id}=await params,a=parseAmal(await req.json());
 if(!a)return Response.json({error:"ভুল তথ্য"},{status:400});
 return Response.json(await updateAmal(id,a));
}
export async function DELETE(_:Request,{params}:Ctx){
 const {id}=await params;
 return Response.json(await deleteAmal(id));
}
