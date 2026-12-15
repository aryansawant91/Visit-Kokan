"use client";

import { useEffect, useRef, useState } from "react";
import {
  Film,
  Plus,
  Trash2,
  Play,
  Download,
  Upload,
  Sparkles,
  Loader2,
  ArrowUp,
  ArrowDown,
  Wand2,
  Music,
  Volume2,
  X,
  Copy,
  FilePlus2,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

interface ReelSlide {
  id: string;
  badge: string;
  headline: string;
  subtitle: string;
  cta: string;
  imageUrl: string;
  durationSec: number;
}

const KONKAN_MITRA_PRESET: ReelSlide[] = [
  {
    id: "km-1",
    badge: "KONKAN MITRA AI",
    headline: "Planning a Konkan Trip?",
    subtitle: "Stop opening 20 tabs for beaches, forts & ferry timings.",
    cta: "Swipe to see how →",
    imageUrl: "/images/banners/explore-destinations.jpg",
    durationSec: 3,
  },
  {
    id: "km-2",
    badge: "STEP 1 · TYPE YOUR TRIP",
    headline: "Dates, City & Budget",
    subtitle: "Just ask: '3 days Ratnagiri & Tarkarli from Pune under ₹6,000'",
    cta: "Instant AI Plan ⚡",
    imageUrl: "/images/banners/coastal-getaways.jpg",
    durationSec: 4,
  },
  {
    id: "km-3",
    badge: "STEP 2 · GET EVERYTHING",
    headline: "Beaches, Forts & Ferries",
    subtitle: "Day-by-day route, local food spots, stays & Ro-Ro timings.",
    cta: "100% Free to Use",
    imageUrl: "/images/banners/monsoon-treks.jpg",
    durationSec: 4,
  },
  {
    id: "km-4",
    badge: "VISITKOKAN.IN",
    headline: "Try Konkan Mitra AI Free",
    subtitle: "Plan your dream Konkan coast trip in 5 seconds.",
    cta: "VisitKokan.in/trip-planner",
    imageUrl: "/images/banners/explore-destinations.jpg",
    durationSec: 4,
  },
];

const TREK_PROMO_PRESET: ReelSlide[] = [
  {
    id: "tr-1",
    badge: "UPCOMING SAHYADRI TREK",
    headline: "Weekend Escape Awaits",
    subtitle: "Verified trek leaders, AC bus pickup & authentic village meals.",
    cta: "Limited Seats!",
    imageUrl: "/images/banners/monsoon-treks.jpg",
    durationSec: 3.5,
  },
  {
    id: "tr-2",
    badge: "BOOK YOUR SEAT",
    headline: "Zero Hassle Booking",
    subtitle: "Pick your boarding stop, Veg/Non-Veg meal & join the batch group.",
    cta: "Book at VisitKokan.in",
    imageUrl: "/images/banners/explore-destinations.jpg",
    durationSec: 4,
  },
];

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = (text || "").split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export default function AdminReelMakerPage() {
  const [slides, setSlides] = useState<ReelSlide[]>(KONKAN_MITRA_PRESET);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  // AI Niche Content Generator State
  const [aiOpen, setAiOpen] = useState(true);
  const [aiNiche, setAiNiche] = useState("konkan_mitra_ai");
  const [aiTopic, setAiTopic] = useState("");
  const [aiTone, setAiTone] = useState("High-Energy Viral Hook");
  const [aiLanguage, setAiLanguage] = useState("English");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [generatedVoiceover, setGeneratedVoiceover] = useState("");
  const [generatedCaption, setGeneratedCaption] = useState("");
  const [trekOptions, setTrekOptions] = useState<{ name: string; image?: string }[]>([]);

  useEffect(() => {
    fetch("/api/treks?all=true")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setTrekOptions(
            data.slice(0, 30).map((t: any) => ({
              name: t.name,
              image: t.images?.[0],
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const handleNewBlankReel = () => {
    setSlides([
      {
        id: `new-1-${Date.now()}`,
        badge: "VISIT KOKAN",
        headline: "Your Hook Headline",
        subtitle: "Start a fresh 9:16 marketing reel for Konkan travelers.",
        cta: "VisitKokan.in",
        imageUrl: "/images/banners/explore-destinations.jpg",
        durationSec: 3.5,
      },
    ]);
    setSelectedIdx(0);
    setGeneratedVoiceover("");
    setGeneratedCaption("");
    toast.success("Started a new blank Reel!");
  };

  const handleGenerateNicheReel = async () => {
    setAiGenerating(true);
    try {
      const matchedTrek = trekOptions.find((t) => t.name === aiTopic);
      const res = await fetch("/api/admin/marketing/generate-reel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          niche: aiNiche,
          topic: aiTopic,
          tone: aiTone,
          language: aiLanguage,
          imageUrl: matchedTrek?.image || "",
        }),
      });
      if (!res.ok) throw new Error("Failed to generate reel content");
      const data = await res.json();
      if (Array.isArray(data.slides) && data.slides.length > 0) {
        setSlides(data.slides);
        setSelectedIdx(0);
      }
      setGeneratedVoiceover(data.voiceover || "");
      setGeneratedCaption(data.caption || "");
      toast.success("Generated niche marketing Reel slides, voiceover & caption!");
    } catch {
      toast.error("Could not generate AI reel content");
    } finally {
      setAiGenerating(false);
    }
  };
  const [audioUrl, setAudioUrl] = useState<string>("");
  const [audioName, setAudioName] = useState<string>("");
  const [audioStartSec, setAudioStartSec] = useState<number>(0);
  const [audioVolume, setAudioVolume] = useState<number>(80);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<Record<string, HTMLImageElement>>({});

  const activeSlide = slides[selectedIdx] || slides[0];

  const loadImage = (url: string): Promise<HTMLImageElement | null> => {
    if (!url) return Promise.resolve(null);
    if (loadedImagesRef.current[url]?.complete) {
      return Promise.resolve(loadedImagesRef.current[url]);
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        loadedImagesRef.current[url] = img;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  };

  const drawSlideFrame = (
    ctx: CanvasRenderingContext2D,
    slide: ReelSlide,
    img: HTMLImageElement | null,
    progress01: number
  ) => {
    const W = 720;
    const H = 1280;

    // Background fallback gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#0d2a19");
    bgGrad.addColorStop(1, "#1a4d2e");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Ken Burns zoomed image
    if (img && img.naturalWidth > 0) {
      const zoom = 1 + progress01 * 0.08;
      const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight) * zoom;
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const dx = (W - drawW) / 2;
      const dy = (H - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    }

    // Dark emerald readability gradient
    const overlay = ctx.createLinearGradient(0, 0, 0, H);
    overlay.addColorStop(0, "rgba(8, 28, 17, 0.55)");
    overlay.addColorStop(0.45, "rgba(8, 28, 17, 0.35)");
    overlay.addColorStop(0.8, "rgba(8, 28, 17, 0.88)");
    overlay.addColorStop(1, "rgba(8, 28, 17, 0.96)");
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, W, H);

    // Top Brand Header
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("VisitKokan.in", 48, 76);

    // Badge Pill
    if (slide.badge) {
      ctx.font = "bold 20px sans-serif";
      const badgeText = slide.badge.toUpperCase();
      const bw = ctx.measureText(badgeText).width + 36;
      ctx.fillStyle = "rgba(184, 220, 38, 0.2)";
      ctx.beginPath();
      ctx.roundRect(48, 720, bw, 42, 21);
      ctx.fill();
      ctx.strokeStyle = "#b8dc26";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#b8dc26";
      ctx.fillText(badgeText, 66, 748);
    }

    // Headline
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 56px sans-serif";
    const headLines = wrapLines(ctx, slide.headline, W - 96).slice(0, 3);
    let y = 830;
    for (const line of headLines) {
      ctx.fillText(line, 48, y);
      y += 66;
    }

    // Subtitle
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "500 28px sans-serif";
    const subLines = wrapLines(ctx, slide.subtitle, W - 96).slice(0, 3);
    y += 14;
    for (const line of subLines) {
      ctx.fillText(line, 48, y);
      y += 38;
    }

    // CTA Pill
    if (slide.cta) {
      const ctaY = 1110;
      ctx.font = "800 26px sans-serif";
      const cw = Math.min(W - 96, ctx.measureText(slide.cta).width + 64);
      ctx.fillStyle = "#b8dc26";
      ctx.beginPath();
      ctx.roundRect(48, ctaY, cw, 64, 32);
      ctx.fill();
      ctx.fillStyle = "#113822";
      ctx.fillText(slide.cta, 80, ctaY + 41);
    }
  };

  // Render active slide preview whenever edited
  useEffect(() => {
    if (playing || exporting || !activeSlide || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    loadImage(activeSlide.imageUrl).then((img) => {
      drawSlideFrame(ctx, activeSlide, img, 0.35);
    });
  }, [activeSlide, playing, exporting]);

  const handlePlayPreview = async () => {
    if (playing || slides.length === 0) return;
    setPlaying(true);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      setPlaying(false);
      return;
    }

    let previewAudio: HTMLAudioElement | null = null;
    if (audioUrl) {
      previewAudio = new Audio(audioUrl);
      previewAudio.volume = Math.max(0, Math.min(1, audioVolume / 100));
      previewAudio.currentTime = Math.max(0, audioStartSec);
      previewAudio.play().catch(() => {});
    }

    try {
      const imgs = await Promise.all(slides.map((s) => loadImage(s.imageUrl)));

      for (let i = 0; i < slides.length; i++) {
        setSelectedIdx(i);
        const slide = slides[i];
        const durationMs = Math.max(1000, slide.durationSec * 1000);
        const start = performance.now();

        await new Promise<void>((resolve) => {
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / durationMs);
            drawSlideFrame(ctx, slide, imgs[i], p);
            if (p < 1) {
              requestAnimationFrame(tick);
            } else {
              resolve();
            }
          };
          requestAnimationFrame(tick);
        });
      }
    } finally {
      if (previewAudio) {
        previewAudio.pause();
        previewAudio.currentTime = 0;
      }
      setPlaying(false);
    }
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || slides.length === 0) return;
    if (typeof MediaRecorder === "undefined") {
      toast.error("Your browser does not support MediaRecorder video export.");
      return;
    }

    setExporting(true);
    setExportProgress(0);

    let exportAudio: HTMLAudioElement | null = null;
    let audioCtx: AudioContext | null = null;

    try {
      const imgs = await Promise.all(slides.map((s) => loadImage(s.imageUrl)));
      const videoStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

      if (audioUrl) {
        try {
          audioCtx = new AudioContext();
          exportAudio = new Audio(audioUrl);
          exportAudio.crossOrigin = "anonymous";
          exportAudio.currentTime = Math.max(0, audioStartSec);
          const source = audioCtx.createMediaElementSource(exportAudio);
          const gainNode = audioCtx.createGain();
          gainNode.gain.value = Math.max(0, Math.min(1, audioVolume / 100));
          const dest = audioCtx.createMediaStreamDestination();
          source.connect(gainNode);
          gainNode.connect(dest);
          tracks.push(...dest.stream.getAudioTracks());
          await exportAudio.play().catch(() => {});
        } catch {
          // Proceed with video-only if browser blocks audio context
        }
      }

      const combinedStream = new MediaStream(tracks);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 4_500_000,
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
      });

      recorder.start();

      const totalMs = slides.reduce(
        (sum, s) => sum + Math.max(1000, s.durationSec * 1000),
        0
      );
      let elapsedBefore = 0;

      for (let i = 0; i < slides.length; i++) {
        setSelectedIdx(i);
        const slide = slides[i];
        const durationMs = Math.max(1000, slide.durationSec * 1000);
        const start = performance.now();

        await new Promise<void>((resolve) => {
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / durationMs);
            drawSlideFrame(ctx, slide, imgs[i], p);
            const overall = Math.min(
              99,
              Math.round(((elapsedBefore + p * durationMs) / totalMs) * 100)
            );
            setExportProgress(overall);
            if (p < 1) {
              requestAnimationFrame(tick);
            } else {
              elapsedBefore += durationMs;
              resolve();
            }
          };
          requestAnimationFrame(tick);
        });
      }

      recorder.stop();
      const videoBlob = await donePromise;
      setExportProgress(100);

      const url = URL.createObjectURL(videoBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `VisitKokan_Reel_${new Date().toISOString().split("T")[0]}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(
        audioUrl
          ? "9:16 Reel video with song downloaded (.webm)!"
          : "9:16 Reel video downloaded (.webm)!"
      );
    } catch (err) {
      console.error(err);
      toast.error("Failed to render Reel video.");
    } finally {
      if (exportAudio) {
        exportAudio.pause();
        exportAudio.currentTime = 0;
      }
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
      setExporting(false);
    }
  };

  const handleUploadSong = (file?: File) => {
    if (!file) return;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const objectUrl = URL.createObjectURL(file);
    setAudioUrl(objectUrl);
    setAudioName(file.name);
    toast.success(`Added song: ${file.name}`);
  };

  const handleClearSong = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl("");
    setAudioName("");
    setAudioStartSec(0);
  };

  const updateSlide = (idx: number, patch: Partial<ReelSlide>) => {
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const handleUploadSlideImage = (idx: number, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateSlide(idx, { imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const addSlide = () => {
    const newSlide: ReelSlide = {
      id: `slide-${Date.now()}`,
      badge: "VISIT KOKAN",
      headline: "New Reel Scene",
      subtitle: "Add your travel highlight or feature callout here.",
      cta: "VisitKokan.in",
      imageUrl: "/images/banners/explore-destinations.jpg",
      durationSec: 3.5,
    };
    setSlides((prev) => [...prev, newSlide]);
    setSelectedIdx(slides.length);
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= slides.length) return;
    setSlides((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(next, 0, item);
      return copy;
    });
    setSelectedIdx(next);
  };

  const removeSlide = (idx: number) => {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== idx));
    setSelectedIdx(Math.max(0, idx - 1));
  };

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2ecc71]">
            Instagram Reels &amp; Shorts Studio
          </span>
          <h1 className="text-2xl font-bold text-white mt-0.5 flex items-center gap-2">
            <Film className="text-[#b8dc26]" size={22} />
            <span>9:16 Reel Video Maker</span>
          </h1>
          <p className="text-white/50 text-xs mt-1">
            Build vertical promo videos for Konkan Mitra AI or Trek Batches right in your browser.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleNewBlankReel}
            className="px-3 py-2 bg-[#2ecc71]/15 hover:bg-[#2ecc71]/25 text-[#2ecc71] border border-[#2ecc71]/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FilePlus2 size={13} />
            <span>+ New Reel</span>
          </button>

          <button
            type="button"
            onClick={() => setAiOpen((v) => !v)}
            className="px-3 py-2 bg-[#b8dc26]/15 hover:bg-[#b8dc26]/25 text-[#b8dc26] border border-[#b8dc26]/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles size={13} />
            <span>{aiOpen ? "Hide AI Generator" : "AI Niche Generator"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSlides(KONKAN_MITRA_PRESET);
              setSelectedIdx(0);
              toast.success("Loaded Konkan Mitra AI Reel preset");
            }}
            className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles size={13} className="text-[#b8dc26]" />
            <span>Konkan Mitra AI Preset</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSlides(TREK_PROMO_PRESET);
              setSelectedIdx(0);
              toast.success("Loaded Trek Promo preset");
            }}
            className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Wand2 size={13} className="text-emerald-400" />
            <span>Trek Promo Preset</span>
          </button>
        </div>
      </div>

      {/* Niche-Specific Marketing Content Generator */}
      {aiOpen && (
        <div className="bg-[#141414] border border-[#b8dc26]/25 rounded-2xl p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles size={15} className="text-[#b8dc26]" />
                <span>Niche Marketing Reel Content Generator</span>
              </h2>
              <p className="text-white/45 text-[11px] mt-0.5">
                Auto-generate 9:16 slides, voiceover script &amp; Instagram caption tailored to Visit Kokan&apos;s niche.
              </p>
            </div>

            <button
              type="button"
              disabled={aiGenerating}
              onClick={handleGenerateNicheReel}
              className="px-4 py-2 bg-[#b8dc26] hover:bg-[#c8eb34] text-[#113822] rounded-xl font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {aiGenerating ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Sparkles size={13} />
                  <span>Generate Marketing Reel</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-white/60 block mb-1 font-semibold">Visit Kokan Niche</label>
              <select
                value={aiNiche}
                onChange={(e) => setAiNiche(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#b8dc26]/40"
              >
                <option value="konkan_mitra_ai" className="bg-[#141414]">Konkan Mitra AI Planner</option>
                <option value="sahyadri_trek" className="bg-[#141414]">Sahyadri Trek Batch</option>
                <option value="beaches_roadtrip" className="bg-[#141414]">Hidden Beaches &amp; Road Trips</option>
                <option value="homestays_food" className="bg-[#141414]">Coastal Homestays &amp; Malvani Food</option>
                <option value="konkan_products" className="bg-[#141414]">Alphonso Mangoes &amp; Products</option>
              </select>
            </div>

            <div>
              <label className="text-white/60 block mb-1 font-semibold">Tone / Angle</label>
              <select
                value={aiTone}
                onChange={(e) => setAiTone(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#b8dc26]/40"
              >
                <option value="High-Energy Viral Hook" className="bg-[#141414]">High-Energy Viral Hook</option>
                <option value="Urgent Limited Batch Seats" className="bg-[#141414]">Urgent Limited Batch Seats</option>
                <option value="Aesthetic Travel Storytelling" className="bg-[#141414]">Aesthetic Travel Storytelling</option>
                <option value="Budget Travel Hack" className="bg-[#141414]">Budget Travel Hack</option>
              </select>
            </div>

            <div>
              <label className="text-white/60 block mb-1 font-semibold">Language</label>
              <select
                value={aiLanguage}
                onChange={(e) => setAiLanguage(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#b8dc26]/40"
              >
                <option value="English" className="bg-[#141414]">English</option>
                <option value="Hinglish" className="bg-[#141414]">Hinglish</option>
                <option value="Marathi + English" className="bg-[#141414]">Marathi + English</option>
              </select>
            </div>

            <div>
              <label className="text-white/60 block mb-1 font-semibold">Topic or Existing Trek</label>
              <input
                list="reel-trek-options"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="e.g. Raigad Fort Dec Batch"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:border-[#b8dc26]/40"
              />
              <datalist id="reel-trek-options">
                {trekOptions.map((t) => (
                  <option key={t.name} value={t.name} />
                ))}
              </datalist>
            </div>
          </div>

          {(generatedVoiceover || generatedCaption) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2 border-t border-white/10">
              {generatedVoiceover && (
                <div className="bg-black/30 border border-white/10 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-300">🎙️ Voiceover Script</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedVoiceover);
                        toast.success("Voiceover script copied!");
                      }}
                      className="text-[11px] text-white/70 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Copy size={11} /> Copy
                    </button>
                  </div>
                  <p className="text-white/75 whitespace-pre-wrap leading-relaxed text-[11px]">
                    {generatedVoiceover}
                  </p>
                </div>
              )}
              {generatedCaption && (
                <div className="bg-black/30 border border-white/10 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#b8dc26]">#️⃣ Instagram / Shorts Caption</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedCaption);
                        toast.success("Caption & hashtags copied!");
                      }}
                      className="text-[11px] text-white/70 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Copy size={11} /> Copy
                    </button>
                  </div>
                  <p className="text-white/75 whitespace-pre-wrap leading-relaxed text-[11px]">
                    {generatedCaption}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Slides & Editor */}
        <div className="lg:col-span-7 space-y-4">
          {/* Slide Tabs */}
          <div className="bg-[#141414] border border-white/5 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white/70">
                Slides ({slides.length}) · Total{" "}
                {slides.reduce((s, x) => s + x.durationSec, 0).toFixed(1)}s
              </span>
              <button
                type="button"
                onClick={addSlide}
                className="px-3 py-1.5 bg-[#2ecc71]/15 hover:bg-[#2ecc71]/25 text-[#2ecc71] border border-[#2ecc71]/30 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} />
                <span>Add Slide</span>
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`px-3 py-2 rounded-xl border text-left text-xs shrink-0 transition-all cursor-pointer ${
                    idx === selectedIdx
                      ? "bg-[#b8dc26]/15 border-[#b8dc26]/50 text-[#b8dc26] font-bold"
                      : "bg-white/5 border-white/10 text-white/60 hover:text-white"
                  }`}
                >
                  <div>Slide {idx + 1}</div>
                  <div className="text-[10px] opacity-75 truncate max-w-[110px]">
                    {s.headline || "Untitled"}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Active Slide Editor */}
          {activeSlide && (
            <div className="bg-[#141414] border border-white/5 rounded-2xl p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-sm font-bold text-white">
                  Edit Slide {selectedIdx + 1}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveSlide(selectedIdx, -1)}
                    disabled={selectedIdx === 0}
                    className="p-1.5 rounded-lg bg-white/5 text-white/60 hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Move earlier"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSlide(selectedIdx, 1)}
                    disabled={selectedIdx === slides.length - 1}
                    className="p-1.5 rounded-lg bg-white/5 text-white/60 hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Move later"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSlide(selectedIdx)}
                    disabled={slides.length <= 1}
                    className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 disabled:opacity-30 cursor-pointer"
                    title="Delete slide"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-white/60 block mb-1 font-semibold">Badge Pill</label>
                  <input
                    value={activeSlide.badge}
                    onChange={(e) => updateSlide(selectedIdx, { badge: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#b8dc26]/40"
                  />
                </div>
                <div>
                  <label className="text-white/60 block mb-1 font-semibold">
                    Duration (Seconds)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    step={0.5}
                    value={activeSlide.durationSec}
                    onChange={(e) =>
                      updateSlide(selectedIdx, {
                        durationSec: Number(e.target.value) || 3,
                      })
                    }
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#b8dc26]/40"
                  />
                </div>
              </div>

              <div>
                <label className="text-white/60 block mb-1 font-semibold">Headline</label>
                <input
                  value={activeSlide.headline}
                  onChange={(e) => updateSlide(selectedIdx, { headline: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#b8dc26]/40"
                />
              </div>

              <div>
                <label className="text-white/60 block mb-1 font-semibold">Subtitle</label>
                <textarea
                  rows={2}
                  value={activeSlide.subtitle}
                  onChange={(e) => updateSlide(selectedIdx, { subtitle: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#b8dc26]/40 resize-none"
                />
              </div>

              <div>
                <label className="text-white/60 block mb-1 font-semibold">CTA Button Text</label>
                <input
                  value={activeSlide.cta}
                  onChange={(e) => updateSlide(selectedIdx, { cta: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#b8dc26]/40"
                />
              </div>

              <div>
                <label className="text-white/60 block mb-1 font-semibold">
                  Background Image URL or Upload
                </label>
                <div className="flex gap-2">
                  <input
                    value={activeSlide.imageUrl}
                    onChange={(e) =>
                      updateSlide(selectedIdx, { imageUrl: e.target.value })
                    }
                    placeholder="/images/banners/explore-destinations.jpg"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#b8dc26]/40"
                  />
                  <label className="px-3 py-2 bg-white/10 hover:bg-white/15 text-white rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload size={13} />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadSlideImage(selectedIdx, e.target.files?.[0])
                      }
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Background Song / Audio Controls */}
          <div className="bg-[#141414] border border-white/5 rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Music size={15} className="text-[#b8dc26]" />
                <span>Background Song / Audio</span>
              </h2>
              {audioName ? (
                <button
                  type="button"
                  onClick={handleClearSong}
                  className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
                >
                  <X size={12} />
                  <span>Remove</span>
                </button>
              ) : null}
            </div>

            {!audioUrl ? (
              <label className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl border border-dashed border-white/20 hover:border-[#b8dc26]/50 bg-white/[0.02] hover:bg-white/[0.04] text-white/75 font-semibold cursor-pointer transition-colors">
                <Upload size={14} className="text-[#b8dc26]" />
                <span>Upload Song / MP3 / Audio Track</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => handleUploadSong(e.target.files?.[0])}
                />
              </label>
            ) : (
              <div className="space-y-3">
                <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between gap-2">
                  <span className="font-semibold text-emerald-300 truncate">
                    🎵 {audioName}
                  </span>
                  <label className="text-[11px] font-bold text-white/70 hover:text-white underline cursor-pointer shrink-0">
                    Change
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => handleUploadSong(e.target.files?.[0])}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-white/60 block mb-1 font-semibold">
                      Start Song At (Seconds)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={audioStartSec}
                      onChange={(e) =>
                        setAudioStartSec(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#b8dc26]/40"
                    />
                  </div>
                  <div>
                    <label className="text-white/60 flex items-center justify-between mb-1 font-semibold">
                      <span className="flex items-center gap-1">
                        <Volume2 size={12} /> Volume
                      </span>
                      <span className="text-[#b8dc26]">{audioVolume}%</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={audioVolume}
                      onChange={(e) => setAudioVolume(Number(e.target.value))}
                      className="w-full accent-[#b8dc26] mt-2 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: 9:16 Live Preview & Export */}
        <div className="lg:col-span-5 bg-[#141414] border border-white/5 rounded-2xl p-5 flex flex-col items-center space-y-4">
          <div className="w-full flex items-center justify-between text-xs">
            <span className="font-bold text-white">Live 9:16 Preview</span>
            <span className="text-white/40 font-mono">720×1280 · 30fps</span>
          </div>

          <div className="w-full max-w-[270px] aspect-[9/16] rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-black">
            <canvas
              ref={canvasRef}
              width={720}
              height={1280}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="w-full flex gap-2">
            <button
              type="button"
              disabled={playing || exporting}
              onClick={handlePlayPreview}
              className="flex-1 py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Play size={14} />
              <span>{playing ? "Playing..." : "Preview Reel"}</span>
            </button>

            <button
              type="button"
              disabled={playing || exporting}
              onClick={handleExportVideo}
              className="flex-1 py-2.5 bg-[#b8dc26] hover:bg-[#c8eb34] text-[#113822] rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {exporting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Rendering {exportProgress}%</span>
                </>
              ) : (
                <>
                  <Download size={14} />
                  <span>Download Reel</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
