'use client';

import Link from 'next/link';
import SiteLogo from '@/components/common/site-logo';
import {
  ADMIN_SIDEBAR_LOGO_CLASSNAME,
  ADMIN_SIDEBAR_LOGO_COLLAPSED_CLASSNAME,
  SITE_BRAND,
} from '@/config/site-brand';

type AdminSidebarLogoProps = {
  href: string;
  collapsed?: boolean;
  onNavigate?: () => void;
};

export default function AdminSidebarLogo({
  href,
  collapsed = false,
  onNavigate,
}: AdminSidebarLogoProps) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="flex w-full items-center justify-center overflow-visible py-0.5"
      title={SITE_BRAND.name}
    >
      <SiteLogo
        className={
          collapsed
            ? ADMIN_SIDEBAR_LOGO_COLLAPSED_CLASSNAME
            : ADMIN_SIDEBAR_LOGO_CLASSNAME
        }
      />
    </Link>
  );
}
