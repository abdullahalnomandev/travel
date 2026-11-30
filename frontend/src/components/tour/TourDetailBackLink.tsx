import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useSearchParams } from "next/navigation";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import {
  buildTransferReturnHref,
  buildTransportReturnHref,
} from "@/components/transfer/transfer-search";

export default function TourDetailBackLink({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const searchParams = useSearchParams();
  const sp = Object.fromEntries(searchParams.entries());
  const fromTransport = searchParams.get("from_transport") === "1";
  const fromTransfer = searchParams.get("from_transfer") === "1";
  const href = fromTransport
    ? buildTransportReturnHref(lang, sp, dict)
    : fromTransfer
      ? buildTransferReturnHref(lang, sp, dict)
      : localeHref(lang, "/tour");
  const label = fromTransport || fromTransfer
    ? (dict.transferPage.backToTransfers ?? "Back to transfers")
    : dict.tourPage.detail.backToTours;

  return (
    <Link
      href={href}
      className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-600 transition hover:text-zinc-900"
    >
      <ArrowLeft className="size-4 shrink-0" aria-hidden />
      {label}
    </Link>
  );
}
