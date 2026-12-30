import {promises as fs} from "fs";
import path from "path";
export type Amal={id:string;name:string;dailyGoal:number;targetDays:number;startDate?:string};
export type DB={amals:Amal[];logs:Record<string,Record<string,number>>};
const file=path.join(process.cwd(),"data.json");
export function todayKey(d=new Date()){
 return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function isValidDate(s:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const [y,m,d]=s.split("-").map(Number),dt=new Date(y,m-1,d,12);
 return dt.getFullYear()===y&&dt.getMonth()===m-1&&dt.getDate()===d;
}
const seed=():DB=>{const s=todayKey();return {logs:{},amals:[["ফজরের নামাজ",1,365],["যোহরের নামাজ",1,365],["আসরের নামাজ",1,365],["মাগরিবের নামাজ",1,365],["এশার নামাজ",1,365],["তাহাজ্জুদ",1,40],["ইস্তেগফার",100,100],["দরুদ শরীফ",100,100],["রোজা",1,30]].map(([name,dailyGoal,targetDays],i)=>({id:"a"+i,name,dailyGoal,targetDays,startDate:s}) as Amal)}};
const write=(db:DB)=>fs.writeFile(file,JSON.stringify(db,null,2),"utf8");
export async function read():Promise<DB>{
 try{return JSON.parse(await fs.readFile(file,"utf8"))}
 catch(e){
  if((e as NodeJS.ErrnoException).code==="ENOENT"){const db=seed();await write(db);return db}
  throw e;
 }
}
let queue:Promise<unknown>=Promise.resolve();
export function update(fn:(db:DB)=>void):Promise<DB>{
 const run=queue.then(async()=>{const db=await read();fn(db);await write(db);return db});
 queue=run.catch(()=>{});return run;
}
export function parseAmal(b:any){
 const name=String(b?.name??"").trim(),dailyGoal=Math.floor(Number(b?.dailyGoal)),targetDays=Math.floor(Number(b?.targetDays));
 const startDate=b?.startDate===undefined||b?.startDate===""?todayKey():String(b.startDate);
 return name&&dailyGoal>0&&targetDays>0&&isValidDate(startDate)?{name,dailyGoal,targetDays,startDate}:null;
}
