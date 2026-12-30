"use client";
import {useEffect,useState} from "react";
import {Button} from "@/components/ui/button";
import {DatePicker} from "@/components/ui/date-picker";
import type {Amal,DB} from "@/lib/store";

const bn=(n:number)=>n.toLocaleString("bn-BD",{useGrouping:false});
const key=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const addDays=(d:Date,n:number)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const fmtStart=(s:string)=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d,12).toLocaleDateString("bn-BD",{day:"numeric",month:"long",year:"numeric"})};
const hijri=(d:Date,shift:number,o:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat("bn-BD-u-ca-islamic-umalqura",o).format(addDays(d,shift)).replace("যুগ","হিজরি");
const greg=(d:Date,o:Intl.DateTimeFormatOptions)=>d.toLocaleDateString("en-GB",o);

export default function Page(){
 const [db,setDb]=useState<DB>();
 const [day,setDay]=useState<Date>();
 const [shift,setShift]=useState(-1);
 const [form,setForm]=useState<Partial<Amal>>();
 const [deleting,setDeleting]=useState<Amal>();
 const [busy,setBusy]=useState(false);
 const [toast,setToast]=useState("");
 const [error,setError]=useState("");
 async function api(url:string,method="GET",body?:unknown){
  try{const r=await fetch(url,{method,body:body?JSON.stringify(body):undefined});if(!r.ok)throw 0;setDb(await r.json());setError("");return true}
  catch{setError("সেভ বা লোড হয়নি। আবার চেষ্টা করুন।");return false}
 }
 useEffect(()=>{setDay(addDays(new Date(),0));setShift(Number(localStorage.getItem("shift")??-1));api("/api/amals")},[]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(""),3000);return ()=>clearTimeout(t)},[toast]);
 useEffect(()=>{
  if(!deleting)return;
  const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!busy)setDeleting(undefined)};
  window.addEventListener("keydown",onKey);
  return ()=>window.removeEventListener("keydown",onKey);
 },[deleting,busy]);
 if(!db||!day)return <p className="p-8">{error||"লোড হচ্ছে..."}</p>;

 const today=key(new Date()),k=key(day),future=k>today;
 const active=(a:Amal,d:string)=>!a.startDate||d>=a.startDate;
 const done=(a:Amal,d:string)=>(db.logs[d]?.[a.id]??0)>=a.dailyGoal;
 const activeOnSelected=db.amals.filter(a=>active(a,k));
 const count=activeOnSelected.filter(a=>done(a,k)).length;
 const set=(a:Amal,v:number)=>api("/api/logs","PUT",{date:k,id:a.id,value:Math.max(0,v)});
 const first=new Date(day.getFullYear(),day.getMonth(),1,12);
 const days=new Date(day.getFullYear(),day.getMonth()+1,0).getDate();
 const month=(n:number)=>setDay(new Date(day.getFullYear(),day.getMonth()+n,1,12));
 async function save(e:React.FormEvent){
  e.preventDefault();
  const editing=Boolean(form!.id);
  if(await api(editing?`/api/amals/${form!.id}`:"/api/amals",editing?"PUT":"POST",form)){
   setForm(undefined);
   setToast(editing?"আমলের তথ্য সেভ হয়েছে।":"নতুন আমল সফলভাবে যোগ হয়েছে।");
  }
 }
 async function confirmDelete(){
  if(!deleting||busy)return;
  setBusy(true);
  const name=deleting.name;
  const ok=await api(`/api/amals/${deleting.id}`,"DELETE");
  setBusy(false);
  if(ok){setDeleting(undefined);setToast(`"${name}" মুছে ফেলা হয়েছে।`)}
 }

 return <main className="lg:h-dvh lg:overflow-hidden lg:flex lg:flex-col">
  <header className="bg-night text-white border-b-4 border-lamp shrink-0">
   <div className="mx-auto max-w-6xl px-4 py-8 flex flex-wrap justify-between items-end gap-4">
    <div><h1 className="font-display text-4xl">{hijri(day,shift,{day:"numeric",month:"long",year:"numeric"})}</h1>
     <p className="text-white/70 mt-1">{greg(day,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</p></div>
    {activeOnSelected.length
     ?<p className="font-display text-2xl text-lamp">{bn(activeOnSelected.length)}টির মধ্যে {bn(count)}টি আমল সম্পন্ন</p>
     :<p className="font-display text-2xl text-white/70">এই দিনে কোনো সক্রিয় আমল নেই</p>}
   </div>
  </header>
  <div className="mx-auto w-full max-w-6xl p-4 grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:grid-rows-[minmax(0,1fr)] lg:flex-1 lg:min-h-0 lg:overflow-hidden items-start">
   <section className="flex flex-col min-h-0 lg:h-full">
    <div className="flex justify-between items-center mb-3 shrink-0"><h2 className="font-display text-2xl">{k===today?"আজকের আমল":"বাছাই করা দিনের আমল"}</h2>
     <Button variant="primary" onClick={()=>setForm({name:"",dailyGoal:1,targetDays:40,startDate:today})}>নতুন আমল</Button></div>
    {error&&<p role="alert" className="text-rose mb-2 shrink-0">{error}</p>}
    {form&&<form onSubmit={save} className="mb-3 bg-white rounded-lg p-4 grid gap-3 sm:grid-cols-2 shrink-0">
     {([["name","আমলের নাম"],["startDate","শুরুর তারিখ"],["dailyGoal","দৈনিক সংখ্যা"],["targetDays","টার্গেট (দিন)"]] as const).map(([f,l])=>
      f==="startDate"
       ?<div key={f} className="text-sm"><span>{l}</span><DatePicker value={form.startDate??today} onChange={v=>setForm({...form,startDate:v})}/></div>
       :<label key={f} className="text-sm">{l}<input required min={f==="name"?undefined:1} type={f==="name"?"text":"number"} value={form[f]??""} onChange={e=>setForm({...form,[f]:e.target.value})} className="mt-1 w-full rounded-md border border-night/20 px-2 py-1.5 text-base"/></label>)}
     <div className="flex gap-2 sm:col-span-2"><Button type="submit" variant="primary">সেভ করুন</Button><Button onClick={()=>setForm(undefined)}>বাতিল</Button></div>
    </form>}
    {!db.amals.length&&<p className="shrink-0">কোনো আমল নেই। "নতুন আমল" চাপ দিয়ে যোগ করুন।</p>}
    <ul className="bg-white rounded-lg divide-y divide-night/10 overflow-y-auto overscroll-contain min-h-0">{db.amals.map(a=>{
     const total=Object.keys(db.logs).filter(d=>done(a,d)).length,ok=done(a,k),notStarted=Boolean(a.startDate&&k<a.startDate),locked=future||notStarted;
     return <li key={a.id} className={`p-4 border-l-4 ${ok?"border-tile":"border-transparent"} ${notStarted?"bg-mist/40 opacity-70":""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
       <h3 className="font-semibold text-lg">{a.name}</h3>
       <Button disabled={locked} variant={ok?"primary":"outline"} onClick={()=>set(a,ok?0:a.dailyGoal)}>{notStarted?"শুরু হয়নি":ok?"আদায় হয়েছে":"আদায় করেছি"}</Button>
      </div>
      <div className="h-1.5 mt-3 rounded bg-mist"><div className="h-full rounded bg-lamp" style={{width:`${Math.min(100,total/a.targetDays*100)}%`}}/></div>
      <div className="flex items-center justify-between gap-2 text-sm mt-1">
       <p className="min-w-0">টার্গেট {bn(a.targetDays)} দিন, হয়েছে {bn(total)} দিন, বাকি {bn(Math.max(0,a.targetDays-total))} দিন{total>=a.targetDays&&<b className="text-tile">, পূর্ণ হয়েছে</b>}{a.startDate&&<span className="text-night/60"> · শুরু: {fmtStart(a.startDate)}</span>}</p>
       <span className="shrink-0 whitespace-nowrap"><Button variant="danger" className="!text-tile" onClick={()=>setForm({...a,startDate:a.startDate??today})}>এডিট</Button>
        <Button variant="danger" onClick={()=>setDeleting(a)}>ডিলিট</Button></span>
      </div></li>})}</ul>
   </section>
   <section className="bg-white rounded-lg p-4 lg:max-h-full lg:overflow-y-auto">
    <div className="flex justify-between items-center"><Button onClick={()=>month(-1)} aria-label="আগের মাস">‹</Button>
     <h2 className="font-display text-xl text-center">{greg(first,{month:"long",year:"numeric"})}<span className="block text-sm text-tile">{hijri(first,shift,{month:"long"})} – {hijri(addDays(first,days-1),shift,{month:"long",year:"numeric"})}</span></h2>
     <Button onClick={()=>month(1)} aria-label="পরের মাস">›</Button></div>
    <div className="grid grid-cols-7 gap-1 mt-4 text-center">
     {["রবি","সোম","মঙ্গল","বুধ","বৃহঃ","শুক্র","শনি"].map(w=><b key={w} className="text-sm">{w}</b>)}
     {Array.from({length:first.getDay()},(_,i)=><i key={"x"+i}/>)}
     {Array.from({length:days},(_,i)=>{const d=addDays(first,i),dk=key(d),act=db.amals.filter(a=>active(a,dk)),r=act.length?act.filter(a=>done(a,dk)).length/act.length:0,cls=!act.length?"bg-mist text-night/45":r===1?"bg-tile text-white":r>0?"bg-lamp/30":dk<today?"bg-rose/20 text-rose":"bg-mist";
      return <button key={dk} onClick={()=>setDay(d)} aria-pressed={dk===k} className={`aspect-square rounded-md flex flex-col items-center justify-center leading-tight ${cls} ${dk===k?"ring-2 ring-night":""} ${dk===today?"underline":""}`}>
       <b className="text-lg">{hijri(d,shift,{day:"numeric"})}</b><small>{d.getDate()}</small></button>})}
    </div>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm mt-3">
     <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-3 rounded-full bg-tile shrink-0"/>সবুজ: সব আমল হয়েছে</span>
     <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-3 rounded-full bg-lamp/30 ring-1 ring-lamp/50 shrink-0"/>সোনালি: কিছু হয়েছে</span>
     <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-3 rounded-full bg-rose/20 ring-1 ring-rose/50 shrink-0"/>লাল: কিছুই হয়নি</span>
    </div>
    <label className="text-sm flex gap-2 items-center mt-2">চাঁদ দেখা অনুযায়ী আরবি তারিখ মেলান
     <select value={shift} onChange={e=>{setShift(+e.target.value);localStorage.setItem("shift",e.target.value)}} className="border rounded px-1">{[-2,-1,0,1,2].map(n=><option key={n} value={n}>{n>0?"+":""}{n}</option>)}</select></label>
   </section>
  </div>
  {deleting&&<div className="fixed inset-0 z-50 bg-night/50 flex items-center justify-center p-4" onClick={()=>{if(!busy)setDeleting(undefined)}}>
   <div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="bg-white rounded-xl border-t-4 border-rose shadow-xl max-w-sm w-full p-6" onClick={e=>e.stopPropagation()}>
    <h3 id="delete-title" className="font-display text-2xl text-night">আমল মুছে ফেলবেন?</h3>
    <p className="text-sm text-night/75 mt-2 leading-relaxed">“<b className="text-night">{deleting.name}</b>” ও এর সব হিসাব স্থায়ীভাবে মুছে যাবে। এটি আর ফিরিয়ে আনা যাবে না।</p>
    <div className="mt-5 flex justify-end gap-2">
     <Button disabled={busy} autoFocus onClick={()=>setDeleting(undefined)}>বাতিল</Button>
     <Button disabled={busy} variant="dangerSolid" onClick={confirmDelete}>{busy?"মুছে ফেলা হচ্ছে...":"হ্যাঁ, ডিলিট করুন"}</Button>
    </div>
   </div>
  </div>}
  {toast&&<div role="status" aria-live="polite" className="fixed bottom-5 right-5 z-50 bg-night text-white border-l-4 border-lamp rounded-lg shadow-lg px-4 py-3 flex items-center gap-3 max-w-sm">
   <span aria-hidden="true" className="size-5 rounded-full bg-tile text-white inline-flex items-center justify-center text-xs font-bold shrink-0">✓</span>
   <span className="text-sm">{toast}</span>
   <button type="button" aria-label="বন্ধ করুন" onClick={()=>setToast("")} className="text-white/70 ml-1 text-lg leading-none">×</button>
  </div>}
 </main>
}
