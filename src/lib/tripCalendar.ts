import type {Trip} from "./travel";

function fold(line:string){
  let size=0, result="";
  const encoder=new TextEncoder();
  for(const char of line){
    const length=encoder.encode(char).length;
    if(size+length>75){result+="\r\n ";size=1}
    size+=length;
    result+=char;
  }
  return result;
}
export function tripCalendar(t:Trip){
  const end=new Date(Date.parse(t.date)+(t.plan?.days.length||1)*86400000);
  const title=t.title.replace(/\\/g,"\\\\").replace(/\r\n?|\n/g," ").replace(/([;,])/g,"\\$1");
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Visit Kokan//My Trips//EN","BEGIN:VEVENT",
    "UID:"+t.id+"@visitkokan.in","DTSTAMP:"+new Date().toISOString().replace(/[-:]|\.\d{3}/g,""),
    "DTSTART;VALUE=DATE:"+t.date.replaceAll("-",""),
    "DTEND;VALUE=DATE:"+end.toISOString().slice(0,10).replaceAll("-",""),
    "SUMMARY:"+title,"BEGIN:VALARM","TRIGGER:-P1D","ACTION:DISPLAY",
    "DESCRIPTION:Your trip begins tomorrow","END:VALARM","END:VEVENT","END:VCALENDAR",""
  ].map(fold).join("\r\n");
}
