// Run with node scripts/test-phase-three.cjs. No network or real database writes.
const assert = require("node:assert/strict");
require("ts-node").register({transpileOnly:true, compilerOptions:{module:"commonjs",moduleResolution:"node"}});
require("tsconfig-paths").register({baseUrl:process.cwd(),paths:{"@/*":["src/*"]}});
const {NextRequest} = require("next/server");
const {forecastDays,weatherNotice} = require("@/lib/travelForecast");
const {eventListing,validEvent,districtFor} = require("@/lib/localEvents");

const days = forecastDays({
  time:["2027-01-01","2027-01-02","2027-01-03"],
  weather_code:[0,95,65], precipitation_probability_max:[null,85,98],
});
assert.equal(days[0].rain,null);
assert.match(weatherNotice(0,days),/2 Jan.*Thunderstorms.*3 Jan.*Heavy rain/);
assert.match(weatherNotice(48,[]),/Fog/);
assert.equal(weatherNotice(0,forecastDays({})),null);
assert.equal(districtFor("Raigad, MH"),"raigad");
assert.equal(districtFor("Pune"),undefined);
assert(!validEvent("raigad","2027-02-29"));
assert(!validEvent("constructor","2027-01-01"));
const festival = {category:"festivals",title:"Festival",slug:"test",eventDistrict:"raigad",eventDate:"2027-01-01",approved:true};
const events = eventListing([festival,{...festival,approved:false},{...festival,eventDistrict:"ratnagiri"},
  {...festival,eventDate:"2026-12-31"},{...festival,slug:"../test"},{...festival,slug:"later",eventDate:"2027-01-04"}],
  "raigad",new Date("2026-12-31T18:31:00Z"));
assert.deepEqual(events.map(e=>e.slug),["test","later"]);

const rows = {reviews:[],blogs:[]};
function collection(name) {
  const query = {
    add:async data=>{rows[name].push(data);return {id:"1"}},
    where:()=>query,
    get:async()=>({docs:rows[name].map(data=>({id:"1",data:()=>data}))}),
  };
  return query;
}
function mock(path,exports){require.cache[require.resolve(path)]={exports,loaded:true}}
mock("@/lib/firebaseAdmin",{adminDb:{collection},adminAuth:{verifyIdToken:async()=>({uid:"real"})}});
mock("@/lib/apiAuth",{isAuthorizedAdmin:()=>false});
const reviews = require("@/app/api/reviews/route");
const blogs = require("@/app/api/blogs/route");
const post = (data,headers={})=>new NextRequest("http://localhost/api/test",{method:"POST",body:JSON.stringify(data),headers});
async function main(){
  const review = {targetId:"test",targetType:"trek",rating:5,userId:"fake",comment:"Trip notes",tip:"  Bring a hat  "};
  assert.equal((await reviews.POST(post({...review,tip:"x".repeat(241)}))).status,400);
  assert.equal((await reviews.POST(post(review,{authorization:"Bearer test"}))).status,200);
  assert.equal(rows.reviews[0].userId,"real");
  assert.equal(rows.reviews[0].verifiedBooking,false);
  assert.equal(rows.reviews[0].tip,"Bring a hat");
  const list = async type=>(await (await reviews.GET(new NextRequest("http://localhost/api/reviews?targetId=test&targetType="+type))).json()).reviews;
  assert.equal((await list("trek")).length,1);
  assert.equal((await list("destination")).length,0);
  assert.equal((await blogs.POST(post({...festival,eventDate:"2099-01-01"}))).status,201);
  const get = async()=>(await blogs.GET(new NextRequest("http://localhost/api/blogs?events=raigad"))).json();
  assert.deepEqual(await get(),[]);
  rows.blogs[0].approved=true;
  assert.equal((await get()).length,1);
  console.log("Phase 3 passed: forecasts, district events, approval, IST expiry, review ownership and tips");
}
main().catch(error=>{console.error(error);process.exitCode=1});
