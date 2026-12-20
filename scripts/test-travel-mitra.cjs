// Exercise the chatbot API with a simulated Groq response. No network use.
const assert=require("node:assert/strict");
require("ts-node").register({transpileOnly:true,compilerOptions:{module:"commonjs",moduleResolution:"node",esModuleInterop:true}});
require("tsconfig-paths").register({baseUrl:process.cwd(),paths:{"@/*":["src/*"]}});
const {NextRequest,NextResponse}=require("next/server");
const mock=(key,exports)=>{const path=require.resolve(key);require.cache[path]={exports,loaded:true}};
const requests=[];
const guide={title:"Raigad",days:[{day:1,title:"Alibaug",stops:[{place:"Alibaug Beach",time:"Morning",type:"sightseeing"}]}]};
mock("groq-sdk",class {chat={completions:{create:async input=>{
  requests.push(input);
  return {choices:[{message:{content:input.response_format?JSON.stringify({summary:"Updated",data:guide}):"See [Services](/services)"}}]};
}}}});
const collection=()=>({add:async()=>{},where:()=>({limit:()=>({get:async()=>({docs:[
  {data:()=>({status:"approved",title:"Raigad local guide",category:"Local guide",region:"Raigad",detail:"Alibaug",phone:"private"})},
  {data:()=>({status:"declined",title:"Never disclose",region:"Raigad"})}
]})})})});
mock("@/lib/firebaseAdmin",{adminDb:{collection}});
mock("@/lib/ai/mitraAccess",{access:async()=>"",reply:(message,status=200)=>NextResponse.json({message},{status})});
mock("@/lib/ai/mitraKnowledge",{knowledge:async()=>({facts:"",links:new Set()}),trekCatalog:async()=>[]});
global.fetch=async()=>Response.json({current:{weather_code:95},daily:{time:["2026-12-19"],weather_code:[95]}});
process.env.GROQ_API_KEY="local-test-only";
const {POST}=require("@/app/api/ai/trip-planner/route");
async function ask(content,extra={}){
  const res=await POST(new NextRequest("http://localhost/api/ai/trip-planner",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({messages:[{role:"user",content}],...extra})}));
  return res.json();
}
async function main(){
  assert.match((await ask("show my trips")).message,/my-trips/);
  assert.equal(requests.length,0);
  assert.match((await ask("Find a guide near Alibaug",{near:"alibaug-beach",language:"Hindi",favourites:["Kashid"],interest:"Culture"})).message,/\/services/);
  const first=JSON.stringify(requests[0]);
  for(const word of ["Hindi","Kashid","Culture","Thunderstorms","Raigad local guide"])assert(first.includes(word),word);
  assert(!first.includes("Never disclose")&&!first.includes("private"));
  const result=await ask("Replace the afternoon trek with a beach",{revision:[["Alibaug Beach","Raigad Fort"]]});
  assert.equal(result.itinerary.title,"Raigad");
  assert.match(JSON.stringify(requests[1]),/Raigad Fort/);
  const {tripCalendar}=require("@/lib/tripCalendar");
  const calendar=tripCalendar({date:"2027-01-31",title:"Weekend\r\nBEGIN:bad",plan:guide,id:"test"});
  assert(calendar.includes("DTEND;VALUE=DATE:20270201")&&calendar.includes("TRIGGER:-P1D")&&!calendar.includes("\nBEGIN:bad"));
  console.log("Passed Mitra preferences, weather, partner filtering, revision context and calendar");
}
main().catch(e=>{console.error(e);process.exitCode=1});
