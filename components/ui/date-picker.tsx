"use client";
import {useEffect,useRef,useState} from "react";

const toKey=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parse=(s:string)=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d,12)};
const bn=(n:number)=>n.toLocaleString("bn-BD",{useGrouping:false});

export function DatePicker({value,onChange,today:todayProp}:{value:string;onChange:(v:string)=>void;today?:string}){
 const today=todayProp??toKey(new Date());
 const [open,setOpen]=useState(false);
 const [view,setView]=useState(()=>value?parse(value):parse(today));
 const ref=useRef<HTMLDivElement>(null);

 useEffect(()=>{
  if(!open)return;
  if(value)setView(parse(value));
  const onDown=(e:MouseEvent)=>{if(ref.current&&!ref.current.contains(e.target as Node))setOpen(false)};
  const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape")setOpen(false)};
  document.addEventListener("mousedown",onDown);
  window.addEventListener("keydown",onKey);
  return ()=>{document.removeEventListener("mousedown",onDown);window.removeEventListener("keydown",onKey)};
 },[open,value]);

 const first=new Date(view.getFullYear(),view.getMonth(),1,12);
 const days=new Date(view.getFullYear(),view.getMonth()+1,0).getDate();
 const shift=(n:number)=>setView(new Date(view.getFullYear(),view.getMonth()+n,1,12));
 const label=value?parse(value).toLocaleDateString("bn-BD",{day:"numeric",month:"long",year:"numeric"}):"তারিখ বাছাই করুন";
 const monthLabel=first.toLocaleDateString("bn-BD",{month:"long",year:"numeric"});

 return <div ref={ref} className="relative mt-1">
  <button type="button" aria-expanded={open} aria-haspopup="dialog" onClick={()=>setOpen(v=>!v)} className="w-full rounded-md border border-night/20 bg-white px-2.5 py-1.5 text-base flex items-center justify-between gap-2 text-left text-night focus-visible:outline-2 focus-visible:outline-lamp">
   <span>{label}</span>
   <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 text-night/60 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
   </svg>
  </button>
  {open&&<div role="dialog" aria-label="তারিখ বাছাই করুন" className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 z-50 w-72 rounded-xl bg-white border border-night/15 shadow-[0_14px_34px_-6px_rgba(27,36,68,0.28)] p-3">
   <div className="flex items-center justify-between mb-2">
    <button type="button" onClick={()=>shift(-1)} aria-label="আগের মাস" className="size-8 rounded-md border border-night/15 bg-white text-night font-semibold flex items-center justify-center">‹</button>
    <b className="font-display text-base text-night">{monthLabel}</b>
    <button type="button" onClick={()=>shift(1)} aria-label="পরের মাস" className="size-8 rounded-md border border-night/15 bg-white text-night font-semibold flex items-center justify-center">›</button>
   </div>
   <div className="grid grid-cols-7 gap-1 text-center text-xs">
    {["রবি","সোম","মঙ্গল","বুধ","বৃহঃ","শুক্র","শনি"].map(w=><b key={w} className="text-night/60 py-1 font-semibold">{w}</b>)}
    {Array.from({length:first.getDay()},(_,i)=><i key={"e"+i}/>)}
    {Array.from({length:days},(_,i)=>{
     const d=new Date(first.getFullYear(),first.getMonth(),i+1,12),dk=toKey(d),sel=dk===value,isToday=dk===today;
     return <button key={dk} type="button" onClick={()=>{onChange(dk);setOpen(false)}} aria-pressed={sel} className={`aspect-square rounded-md text-sm flex items-center justify-center ${sel?"bg-tile text-white font-semibold":isToday?"bg-mist text-night ring-1 ring-lamp font-semibold":"text-night"}`}>{bn(i+1)}</button>;
    })}
   </div>
   <div className="flex items-center justify-between border-t border-night/10 mt-2.5 pt-2 text-xs">
    <button type="button" onClick={()=>{onChange(today);setOpen(false)}} className="font-semibold text-tile px-1.5 py-1">আজকের তারিখ</button>
    <button type="button" onClick={()=>setOpen(false)} className="text-night/70 px-1.5 py-1">বন্ধ করুন</button>
   </div>
  </div>}
 </div>;
}
