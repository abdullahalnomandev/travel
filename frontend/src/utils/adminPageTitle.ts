import { ADMIN_NAV_SECTIONS } from "@/components/admin-dashboard/admin-sidebar";
import { ADMIN_TOURS_SECTION_LABEL } from "@/utils/adminToursLabel";

/** Page titles that differ from sidebar labels or aren’t in nav */
const TITLE_BY_PATH: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/wallet": "Platform Wallet",
  "/admin/coupons": "Coupon Codes",
  "/admin/reviews": "Reviews & Ratings",
  "/admin/bokun": "API Credentials",
  "/admin/blog/comments": "Blog comments",
  "/admin/blog/new": "New blog post",
  "/admin/logs": "Activity Log",
  "/admin/messages": "Support Messages",
  "/admin/newsletter": "Newsletter",
  "/admin/notifications": "Notifications",
  "/admin/analytics": "Analytics",
  "/admin/payments": "Payments",
  "/admin/managers": "Managers",
  "/admin/profile": "Profile",
  "/admin/settings": "Settings",
  "/admin/tours": ADMIN_TOURS_SECTION_LABEL,
};

function titleForNestedPath(path: string, baseHref: string): string {
  if (baseHref === "/admin/orders") return "Order details";
  if (baseHref === "/admin/tours") {
    if (path.endsWith("/edit")) return "Edit tour";
    return "Tour details";
  }
  if (baseHref === "/admin/blog") return "Blog post";
  return "Details";
}

export function getAdminPageTitle(pathname: string): string {
  const path = pathname.split("?")[0];

  if (TITLE_BY_PATH[path]) {
    return TITLE_BY_PATH[path];
  }

  for (const section of ADMIN_NAV_SECTIONS) {
    for (const item of section.items) {
      const href = item.href.split("?")[0];
      if (path === href) {
        return TITLE_BY_PATH[path] ?? item.label;
      }
      if (href !== "/admin" && href !== "/" && path.startsWith(`${href}/`)) {
        return titleForNestedPath(path, href);
      }
    }
  }

  return "Dashboard";
}
