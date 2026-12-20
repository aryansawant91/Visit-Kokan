// Run with node scripts/test-phase-one.cjs. No live credentials or writes.
const assert=require("node:assert/strict")
require("ts-node").register({transpileOnly:true,compilerOptions:{module:"commonjs",moduleResolution:"node"}})
require("tsconfig-paths").register({baseUrl:process.cwd(),paths:{"@/*":["src/*"]}})
const {NextRequest}=require("next/server")
const {nearbyDistances}=require("@/lib/nearby")
const {summarize,searchTerm}=require("@/lib/searchInsights")
const {nextTurn}=require("@/lib/ai/trekConversation")
const records=new Map()
const get=async ref=>({data:()=>records.get(ref.id)})
const adminDb={
  collection:name=>({doc:key=>{const id=name+"/"+key;return {id,get:()=>get({id}),set:value=>records.set(id,value)}}}),
  runTransaction:fn=>fn({get,set:(ref,value)=>ref.set(value)})
}
const mock=(path,exports)=>{require.cache[require.resolve(path)]={exports,loaded:true}}
mock("@/lib/firebaseAdmin",{adminDb,adminAuth:{verifyIdToken:async uid=>({uid})}})
mock("@/lib/apiAuth",{isAuthorizedAdmin:()=>false})
const saved=require("@/app/api/wishlist/route")
const search=require("@/app/api/analytics/search/route")
const stats=require("@/app/api/admin/analytics/search/route")
function req(uid,body){
  const headers={"content-type":"application/json"}
  if(uid)headers.authorization="Bearer "+uid
  return new NextRequest("http://localhost/api/test?userId=other",{headers,method:body?"POST":"GET",body:JSON.stringify(body)})
}
async function main(){
  const item={kind:"destinations",name:"Alibaug Beach",slug:"alibaug-beach",region:"Raigad",image:""}
  assert.equal((await saved.GET(req())).status,401)
  assert.equal((await saved.POST(req("a",{item:{...item,slug:"../bad"},save:true}))).status,400)
  for(let i=0;i<2;i++)assert.deepEqual(await (await saved.POST(req("a",{item,save:true}))).json(),[item])
  assert.deepEqual(await (await saved.GET(req("other"))).json(),[])
  assert.deepEqual(await (await saved.GET(req("a"))).json(),[item])
  assert.deepEqual(await (await saved.POST(req("a",{item,save:false}))).json(),[])
  const stay={...item,kind:"listings",name:"Sample homestay",slug:"sample-homestay"}
  assert.deepEqual(await (await saved.POST(req("a",{item:stay,save:true}))).json(),[stay])
  assert.deepEqual(await (await saved.GET(req("a"))).json(),[stay])
  assert.equal((await stats.GET(req())).status,403)
  assert.equal((await search.POST(req(null,{term:"someone@example.org",empty:true}))).status,400)
  assert.equal((await search.POST(req(null,{term:"  DAPOLI ",empty:false}))).status,204)
  assert([...records.values()].some(v=>v.term==="dapoli"))
  assert.equal(searchTerm("1234567890"),"")
  assert.equal(searchTerm("मालवण"),"मालवण")
  const report=summarize([{term:"beach",count:2,empty:0},{term:"BEACH",count:1,empty:1}],false)
  assert.deepEqual(report.top,[["beach",3]])
  assert.deepEqual(report.misses,[["beach",1]])
  const places=nearbyDistances(18.6414,72.8722)
  assert.equal(places.get(item.slug),0)
  assert(places.get("malvan")>200)
  const treks=["Dhak","Chanderi","Prachitgad","Kalsubai"].map((name,i)=>({name,slug:name.toLowerCase()+"-trek",difficulty:i===3?"moderate":"challenging"}))
  const ask=(text,last)=>nextTurn(text,"/",[],last?.conversation||{seen:[]},treks)
  const list=ask("Suggest two difficult treks in Maharashtra")
  assert.equal(new Set(list.conversation.options).size,2)
  assert(!list.message.includes("Kalsubai"))
  const second=ask("Second trek",list)
  assert.equal(second.card.slug,list.conversation.options[1])
  assert.equal(ask("Plan this trek",second).conversation.trek,second.card.slug)
  assert.equal(ask("A little easier",second).card.name,"Kalsubai")
  assert(ask("beaches near me").message.includes("/destinations"))
  assert(ask("my saved places").message.includes("/saved"))
  console.log("Passed saved-item ownership, validation, search privacy and totals, proximity, trek choices and follow-ups")
}
main().catch(e=>{console.error(e);process.exitCode=1})
