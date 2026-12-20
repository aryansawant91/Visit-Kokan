// Offline only: Firebase and Razorpay are simulated; no credentials are loaded.
const assert = require("node:assert/strict");
require("ts-node").register({transpileOnly:true, compilerOptions:{module:"commonjs",moduleResolution:"node",jsx:"react-jsx",esModuleInterop:true}});
require("tsconfig-paths").register({baseUrl:process.cwd(),paths:{"@/*":["src/*"]}});
const {NextRequest} = require("next/server");
const rows = [];
let reads = 0, payments = 0;
const mock = (key, exports) => {require.cache[require.resolve(key)] = {exports, loaded:true};};
mock("@/lib/firebaseAdmin", {adminDb:{collection:()=>({
  doc:()=>({get:async()=>{reads++;return {exists:true,data:()=>({price:1000})};}}),
  add:async value=>{rows.push(value);return {id:"test-order"};}
})}});
mock("razorpay", class {orders={create:async()=>{payments++;return {id:"test-payment"};}}});
const routes = [
  require("@/app/api/checkout/create-order/route").POST,
  require("@/app/api/checkout/create-offline-order/route").POST
];
const {TREK_TERMS_VERSION,TREK_TERMS_AND_CONDITIONS,TREK_ACKNOWLEDGEMENTS} = require("@/constants/trekConsent");
const valid = {accepted:true,termsVersion:TREK_TERMS_VERSION,
  cancellationPolicy:true,medicalFitness:true,riskWaiver:true,safetyGuidelines:true};
const payload = {orderType:"trek",trekId:"test-trek",userName:"Test Booker",amount:1000,totalAmount:1000,persons:[{name:"Tester"}]};
const call = (route, body) => route(new NextRequest("http://localhost/api/checkout/test",{
  method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)
}));
async function main(){
  let rejected = 0;
  for (const route of routes) {
    const invalid = [undefined,null,[],{}, {...valid,accepted:false},{...valid,accepted:"true"},
      {...valid,termsVersion:"old"},...TREK_ACKNOWLEDGEMENTS.flatMap(({key})=>[
        {...valid,[key]:undefined},{...valid,[key]:false},{...valid,[key]:"true"}
      ])];
    for (const consent of invalid) {
      const before = [rows.length,reads,payments];
      const res = await call(route,{...payload,consent});
      assert.equal(res.status,400);
      assert.deepEqual([rows.length,reads,payments],before,"Rejected consent must have no external side effects");
      rejected++;
    }
    const before = Date.now();
    const res = await call(route,{...payload,consent:{...valid,acceptedAt:"1900-01-01",acceptedBy:"Forged",clauses:[{body:"Forged policy"}],acknowledgementLabels:["Forged"]}});
    assert.equal(res.status,200);
    const saved = rows.at(-1).consent;
    assert.equal(saved.acceptedBy,"Test Booker");
    assert(Date.parse(saved.acceptedAt)>=before && Date.parse(saved.acceptedAt)<=Date.now());
    assert.equal(saved.termsVersion,TREK_TERMS_VERSION);
    assert.deepEqual(saved.clauses,TREK_TERMS_AND_CONDITIONS.map(({num,title,badge,body})=>({num,title,badge,body})));
    assert.deepEqual(saved.acknowledgementLabels,TREK_ACKNOWLEDGEMENTS.map(({label})=>label));
  }
  assert.equal((await call(routes[0],{orderType:"product",amount:1000,items:[]})).status,200);
  const React = require("react");
  const {renderToStaticMarkup} = require("react-dom/server");
  const Terms = require("@/components/booking/TrekTerms").default;
  const Review = require("@/components/booking/TrekBookingReview").default;
  const html = renderToStaticMarkup(React.createElement(Review,{trekName:"Test trek",people:1,pickup:"Base",subtotal:1000,discount:0,total:1000,dueNow:0,errors:[],loading:false,onClose:()=>{},onConfirm:()=>{}}));
  assert.equal((html.match(/type="checkbox"/g)||[]).length,5);
  assert(!html.includes('checked=""'),"No preselected consent");
  assert.match(html,/disabled=""/);
  for(const clause of TREK_TERMS_AND_CONDITIONS) assert(html.includes(clause.title.replace(/&/g, "&amp;")));
  const copy = renderToStaticMarkup(React.createElement(Terms,{clauses:rows[0].consent.clauses,version:TREK_TERMS_VERSION,acceptedAt:rows[0].consent.acceptedAt}));
  const download = decodeURIComponent(copy.match(/href="data:text\/plain;charset=utf-8,([^"]+)"/)[1]);
  assert(download.includes("\n"));
  assert(download.includes(TREK_TERMS_AND_CONDITIONS[0].body));
  assert(download.includes(TREK_TERMS_VERSION));
  console.log("Passed "+rejected+" consent rejections, both checkout success paths, server-owned records, product compatibility, review defaults and downloadable terms.");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
