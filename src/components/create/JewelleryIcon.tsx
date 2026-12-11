import type { JewelleryCategoryId } from "@/lib/agent/photo-options";

/** Simple line icons for the jewellery types (24×24, currentColor). */
const PATHS: Record<JewelleryCategoryId, React.ReactNode> = {
  necklace: (
    <>
      <path d="M4 3c0 7.5 3.6 11.5 8 11.5S20 10.5 20 3" />
      <path d="M12 14.5c-1.6 2.3-2.4 3.6-2.4 4.7a2.4 2.4 0 0 0 4.8 0c0-1.1-.8-2.4-2.4-4.7Z" />
    </>
  ),
  earrings: (
    <>
      <path d="M12 2v2.5" />
      <circle cx="12" cy="6.5" r="1.6" />
      <path d="M6.5 15a5.5 5.5 0 0 1 11 0Z" />
      <path d="M8.5 17.5v2M12 17.5v3.5M15.5 17.5v2" />
    </>
  ),
  ring: (
    <>
      <circle cx="12" cy="15" r="6" />
      <path d="M9.5 6.5 12 3l2.5 3.5L12 9Z" />
    </>
  ),
  bangles: (
    <>
      <ellipse cx="12" cy="9" rx="8" ry="3" />
      <ellipse cx="12" cy="15" rx="8" ry="3" />
    </>
  ),
  bracelet: (
    <>
      <path d="M3.5 10c2 5 15 5 17 0" />
      <circle cx="5" cy="12.5" r="1.4" />
      <circle cx="9" cy="14.6" r="1.4" />
      <circle cx="15" cy="14.6" r="1.4" />
      <circle cx="19" cy="12.5" r="1.4" />
    </>
  ),
  pendant: (
    <>
      <path d="m5 3 7 8.5L19 3" />
      <path d="M12 11.5c-2 3-3 4.6-3 6a3 3 0 0 0 6 0c0-1.4-1-3-3-6Z" />
    </>
  ),
  set: (
    <>
      <path d="M6 3c0 6 2.7 9 6 9s6-3 6-9" />
      <path d="M12 12v2.5" />
      <circle cx="12" cy="16" r="1.5" />
      <path d="M3 6v2.5M21 6v2.5" />
      <path d="M3 11a1.2 1.2 0 1 0 0 .01M21 11a1.2 1.2 0 1 0 0 .01" />
    </>
  ),
  maang_tikka: (
    <>
      <path d="M12 2v8" />
      <circle cx="12" cy="15" r="4.5" />
      <circle cx="12" cy="15" r="1.5" />
      <path d="M12 19.5V22" />
    </>
  ),
  nose_ring: (
    <>
      <path d="M16.5 8.5a6 6 0 1 1-4.5-2" />
      <circle cx="16.5" cy="6.5" r="1.6" />
    </>
  ),
  anklet: (
    <>
      <path d="M3 10c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0 3-1.6 4.5 0 3 1.6 4.5 0" />
      <circle cx="6" cy="14" r="1.2" />
      <circle cx="12" cy="14" r="1.2" />
      <circle cx="18" cy="14" r="1.2" />
    </>
  ),
  mangalsutra: (
    <>
      <path d="M4 3c0 6.5 3.6 10 8 10s8-3.5 8-10" strokeDasharray="1.2 2.2" />
      <path d="M9.5 15.5h5l-2.5 5Z" />
    </>
  ),
  other: (
    <>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
      <path d="m8 8 1.5 1.5M14.5 14.5 16 16M16 8l-1.5 1.5M9.5 14.5 8 16" />
    </>
  ),
};

export function JewelleryIcon({ id, className = "size-8" }: { id: JewelleryCategoryId; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" className={className}>
      {PATHS[id]}
    </svg>
  );
}
