import { defaultLocale } from "@/lib/dictionaries";
import TrackOrderContent from "@/components/checkout/TrackOrderContent";

export default function OrderTrackRootPage() {
  return <TrackOrderContent lang={defaultLocale} />;
}
