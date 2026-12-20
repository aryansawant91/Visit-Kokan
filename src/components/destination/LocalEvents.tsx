import { useState } from "react";
import { districts, districtFor, type EventLink } from "@/lib/localEvents";

export function eventsFor(region: string, slug?: string) {
  const district = districtFor(region);
  if (!district) return [];
  const events = [
    {name: "Shimga", when: "Around Holi", detail: "Look for village processions and folk performances around " + districts[district] + ".",
      source: "https://maharashtratourism.gov.in/festivals/holi/"},
    {name: "Narali Purnima", when: "Around Raksha Bandhan", detail: "Coastal fishing communities gather by the sea to offer coconuts and celebrate the fishing season.",
      source: "https://maharashtratourism.gov.in/festivals/raksha-bandhan/"},
  ];
  if (district === "ratnagiri" && slug) events.unshift({
    name: "Turtle season at Kelashi Beach", when: "February to April",
    detail: "Ask locally about guided hatchling viewing. Sightings depend on the nesting season.",
    source: "https://maharashtratourism.gov.in/best-tourism-village/",
  });
  return events;
}

export default function LocalEvents({region, slug}: {region: string; slug?: string}) {
  const events = eventsFor(region, slug);
  const [list, setList] = useState<EventLink[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  async function load() {
    if (list || loading) return;
    setLoading(true);
    setFailed(false);
    try {
      const response = await fetch("/api/blogs?events=" + districtFor(region), { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw Error();
      setList(await response.json());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }
  if (!events.length) return null;
  return <details onToggle={e => { if (e.currentTarget.open) void load(); }}
    className="mt-2 border-t border-[#d6e2d4] text-sm text-[#204e3a]">
    <summary className="cursor-pointer py-3 font-semibold">Festivals &amp; events in {region}</summary>
    {loading && <p className="text-xs mb-3" role="status">Checking upcoming events…</p>}
    {failed && <button type="button" onClick={load} className="underline text-xs mb-3">Upcoming events unavailable · Retry</button>}
    {list?.map(item => <a key={item.slug} href={"/blogs/" + item.slug}
      className="block mb-3 rounded-xl bg-[#edf3eb] p-3 [overflow-wrap:anywhere]">
      <time dateTime={item.date} className="block text-xs">{new Date(item.date).toLocaleDateString("en-IN", {dateStyle:"medium", timeZone:"Asia/Kolkata"})}</time>
      <strong>{item.title} →</strong>
    </a>)}
    <p className="text-xs text-[#526b58]">Seasonal guide · Confirm local dates before booking.</p>
    {events.map(event => <div key={event.name} className="mt-3">
      <a href={event.source} target="_blank" rel="noopener noreferrer" className="font-semibold underline">{event.name} ↗</a>
      <p className="mt-1 text-xs leading-relaxed"><strong>{event.when}</strong> · {event.detail}</p>
    </div>)}
  </details>;
}
