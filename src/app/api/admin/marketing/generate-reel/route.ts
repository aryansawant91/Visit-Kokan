import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { isAuthorizedAdmin } from "@/lib/apiAuth";

const groq = process.env.GROQ_API_KEY
  ? new Groq({ apiKey: process.env.GROQ_API_KEY })
  : null;

const NICHE_IMAGES: Record<string, string[]> = {
  konkan_mitra_ai: [
    "/images/banners/explore-destinations.jpg",
    "/images/banners/coastal-getaways.jpg",
    "/images/banners/monsoon-treks.jpg",
    "/images/banners/explore-destinations.jpg",
  ],
  sahyadri_trek: [
    "/images/banners/monsoon-treks.jpg",
    "/images/banners/explore-destinations.jpg",
    "/images/banners/coastal-getaways.jpg",
    "/images/banners/monsoon-treks.jpg",
  ],
  beaches_roadtrip: [
    "/images/banners/coastal-getaways.jpg",
    "/images/banners/explore-destinations.jpg",
    "/images/banners/coastal-getaways.jpg",
    "/images/banners/explore-destinations.jpg",
  ],
  homestays_food: [
    "/images/banners/coastal-getaways.jpg",
    "/images/banners/alphonso-mangoes.jpg",
    "/images/banners/explore-destinations.jpg",
    "/images/banners/coastal-getaways.jpg",
  ],
  konkan_products: [
    "/images/banners/alphonso-mangoes.jpg",
    "/images/banners/coastal-getaways.jpg",
    "/images/banners/alphonso-mangoes.jpg",
    "/images/banners/explore-destinations.jpg",
  ],
};

function buildFallbackReel(niche: string, topic: string, tone: string) {
  const imgs = NICHE_IMAGES[niche] || NICHE_IMAGES.konkan_mitra_ai;
  const cleanTopic = topic?.trim() || "Konkan Coast & Sahyadri Adventures";

  return {
    slides: [
      {
        id: `ai-1-${Date.now()}`,
        badge: "STOP SCROLLING",
        headline: cleanTopic,
        subtitle: "Most travelers miss the best spots because they plan too late.",
        cta: "Watch till the end →",
        imageUrl: imgs[0],
        durationSec: 3,
      },
      {
        id: `ai-2-${Date.now()}`,
        badge: "THE VISIT KOKAN WAY",
        headline: "Verified Local Experience",
        subtitle: `Curated routes, authentic ${tone.toLowerCase()} vibes & zero tourist traps.`,
        cta: "Save this Reel 🔖",
        imageUrl: imgs[1],
        durationSec: 4,
      },
      {
        id: `ai-3-${Date.now()}`,
        badge: "ALL-IN-ONE GUIDE",
        headline: "Beaches, Forts & Stays",
        subtitle: "Exact timings, local food spots & Konkan Mitra AI itinerary ready.",
        cta: "Plan in 5 Seconds ⚡",
        imageUrl: imgs[2],
        durationSec: 4,
      },
      {
        id: `ai-4-${Date.now()}`,
        badge: "VISITKOKAN.IN",
        headline: "Plan or Book Today",
        subtitle: "VisitKokan.in — Your trusted Konkan & Sahyadri travel partner.",
        cta: "Link in Bio 🔗",
        imageUrl: imgs[3],
        durationSec: 4,
      },
    ],
    voiceover: `0-3s: Planning ${cleanTopic}? Stop wasting hours on random blogs.\n3-7s: On VisitKokan.in, everything from hidden beaches and Sahyadri treks to local homestays is verified in one place.\n7-11s: You can even ask Konkan Mitra AI for a custom day-by-day budget plan.\n11-15s: Save this reel and check VisitKokan.in — link in bio!`,
    caption: `Save this for your next ${cleanTopic} plan! 🌴🌊\n\nExplore verified treks, hidden Konkan beaches, coastal wadas, and instant AI itineraries on VisitKokan.in ✨\n\n🔗 Start planning: visitkokan.in (Link in bio)\n\n#VisitKokan #KonkanCoast #KonkanMitraAI #MaharashtraTravel #Ratnagiri #Sindhudurg #Sahyadri #WeekendGetaway`,
  };
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { error: "Forbidden: Admin privileges required" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const niche = String(body?.niche || "konkan_mitra_ai");
    const topic = String(body?.topic || "").trim();
    const tone = String(body?.tone || "High-Energy Viral Hook");
    const language = String(body?.language || "English");
    const customImageUrl = String(body?.imageUrl || "").trim();

    if (!groq) {
      return NextResponse.json(buildFallbackReel(niche, topic, tone));
    }

    const prompt = `You are a viral Instagram Reels & YouTube Shorts marketing strategist for "Visit Kokan" (VisitKokan.in), a Maharashtra Konkan coast & Sahyadri trekking platform (beaches, sea forts, guided treks, coastal homestays, Ro-Ro ferries, Alphonso mangoes/kokum, and Konkan Mitra AI trip planner).

Generate a 4-slide 9:16 vertical marketing Reel in ${language} with a "${tone}" tone.
Niche: ${niche}
Topic / Focus: ${topic || "Visit Kokan & Konkan Mitra AI"}

Rules:
- Return ONLY valid JSON (no markdown fences).
- Each slide headline must be short & punchy (3-6 words max) so it fits cleanly on a vertical 9:16 phone video.
- Each slide subtitle must be 1 concise line (max 12 words).
- Slide 1 must be a scroll-stopping Hook, Slides 2-3 must show Value/Details, Slide 4 must be a strong CTA pointing to VisitKokan.in.

JSON schema:
{
  "slides": [
    { "badge": "string", "headline": "string", "subtitle": "string", "cta": "string", "durationSec": 3.5 }
  ],
  "voiceover": "string with 0-3s, 3-7s, 7-11s, 11-15s cues",
  "caption": "Instagram caption with emojis, VisitKokan.in CTA, and 8-10 relevant Konkan hashtags"
}`;

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.75,
      max_tokens: 900,
    });

    const rawText = completion.choices[0]?.message?.content?.trim() || "";
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(buildFallbackReel(niche, topic, tone));
    }

    const parsed = JSON.parse(jsonMatch[0]);
    const imgs = NICHE_IMAGES[niche] || NICHE_IMAGES.konkan_mitra_ai;

    const slides = Array.isArray(parsed.slides) && parsed.slides.length > 0
      ? parsed.slides.slice(0, 5).map((s: any, idx: number) => ({
          id: `ai-${idx + 1}-${Date.now()}`,
          badge: String(s.badge || "VISIT KOKAN").slice(0, 32),
          headline: String(s.headline || "Explore Konkan").slice(0, 60),
          subtitle: String(s.subtitle || "").slice(0, 120),
          cta: String(s.cta || "VisitKokan.in").slice(0, 36),
          imageUrl:
            idx === 0 && customImageUrl
              ? customImageUrl
              : imgs[idx % imgs.length],
          durationSec: Math.min(8, Math.max(2, Number(s.durationSec) || 3.5)),
        }))
      : buildFallbackReel(niche, topic, tone).slides;

    return NextResponse.json({
      slides,
      voiceover: String(parsed.voiceover || ""),
      caption: String(parsed.caption || ""),
    });
  } catch (err) {
    console.error("Reel generator error:", err);
    return NextResponse.json(
      buildFallbackReel("konkan_mitra_ai", "Visit Kokan & Konkan Mitra AI", "Viral Hook")
    );
  }
}
