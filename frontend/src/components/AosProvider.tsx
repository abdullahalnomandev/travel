"use client";

import { useEffect } from "react";
import AOS from "aos";
import "aos/dist/aos.css";
import { refreshAos, setAosInstance } from "@/lib/aos";

export default function AosProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setAosInstance(AOS);
    AOS.init({
      duration: 780,
      easing: "ease-out-cubic",
      once: true,
      offset: 56,
      delay: 0,
      disable: reduced,
    });
    refreshAos();

    return () => {
      setAosInstance(null);
    };
  }, []);

  return children;
}
