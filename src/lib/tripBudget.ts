export const emptyBudget={people:"1",travel:"",stay:"",food:"",activities:""};
export type Budget=typeof emptyBudget;
export const costs={travel:"Travel & fuel",stay:"Stay",food:"Meals",activities:"Activities & extras"};
export const money=(n:number)=>"₹"+n.toLocaleString("en-IN",{maximumFractionDigits:2});
export function estimate(budget:Budget){
  const people=Number(budget.people);
  if(!Number.isInteger(people)||people<1||people>999)return null;
  let total=0;
  for(const key of Object.keys(costs) as (keyof typeof costs)[]){
    const amount=budget[key];
    if(amount && !/^\d{1,8}(?:\.\d{1,2})?$/.test(amount))return null;
    total+=Math.round(Number(amount)*100);
  }
  return {total:total/100,each:Math.round(total/people)/100,people};
}
