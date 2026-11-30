'use client';

import Link from "next/link";
import SiteLogo from "./site-logo";
import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { IconHeart, IconSearch, IconUserCircle, IconLogout2, IconUser } from '@tabler/icons-react';
import LoginRegister from "./login-register";
import SearchModal from "./search-moda";


const Header = () => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const pathname = usePathname();
  const router = useRouter();

  console.log(currentUser)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const syncAuth = () => {
      if (typeof window === "undefined") return;
      const rawUser = localStorage.getItem("user");
      if (!rawUser) {
        setCurrentUser(null);
        return;
      }

      try {
        setCurrentUser(JSON.parse(rawUser));
      } catch {
        localStorage.removeItem("user");
        setCurrentUser(null);
      }
    };

    syncAuth();
    window.addEventListener("storage", syncAuth);
    window.addEventListener("auth-changed", syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("auth-changed", syncAuth);
    };
  }, []);

  const navItems = [
    { label: "Home", href: "/" },
    { label: "Tours", href: "/tours" },
    { label: "Order Track", href: "/order-track" },
    { label: "Blog", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ];

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handProfileClick = () => {

    if (currentUser?.role === 'user') {
      router.push('/user/profile');
    }
    else if (currentUser?.role === 'admin' || currentUser?.role === 'manager') {
      router.push('/admin');
    } else {
      router.push('/en/account');
    }
  }

  return (
    <div>
      <header
        className={`fixed top-0 z-50 w-full transition-all duration-300 bg-black/40 backdrop-blur-md shadow-sm `}
      >
        <div className="relative w-full sm:py-2">
          <nav className="relative container mx-auto flex items-center justify-between px-5 sm:py-2 py-2">
            {/* Logo */}
            <Link href="/" className="group flex items-center">
              <SiteLogo
                className="pointer-events-none h-11 w-auto max-w-[200px] object-contain sm:h-14 sm:max-w-[260px]"
                priority
              />
            </Link>

            {/* Desktop Navigation */}
            <ul className="hidden items-center gap-2 md:flex">
              {navItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className={`group relative rounded-full px-5 py-2 text-base font-medium transition-all duration-300 hover:text-primary ${active ? "text-primary" : "text-white"
                        }`}
                    >
                      <span className="relative z-10">{item.label}</span>

                      {/* Bottom Glow */}
                      <span
                        className={`absolute bottom-0 left-1/2 h-0.5 -translate-x-1/2 rounded-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-300 group-hover:w-full ${active ? "w-full" : "w-0"
                          }`}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>

            {/* CTA Button */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-3 lg:gap-5">
                <button
                  type="button"
                  onClick={() => setSearchModalOpen(true)}
                  aria-label="Open search"
                  className="flex items-center justify-center"
                >
                  <IconSearch className="cursor-pointer text-white" size={25} stroke={2} />
                </button>
                <Link href="/user/favorites">
                  <IconHeart className="cursor-pointer text-white" size={25} stroke={2} />
                </Link>
                {currentUser ? (
                  <button
                    type="button"
                    onClick={handProfileClick}
                    aria-label="Profile"
                    className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/15"
                  >
                    <span className="max-w-24 truncate">
                      {currentUser.name || currentUser.email}
                    </span>
                    {/* <IconLogout2 size={18} stroke={2} /> */}
                    <IconUser stroke={2} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    aria-label="Open login"
                    className="flex items-center justify-center"
                  >
                    <IconUserCircle className="cursor-pointer text-white" size={25} stroke={2} />
                  </button>
                )}
              </div>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setOpen(!open)}
                className="flex h-11 w-11 my-1 items-center justify-center rounded-xl  md:hidden"
                aria-label="Toggle menu"
              >
                <div className="space-y-1.5">
                  <span
                    className={`block h-0.5 w-6 bg-gray-100 transition-all duration-300 ${open ? "translate-y-2 rotate-45" : ""
                      }`}
                  />
                  <span
                    className={`block h-0.5 w-6 bg-gray-100 transition-all duration-300 ${open ? "opacity-0" : ""
                      }`}
                  />
                  <span
                    className={`block h-0.5 w-6 bg-gray-100 transition-all duration-300 ${open ? "-translate-y-2 -rotate-45" : ""
                      }`}
                  />
                </div>
              </button>
            </div>
          </nav>

          {/* Mobile Navigation */}
          <div
            className={`overflow-hidden border-t border-gray-200 bg-black/50 backdrop-blur-xl transition-all duration-500 md:hidden ${open ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
              }`}
          >
            <ul className="space-y-2 px-5 py-5">
              {navItems.map((item, index) => {
                const active = isActive(item.href);
                return (
                  <li
                    key={item.label}
                    className="transition-all duration-500"
                    style={{
                      transitionDelay: open ? `${index * 80}ms` : "0ms",
                    }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`block rounded-2xl border px-5 py-3 transition-all duration-300 hover:text-primary ${active
                        ? "border-primary bg-primary/10 text-primary font-semibold"
                        : "border-gray-200 bg-gray-50 text-black"
                        }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}

              <li className="pt-3">
                <Link
                  href="/contact"
                  onClick={() => setOpen(false)}
                  className="block rounded-2xl bg-primary px-5 py-3 text-center font-semibold text-white transition-transform duration-300 hover:scale-[1.02]"
                >
                  Get Started
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </header>

      {/* Login / Register modal */}
      <LoginRegister
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />

      {/* Search modal */}
      <SearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </div>
  );
};

export default Header;
