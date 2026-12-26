import type { TravelLogistics } from "@/lib/travelLogistics";

export interface RelatedDestinationLink {
  label: string;
  href: string;
  tag: string;
}

export interface DestinationFaqItem {
  question: string;
  answer: string;
}

export interface DestinationSeoEnrichment {
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  extraFaqs: DestinationFaqItem[];
  relatedLinks: RelatedDestinationLink[];
}

export function getDestinationSeoEnrichment(
  slug: string,
  name: string,
  region: string,
  description: string | undefined,
  highlights: string[] | undefined,
  logistics: TravelLogistics
): DestinationSeoEnrichment {
  const s = (slug || "").toLowerCase();
  const r = region || "Konkan";
  const topHighlights = (highlights || []).slice(0, 3).join(", ");

  // 1. Sawantwadi (high-impression priority)
  if (s === "sawantwadi" || name.toLowerCase().includes("sawantwadi")) {
    return {
      seoTitle:
        "Sawantwadi Travel Guide — Royal Palace, Moti Talao, Nearby Beaches & Stays",
      seoDescription: `Plan your trip to Sawantwadi in Sindhudurg, Konkan (${logistics.fromMumbai} from Mumbai, ${logistics.fromPune} from Pune). Explore Sawantwadi Royal Palace, Moti Talao Lake, handcrafted wooden toys, Amboli Ghat, nearby beaches & Malvani food.`,
      keywords: [
        "Sawantwadi",
        "Sawantwadi Konkan",
        "Sawantwadi tourist places",
        "Sawantwadi Palace",
        "Sawantwadi Lake",
        "Moti Talao Sawantwadi",
        "Sawantwadi famous for",
        "Things to do in Sawantwadi",
        "Places to visit near Sawantwadi",
        "Sawantwadi beach",
      ],
      extraFaqs: [
        {
          question: "What is Sawantwadi famous for?",
          answer:
            "Sawantwadi is a historic town in Sindhudurg, Konkan, famous for the Sawantwadi Royal Palace, Moti Talao (Sawantwadi Lake), traditional handcrafted wooden lacquerware toys, Ganjifa playing cards, and authentic Malvani cuisine.",
        },
        {
          question: "Are there beaches near Sawantwadi?",
          answer:
            "Sawantwadi is an inland royal town in Sindhudurg, close to coastal beaches such as Vengurla, Shiroda, Malvan, and Tarkarli, making it easy to combine palace sightseeing with a beach stay.",
        },
        {
          question: "What are the top places to visit in and near Sawantwadi?",
          answer:
            "Top places include Sawantwadi Royal Palace, Moti Talao Lake Walk, local wooden toy markets, Amboli Ghat waterfalls nearby, and coastal getaways around Malvan and Tarkarli.",
        },
        {
          question: "How to reach Sawantwadi from Mumbai and Pune?",
          answer: `Sawantwadi is approximately ${logistics.fromMumbai} from Mumbai and ${logistics.fromPune} from Pune. It is well-connected by road via NH-66 / Amboli Ghat and by train via Sawantwadi Road Railway Station on the Konkan Railway.`,
        },
      ],
      relatedLinks: [
        { label: "Amboli Hill Station & Waterfalls", href: "/destinations/amboli", tag: "Nearby Ghat" },
        { label: "Malvan & Chivla Beach", href: "/destinations/malvan", tag: "Nearby Coast" },
        { label: "Tarkarli Beach & Water Sports", href: "/destinations/tarkarli", tag: "Nearby Beach" },
        { label: "Sindhudurg Homestays & Stays", href: "/listings?region=Sindhudurg", tag: "Stays" },
        { label: "Plan Sawantwadi Trip", href: "/trip-planner?destination=Sawantwadi", tag: "Itinerary" },
        { label: "View on Konkan Map", href: "/map?places=sawantwadi", tag: "Map" },
      ],
    };
  }

  // 2. Devgad Beach
  if (s === "devgad-beach" || s === "devgad") {
    return {
      seoTitle:
        "Devgad Beach & Fort Guide — Windmill Plateau, Alphonso Orchards & Stays",
      seoDescription: `Explore Devgad Beach & Fort in ${r}, Konkan (${logistics.fromMumbai} from Mumbai, ${logistics.fromPune} from Pune). Famous for Devgad Alphonso mangoes, Windmill Plateau sunset, lighthouse & coastal stays.`,
      keywords: [
        "Devgad Beach",
        "Devgad Fort",
        "Devgad Alphonso",
        "Devgad Windmill Plateau",
        "Devgad Konkan stays",
      ],
      extraFaqs: [],
      relatedLinks: [
        { label: "Malvan & Sindhudurg Fort", href: "/destinations/malvan", tag: "Nearby Coast" },
        { label: "Tarkarli Beach", href: "/destinations/tarkarli", tag: "Nearby Beach" },
        { label: "Sindhudurg Homestays", href: "/listings?region=Sindhudurg", tag: "Stays" },
        { label: "Shop Devgad Alphonso & Products", href: "/products", tag: "Local Shop" },
      ],
    };
  }

  // 3. Korlai Fort
  if (s === "korlai-fort" || s === "korlai") {
    return {
      seoTitle:
        "Korlai Fort & Lighthouse Guide — Trail, Views, Ferry & Nearby Beaches",
      seoDescription: `Visit Korlai Fort & Lighthouse in ${r}, Konkan (${logistics.fromMumbai} from Mumbai, ${logistics.fromPune} from Pune). Explore the coastal Portuguese sea fort, lighthouse views, Mumbai–Mandwa Ro-Ro shortcut & Kashid Beach.`,
      keywords: [
        "Korlai Fort",
        "Korlai Lighthouse",
        "Korlai Fort Alibaug",
        "Korlai Beach",
        "places near Kashid",
      ],
      extraFaqs: [],
      relatedLinks: [
        { label: "Kashid Beach", href: "/destinations/kashid", tag: "Nearby Beach" },
        { label: "Murud Janjira Sea Fort", href: "/destinations/murud-janjira", tag: "Nearby Fort" },
        { label: "Mumbai ⇄ Mandwa Ro-Ro Ferry", href: "/ferry#mumbai-mandwa-roro", tag: "Ferry" },
        { label: "Raigad Stays & Cottages", href: "/listings?region=Raigad", tag: "Stays" },
      ],
    };
  }

  // 4. Malvan
  if (s === "malvan") {
    return {
      seoTitle:
        "Malvan & Chivla Beach Guide — Sindhudurg Fort, Scuba, Malvani Food & Stays",
      seoDescription: `Plan your Malvan trip in ${r}, Konkan (${logistics.fromMumbai} from Mumbai, ${logistics.fromPune} from Pune). Discover Sindhudurg Fort, Chivla Beach, scuba diving, authentic Malvani thalis & nearby Tarkarli.`,
      keywords: [
        "Malvan",
        "Malvan Beach",
        "Sindhudurg Fort",
        "Malvan scuba diving",
        "Malvani food",
        "places near Malvan",
      ],
      extraFaqs: [],
      relatedLinks: [
        { label: "Tarkarli Beach", href: "/destinations/tarkarli", tag: "Nearby Beach" },
        { label: "Devgad Beach & Fort", href: "/destinations/devgad-beach", tag: "Nearby Coast" },
        { label: "Sawantwadi Palace & Lake", href: "/destinations/sawantwadi", tag: "Nearby Town" },
        { label: "Sindhudurg Homestays", href: "/listings?region=Sindhudurg", tag: "Stays" },
      ],
    };
  }

  // 5. Prachin Konkan
  if (s === "prachin-konkan") {
    return {
      seoTitle:
        "Prachin Konkan Museum, Ganpatipule — Heritage Guide, Route & Nearby Beaches",
      seoDescription: `Visit Prachin Konkan open-air heritage museum near Ganpatipule in ${r} (${logistics.fromMumbai} from Mumbai, ${logistics.fromPune} from Pune). Explore Konkani culture, nearby Jaigad Fort, Aare Ware Beach & ferry shortcuts.`,
      keywords: [
        "Prachin Konkan",
        "Prachin Konkan Museum",
        "Prachin Konkan Ganpatipule",
        "places to visit in Ganpatipule",
      ],
      extraFaqs: [],
      relatedLinks: [
        { label: "Ganpatipule Temple & Beach", href: "/destinations/ganpatipule", tag: "Nearby" },
        { label: "Aare Ware Twin Beach", href: "/destinations/aare-ware-beach", tag: "Nearby Beach" },
        { label: "Jaigad ⇄ Tavsal Ferry", href: "/ferry#jaigad-tavsal", tag: "Ferry" },
        { label: "Ratnagiri Homestays", href: "/listings?region=Ratnagiri", tag: "Stays" },
      ],
    };
  }

  // Default CTR-optimized metadata + internal links for all other destinations
  const baseDesc =
    description && description.trim().length > 40
      ? description.trim()
      : `Plan your trip to ${name} in ${r}, Konkan (${logistics.fromMumbai} from Mumbai, ${logistics.fromPune} from Pune)${
          topHighlights ? `. Highlights: ${topHighlights}` : ""
        }. View route map, stays & travel tips on Visit Kokan.`;

  return {
    seoTitle: `${name} (${r}) — Places to Visit, Route, Stays & Guide`,
    seoDescription: baseDesc.slice(0, 160),
    keywords: [
      name,
      `${name} Konkan`,
      `${name} ${r}`,
      `places to visit in ${name}`,
      `how to reach ${name}`,
    ],
    extraFaqs: [],
    relatedLinks: [
      ...(logistics.ferryShortcut
        ? [{ label: logistics.ferryShortcut.title, href: logistics.ferryShortcut.href, tag: "Ferry Shortcut" }]
        : []),
      { label: `Stays in ${r}`, href: `/listings?region=${encodeURIComponent(r)}`, tag: "Homestays" },
      { label: "Sahyadri & Konkan Treks", href: "/treks", tag: "Treks" },
      { label: "Interactive Konkan Map", href: `/map?places=${encodeURIComponent(s)}`, tag: "Map" },
      { label: `Plan ${name} Itinerary`, href: `/trip-planner?destination=${encodeURIComponent(name)}`, tag: "Trip Planner" },
    ],
  };
}
