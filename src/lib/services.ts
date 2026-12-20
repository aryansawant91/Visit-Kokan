import {z} from "zod";
export const categories=["Stay","Local guide","Taxi","Boat & safari","Adventure sports","Restaurant","Farm products","Trek","Tour package","Festival"] as const;
export const revenueTypes=["Featured listing","Destination sponsorship","Booking commission","Hotel affiliate","Vendor subscription","Festival promotion","Custom tour"] as const;
export const serviceInput=z.object({
  title:z.string().trim().min(3).max(100), region:z.string().trim().min(2).max(60),
  category:z.enum(categories), detail:z.string().trim().min(8).max(500),
  phone:z.string().regex(/^[6-9]\d{9}$/),
  website:z.string().max(400).refine(s=>{
    if(!s)return true;
    try{const url=new URL(s);return url.protocol==="https:" && !url.username && !url.password && !!url.hostname}
    catch{return false}
  }).default(""),
  until:z.string().date().or(z.literal("")).default("")
});
export type Offer=z.infer<typeof serviceInput>&{id:string;status:string;featured:boolean};
export const receipt=z.object({type:z.enum(revenueTypes),amount:z.number().positive().max(10000000).multipleOf(.01),date:z.string().date(),reference:z.string().trim().min(1).max(80)});
export type Receipt=z.infer<typeof receipt>&{partner:string};
export const partnerAction=z.discriminatedUnion("action",[
  z.object({action:z.literal("submit"),offer:serviceInput}),
  z.object({action:z.literal("review"),id:z.string().regex(/^[a-zA-Z0-9]+$/),status:z.enum(["approved","declined"]),featured:z.boolean()}),
  z.object({action:z.literal("receipt"),id:z.string().regex(/^[a-zA-Z0-9]+$/),payment:receipt}),
  z.object({action:z.literal("withdraw"),id:z.string().regex(/^[a-zA-Z0-9]+$/)})
]);
export function visibleOffer(data:Offer,today:string){
  return data.status==="approved" && (!data.until || data.until>=today);
}
