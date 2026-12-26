"use client";

import Link from "next/link";
import { Map, ExternalLink } from "lucide-react";
import { trackGAEvent } from "@/lib/analytics";

export default function PlaceActions({
  slug,
  google,
  village,
}: {
  slug: string;
  google: string;
  village?: number;
}) {
  const id = slug + (village === undefined ? "" : "~" + village);
  return (
    <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
      <Link
        href={"/map?places=" + encodeURIComponent(id)}
        prefetch={false}
        onClick={() =>
          trackGAEvent("map_marker_click", { source: "place_actions", item_name: slug })
        }
        className="rounded-xl min-h-11 flex items-center justify-center gap-1.5 bg-[#2d6a4f] hover:bg-[#204e3a] text-white"
      >
        <Map size={15} />
        Open in map
      </Link>
      <a
        href={google}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          trackGAEvent("outbound_directions_click", { source: "google_maps", item_name: slug })
        }
        className="rounded-xl min-h-11 flex items-center justify-center gap-1.5 border border-[#cadbc7] text-[#204e3a] bg-white hover:bg-[#edf3eb]"
      >
        Google Maps
        <ExternalLink size={13} />
      </a>
    </div>
  );
}
