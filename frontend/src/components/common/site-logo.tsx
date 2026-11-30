import { SITE_LOGO } from "@/config/site-brand";
import { cn } from "@/lib/utils";

type SiteLogoProps = {
  className?: string;
  priority?: boolean;
  /** White wordmark + gold mark for dark backgrounds (transparent SVG). */
  onDark?: boolean;
  decorative?: boolean;
};

export default function SiteLogo({
  className,
  priority = false,
  onDark = false,
  decorative = false,
}: SiteLogoProps) {
  return (
    <img
      src={onDark ? SITE_LOGO.srcOnDark : SITE_LOGO.src}
      alt={decorative ? "" : SITE_LOGO.alt}
      width={238}
      height={200}
      className={cn(
        "block w-auto max-w-full bg-transparent object-contain object-left",
        className,
      )}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}
