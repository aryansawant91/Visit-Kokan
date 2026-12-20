// Count short submitted phrases only. Exclude numbers, URLs and contact information.
export function searchTerm(input:unknown){
  if(typeof input!=="string" || input.length>100) return "";
  const term=input.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
  if(!/^[\p{L}\p{M}][\p{L}\p{M} -]{1,47}$/u.test(term) || term.split(" ").length>5 ||
     /\b(my name|email|phone|password|address|contact me|whatsapp|www|https?)\b/.test(term))return "";
  return term;
}
export type SearchStats={total:number;empty:number;top:[string,number][];misses:[string,number][];limited:boolean};
export function summarize(rows:Record<string,any>[],limited:boolean):SearchStats{
  const top=new Map<string,number>(),misses=new Map<string,number>();
  let total=0,empty=0;
  for(const row of rows){
    const term=searchTerm(row.term);
    if(!term)continue;
    total+=row.count;empty+=row.empty;
    top.set(term,(top.get(term)||0)+row.count);
    if(row.empty)misses.set(term,(misses.get(term)||0)+row.empty);
  }
  const rank=(counts:Map<string,number>)=>[...counts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8);
  return {total,empty,top:rank(top),misses:rank(misses),limited};
}
