'use client';

import { useEffect, useState } from 'react';
import { getStoredToken } from '@/utils/auth';

export function useAuthToken() {
  const [token, setToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setToken(getStoredToken());
    setIsReady(true);

    const handleAuthChange = () => {
      setToken(getStoredToken());
    };

    window.addEventListener('auth-changed', handleAuthChange);
    return () => window.removeEventListener('auth-changed', handleAuthChange);
  }, []);

  return { token, isReady };
}
