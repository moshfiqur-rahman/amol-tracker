import {MongoClient,type Db} from "mongodb";
export type Amal={id:string;name:string;dailyGoal:number;targetDays:number;startDate?:string;showDailyGoal?:boolean};
export type DB={amals:Amal[];logs:Record<string,Record<string,number>>};
type AmalDoc=Omit<Amal,"id">&{_id:string;order:number};
type LogDoc={_id:string;entries:Record<string,number>};
type MetaDoc={_id:string;done:boolean};

const g=globalThis as typeof globalThis&{_mongoClientPromise?:Promise<MongoClient>};

function getClientPromise(){
 if(!g._mongoClientPromise){
  const uri=process.env.MONGODB_URI;
  if(!uri)throw new Error("MONGODB_URI is not set in environment variables.");
  g._mongoClientPromise=new MongoClient(uri).connect();
 }
 return g._mongoClientPromise;
}

export async function getDb():Promise<Db>{
 const client=await getClientPromise();
 const name=process.env.MONGODB_DB?.trim()||undefined;
 return name?client.db(name):client.db();
}

const bdDateFmt=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"});
function bdDateKey(d:Date){
 const parts=bdDateFmt.formatToParts(d);
 const get=(t:string)=>parts.find(p=>p.type===t)?.value??"";
 return `${get("year")}-${get("month")}-${get("day")}`;
}
export function todayKey(d=new Date()){
 return bdDateKey(d);
}
function isValidDate(s:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const [y,m,d]=s.split("-").map(Number),dt=new Date(y,m-1,d,12);
 return dt.getFullYear()===y&&dt.getMonth()===m-1&&dt.getDate()===d;
}
function seedAmals():AmalDoc[]{
 const s=todayKey();
 return [["ফজরের নামাজ",1,365],["যোহরের নামাজ",1,365],["আসরের নামাজ",1,365],["মাগরিবের নামাজ",1,365],["এশার নামাজ",1,365],["তাহাজ্জুদ",1,40],["ইস্তেগফার",100,100],["দরুদ শরীফ",100,100],["রোজা",1,30]]
  .map(([name,dailyGoal,targetDays],i)=>({_id:"a"+i,name:String(name),dailyGoal:Number(dailyGoal),targetDays:Number(targetDays),startDate:s,order:i}));
}

async function ensureSeeded(db:Db){
 const meta=db.collection<MetaDoc>("meta");
 const exists=await meta.findOne({_id:"seeded"});
 if(exists)return;
 const amals=db.collection<AmalDoc>("amals");
 if((await amals.estimatedDocumentCount())===0){
  await amals.insertMany(seedAmals());
 }
 await meta.updateOne({_id:"seeded"},{$set:{done:true}},{upsert:true});
}

export async function read():Promise<DB>{
 const db=await getDb();
 await ensureSeeded(db);
 const [amalDocs,logDocs]=await Promise.all([
  db.collection<AmalDoc>("amals").find().sort({order:1,_id:1}).toArray(),
  db.collection<LogDoc>("logs").find().toArray(),
 ]);
 const amals:Amal[]=amalDocs.map(({_id,name,dailyGoal,targetDays,startDate,showDailyGoal})=>({
  id:_id,name,dailyGoal,targetDays,...(startDate?{startDate}:{}),...(showDailyGoal!==undefined?{showDailyGoal}:{}),
 }));
 const logs:DB["logs"]={};
 for(const doc of logDocs){
  if(doc.entries&&Object.keys(doc.entries).length)logs[doc._id]=doc.entries;
 }
 return {amals,logs};
}

export async function addAmal(a:Omit<Amal,"id">):Promise<DB>{
 const db=await getDb();
 await ensureSeeded(db);
 const amals=db.collection<AmalDoc>("amals");
 const last=await amals.find().sort({order:-1}).limit(1).next();
 const order=(last?.order??-1)+1;
 await amals.insertOne({_id:crypto.randomUUID(),...a,order});
 return read();
}

export async function updateAmal(id:string,a:Omit<Amal,"id">):Promise<DB>{
 const db=await getDb();
 await ensureSeeded(db);
 await db.collection<AmalDoc>("amals").updateOne({_id:id},{$set:{...a}});
 return read();
}

export async function reorderAmals(ids:string[]):Promise<DB>{
 const db=await getDb();
 await ensureSeeded(db);
 const amals=db.collection<AmalDoc>("amals");
 const existing=await amals.find({},{projection:{_id:1}}).sort({order:1,_id:1}).toArray();
 const existingIds=existing.map(d=>d._id);
 const validSet=new Set(existingIds);
 const seen=new Set<string>();
 const merged:string[]=[];
 for(const id of ids){
  if(validSet.has(id)&&!seen.has(id)){merged.push(id);seen.add(id)}
 }
 for(const id of existingIds){
  if(!seen.has(id))merged.push(id);
 }
 if(merged.length){
  await amals.bulkWrite(merged.map((id,order)=>({updateOne:{filter:{_id:id},update:{$set:{order}}}})));
 }
 return read();
}

export async function deleteAmal(id:string):Promise<DB>{
 const db=await getDb();
 await ensureSeeded(db);
 await db.collection<AmalDoc>("amals").deleteOne({_id:id});
 const logs=db.collection<LogDoc>("logs");
 await logs.updateMany({[`entries.${id}`]:{$exists:true}},{$unset:{[`entries.${id}`]:""}});
 await logs.deleteMany({entries:{}});
 return read();
}

export async function setLog(date:string,id:string,value:number):Promise<DB>{
 const db=await getDb();
 await ensureSeeded(db);
 const amal=await db.collection<AmalDoc>("amals").findOne({_id:id});
 if(!amal)return read();
 const logs=db.collection<LogDoc>("logs");
 if(value===0){
  await logs.updateOne({_id:date},{$unset:{[`entries.${id}`]:""}});
  await logs.deleteOne({_id:date,entries:{}});
 }else{
  await logs.updateOne({_id:date},{$set:{[`entries.${id}`]:value}},{upsert:true});
 }
 return read();
}

export function parseAmal(b:any){
 const name=String(b?.name??"").trim(),dailyGoal=Math.floor(Number(b?.dailyGoal)),targetDays=Math.floor(Number(b?.targetDays));
 const startDate=b?.startDate===undefined||b?.startDate===""?todayKey():String(b.startDate);
 const showDailyGoal=Boolean(b?.showDailyGoal);
 return name&&dailyGoal>0&&targetDays>0&&isValidDate(startDate)?{name,dailyGoal,targetDays,startDate,showDailyGoal}:null;
}
