'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

type AdminHeaderTitleContextValue = {
  override: string | null;
  setOverride: (title: string | null) => void;
};

const AdminHeaderTitleContext = createContext<AdminHeaderTitleContextValue | null>(null);

export function AdminHeaderTitleProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<string | null>(null);
  const value = useMemo(() => ({ override, setOverride }), [override]);
  return (
    <AdminHeaderTitleContext.Provider value={value}>{children}</AdminHeaderTitleContext.Provider>
  );
}

export function useAdminHeaderTitleOverride(): string | null {
  return useContext(AdminHeaderTitleContext)?.override ?? null;
}

/** Set the shell header title for this page (e.g. tour name). Clears on unmount. */
export function useAdminHeaderTitle(title: string | null | undefined) {
  const ctx = useContext(AdminHeaderTitleContext);

  useEffect(() => {
    if (!ctx) return undefined;
    ctx.setOverride(title ?? null);
    return () => ctx.setOverride(null);
  }, [ctx, title]);
}
