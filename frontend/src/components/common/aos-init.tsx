'use client';

import { useEffect } from 'react';
import AOS from 'aos';
import 'aos/dist/aos.css';

export default function AosInit() {
  useEffect(() => {
    AOS.init({
      duration: 800,     // animation duration in ms
      once: true,         // whether animation should happen only once - while scrolling down
      offset: 50,          // offset (in px) from the original trigger point
      easing: 'ease-out-cubic',
    });
  }, []);

  return null;
}