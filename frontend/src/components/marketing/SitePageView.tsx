import SitePageContent from "@/components/marketing/SitePageContent";
import type { SitePage } from "@/lib/site-pages";

export default function SitePageView({ page }: { page: SitePage }) {
  return <SitePageContent page={page} />;
}
