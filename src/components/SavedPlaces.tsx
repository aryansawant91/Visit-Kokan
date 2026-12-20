"use client";
import {createContext,useContext,useState,useEffect,useRef,ReactNode} from "react";
import Link from "next/link";
import {Heart,ChevronRight} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {kinds,same,Saved,updateSaved,validItem} from "@/lib/saved";
import Offline from "@/components/travel/Offline";

const key="vk_saved_v1";
function guestItems(){
  const items:Saved[]=JSON.parse(localStorage.getItem(key)||"[]").filter(validItem);
  // Keep existing favourites from the three older detail pages.
  for(const k of Object.keys(localStorage)){
    const prefix=["visitkokan_fav_trek_","visitkokan_fav_","visitkokan_wishlist_"].find(p=>k.startsWith(p));
    if(!prefix || localStorage.getItem(k)!=="true") continue;
    const slug=k.slice(prefix.length);
    const kind=prefix.includes("trek")?"treks":prefix.includes("wishlist")?"products":"destinations";
    const item:Saved={kind,slug,name:slug.replaceAll("-"," "),region:"",image:""};
    if(validItem(item) && !items.some(i=>same(i,item))) items.push(item);
  }
  return items;
}
type Store={items:Saved[];ready:boolean;busy:boolean;toggle:(item:Saved)=>void;error:string;retry:()=>void};
const Context=createContext<Store|null>(null);
export function useSaved(){return useContext(Context)!}
export function SavedProvider({children}:{children:ReactNode}){
  const {user,loading}=useAuth();
  const owner=user?.uid || "guest";
  const [state,setState]=useState<{owner:string;items:Saved[]}|null>(null);
  const [error,setError]=useState("");
  const [revision,reload]=useState(0);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const generation=useRef(0);
  const ready=!loading && state?.owner===owner;
  const items=ready?state.items:[];
  async function cloud(change?:{item:Saved;save:boolean}){
    const res=await fetch("/api/wishlist",{method:change?"POST":"GET",cache:"no-store",
      headers:{Authorization:"Bearer "+await user!.getIdToken(),"Content-Type":"application/json"},
      body:change?JSON.stringify(change):undefined});
    if(!res.ok) throw Error(String(res.status));
    return (await res.json()).filter(validItem);
  }
  useEffect(()=>{
    const id=++generation.current;
    setState(null);setError("");setNotice("");setBusy(false);
    if(loading) return;
    async function read(){
      try {
        const items=user?await cloud():guestItems();
        if(id===generation.current) setState({owner,items});
      }catch{if(id===generation.current)setError("Couldn’t load your saved places.")}
    }
    read();
    function sync(e:StorageEvent){if(!user && e.key===key) read()}
    window.addEventListener("storage",sync);
    return ()=>{generation.current++;window.removeEventListener("storage",sync)};
  },[owner,loading,revision]);
  useEffect(()=>{
    if(!notice)return;
    const timer=setTimeout(()=>setNotice(""),3500);
    return ()=>clearTimeout(timer);
  },[notice]);
  async function toggle(item:Saved){
    if(!ready || busy)return;
    const id=generation.current;
    const save=!items.some(i=>same(i,item));
    setBusy(true);setNotice("");
    try{
      if(!validItem(item))throw Error();
      const next=user?await cloud({item,save}):updateSaved(guestItems(),item,save);
      if(!user){
        localStorage.setItem(key,JSON.stringify(next));
        const prefix={treks:"visitkokan_fav_trek_",destinations:"visitkokan_fav_",products:"visitkokan_wishlist_",listings:""}[item.kind];
        if(prefix)localStorage.removeItem(prefix+item.slug);
      }
      if(id===generation.current){
        setState({owner,items:next});
        setNotice(save?"Saved":"Removed");
      }
    }catch(e){if(id===generation.current)setNotice(e instanceof Error && e.message==="409"?"Saved list full. Remove a place first.":"Couldn’t update saved places. Try again.")}
    finally{if(id===generation.current)setBusy(false)}
  }
  const retry=()=>reload(n=>n+1);
  return <Context.Provider value={{items,ready,busy,toggle,error,retry}}>
    {children}
    {notice && <div role="status" className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[9999] bg-[#153f30] shadow-lg text-white text-sm rounded-2xl px-4 py-3 flex items-center gap-3">
      {notice}{notice==="Saved" && <Link href="/saved" className="underline font-semibold whitespace-nowrap" onClick={()=>setNotice("")}>View saved</Link>}
    </div>}
  </Context.Provider>
}
export function useSaveButton(item:Saved){
  const {ready,busy,items,toggle,error,retry}=useSaved();
  const saved=items.some(i=>same(i,item));
  return {saved,button:{"aria-pressed":saved,"aria-label":error?"Retry loading saved places":(saved?"Remove ":"Save ")+item.name,
    disabled:busy || (!ready && !error),onClick:()=>error?retry():toggle(item)}};
}
export function SaveHeart({item}:{item:Saved}){
  const {button,saved}=useSaveButton(item);
  return <button type="button" {...button} className="shrink-0 w-11 h-11 rounded-full bg-white/95 text-[#24533f] grid place-items-center shadow-sm hover:bg-white">
    <Heart size={19} className={saved?"fill-rose-500 text-rose-500":""}/></button>
}
export function SavedLink({onClick}:{onClick?:()=>void}){
  return <Link href="/saved" onClick={onClick} className="flex items-center gap-2 px-4 py-3 text-sm text-kokan-earth hover:bg-kokan-cream"><Heart size={16}/> Saved places</Link>
}
export function SavedList(){
  const {items,ready,error,retry}=useSaved();
  const {user}=useAuth();
  return <section className="mx-auto max-w-4xl px-4 py-7 pb-24">
    <h1 className="font-display text-2xl font-bold text-kokan-earth">Saved places</h1>
    <Link href="/my-trips" className="inline-block py-2 font-semibold text-kokan-green">My trips &amp; offline guides →</Link>
    {error?<p role="alert">{error} <button className="underline py-3" onClick={retry}>Try again</button></p>:!ready?<p role="status">Loading…</p>:<>
    <p className="mt-1 mb-5 text-sm text-stone-600">{user?"Saved to your account":"Saved on this browser"} · {items.length} {items.length===1?"item":"items"}</p>
    {items.length>0 && <details className="mb-4 text-sm text-kokan-green">
      <summary className="cursor-pointer font-semibold py-2">Keep a list offline</summary>
      <Offline title="Saved places" body={items.map(item=>[item.name,item.region,kinds[item.kind]].filter(Boolean).join(" · ")).join("\n")}/>
    </details>}
    {!items.length?<div className="bg-white rounded-2xl p-8 text-center">
      <Heart className="mx-auto text-kokan-green mb-3"/><h2 className="font-bold">Keep your favourites together</h2>
      <p className="text-sm my-3">Tap the star on a destination or trek, or the heart on a stay or product.</p>
      <Link className="inline-block bg-kokan-green text-white rounded-full px-5 py-3 font-semibold text-sm" href="/destinations">Explore destinations</Link>
    </div>:<ul className="grid sm:grid-cols-2 gap-3">{items.map(item=><li key={item.kind+":"+item.slug} className="flex items-center gap-2 bg-white rounded-2xl p-2 shadow-sm">
      <Link href={"/"+item.kind+"/"+item.slug} className="flex items-center flex-1 min-w-0 gap-3">
        {item.image && <img alt="" loading="lazy" referrerPolicy="no-referrer" src={item.image} className="w-16 h-16 object-cover rounded-xl" onError={e=>e.currentTarget.hidden=true}/>}
        <span className="min-w-0"><span className="text-xs text-kokan-green">{kinds[item.kind]} {item.region && " · "+item.region}</span>
        <strong className="block text-sm text-kokan-earth break-words">{item.name}</strong></span><ChevronRight className="ml-auto shrink-0" size={14}/>
      </Link><SaveHeart item={item}/></li>)}</ul>}
    </>}
  </section>
}
