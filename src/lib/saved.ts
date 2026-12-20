export const kinds = { destinations:"Destination", treks:"Trek", listings:"Stay", products:"Product" };
export type Saved = {kind:keyof typeof kinds; slug:string; name:string; region:string; image:string};
export const same = (a:Saved,b:Saved)=>a.kind===b.kind && a.slug===b.slug;
export function validItem(x:unknown): x is Saved {
  const item=x as Saved;
  return !!item && Object.hasOwn(kinds,item.kind) && typeof item.slug==="string" &&
    /^[\p{L}\p{M}\d_-]{1,150}$/u.test(item.slug) && typeof item.name==="string" &&
    !!item.name.trim() && item.name.length<=250 && typeof item.region==="string" && item.region.length<=150 &&
    typeof item.image==="string" && item.image.length<=1800 && (!item.image || /^(?:https:\/\/|\/(?!\/))/.test(item.image));
}
export function updateSaved(items:Saved[],item:Saved,save:boolean){
  const rest=items.filter(i=>!same(i,item));
  return save?[item,...rest]:rest;
}
