// Offline checks for map links, itinerary matching and budget calculations.
const assert=require("node:assert/strict")
require("ts-node").register({transpileOnly:true,compilerOptions:{module:"commonjs",moduleResolution:"node"}})
require("tsconfig-paths").register({baseUrl:process.cwd(),paths:{"@/*":["src/*"]}})
const {localPlaces,googleTrip,matchStops,placePath}=require("@/lib/tripPlaces")
const {estimate,emptyBudget}=require("@/lib/tripBudget")
const {KONKAN_MAP_SPOTS}=require("@/data/konkanMapLocations")
assert.equal(new Set(localPlaces.map(p=>p.id)).size,localPlaces.length)
for(const p of localPlaces){
  assert.ok(Number.isFinite(p.lat)&&Number.isFinite(p.lng))
  assert.ok(/^[a-z0-9-]+$/.test(p.id))
}
for(const p of KONKAN_MAP_SPOTS.filter(s=>s.type==="destination")){
  assert(localPlaces.some(place=>place.id===p.slug))
}
const sequence=["Alibag Beach","Local cafe","Kashid Beach","Tarkarli Beach"]
const resolved=matchStops(sequence.map(place=>({place})),localPlaces)
assert.equal(placePath(resolved),"/map?places=alibaug-beach,kashid,tarkarli")
assert.equal(matchStops([{place:"private hotel"}],localPlaces).length,0)
const route=new URL(googleTrip(resolved))
assert.equal(route.searchParams.get("origin"),resolved[0].lat+","+resolved[0].lng)
assert.equal(route.searchParams.get("waypoints"),resolved[1].lat+","+resolved[1].lng)
assert.equal(route.searchParams.get("destination"),resolved[2].lat+","+resolved[2].lng)
assert.ok(googleTrip(resolved.slice(0,1)).includes("/search/"))
assert.equal(placePath([{id:"hill-trek~1"}]),"/map?places=hill-trek~1")
assert.deepEqual(estimate({...emptyBudget,people:"3",stay:"800",travel:"400",food:"200",activities:"100"}),{total:1500,each:500,people:3})
assert.equal(estimate({...emptyBudget,people:"3",stay:"100"}).each,33.33)
assert.equal(estimate({...emptyBudget,people:"0"}),null)
assert.equal(estimate({...emptyBudget,travel:"-100"}),null)
console.log("Passed stop matching, day map links, Google Maps order, base villages and budget validation")
