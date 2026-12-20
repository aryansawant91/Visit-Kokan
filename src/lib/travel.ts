import {z} from "zod";
import {planSchema} from "./ai/tripPlanner";
import {estimate} from "./tripBudget";

const short = z.string().trim().min(1).max(250);
export const tripID = z.string().uuid();
export const tripSchema = z.object({
  id:tripID, title:short, region:z.string().max(150).optional(),
  date:z.string().date().or(z.literal("")).default(""),
  note:z.string().max(1500).default(""), spent:z.string().regex(/^(?:\d{1,8}(?:\.\d\d?)?)?$/).default(""),
  packed:z.array(short).max(60).default([]), list:z.array(short).max(60).default([]),
  kind:z.enum(["trip","trek","destination"]), slug:z.string().regex(/^[a-z0-9-]+$/).max(180).optional(),
  plan:planSchema.optional(),
  budget:z.object({people:short,travel:z.string(),stay:z.string(),food:z.string(),activities:z.string()}).refine(b=>!!estimate(b)).optional()
}).refine(t=>t.kind==="trip"?!!t.plan:!!t.slug && !!t.date && t.date<=indiaDate());
export type Trip = z.infer<typeof tripSchema>;
export const indiaDate = (now=Date.now()) => new Date(now).toLocaleDateString("sv-SE",{timeZone:"Asia/Kolkata"});
export function tripGroup(t:Trip,today=indiaDate()){
  if(t.kind!=="trip") return "Passport";
  if(!t.date)return "Not scheduled";
  const end=Date.parse(t.date)+((t.plan?.days.length || 1)-1)*86400000;
  return end<Date.parse(today)?"Past trips":"Upcoming & current";
}
export function tripText(t:Trip){
  const transport=t.plan?.transportSummary;
  return [t.title,t.date,t.plan?.subtitle,transport && [transport.name||transport.type,transport.from,transport.departs,"→",transport.to,transport.arrives].filter(Boolean).join(" "),
    ...t.plan?.days.flatMap(d=>["Day "+d.day+" · "+d.title,...d.stops.map(s=>[s.time,s.place,s.cost,s.description].filter(Boolean).join(" · "))])||[],
    ...t.plan?.tips||[], ...t.list.map(item=>(t.packed.includes(item)?"✓ ":"□ ")+item)].filter(Boolean).join("\n");
}
