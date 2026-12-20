export const languages=["Match my question","English","Marathi","Hindi"] as const;
export const interests=["Beaches","Treks","Family trips","Food","Culture","Budget trips"] as const;
export const alertTypes=["Trip reminders","Bookings & trek departures","Saved trek availability","Weather","Festivals","Ferries"] as const;
export type Prefs={language:string;interest:string;personalise:boolean;alerts:string[];region:string};
export const defaults:Prefs={language:languages[0],interest:"",personalise:false,alerts:[],region:"Raigad"};
export function readPrefs(uid?:string):Prefs{
  try{return {...defaults,...JSON.parse(localStorage.getItem("vk-settings:"+(uid||"guest"))||"{}")}}catch{return defaults}
}
