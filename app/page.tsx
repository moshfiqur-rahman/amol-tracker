"use client";
import {useEffect,useRef,useState} from "react";
import {Button} from "@/components/ui/button";
import {DatePicker} from "@/components/ui/date-picker";
import type {Amal,DB} from "@/lib/store";

const bn=(n:number)=>n.toLocaleString("bn-BD",{useGrouping:false});
const key=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const addDays=(d:Date,n:number)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const parseDate=(s:string)=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d,12)};
const fmtStart=(s:string)=>parseDate(s).toLocaleDateString("bn-BD",{day:"numeric",month:"long",year:"numeric"});
const endDateKey=(startDate:string|undefined,targetDays:number)=>startDate&&targetDays>=1?key(addDays(parseDate(startDate),Math.floor(targetDays)-1)):undefined;
const hijri=(d:Date,shift:number,o:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat("bn-BD-u-ca-islamic-umalqura",o).format(addDays(d,shift)).replace("যুগ","হিজরি");
const greg=(d:Date,o:Intl.DateTimeFormatOptions)=>d.toLocaleDateString("en-GB",o);
const bdFmt=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dhaka",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false});
const bdPeriod=(h:number)=>h>=4&&h<6?"ভোর":h>=6&&h<12?"সকাল":h>=12&&h<15?"দুপুর":h>=15&&h<18?"বিকাল":h>=18&&h<20?"সন্ধ্যা":"রাত";
const padBn=(n:number)=>bn(n).padStart(2,"০");
const bdDateFmt=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"});
function bdDateKey(d:Date){
 const parts=bdDateFmt.formatToParts(d);
 const get=(t:string)=>parts.find(p=>p.type===t)?.value??"";
 return `${get("year")}-${get("month")}-${get("day")}`;
}
type TimeAnchor={epochMs:number;perfMs:number;synced:boolean};
function bdTimeParts(d:Date){
 const parts=bdFmt.formatToParts(d);
 const get=(t:string)=>Number(parts.find(p=>p.type===t)?.value??0);
 const h=get("hour")%24,m=get("minute"),s=get("second");
 return {period:bdPeriod(h),h:padBn(h%12||12),m:padBn(m),s:padBn(s)};
}

function BangladeshClock({anchor,onDateChange}:{anchor:TimeAnchor|null;onDateChange:(dateKey:string)=>void}){
 const [now,setNow]=useState<Date|null>(null);
 const lastDateRef=useRef<string>("");
 const onDateChangeRef=useRef(onDateChange);
 onDateChangeRef.current=onDateChange;
 useEffect(()=>{
  if(!anchor)return;
  let alive=true;
  let timer:ReturnType<typeof setTimeout>;
  const tick=()=>{
   const ms=anchor.epochMs+(performance.now()-anchor.perfMs);
   const d=new Date(ms);
   const dk=bdDateKey(d);
   if(lastDateRef.current&&lastDateRef.current!==dk){
    onDateChangeRef.current(dk);
   }
   lastDateRef.current=dk;
   if(alive)setNow(d);
   timer=setTimeout(tick,Math.max(10,1000-(ms%1000)));
  };
  tick();
  return ()=>{alive=false;clearTimeout(timer)};
 },[anchor]);
 return <div aria-label="বাংলাদেশ সময়" title={anchor&&!anchor.synced?"ইন্টারনেট সময় পাওয়া যায়নি, ডিভাইসের সময় দেখানো হচ্ছে":"ইন্টারনেট থেকে সিঙ্ক করা প্রকৃত বাংলাদেশ সময়"} className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-sm text-white/95 backdrop-blur-[2px]">
  <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 text-lamp shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75">
   <circle cx="10" cy="10" r="7.5"/>
   <path strokeLinecap="round" strokeLinejoin="round" d="M10 6v4l2.5 1.75"/>
  </svg>
  {now?(()=>{
   const {period,h,m,s}=bdTimeParts(now);
   return <time dateTime={now.toISOString()} className="inline-flex items-baseline gap-1.5 font-semibold tabular-nums whitespace-nowrap">
    <span className="text-lamp font-semibold">{period}</span>
    <span>{h}:{m}:{s}</span>
   </time>;
  })():<span className="text-white/75 whitespace-nowrap">সিঙ্ক হচ্ছে…</span>}
  <span className="text-xs text-white/60 border-l border-white/20 pl-2 whitespace-nowrap">বাংলাদেশ সময়</span>
 </div>;
}

function Loader({overlay=false}:{overlay?:boolean}){
 return <div role="status" aria-live="polite" className={overlay?"fixed inset-0 z-[60] bg-mist/55 backdrop-blur-[2px] flex items-center justify-center p-4":"min-h-dvh bg-mist flex items-center justify-center p-4"}>
  <div className="rounded-2xl bg-white/95 border border-night/10 shadow-[0_14px_34px_-8px_rgba(27,36,68,0.22)] p-5 flex items-center justify-center">
   <span aria-hidden="true" className="relative flex size-11 items-center justify-center">
    <span className="absolute inset-0 rounded-full border-[3px] border-night/10"/>
    <span className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-tile border-r-lamp animate-spin"/>
    <span className="size-2 rounded-full bg-lamp animate-pulse"/>
   </span>
  </div>
  <span className="sr-only">লোড হচ্ছে</span>
 </div>;
}

export default function Page(){
 const [db,setDb]=useState<DB>();
 const [day,setDay]=useState<Date>();
 const [today,setToday]=useState<string>();
 const [timeAnchor,setTimeAnchor]=useState<TimeAnchor|null>(null);
 const todayRef=useRef<string>("");
 const anchorRef=useRef<TimeAnchor|null>(null);
 const [shift,setShift]=useState(-1);
 const [form,setForm]=useState<Partial<Amal>>();
 const [deleting,setDeleting]=useState<Amal>();
 const [showEnded,setShowEnded]=useState(false);
 const [busy,setBusy]=useState(false);
 const [pending,setPending]=useState(0);
 const [toast,setToast]=useState("");
 const [error,setError]=useState("");
 const [drag,setDrag]=useState<{id:string;fromIdx:number;toIdx:number;dy:number;height:number}|null>(null);
 const listRef=useRef<HTMLUListElement>(null);
 const scrollRef=useRef<HTMLDivElement>(null);
 const dragMeta=useRef<{id:string;fromIdx:number;toIdx:number;startY:number;startScrollTop:number;height:number;centers:number[];visibleIds:string[]}|null>(null);
 const pointerYRef=useRef(0);
 const autoScrollRaf=useRef<number|null>(null);
 const orderSeq=useRef(0);
 async function api(url:string,method="GET",body?:unknown,trackOverlay=true){
  if(trackOverlay)setPending(n=>n+1);
  try{const r=await fetch(url,{method,body:body?JSON.stringify(body):undefined});if(!r.ok)throw 0;setDb(await r.json());setError("");return true}
  catch{setError("সেভ বা লোড হয়নি। আবার চেষ্টা করুন।");return false}
  finally{if(trackOverlay)setPending(n=>Math.max(0,n-1))}
 }
 function applyToday(nextToday:string){
  const prevToday=todayRef.current;
  todayRef.current=nextToday;
  setToday(nextToday);
  setDay(prev=>!prev||key(prev)===prevToday?parseDate(nextToday):prev);
 }
 useEffect(()=>{
  let alive=true;
  setShift(Number(localStorage.getItem("shift")??-1));
  api("/api/amals","GET",undefined,false);
  const syncTime=async()=>{
   let next:TimeAnchor|null=null;
   try{
    const t0=performance.now();
    const r=await fetch("/api/time",{cache:"no-store"});
    if(!r.ok)throw 0;
    const data:{epochMs:number;synced?:boolean}=await r.json();
    const t1=performance.now();
    if(!Number.isFinite(data.epochMs))throw 0;
    next={epochMs:data.epochMs+(t1-t0)/2,perfMs:t1,synced:Boolean(data.synced)};
   }catch{
    if(!anchorRef.current){
     next={epochMs:Date.now(),perfMs:performance.now(),synced:false};
    }
   }
   if(!alive||!next)return;
   anchorRef.current=next;
   setTimeAnchor(next);
   applyToday(bdDateKey(new Date(next.epochMs)));
  };
  const onVisible=()=>{if(document.visibilityState==="visible")syncTime()};
  syncTime();
  const resync=setInterval(syncTime,5*60*1000);
  document.addEventListener("visibilitychange",onVisible);
  return ()=>{
   alive=false;
   clearInterval(resync);
   document.removeEventListener("visibilitychange",onVisible);
  };
 },[]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(""),3000);return ()=>clearTimeout(t)},[toast]);
 useEffect(()=>{
  if(!deleting)return;
  const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!busy)setDeleting(undefined)};
  window.addEventListener("keydown",onKey);
  return ()=>window.removeEventListener("keydown",onKey);
 },[deleting,busy]);
 useEffect(()=>()=>{if(autoScrollRaf.current!==null)cancelAnimationFrame(autoScrollRaf.current)},[]);
 if(!db||!day||!today){
  if(error)return <main className="min-h-dvh bg-mist flex items-center justify-center p-4">
   <div role="alert" className="bg-white rounded-xl border-t-4 border-rose shadow-lg max-w-sm w-full p-6 text-center">
    <p className="text-night/85 text-sm">{error}</p>
    <Button variant="primary" className="mt-4" onClick={()=>{setError("");api("/api/amals","GET",undefined,false)}}>আবার চেষ্টা করুন</Button>
   </div>
  </main>;
  return <Loader/>;
 }

 const k=key(day),future=k>today;
 const endOf=(a:Amal)=>endDateKey(a.startDate,a.targetDays);
 const active=(a:Amal,d:string)=>{const end=endOf(a);return (!a.startDate||d>=a.startDate)&&(!end||d<=end)};
 const isEnded=(a:Amal,d:string)=>{const end=endOf(a);return Boolean(end&&d>end)};
 const done=(a:Amal,d:string)=>(db.logs[d]?.[a.id]??0)>=a.dailyGoal;
 const totalFor=(a:Amal)=>Object.keys(db.logs).filter(d=>active(a,d)&&done(a,d)).length;
 const activeOnSelected=db.amals.filter(a=>active(a,k));
 const visibleAmals=db.amals.filter(a=>!isEnded(a,k));
 const endedAmals=db.amals.filter(a=>isEnded(a,k));
 const count=activeOnSelected.filter(a=>done(a,k)).length;
 const set=(a:Amal,v:number)=>api("/api/logs","PUT",{date:k,id:a.id,value:Math.max(0,v)});
 const first=new Date(day.getFullYear(),day.getMonth(),1,12);
 const days=new Date(day.getFullYear(),day.getMonth()+1,0).getDate();
 const month=(n:number)=>setDay(new Date(day.getFullYear(),day.getMonth()+n,1,12));
 const formEndPreview=form?.startDate?endDateKey(form.startDate,Number(form.targetDays)):undefined;
 async function commitReorder(nextVisibleIds:string[]){
  if(!db)return;
  const prev=db;
  const byId=new Map(prev.amals.map(x=>[x.id,x]));
  const visSet=new Set(nextVisibleIds);
  let vi=0;
  const nextAmals=prev.amals.map(x=>visSet.has(x.id)?byId.get(nextVisibleIds[vi++])!:x);
  const nextIds=nextAmals.map(x=>x.id);
  const seq=++orderSeq.current;
  setDb({...prev,amals:nextAmals});
  setError("");
  try{
   const r=await fetch("/api/amals/reorder",{method:"PUT",body:JSON.stringify({ids:nextIds})});
   if(!r.ok)throw 0;
   const saved:DB=await r.json();
   if(seq===orderSeq.current)setDb(saved);
  }catch{
   if(seq===orderSeq.current)setDb(prev);
   setError("ক্রম সেভ হয়নি। আবার চেষ্টা করুন।");
  }
 }
 function stopAutoScroll(){
  if(autoScrollRaf.current!==null){cancelAnimationFrame(autoScrollRaf.current);autoScrollRaf.current=null}
 }
 function updateDrag(){
  const m=dragMeta.current;
  if(!m)return;
  const scrollTop=scrollRef.current?.scrollTop??0;
  const dy=(pointerYRef.current-m.startY)+(scrollTop-m.startScrollTop);
  const minDy=-(m.centers[m.fromIdx]-m.centers[0]);
  const maxDy=m.centers[m.centers.length-1]-m.centers[m.fromIdx];
  const clampedDy=Math.max(minDy-12,Math.min(maxDy+12,dy));
  const liveCenter=m.centers[m.fromIdx]+clampedDy;
  let toIdx=0;
  for(let i=0;i<m.centers.length;i++){
   if(i===m.fromIdx)continue;
   if(liveCenter>m.centers[i])toIdx++;
  }
  m.toIdx=toIdx;
  setDrag({id:m.id,fromIdx:m.fromIdx,toIdx,dy:clampedDy,height:m.height});
 }
 function stepAutoScroll(){
  const sc=scrollRef.current;
  if(!sc||!dragMeta.current){autoScrollRaf.current=null;return}
  const rect=sc.getBoundingClientRect();
  const edge=48;
  let delta=0;
  if(pointerYRef.current<rect.top+edge)delta=-Math.ceil((rect.top+edge-pointerYRef.current)/6);
  else if(pointerYRef.current>rect.bottom-edge)delta=Math.ceil((pointerYRef.current-(rect.bottom-edge))/6);
  if(delta!==0){
   const before=sc.scrollTop;
   sc.scrollTop+=delta;
   if(sc.scrollTop!==before)updateDrag();
   autoScrollRaf.current=requestAnimationFrame(stepAutoScroll);
  }else{
   autoScrollRaf.current=null;
  }
 }
 function startDrag(e:React.PointerEvent<HTMLButtonElement>,id:string,fromIdx:number){
  if(visibleAmals.length<2)return;
  if(e.pointerType==="mouse"&&e.button!==0)return;
  const ul=listRef.current;
  if(!ul)return;
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  const items=Array.from(ul.children) as HTMLElement[];
  if(items.length!==visibleAmals.length)return;
  const scrollTop=scrollRef.current?.scrollTop??0;
  const rects=items.map(el=>el.getBoundingClientRect());
  const centers=rects.map(r=>r.top+r.height/2+scrollTop);
  const height=rects[fromIdx].height;
  pointerYRef.current=e.clientY;
  dragMeta.current={id,fromIdx,toIdx:fromIdx,startY:e.clientY,startScrollTop:scrollTop,height,centers,visibleIds:visibleAmals.map(x=>x.id)};
  setDrag({id,fromIdx,toIdx:fromIdx,dy:0,height});
 }
 function moveDrag(e:React.PointerEvent<HTMLButtonElement>){
  if(!dragMeta.current)return;
  e.preventDefault();
  pointerYRef.current=e.clientY;
  updateDrag();
  if(autoScrollRaf.current===null&&scrollRef.current){
   const rect=scrollRef.current.getBoundingClientRect();
   if(e.clientY<rect.top+48||e.clientY>rect.bottom-48){
    autoScrollRaf.current=requestAnimationFrame(stepAutoScroll);
   }
  }
 }
 function endDrag(e:React.PointerEvent<HTMLButtonElement>,commit:boolean){
  stopAutoScroll();
  const m=dragMeta.current;
  dragMeta.current=null;
  setDrag(null);
  if(e.currentTarget.hasPointerCapture(e.pointerId)){
   e.currentTarget.releasePointerCapture(e.pointerId);
  }
  if(commit&&m&&m.toIdx!==m.fromIdx){
   const next=[...m.visibleIds];
   const [moved]=next.splice(m.fromIdx,1);
   next.splice(m.toIdx,0,moved);
   commitReorder(next);
  }
 }
 function handleReorderKey(e:React.KeyboardEvent<HTMLButtonElement>,fromIdx:number){
  if(e.key!=="ArrowUp"&&e.key!=="ArrowDown")return;
  const toIdx=e.key==="ArrowUp"?fromIdx-1:fromIdx+1;
  if(toIdx<0||toIdx>=visibleAmals.length)return;
  e.preventDefault();
  const next=visibleAmals.map(x=>x.id);
  const [moved]=next.splice(fromIdx,1);
  next.splice(toIdx,0,moved);
  commitReorder(next);
 }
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
    <div><h1 className="font-display font-semibold text-3xl sm:text-4xl leading-snug">{hijri(day,shift,{day:"numeric",month:"long",year:"numeric"})}</h1>
     <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
      <p className="text-white/70">{greg(day,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</p>
      <BangladeshClock anchor={timeAnchor} onDateChange={applyToday}/>
     </div></div>
    {activeOnSelected.length
     ?<p className="font-display font-semibold text-xl sm:text-2xl text-lamp">{bn(activeOnSelected.length)}টির মধ্যে {bn(count)}টি আমল সম্পন্ন</p>
     :<p className="font-display font-medium text-xl sm:text-2xl text-white/70">এই দিনে কোনো সক্রিয় আমল নেই</p>}
   </div>
  </header>
  <div className="mx-auto w-full max-w-6xl p-4 grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:grid-rows-[minmax(0,1fr)] lg:flex-1 lg:min-h-0 lg:overflow-hidden items-start">
   <section className="flex flex-col min-h-0 lg:h-full">
    <div className="flex justify-between items-center mb-3 shrink-0"><h2 className="font-display font-semibold text-2xl">{k===today?"আজকের আমল":"বাছাই করা দিনের আমল"}</h2>
     <Button variant="primary" onClick={()=>setForm({name:"",dailyGoal:1,targetDays:40,startDate:today,showDailyGoal:false})}>নতুন আমল</Button></div>
    {error&&<p role="alert" className="text-rose mb-2 shrink-0">{error}</p>}
    {form&&<form onSubmit={save} className="mb-3 bg-white rounded-lg p-4 grid gap-3 sm:grid-cols-2 shrink-0">
     {([["name","আমলের নাম"],["startDate","শুরুর তারিখ"],["dailyGoal","দৈনিক সংখ্যা"],["targetDays","টার্গেট (দিন)"]] as const).map(([f,l])=>
      f==="startDate"
       ?<div key={f} className="text-sm"><span>{l}</span><DatePicker today={today} value={form.startDate??today} onChange={v=>setForm({...form,startDate:v})}/></div>
       :<label key={f} className="text-sm">{l}<input required min={f==="name"?undefined:1} type={f==="name"?"text":"number"} value={form[f]??""} onChange={e=>setForm({...form,[f]:e.target.value})} className="mt-1 w-full rounded-md border border-night/20 px-2 py-1.5 text-base"/></label>)}
     <label className="sm:col-span-2 inline-flex items-center gap-2.5 text-sm text-night/90 cursor-pointer select-none">
      <input type="checkbox" checked={Boolean(form.showDailyGoal)} onChange={e=>setForm({...form,showDailyGoal:e.target.checked})} className="size-4 rounded border-night/30 accent-tile cursor-pointer"/>
      <span>কার্ডে দৈনিক কতবার পড়তে হবে তা দেখান{Number(form.dailyGoal)>=1?` (দৈনিক ${bn(Math.floor(Number(form.dailyGoal)))} বার)`:""}</span>
     </label>
     {formEndPreview&&<p className="text-xs text-night/65 sm:col-span-2">শেষের তারিখ: <b className="text-night">{fmtStart(formEndPreview)}</b> (এর পর থেকে স্বয়ংক্রিয়ভাবে তালিকা ও ক্যালেন্ডার হিসাব থেকে সরে যাবে; আগের রেকর্ড ক্যালেন্ডারে সংরক্ষিত থাকবে)</p>}
     <div className="flex gap-2 sm:col-span-2"><Button type="submit" variant="primary">সেভ করুন</Button><Button onClick={()=>setForm(undefined)}>বাতিল</Button></div>
    </form>}
    {!db.amals.length&&<p className="shrink-0">কোনো আমল নেই। "নতুন আমল" চাপ দিয়ে যোগ করুন।</p>}
    {db.amals.length>0&&!visibleAmals.length&&<p className="mb-3 text-sm text-night/70 bg-white rounded-lg p-4 shrink-0">এই দিনে কোনো সক্রিয় আমল নেই। নতুন টার্গেট শুরু করতে “নতুন আমল” বা নিচের মেয়াদ শেষ হওয়া আমল থেকে “আবার শুরু” চাপুন।</p>}
    <div ref={scrollRef} className={`overflow-y-auto overflow-x-hidden overscroll-contain min-h-0 space-y-3 ${drag?"select-none":""}`}>
     {visibleAmals.length>0&&<ul ref={listRef} className="bg-white rounded-lg divide-y divide-night/10 relative">{visibleAmals.map((a,idx)=>{
      const total=totalFor(a),ok=done(a,k),notStarted=Boolean(a.startDate&&k<a.startDate),locked=future||notStarted,end=endOf(a);
      const isDragging=drag?.id===a.id;
      let shiftY=0;
      if(drag&&!isDragging){
       if(drag.fromIdx<drag.toIdx&&idx>drag.fromIdx&&idx<=drag.toIdx)shiftY=-drag.height;
       else if(drag.fromIdx>drag.toIdx&&idx>=drag.toIdx&&idx<drag.fromIdx)shiftY=drag.height;
      }
      const liStyle=drag?{transform:`translateY(${isDragging?drag.dy:shiftY}px)`}:undefined;
      return <li key={a.id} style={liStyle} className={`p-4 border-l-4 ${ok?"border-tile":"border-transparent"} ${notStarted?"bg-mist/40 opacity-70":""} ${isDragging?"relative z-20 bg-white rounded-lg shadow-[0_14px_30px_-8px_rgba(27,36,68,0.28)] ring-2 ring-inset ring-lamp/80":drag?"transition-transform duration-150 ease-out bg-white":""}`}>
       <div className="flex items-start gap-2">
        {visibleAmals.length>1&&<button type="button" title="ড্র্যাগ করে ক্রম বদলান" aria-label={`${a.name} ক্রম বদলান`} onPointerDown={e=>startDrag(e,a.id,idx)} onPointerMove={moveDrag} onPointerUp={e=>endDrag(e,true)} onPointerCancel={e=>endDrag(e,false)} onKeyDown={e=>handleReorderKey(e,idx)} className="mt-1 -ml-1 p-1 rounded text-night/35 hover:text-tile hover:bg-mist cursor-grab active:cursor-grabbing touch-none shrink-0 focus-visible:outline-2 focus-visible:outline-lamp">
         <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="currentColor">
          <circle cx="5.5" cy="3.5" r="1.25"/><circle cx="10.5" cy="3.5" r="1.25"/>
          <circle cx="5.5" cy="8" r="1.25"/><circle cx="10.5" cy="8" r="1.25"/>
          <circle cx="5.5" cy="12.5" r="1.25"/><circle cx="10.5" cy="12.5" r="1.25"/>
         </svg>
        </button>}
        <div className="flex-1 min-w-0">
         <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 flex-1 min-w-0">
           <h3 className="font-semibold text-lg leading-snug break-words">{a.name}</h3>
           {a.showDailyGoal&&<span className="inline-flex items-center rounded-full bg-lamp/15 border border-lamp/35 px-2.5 py-0.5 text-xs font-semibold text-night whitespace-nowrap shrink-0">দৈনিক {bn(a.dailyGoal)} বার</span>}
          </div>
          <Button className="shrink-0 whitespace-nowrap" disabled={locked} variant={ok?"primary":"outline"} onClick={()=>set(a,ok?0:a.dailyGoal)}>{notStarted?"শুরু হয়নি":ok?"আদায় হয়েছে":"আদায় করেছি"}</Button>
         </div>
         <div className="h-1.5 mt-3 rounded bg-mist"><div className="h-full rounded bg-lamp" style={{width:`${Math.min(100,total/a.targetDays*100)}%`}}/></div>
         <div className="flex items-center justify-between gap-2 text-sm mt-1.5">
          <p className="min-w-0 leading-relaxed text-night/80">টার্গেট {bn(a.targetDays)} দিন, হয়েছে {bn(total)} দিন, বাকি {bn(Math.max(0,a.targetDays-total))} দিন{total>=a.targetDays&&<b className="text-tile">, পূর্ণ হয়েছে</b>}{a.startDate&&<span className="text-night/60"> · {fmtStart(a.startDate)}{end?` – ${fmtStart(end)}`:""}</span>}</p>
          <span className="shrink-0 whitespace-nowrap"><Button variant="danger" className="!text-tile" onClick={()=>setForm({...a,startDate:a.startDate??today,showDailyGoal:Boolean(a.showDailyGoal)})}>এডিট</Button>
           <Button variant="danger" onClick={()=>setDeleting(a)}>ডিলিট</Button></span>
         </div>
        </div>
       </div></li>})}</ul>}
     {endedAmals.length>0&&<div className="bg-white rounded-lg overflow-hidden border border-night/10">
      <button type="button" aria-expanded={showEnded} onClick={()=>setShowEnded(v=>!v)} className="w-full px-4 py-2.5 flex items-center justify-between text-sm font-semibold text-night/75 hover:bg-mist/50">
       <span>মেয়াদ শেষ হওয়া আমল ({bn(endedAmals.length)})</span>
       <span aria-hidden="true" className="text-base leading-none">{showEnded?"▴":"▾"}</span>
      </button>
      {showEnded&&<ul className="divide-y divide-night/10 border-t border-night/10">{endedAmals.map(a=>{
       const total=totalFor(a),completed=total>=a.targetDays,end=endOf(a);
       return <li key={a.id} className="p-4 bg-mist/25">
        <div className="flex items-start justify-between gap-3">
         <div className="flex flex-wrap items-center gap-x-2 gap-y-1 flex-1 min-w-0">
          <h3 className="font-semibold text-base leading-snug break-words text-night/85">{a.name}</h3>
          {a.showDailyGoal&&<span className="inline-flex items-center rounded-full bg-lamp/15 border border-lamp/35 px-2 py-0.5 text-xs font-semibold text-night/85 whitespace-nowrap shrink-0">দৈনিক {bn(a.dailyGoal)} বার</span>}
         </div>
         <span className={`shrink-0 whitespace-nowrap text-xs font-semibold px-2 py-0.5 rounded-full ${completed?"bg-tile/15 text-tile":"bg-night/10 text-night/70"}`}>{completed?"পূর্ণ হয়েছে":"মেয়াদ শেষ"}</span>
        </div>
        <div className="h-1.5 mt-2.5 rounded bg-mist"><div className={`h-full rounded ${completed?"bg-tile":"bg-lamp/70"}`} style={{width:`${Math.min(100,total/a.targetDays*100)}%`}}/></div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm mt-1.5">
         <p className="min-w-0 text-night/70">হয়েছে {bn(total)}/{bn(a.targetDays)} দিন{a.startDate&&end&&<span> · {fmtStart(a.startDate)} – {fmtStart(end)}</span>}</p>
         <span className="shrink-0 whitespace-nowrap">
          <Button variant="outline" className="text-xs px-2.5 py-1 !text-tile border-tile/30" onClick={()=>setForm({name:a.name,dailyGoal:a.dailyGoal,targetDays:a.targetDays,startDate:today,showDailyGoal:Boolean(a.showDailyGoal)})}>আবার শুরু</Button>
          <Button variant="danger" className="!text-tile text-xs px-2 py-1" onClick={()=>setForm({...a,startDate:a.startDate??today,showDailyGoal:Boolean(a.showDailyGoal)})}>এডিট</Button>
          <Button variant="danger" className="text-xs px-2 py-1" onClick={()=>setDeleting(a)}>ডিলিট</Button>
         </span>
        </div>
       </li>})}</ul>}
     </div>}
    </div>
   </section>
   <section className="bg-white rounded-lg p-4 lg:max-h-full lg:overflow-y-auto">
    <div className="flex justify-between items-center"><Button onClick={()=>month(-1)} aria-label="আগের মাস">‹</Button>
     <h2 className="font-display font-semibold text-xl text-center leading-snug">{greg(first,{month:"long",year:"numeric"})}<span className="block text-sm font-medium text-tile mt-0.5">{hijri(first,shift,{month:"long"})} – {hijri(addDays(first,days-1),shift,{month:"long",year:"numeric"})}</span></h2>
     <Button onClick={()=>month(1)} aria-label="পরের মাস">›</Button></div>
    <div className="grid grid-cols-7 gap-1 mt-4 text-center">
     {["রবি","সোম","মঙ্গল","বুধ","বৃহঃ","শুক্র","শনি"].map(w=><b key={w} className="text-sm">{w}</b>)}
     {Array.from({length:first.getDay()},(_,i)=><i key={"x"+i}/>)}
     {Array.from({length:days},(_,i)=>{const d=addDays(first,i),dk=key(d),act=db.amals.filter(a=>active(a,dk)),r=act.length?act.filter(a=>done(a,dk)).length/act.length:0,cls=!act.length?"bg-mist text-night/45":r===1?"bg-tile text-white":r>0?"bg-lamp/30":dk<today?"bg-rose/20 text-rose":"bg-mist";
      return <button key={dk} onClick={()=>setDay(d)} aria-pressed={dk===k} className={`aspect-square rounded-md flex flex-col items-center justify-center leading-tight ${cls} ${dk===k?"ring-2 ring-night":""} ${dk===today?"underline":""}`}>
       <b className="text-base sm:text-lg font-semibold leading-none">{hijri(d,shift,{day:"numeric"})}</b><small className="text-xs leading-none mt-0.5 opacity-80">{d.getDate()}</small></button>})}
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
    <h3 id="delete-title" className="font-display font-semibold text-2xl text-night">আমল মুছে ফেলবেন?</h3>
    <p className="text-sm text-night/75 mt-2 leading-relaxed">“<b className="text-night">{deleting.name}</b>” ও এর সব হিসাব স্থায়ীভাবে মুছে যাবে। এটি আর ফিরিয়ে আনা যাবে না।</p>
    <div className="mt-5 flex justify-end gap-2">
     <Button disabled={busy} autoFocus onClick={()=>setDeleting(undefined)}>বাতিল</Button>
     <Button disabled={busy} variant="dangerSolid" onClick={confirmDelete}>হ্যাঁ, ডিলিট করুন</Button>
    </div>
   </div>
  </div>}
  {toast&&<div role="status" aria-live="polite" className="fixed bottom-5 right-5 z-50 bg-night text-white border-l-4 border-lamp rounded-lg shadow-lg px-4 py-3 flex items-center gap-3 max-w-sm">
   <span aria-hidden="true" className="size-5 rounded-full bg-tile text-white inline-flex items-center justify-center text-xs font-bold shrink-0">✓</span>
   <span className="text-sm">{toast}</span>
   <button type="button" aria-label="বন্ধ করুন" onClick={()=>setToast("")} className="text-white/70 ml-1 text-lg leading-none">×</button>
  </div>}
  {pending>0&&<Loader overlay/>}
 </main>
}
