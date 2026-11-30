"use client";

import { useEffect, useMemo, useState } from "react";
import { Heart, Link2, Share2 } from "lucide-react";
import { toast } from "react-toastify";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useTourFavorite,
  type TourFavoriteToastMessages,
} from "@/hooks/useTourFavorite";
import { copyTextToClipboard } from "@/utils/copyToClipboard";
import { cn } from "@/lib/utils";

function buildShareUrl(title: string, pageUrl: string) {
  const encodedUrl = encodeURIComponent(pageUrl);
  const encodedTitle = encodeURIComponent(title);
  return {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title} ${pageUrl}`)}`,
    email: `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(`${title}\n\n${pageUrl}`)}`,
  };
}

type ShareCopy = {
  copyLink: string;
  linkCopied: string;
  linkCopyFailed: string;
  shareOnFacebook: string;
  shareOnX: string;
  shareOnWhatsApp: string;
  shareByEmail: string;
  shareWithDevice: string;
};

export default function TourDetailHeaderActions({
  tourId,
  tourTitle,
  shareLabel,
  wishlistLabel,
  savedWishlistLabel,
  favoriteMessages,
  shareCopy,
}: {
  tourId: string;
  tourTitle: string;
  shareLabel: string;
  wishlistLabel: string;
  savedWishlistLabel: string;
  favoriteMessages: TourFavoriteToastMessages;
  shareCopy: ShareCopy;
}) {
  const [shareOpen, setShareOpen] = useState(false);
  const [pageUrl, setPageUrl] = useState("");
  const { isFavorited, toggleFavorite, isUpdating } = useTourFavorite(
    tourId,
    favoriteMessages,
  );

  useEffect(() => {
    setPageUrl(window.location.href);
  }, []);

  const shareLinks = useMemo(() => {
    if (!pageUrl) return null;
    return buildShareUrl(tourTitle, pageUrl);
  }, [pageUrl, tourTitle]);

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const onNativeShare = async () => {
    if (!canNativeShare || !pageUrl) return;
    try {
      await navigator.share({ title: tourTitle, url: pageUrl });
      setShareOpen(false);
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        toast.error(shareCopy.linkCopyFailed);
      }
    }
  };

  const onCopyLink = async () => {
    if (!pageUrl) {
      toast.error(shareCopy.linkCopyFailed);
      return;
    }
    const ok = await copyTextToClipboard(pageUrl);
    if (ok) {
      toast.success(shareCopy.linkCopied);
      setShareOpen(false);
    } else {
      toast.error(shareCopy.linkCopyFailed);
    }
  };

  const actionBtnClass =
    "inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:pointer-events-none disabled:opacity-60 cursor-pointer";

  return (
    <div className="flex items-center gap-2 sm:mt-0 mt-2">
      <DropdownMenu open={shareOpen} onOpenChange={setShareOpen}>
        <DropdownMenuTrigger asChild>
          <button type="button" className={actionBtnClass}>
            <Share2 className="size-4" aria-hidden />
            {shareLabel}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[11rem]">
          {canNativeShare ? (
            <DropdownMenuItem
              className="cursor-pointer"
              onSelect={() => {
                void onNativeShare();
              }}
            >
              <Share2 className="size-4" aria-hidden />
              {shareCopy.shareWithDevice}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            className="cursor-pointer"
            onSelect={() => {
              void onCopyLink();
            }}
          >
            <Link2 className="size-4" aria-hidden />
            {shareCopy.copyLink}
          </DropdownMenuItem>
          {shareLinks ? (
            <>
              <DropdownMenuItem asChild>
                <a
                  href={shareLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex cursor-pointer items-center gap-2"
                >
                  {shareCopy.shareOnFacebook}
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a
                  href={shareLinks.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex cursor-pointer items-center gap-2"
                >
                  {shareCopy.shareOnX}
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a
                  href={shareLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex cursor-pointer items-center gap-2"
                >
                  {shareCopy.shareOnWhatsApp}
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={shareLinks.email} className="flex cursor-pointer items-center gap-2">
                  {shareCopy.shareByEmail}
                </a>
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <button
        type="button"
        onClick={() => void toggleFavorite()}
        disabled={isUpdating}
        aria-pressed={isFavorited}
        aria-label={isFavorited ? savedWishlistLabel : wishlistLabel}
        title={isFavorited ? savedWishlistLabel : wishlistLabel}
        className={cn(
          "inline-flex size-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-50 disabled:pointer-events-none disabled:opacity-60 cursor-pointer",
          isFavorited && "border-[var(--accent)]/30 bg-[var(--accent)]/5 text-[var(--accent)]",
        )}
      >
        <Heart
          className={cn("size-4", isFavorited && "fill-current")}
          aria-hidden
        />
      </button>
    </div>
  );
}
