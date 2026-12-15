/** A pulsing "Live" chip: the panel updates by itself when an order arrives. */
export function LiveBadge({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
        dark ? "bg-white/10 text-zinc-200 ring-1 ring-white/10" : "bg-white text-zinc-600 shadow-2xs ring-1 ring-zinc-200"
      }`}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-lime-500" />
      </span>
      Live
    </span>
  );
}
