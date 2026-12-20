"use client";

import React, { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { MapPin, Compass, Sparkles, MessageCircle, ArrowRight, ExternalLink } from "lucide-react";
import { getPageContext } from "@/lib/ai/pageContext";
import ItineraryModal, { ItineraryData } from "./ItineraryModal";
import { ALL_WEBSITE_TREKS, ALL_WEBSITE_DESTINATIONS } from "@/lib/ai/kokanWebsiteData";
import { useAuth } from "@/context/AuthContext";
import {readPrefs} from "@/lib/travelPrefs";
import {useSaved} from "@/components/SavedPlaces";

interface Message {
    role: "user" | "assistant";
    content: string;
    itinerary?: ItineraryData;
    login?: boolean;
    choices?: string[];
    conversation?: {trek?:string;seen:string[];draft?:unknown};
    card?: {slug:string;name:string;region:string;difficulty:string;highlights:string[]};
}

const DESTINATION_IMAGES: Record<string, string> = {
    "tarkarli": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
    "tarkarli-beach": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
    "ganpatipule": "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800&q=80",
    "ganpatipule-beach": "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800&q=80",
    "alibaug": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&q=80",
    "alibaug-beach": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&q=80",
    "murud-janjira": "https://images.unsplash.com/photo-1590053303666-4e55e8d3568c?w=800&q=80",
    "kashid": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
    "kashid-beach": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
    "velas": "https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800&q=80",
    "velas-beach": "https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800&q=80",
    "devbag": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
    "devbag-beach": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
    "chiplun": "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&q=80",
    "guhagar": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
    "guhagar-beach": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
};

interface EntityCardData {
    type: "trek" | "destination";
    name: string;
    image: string;
    badge: string;
    priceOrRating: string;
    location: string;
    highlights: string[];
    href?: string;
    slug?: string;
}

function extractMentionedEntitiesFromText(content: string, record?: Message["card"]): EntityCardData[] {
    if (record) return [{
        type:"trek",name:record.name,slug:record.slug,href:"/treks/"+record.slug,
        image:"/images/treks/"+record.slug+"/1.jpg",location:record.region,
        badge:"🥾 "+record.difficulty.toUpperCase()+" TREK",priceOrRating:"View trek",
        highlights:record.highlights
    }];
    if (!content) return [];
    const results: EntityCardData[] = [];
    const seen = new Set<string>();

    // Treks: /treks/[slug]
    const trekMatches = Array.from(content.matchAll(/\/treks\/([a-z0-9-]+)/g));
    for (const m of trekMatches) {
        const slug = m[1];
        if (seen.has(slug)) continue;
        seen.add(slug);
        const trek = ALL_WEBSITE_TREKS.find(t => t.slug === slug);
        if (trek) {
            results.push({
                type: "trek",
                name: trek.name,
                image: `/images/treks/${trek.slug}/1.jpg`,
                badge: `🥾 ${trek.difficulty.toUpperCase()} TREK`,
                priceOrRating: "View trek",
                location: `${trek.baseVillage || trek.region} • ${trek.elevation || "Sahyadri"}`,
                highlights: trek.highlights
                    ? trek.highlights.split(";").map(h => h.trim().replace(/^[^a-zA-Z0-9]+/, "")).slice(0, 3)
                    : ["Guided Expedition", "Safety Briefing"],
                href: `/treks/${trek.slug}`,
                slug: trek.slug,
            });
        }
    }

    // Destinations: /destinations/[slug]
    const destMatches = Array.from(content.matchAll(/\/destinations\/([a-z0-9-]+)/g));
    for (const m of destMatches) {
        const slug = m[1];
        if (seen.has(slug)) continue;
        seen.add(slug);
        const dest = ALL_WEBSITE_DESTINATIONS.find(d => d.slug === slug);
        if (dest) {
            const destImg = DESTINATION_IMAGES[dest.slug] || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80";
            results.push({
                type: "destination",
                name: dest.name,
                image: destImg,
                badge: `📍 ${dest.category.toUpperCase()} • ${dest.region}`,
                priceOrRating: `Explore`,
                location: `${dest.region}, Konkan`,
                highlights: dest.highlights
                    ? dest.highlights.split(";").map(h => h.trim()).slice(0, 3)
                    : ["Scenic Views", "Coastal Culture"],
                href: `/destinations/${dest.slug}`,
                slug: dest.slug,
            });
        }
    }

    return results.slice(0, 2);
}

function VisualCardItem({
    card,
    itinerary,
    onOpenItinerary,
}: {
    card: EntityCardData;
    itinerary?: ItineraryData;
    onOpenItinerary?: () => void;
}) {
    return (
        <div className="rounded-2xl overflow-hidden shadow-md border border-gray-200/80 bg-[#0d1f13] text-white w-full transition-all">
            {/* Background Image Container with Gradient */}
            <div
                className="relative h-36 sm:h-40 w-full bg-cover bg-center"
                style={{ backgroundImage: `url(${card.image})` }}
            >
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d1f13] via-black/40 to-transparent" />

                {/* Top Badges */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 z-10">
                    <span className="px-2.5 py-0.5 bg-black/50 backdrop-blur-md text-white text-[10px] font-bold rounded-full border border-white/20 truncate max-w-[65%]">
                        {card.badge}
                    </span>
                    <span className="px-2 py-0.5 bg-[#b8dc26] text-[#122e1b] text-[10px] font-black rounded-full shadow-xs whitespace-nowrap">
                        {card.priceOrRating}
                    </span>
                </div>

                {/* Bottom Info on the Image */}
                <div className="absolute bottom-2 left-3 right-3 z-10">
                    <p className="text-[10px] font-semibold text-emerald-300 flex items-center gap-1 mb-0.5 drop-shadow-xs truncate">
                        <MapPin size={11} className="flex-shrink-0" />
                        <span>{card.location}</span>
                    </p>
                    <h4 className="font-bold text-sm text-white leading-tight drop-shadow-md truncate">
                        {card.name}
                    </h4>
                </div>
            </div>

            {/* Highlights */}
            {card.highlights && card.highlights.length > 0 && (
                <div className="px-3 pt-2 pb-1 flex flex-wrap gap-1">
                    {card.highlights.slice(0, 3).map((h, i) => (
                        <span
                            key={i}
                            className="text-[9px] bg-white/10 text-emerald-100/90 px-2 py-0.5 rounded-md border border-white/10"
                        >
                            {h}
                        </span>
                    ))}
                </div>
            )}

            {/* Action Buttons */}
            <div className="p-2.5 pt-1.5 flex items-center gap-1.5 flex-wrap">
                {itinerary && onOpenItinerary && (
                    <button
                        onClick={onOpenItinerary}
                        className="flex-1 min-w-[110px] py-1.5 px-2 bg-[#b8dc26] hover:bg-[#aed422] text-[#122e1b] font-black text-[11px] rounded-xl transition-all flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                    >
                        <span>🗺️ Full Itinerary</span>
                        <ArrowRight size={12} />
                    </button>
                )}
                {card.href && (
                    <Link
                        href={card.href}
                        className="flex-1 min-w-[90px] py-1.5 px-2 bg-white/15 hover:bg-white/25 text-white font-bold text-[11px] rounded-xl transition-all flex items-center justify-center gap-1 text-center"
                    >
                        <span>🧭 Details</span>
                        <ArrowRight size={12} />
                    </Link>
                )}
                <a
                    href={`https://wa.me/918432587706?text=${encodeURIComponent(
                        `Hi Visit Kokan, I want to enquire about ${card.name}!`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1.5 px-2.5 bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-[11px] rounded-xl transition-all flex items-center justify-center gap-1"
                    title="Enquire on WhatsApp"
                >
                    <MessageCircle size={12} />
                    <span>WhatsApp</span>
                </a>
            </div>
        </div>
    );
}

function parseInlineTokens(rawText: string, lineIdx: number): React.ReactNode[] {
    const parts: React.ReactNode[] = [];
    let keyCounter = 0;
    // 1: **[label](url)** | 2: [**label**](url) | 3: [label](url) | 4: **bold** | 5: *italic* | 6: `code`
    const tokenRegex = /\*\*\[([^\]]+)\]\(([^)]+)\)\*\*|\[\*\*([^*]+)\*\*\]\(([^)]+)\)|\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;
    let match: RegExpExecArray | null;
    let lastIndex = 0;

    while ((match = tokenRegex.exec(rawText)) !== null) {
        if (match.index > lastIndex) {
            parts.push(rawText.substring(lastIndex, match.index));
        }

        const url = match[2] || match[4] || match[6];
        const label = match[1] || match[3] || match[5];
        if (url) {
            parts.push(/^\/(?:saved|services|my-trips|treks|destinations|blogs|products|listings|map|contact|ferry|terms|orders|bookings|trip-planner)(?:\/[\w%-]+)?$/.test(url)
                ? <Link key={keyCounter++} href={url} className="font-semibold underline text-teal-800">{label}</Link>
                : /^https:\/\/(?:maharashtratourism\.gov\.in|indiahikes\.com|sindhudurg\.nic\.in|en\.wikipedia\.org)\/[\w%/-]+$/.test(url)
                    ? <a key={keyCounter++} href={url} target="_blank" rel="noopener noreferrer" className="font-semibold underline text-teal-800">{label}</a>
                    : label);
        } else if (match[7]) {
            parts.push(<strong key={keyCounter++}>{match[7]}</strong>);
        }
        // Branch 5: *italic*
        else if (match[8]) {
            parts.push(
                <em key={`italic-${lineIdx}-${keyCounter++}`} className="italic">
                    {match[8]}
                </em>
            );
        }
        // Branch 6: `code`
        else if (match[9]) {
            parts.push(
                <code key={`code-${lineIdx}-${keyCounter++}`} className="bg-gray-100 text-teal-800 px-1 py-0.5 rounded text-xs">
                    {match[9]}
                </code>
            );
        }

        lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < rawText.length) {
        parts.push(rawText.substring(lastIndex));
    }

    return parts;
}

function renderFormattedContent(content: string | undefined | null, isUser: boolean) {
    if (isUser) {
        return <span className="whitespace-pre-wrap">{content || ""}</span>;
    }

    if (!content || typeof content !== "string") {
        return <span>{String(content || "")}</span>;
    }

    // Replace literal <br> or <br/> tags with newlines
    const cleanContent = content.replace(/<br\s*\/?>/gi, "\n");
    const lines = cleanContent.split("\n");

    return (
        <div className="space-y-1.5 leading-relaxed text-sm">
            {lines.map((line, lineIdx) => {
                const trimmed = line.trim();
                if (!trimmed) return <div key={lineIdx} className="h-1.5" />;

                // Skip markdown table separator lines like | --- | --- | or |:---|:---|
                if (/^\|[\s\-:]+(\|[\s\-:]+)+\|?$/.test(trimmed)) {
                    return null;
                }

                // Check for table rows like | Key | Value |
                if (trimmed.startsWith("|") && trimmed.includes("|", 1)) {
                    const cols = trimmed.split("|").map(c => c.trim()).filter(Boolean);
                    if (cols.length >= 2) {
                        return (
                            <div key={lineIdx} className="my-1.5 p-2 bg-teal-50/70 border border-teal-100/80 rounded-xl text-xs space-y-0.5">
                                <span className="font-bold text-teal-900 block">
                                    {parseInlineTokens(cols[0], lineIdx)}
                                </span>
                                <span className="text-gray-700 block">
                                    {parseInlineTokens(cols.slice(1).join(" — "), lineIdx)}
                                </span>
                            </div>
                        );
                    }
                }

                const isH3 = line.startsWith("### ");
                const isH2 = line.startsWith("## ");
                const isBullet = line.startsWith("- ") || line.startsWith("* ");
                const rawLine = isH3 ? line.slice(4) : isH2 ? line.slice(3) : isBullet ? line.slice(2) : line;

                const parts = parseInlineTokens(rawLine, lineIdx);

                if (isH2) {
                    return (
                        <p key={lineIdx} className="font-bold text-sm text-gray-900 pt-1">
                            {parts.length > 0 ? parts : rawLine}
                        </p>
                    );
                }
                if (isH3) {
                    return (
                        <p key={lineIdx} className="font-semibold text-xs text-teal-800 uppercase tracking-wide pt-1">
                            {parts.length > 0 ? parts : rawLine}
                        </p>
                    );
                }
                if (isBullet) {
                    return (
                        <div key={lineIdx} className="flex items-start gap-1.5 pl-1">
                            <span className="text-teal-500 text-xs mt-0.5">•</span>
                            <div className="flex-1">{parts.length > 0 ? parts : rawLine}</div>
                        </div>
                    );
                }

                return (
                    <p key={lineIdx}>
                        {parts.length > 0 ? parts : rawLine}
                    </p>
                );
            })}
        </div>
    );
}

export default function AIChatWidget() {
    const { user } = useAuth();
    return <Chat key={user?.uid || "guest"} user={user} />;
}

function Chat({user}: {user: ReturnType<typeof useAuth>["user"]}) {
    const {items:favourites}=useSaved();
    const rawPathname = usePathname();
    const pathname = rawPathname || "";
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [activeItinerary, setActiveItinerary] = useState<ItineraryData | null>(null);
    const [revision,revise]=useState<ItineraryData|null>(null);
    const [nearby,locate]=useState("");
    useEffect(()=>{
        const adjust=(event:Event)=>{
            revise((event as CustomEvent<ItineraryData>).detail);
            setIsOpen(true);
        };
        window.addEventListener("vk-adjust",adjust);
        return ()=>window.removeEventListener("vk-adjust",adjust);
    },[]);
    async function useLocation(){
        if(!navigator.geolocation){setNotice("Location unavailable. Type the place name instead.");return}
        setNotice("Finding the nearest mapped place…");
        navigator.geolocation.getCurrentPosition(async ({coords})=>{
            const {localPlaces}=await import("@/lib/tripPlaces");
            const distance=(p:typeof localPlaces[number])=>Math.hypot(p.lat-coords.latitude,(p.lng-coords.longitude)*Math.cos(coords.latitude*Math.PI/180))*111;
            const closest=[...localPlaces].sort((a,b)=>distance(a)-distance(b))[0];
            if(!closest || distance(closest)>30){setNotice("No mapped place close by. Type your town instead.");return}
            locate(closest.id);setNotice("");setInput(current=>"Near "+closest.name+", "+current.slice(0,1100));
            inputRef.current?.focus();
        },()=>setNotice("Location unavailable. Type your town instead."),{timeout:8000});
    }
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const { greeting, suggestions } = getPageContext(pathname);
    const [ready, setReady] = useState(!user);
    const [notice, setNotice] = useState("");
    const loaded = useRef(false);
    const opener = useRef<HTMLButtonElement | null>(null);
    const authHeaders = async (): Promise<Record<string,string>> =>
        user ? {Authorization: "Bearer " + await user.getIdToken()} : {};

    useEffect(() => {
        if (!isOpen || loaded.current) return;
        loaded.current = true;
        setMessages([{role:"assistant", content:greeting}]);
        if (user) void (async () => {
            try {
                const result = await fetch("/api/ai/trip-planner", {headers:await authHeaders(),cache:"no-store"});
                if (!result.ok) throw Error();
                const saved = await result.json();
                if (saved.messages?.length) setMessages(saved.messages);
            } catch { setNotice("Couldn’t load earlier messages."); }
            finally { setReady(true); }
        })();
    }, [isOpen, greeting, user]);

    async function clearChat() {
        if (!window.confirm("Clear this conversation and its saved itineraries?")) return;
        setReady(false);
        try {
            if (user && !(await fetch("/api/ai/trip-planner",{method:"DELETE",headers:await authHeaders()})).ok)
                throw Error();
            setMessages([{role:"assistant",content:greeting}]);
            revise(null);locate("");
            setNotice("");
        } catch { setNotice("Couldn’t clear your chat. Try again."); }
        finally { setReady(true); }
    }

    function viewPlan(plan: ItineraryData, button: HTMLButtonElement) {
        opener.current = button;
        window.history.pushState({mitraPlan:true},"",window.location.href);
        setActiveItinerary(plan);
    }

    function closePlan() {
        if (window.history.state?.mitraPlan) window.history.back();
        else setActiveItinerary(null);
    }

    useEffect(() => {
        if (!activeItinerary) return;
        const restore = () => {
            setActiveItinerary(null);
            setIsOpen(true);
            opener.current?.focus({preventScroll:true});
        };
        const escape = (event: KeyboardEvent) => { if (event.key==="Escape") closePlan(); };
        window.addEventListener("popstate",restore);
        window.addEventListener("keydown",escape);
        return () => {
            window.removeEventListener("popstate",restore);
            window.removeEventListener("keydown",escape);
        };
    },[activeItinerary]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen]);

    const latest = messages[messages.length-1];
    const conversation = [...messages].reverse().find(m=>m.conversation)?.conversation;
    const sendMessage = async (text: string) => {
        if (!text.trim() || !ready || isLoading) return;

        const userMessage: Message = { role: "user", content: text };
        const updatedMessages = [...messages, userMessage];
        setMessages(updatedMessages);
        setInput("");
        setIsLoading(true);

        try {
            const prefs=readPrefs(user?.uid);
            const res = await fetch("/api/ai/trip-planner", {
                method: "POST",
                headers: {"Content-Type":"application/json", ...await authHeaders()},
                body: JSON.stringify({
                    messages: updatedMessages.filter(m=>!m.login).slice(-6).map(m=>({
                        role:m.role, content:(m.content+(m.itinerary ? " "+m.itinerary.title+" "+m.itinerary.days.map(d=>d.title).join(", "):"")).slice(0,1400)
                    })),
                    pathname, conversation:revision?undefined:conversation,
                    revision:revision?.days.map(d=>d.stops.map(s=>s.place.slice(0,100))),
                    near:nearby||undefined, language:prefs.language,
                    interest:prefs.personalise?prefs.interest:"",
                    favourites:prefs.personalise?favourites.filter(f=>f.kind!=="products").slice(0,6).map(f=>f.name):[],
                }),
            });
            const data = await res.json();
            if (!data.message) throw Error();
            if(data.itinerary)revise(null);
            if(res.ok)locate("");
            setMessages(prev=>[...prev,{role:"assistant",content:data.message,login:data.login,itinerary:data.itinerary,
                choices:data.choices,conversation:data.conversation,card:data.card}]);
            if (user && data.saved === false) setNotice("This reply couldn’t be saved.");
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: "Oops, something went wrong 🌊 Please try again!",
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage(input);
        }
    };

    if (
        pathname.startsWith("/admin") ||
        pathname.startsWith("/vendor") ||
        pathname.startsWith("/login") ||
        pathname.startsWith("/register")
    ) {
        return null;
    }

    return (
        <>
            {/* Itinerary Modal */}
            {activeItinerary && (
                <ItineraryModal
                    data={activeItinerary}
                    onClose={closePlan}
                />
            )}

            {/* Chat Window */}
            {isOpen && (
                <div
                    className="fixed bottom-24 right-4 z-50 w-[360px] sm:w-[400px] flex flex-col bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden"
                    style={{ height: "520px", maxHeight:"calc(100dvh - 7rem)", maxWidth:"calc(100vw - 2rem)" }}
                >
                    {/* Header */}
                    <div className="bg-gradient-to-r from-teal-600 to-teal-500 px-4 py-3 flex items-center justify-between flex-shrink-0">
                        <div className="flex items-center gap-2">
                            <span className="text-2xl">🌊</span>
                            <div>
                                <p className="text-white font-semibold text-sm">Kokan Mitra</p>
                                <p className="text-teal-100 text-xs">Your local travel concierge</p>
                            </div>
                        </div>
                        {messages.length>1 && <button className="ml-auto text-white text-xs p-2" disabled={!ready || isLoading} onClick={clearChat}>Clear</button>}
                        <button aria-label="Close chat"
                            onClick={() => setIsOpen(false)}
                            className="text-white hover:text-teal-200 transition-colors p-1"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-gray-50">
                        {messages.map((msg, i) => {
                            const mentionedEntities = msg.role === "assistant" && !msg.itinerary
                                ? extractMentionedEntitiesFromText(msg.content,msg.card)
                                : [];

                            return (
                                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                                    {msg.role === "assistant" && (
                                        <span className="text-lg mr-1.5 mt-1 flex-shrink-0">🌊</span>
                                    )}
                                    <div className={`flex flex-col gap-2 ${msg.role === "user" ? "max-w-[85%]" : "max-w-[92%] w-full"}`}>
                                        <div
                                            className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${msg.role === "user"
                                                    ? "bg-teal-600 text-white rounded-tr-sm self-end"
                                                    : "bg-white text-gray-800 shadow-sm border border-gray-100 rounded-tl-sm"
                                                }`}
                                        >
                                            {renderFormattedContent(msg.content, msg.role === "user")}
                                        </div>

                                        {msg.itinerary && (
                                            <button className="self-start bg-teal-700 text-white px-4 py-3 rounded-full font-semibold text-sm"
                                                onClick={event=>viewPlan(msg.itinerary!,event.currentTarget)}>
                                                View itinerary →
                                            </button>
                                        )}
                                        {msg.login && <Link className="text-teal-800 font-semibold underline py-2" onClick={()=>setIsOpen(false)}
                                            href={"/login?redirect="+encodeURIComponent(pathname)}>Sign in to continue</Link>}

                                        {/* Auto-detected Destination or Trek Cards in Conversational Text */}
                                        {mentionedEntities.length > 0 && (
                                            <div className="space-y-2 w-full pt-1 animate-fadeIn">
                                                {mentionedEntities.map((card, cIdx) => (
                                                    <VisualCardItem
                                                        key={cIdx}
                                                        card={card}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}

                        {isLoading && (
                            <div className="flex justify-start">
                                <span className="text-lg mr-2 mt-1">🌊</span>
                                <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-gray-100">
                                    <div className="flex gap-1 items-center">
                                        <div className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                                        <div className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                                        <div className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                                    </div>
                                </div>
                            </div>
                        )}
                        {notice && <p role="status" className="text-sm text-gray-700">{notice}</p>}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Suggestion Chips */}
                    {!revision && ready && !isLoading && latest?.choices && (
                        <div className="px-3 py-2 bg-gray-50 border-t flex flex-wrap gap-2 shrink-0">
                            {latest.choices.map(choice=>
                                <button key={choice} type="button" onClick={()=>sendMessage(choice)}
                                    className="rounded-full px-3 py-2 border border-teal-300 text-sm text-teal-800 bg-white hover:bg-teal-50">
                                    {choice}
                                </button>)}
                            <button type="button" className="px-2 py-2 text-sm text-teal-800 underline"
                                onClick={()=>inputRef.current?.focus()}>Type my own</button>
                        </div>
                    )}
                    {!revision && ready && messages.length <= 1 && (
                        <div className="px-3 py-2 bg-gray-50 border-t border-gray-100 flex gap-2 overflow-x-auto flex-shrink-0">
                            {suggestions.map((s, i) => (
                                <button
                                    key={i}
                                    onClick={() => sendMessage(s)}
                                    className="flex-shrink-0 text-xs bg-white border border-teal-200 text-teal-700 rounded-full px-3 py-1.5 hover:bg-teal-50 hover:border-teal-400 transition-colors whitespace-nowrap"
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    )}

                    {(revision || nearby) && <div className="flex justify-between p-2 gap-2 bg-teal-50 text-xs">
                        <span>{revision?"Adjusting "+revision.title:"Use nearby area and forecast for next reply"}</span>
                        <button className="underline" onClick={()=>{revise(null);locate("");setInput("")}}>Cancel</button>
                    </div>}
                    <div className="px-3 py-3 bg-white border-t border-gray-100 flex gap-2 items-center flex-shrink-0">
                        <button type="button" className="p-2 text-teal-800" onClick={useLocation} aria-label="Use approximate area for next reply" title="Use nearby area"><MapPin size={17}/></button>
                        <input
                            ref={inputRef}
                            type="text" maxLength={1400} aria-label="Ask Kokan Mitra"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={revision?"What should change?":"Ask about Konkan…"}
                            className="min-w-0 flex-1 text-sm border border-gray-200 rounded-full px-4 py-2 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 bg-gray-50"
                            disabled={!ready || isLoading}
                        />
                        <button
                            onClick={() => sendMessage(input)}
                            aria-label="Send message" disabled={!ready || !input.trim() || isLoading}
                            className="bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 text-white rounded-full p-2.5 transition-colors flex-shrink-0"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}

            {/* Floating Bubble */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                aria-label={isOpen?"Close Kokan Mitra":"Open Kokan Mitra"}
                className={`fixed z-40 bg-gradient-to-br from-teal-500 to-teal-700 rounded-full shadow-lg hover:shadow-xl hover:scale-110 transition-all duration-200 flex items-center justify-center cursor-pointer ${pathname==="/map" && !isOpen
                    ? "right-3 top-[70px] h-10 w-10 md:top-auto md:bottom-6 md:right-6 md:w-14 md:h-14"
                    : "bottom-20 right-4 sm:bottom-6 sm:right-6 w-14 h-14"}`}
            >
                {isOpen ? (
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                ) : (
                    <span className="text-2xl">🌊</span>
                )}
            </button>
        </>
    );
}
