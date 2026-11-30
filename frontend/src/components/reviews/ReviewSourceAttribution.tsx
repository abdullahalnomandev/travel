import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";

type Props = {
  sourceName?: string | null;
  sourceUrl?: string | null;
  sourceLogo?: string | null;
  className?: string;
};

export default function ReviewSourceAttribution({
  sourceName,
  sourceUrl,
  sourceLogo,
  className = "",
}: Props) {
  const name = String(sourceName ?? "").trim();
  if (!name) return null;

  const href = String(sourceUrl ?? "").trim();
  const logo = String(sourceLogo ?? "").trim();

  let nameNode: ReactNode = (
    <span className="font-semibold text-zinc-800">{name}</span>
  );
  if (href) {
    nameNode = (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-semibold text-zinc-800 underline-offset-2 transition hover:text-zinc-950 hover:underline"
      >
        {name}
        <ExternalLink className="size-3 shrink-0 opacity-50" aria-hidden />
      </a>
    );
  }

  return (
    <div
      className={`inline-flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-zinc-600 ${className}`.trim()}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo}
          alt=""
          className="size-[18px] shrink-0 rounded-sm object-contain"
          loading="lazy"
        />
      ) : null}
      {nameNode}
    </div>
  );
}
