export const dynamic="force-dynamic";

type SyncAnchor={epochMs:number;perfMs:number;source:string};
let cached:SyncAnchor|null=null;
let inflight:Promise<SyncAnchor|null>|null=null;
const CACHE_TTL_MS=10*60*1000;

async function fetchCloudflare():Promise<SyncAnchor>{
 const t0=performance.now();
 const r=await fetch("https://www.cloudflare.com/cdn-cgi/trace",{cache:"no-store",signal:AbortSignal.timeout(3000)});
 if(!r.ok)throw new Error("cf status "+r.status);
 const text=await r.text();
 const t1=performance.now();
 const m=text.match(/^ts=(\d+(?:\.\d+)?)$/m);
 let baseMs=NaN;
 if(m){
  const ts=Number(m[1]);
  baseMs=Number.isInteger(ts)?ts*1000+500:ts*1000;
 }else{
  const hdr=r.headers.get("date");
  if(hdr)baseMs=Date.parse(hdr)+500;
 }
 if(!Number.isFinite(baseMs))throw new Error("cf invalid time");
 return {epochMs:baseMs+(t1-t0)/2,perfMs:t1,source:"cloudflare"};
}

async function fetchDateHeader(url:string,source:string):Promise<SyncAnchor>{
 const t0=performance.now();
 const r=await fetch(url,{method:"HEAD",cache:"no-store",signal:AbortSignal.timeout(3000)});
 const t1=performance.now();
 const hdr=r.headers.get("date");
 const baseMs=hdr?Date.parse(hdr)+500:NaN;
 if(!Number.isFinite(baseMs))throw new Error(source+" invalid date");
 return {epochMs:baseMs+(t1-t0)/2,perfMs:t1,source};
}

async function syncInternetTime():Promise<SyncAnchor|null>{
 const attempts=[
  fetchCloudflare,
  ()=>fetchDateHeader("https://www.google.com/generate_204","google"),
  ()=>fetchDateHeader("https://www.microsoft.com","microsoft"),
 ];
 for(const fn of attempts){
  try{return await fn()}catch{}
 }
 return null;
}

export async function GET(){
 const nowPerf=performance.now();
 if(cached&&nowPerf-cached.perfMs<CACHE_TTL_MS){
  return Response.json(
   {epochMs:Math.round(cached.epochMs+(nowPerf-cached.perfMs)),synced:true,source:cached.source},
   {headers:{"Cache-Control":"no-store"}}
  );
 }
 if(!inflight){
  inflight=syncInternetTime().finally(()=>{inflight=null});
 }
 const fresh=await inflight;
 if(fresh){
  cached=fresh;
  const elapsed=performance.now()-fresh.perfMs;
  return Response.json(
   {epochMs:Math.round(fresh.epochMs+elapsed),synced:true,source:fresh.source},
   {headers:{"Cache-Control":"no-store"}}
  );
 }
 if(cached){
  const elapsed=performance.now()-cached.perfMs;
  return Response.json(
   {epochMs:Math.round(cached.epochMs+elapsed),synced:true,source:cached.source},
   {headers:{"Cache-Control":"no-store"}}
  );
 }
 return Response.json(
  {epochMs:Date.now(),synced:false,source:"local"},
  {headers:{"Cache-Control":"no-store"}}
 );
}
