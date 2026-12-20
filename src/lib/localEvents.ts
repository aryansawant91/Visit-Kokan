export const districts = {
  raigad: "Alibaug and Murud",
  ratnagiri: "Ganpatipule and Pawas",
  sindhudurg: "Malvan and Vengurla",
};

export function districtFor(region: string) {
  return (Object.keys(districts) as (keyof typeof districts)[]).find(key => region?.toLowerCase().includes(key));
}

export type EventLink = {title:string; date:string; slug:string};

export function validEvent(district: unknown, date: unknown) {
  return typeof district === "string" && Object.hasOwn(districts, district)
    && typeof date === "string" && /^\d{4}-\d\d-\d\d$/.test(date)
    && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date;
}

export function eventListing(posts: Record<string, unknown>[], district: string, now = new Date()): EventLink[] {
  const today = now.toLocaleDateString("sv-SE", {timeZone:"Asia/Kolkata"});
  return posts.flatMap(({approved, category, title, slug, eventDistrict, eventDate}) => {
    if (approved !== true || category !== "festivals" || eventDistrict !== district ||
      typeof title !== "string" || !title.trim() || typeof slug !== "string" || !/^[a-z0-9-]+$/.test(slug) ||
      typeof eventDate !== "string" || !validEvent(district, eventDate) || eventDate < today) return [];
    return [{title, slug, date:eventDate}];
  }).sort((a,b) => a.date.localeCompare(b.date)).slice(0,5);
}
