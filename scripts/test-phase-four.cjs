// Run with node scripts/test-phase-four.cjs. All Firestore and authentication calls are simulated.
const assert=require("node:assert/strict");
require("ts-node").register({transpileOnly:true,compilerOptions:{module:"commonjs",moduleResolution:"node"}});
require("tsconfig-paths").register({baseUrl:process.cwd(),paths:{"@/*":["src/*"]}});
const {NextRequest}=require("next/server");
const {tripSchema,tripGroup,tripText,indiaDate}=require("@/lib/travel");
const {visibleOffer,serviceInput}=require("@/lib/services");
const {randomUUID}=require("node:crypto");
const rows=new Map([["users/admin",{role:"admin"}],["users/host",{role:"vendor",vendorStatus:"approved"}],["users/pending",{role:"vendor",vendorStatus:"pending"}]]);
const doc=(key)=>({key,get:async()=>({data:()=>rows.get(key)}),collection:name=>collection(key+"/"+name),
  set:async obj=>rows.set(key,obj),delete:async()=>rows.delete(key),
  create:async obj=>{if(rows.has(key))throw Error("duplicate");rows.set(key,obj)}});
function collection(path,filter=()=>true){
  return {doc:id=>doc(path+"/"+id),add:async obj=>rows.set(path+"/"+(rows.size+1),obj),
    where:(k,op,v)=>collection(path,x=>filter(x)&&x[k]===v),orderBy:()=>collection(path,filter),
    get:async()=>({docs:[...rows].filter(([k,v])=>k.startsWith(path+"/")&&filter(v)).map(([k,v])=>({id:k.split("/").pop(),data:()=>v}))})};
}
const adminDb={collection,runTransaction:fn=>fn({get:ref=>ref.get(),update:(ref,data)=>rows.set(ref.key,{...rows.get(ref.key),...data})})};
const path=require.resolve("@/lib/firebaseAdmin");
require.cache[path]={exports:{adminDb,adminAuth:{verifyIdToken:async uid=>({uid})}},loaded:true};
const services=require("@/app/api/services/route");
const trips=require("@/app/api/my-trips/route");
const call=(api,user,data,query="",method=data?"POST":"GET")=>api[method](new NextRequest("http://localhost/api/test"+query,{
  method,headers:user?{authorization:"Bearer "+user}:{},body:data?JSON.stringify(data):undefined
}));
async function main(){
  const entry={id:randomUUID(),kind:"trip",date:"2027-01-01",title:"Coastal weekend",plan:{title:"Coastal weekend",days:[1,2].map(day=>({day,title:"Raigad",stops:[{type:"food",time:"Noon",place:"Alibaug"}]}))}};
  const item=tripSchema.parse(entry);
  assert.equal(tripGroup(item,"2027-01-02"),"Upcoming & current");
  assert.equal(tripGroup(item,"2027-01-03"),"Past trips");
  assert.match(tripText(item),/Day 2/);
  assert.equal(indiaDate(Date.parse("2026-12-31T18:30Z")),"2027-01-01");
  assert.equal((await call(trips,null,item)).status,401);
  assert.equal((await call(trips,"a",{...item,spent:"-1"})).status,400);
  assert.equal((await call(trips,"a",item)).status,200);
  assert.deepEqual(await (await call(trips,"b")).json(),[]);
  await call(trips,"b",item,"","DELETE");
  assert.equal((await (await call(trips,"a")).json()).length,1);
  await call(trips,"a",item,"","DELETE");
  assert.deepEqual(await (await call(trips,"a")).json(),[]);
  const offer={title:"Test Guide",region:"Raigad",category:"Local guide",detail:"Alibaug walking tour",phone:"9000000000",status:"approved",featured:true};
  assert(!serviceInput.safeParse({...offer,website:"javascript:test"}).success);
  assert(!visibleOffer({...offer,until:"2026-12-31"},"2027-01-01"));
  for(const u of [null,"a","pending"])assert([401,403].includes((await call(services,u,{action:"submit",offer})).status));
  const read=async(user,scope="")=>(await call(services,user,undefined,scope)).json();
  await call(services,"host",{action:"submit",offer});
  assert.equal((await read()).items.length,0);
  const id=(await read("host","?scope=vendor")).items[0].id;
  const review={action:"review",id,status:"approved",featured:true};
  assert.equal((await call(services,"host",review)).status,403);
  assert.equal((await call(services,"admin",review)).status,200);
  const [published]=(await read()).items;
  assert(published.featured && !published.owner);
  const charge={action:"receipt",id,payment:{type:"Booking commission",amount:120.50,date:indiaDate(),reference:"TEST-1"}};
  assert.equal((await call(services,"host",charge)).status,403);
  assert.equal((await call(services,"admin",charge)).status,200);
  await call(services,"admin",charge);
  assert.equal((await read("admin","?scope=admin")).payments.length,1);
  assert.equal((await call(services,"host",undefined,"?scope=admin")).status,403);
  await call(services,"host",{action:"withdraw",id});
  assert.equal((await read()).items.length,0);
  console.log("Passed trip dates, ownership, validation, partner permissions, moderation, public fields, receipts and withdrawal");
}
main().catch(e=>{console.error(e);process.exitCode=1});
