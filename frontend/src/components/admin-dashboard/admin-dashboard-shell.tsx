'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import AdminSidebar from './admin-sidebar';
import AdminHeader from './admin-header';
import AdminAccessGuard from './admin-access-guard';
import AdminImpersonationBanner from './admin-impersonation-banner';
import AdminAuthLoading from './admin-auth-loading';
import { AdminHeaderTitleProvider } from './admin-header-title';
import { AdminCommandPaletteProvider } from './admin-command-palette';
import AdminRippleProvider from './admin-ripple-provider';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import { canAccessAdminArea } from '@/utils/adminAccess';
import { LOGOUT_REDIRECT_KEY } from '@/hooks/useLogout';
import { publicHomePath } from '@/lib/auth/paths';

const SIDEBAR_COLLAPSED_KEY = 'admin-sidebar-collapsed';

function AdminDashboardContent({ children, sidebarOpen, setSidebarOpen }) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      if (stored === '1') setSidebarCollapsed(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleSidebarCollapsed = () => {
    const scrollY = window.scrollY;
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
    requestAnimationFrame(() => {
      window.scrollTo(0, scrollY);
    });
  };

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname, setSidebarOpen]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [sidebarOpen, setSidebarOpen]);

  return (
    <AdminRippleProvider>
      <AdminCommandPaletteProvider>
        <AdminHeaderTitleProvider>
          <div
            className="admin-dashboard relative min-h-screen"
            data-nav-collapsed={sidebarCollapsed ? 'true' : 'false'}
          >
            <Suspense
              fallback={
                <div
                  className="hidden shrink-0 lg:block"
                  style={{ width: sidebarCollapsed ? 'var(--admin-nav-mini-width)' : 'var(--admin-nav-width)' }}
                  aria-hidden
                />
              }
            >
              <AdminSidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                collapsed={sidebarCollapsed}
                onToggleCollapsed={toggleSidebarCollapsed}
              />
            </Suspense>

            <AdminHeader onMenuClick={() => setSidebarOpen(true)} sidebarCollapsed={sidebarCollapsed} />

            <main className="admin-dashboard-main min-h-screen flex-1 pb-10 lg:pb-[60px]">
              <div className="mx-auto w-full max-w-[1600px]">
                <AdminImpersonationBanner />
                <Suspense
                  fallback={
                    <div className="admin-text-muted flex min-h-[40vh] items-center justify-center text-sm">
                      Loading...
                    </div>
                  }
                >
                  <AdminAccessGuard>{children}</AdminAccessGuard>
                </Suspense>
              </div>
            </main>
          </div>
        </AdminHeaderTitleProvider>
      </AdminCommandPaletteProvider>
    </AdminRippleProvider>
  );
}

export default function AdminDashboardShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, token, isReady, isLoading } = useAdminAccess();
  const hasAdminAccess = Boolean(token) && canAccessAdminArea(user);

  useEffect(() => {
    if (!isReady || isLoading) return;

    if (!hasAdminAccess) {
      const logoutTarget = sessionStorage.getItem(LOGOUT_REDIRECT_KEY);
      if (logoutTarget) {
        sessionStorage.removeItem(LOGOUT_REDIRECT_KEY);
        window.location.replace(logoutTarget);
        return;
      }
      window.location.replace(publicHomePath());
    }
  }, [isReady, isLoading, hasAdminAccess]);

  if (!isReady || isLoading || !hasAdminAccess) {
    return <AdminAuthLoading />;
  }

  return (
    <AdminDashboardContent sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}>
      {children}
    </AdminDashboardContent>
  );
}
