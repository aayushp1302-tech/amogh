"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { Phone, Mail, Compass, Calculator } from "lucide-react";

type NavTabId = "catalog" | "calc" | "call" | "inquire";

const HIDDEN_PREFIXES = ["/portal-7492018471058291", "/admin", "/login"];

export default function MobileBottomBar() {
  const pathname = usePathname();
  const [transientId, setTransientId] = useState<NavTabId | null>(null);
  const [tappedId, setTappedId] = useState<NavTabId | null>(null);
  const [isCalcInView, setIsCalcInView] = useState<boolean>(false);
  const transientTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapRippleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isHidden = HIDDEN_PREFIXES.some((prefix) => pathname?.startsWith(prefix));

  const clearTimers = useCallback(() => {
    if (transientTimerRef.current) {
      clearTimeout(transientTimerRef.current);
      transientTimerRef.current = null;
    }
    if (tapRippleTimerRef.current) {
      clearTimeout(tapRippleTimerRef.current);
      tapRippleTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Observe #calculator visibility on Home & Products pages so 2nd tab highlights smoothly
  useEffect(() => {
    if (isHidden) return;
    if (pathname !== "/" && pathname !== "/products") {
      setIsCalcInView(false);
      return;
    }

    if (typeof window !== "undefined" && window.location.hash === "#calculator") {
      setIsCalcInView(true);
    }

    const calcEl = document.getElementById("calculator");
    if (!calcEl) {
      setIsCalcInView(false);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsCalcInView(entry.isIntersecting);
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(calcEl);
    return () => observer.disconnect();
  }, [pathname, isHidden]);

  const triggerFeedback = useCallback((id: NavTabId, durationMs = 1200) => {
    if (transientTimerRef.current) {
      clearTimeout(transientTimerRef.current);
    }
    if (tapRippleTimerRef.current) {
      clearTimeout(tapRippleTimerRef.current);
    }

    setTransientId(id);
    setTappedId(id);

    tapRippleTimerRef.current = setTimeout(() => {
      setTappedId((prev) => (prev === id ? null : prev));
    }, 450);

    transientTimerRef.current = setTimeout(() => {
      setTransientId((prev) => (prev === id ? null : prev));
    }, durationMs);
  }, []);

  if (isHidden) return null;

  const handleCalcClick = (e: React.MouseEvent) => {
    triggerFeedback("calc", 1400);
    if (pathname === "/" || pathname === "/products") {
      e.preventDefault();
      const calcEl = document.getElementById("calculator");
      if (calcEl) {
        calcEl.scrollIntoView({ behavior: "smooth", block: "start" });
        setIsCalcInView(true);
      }
    }
  };

  const routeActiveId: NavTabId | null =
    isCalcInView
      ? "calc"
      : pathname === "/products"
        ? "catalog"
        : pathname === "/contact"
          ? "inquire"
          : null;

  const activeId: NavTabId | null = transientId ?? routeActiveId;

  const navItems: Array<{
    id: NavTabId;
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    isExternal?: boolean;
    onClick?: (e: React.MouseEvent) => void;
  }> = [
    {
      id: "catalog",
      label: "Catalog",
      href: "/products",
      icon: Compass,
      onClick: () => triggerFeedback("catalog", 900),
    },
    {
      id: "calc",
      label: "RFQ Calc",
      href: "/#calculator",
      icon: Calculator,
      onClick: handleCalcClick,
    },
    {
      id: "call",
      label: "Call Desk",
      href: "tel:+917566512966",
      icon: Phone,
      isExternal: true,
      onClick: () => triggerFeedback("call", 1500),
    },
    {
      id: "inquire",
      label: "Inquire",
      href: "/contact",
      icon: Mail,
      onClick: () => triggerFeedback("inquire", 900),
    },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] px-3 py-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-xl transform-gpu will-change-transform transition-colors"
    >
      <LayoutGroup id="mobile-bottom-nav">
        <div className="grid grid-cols-4 gap-1.5 items-center max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isCurrent = activeId === item.id;
            const isTapped = tappedId === item.id;

            const inner = (
              <motion.div
                whileTap={{ scale: 0.9 }}
                transition={{ type: "spring", stiffness: 520, damping: 28 }}
                className="relative flex flex-col items-center justify-center py-2 px-1 rounded-xl cursor-pointer select-none overflow-hidden touch-manipulation"
              >
                {/* Sliding Active Indicator Pill */}
                <AnimatePresence initial={false}>
                  {isCurrent && (
                    <motion.div
                      key="active-pill"
                      layoutId="mobileBottomIndicator"
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 30,
                        mass: 0.8,
                      }}
                      className="absolute inset-0 bg-[var(--text-pure)] rounded-xl shadow-sm transform-gpu"
                    />
                  )}
                </AnimatePresence>

                {/* Subtle Radial Tap Pulse (guaranteed feedback on every button tap) */}
                <AnimatePresence>
                  {isTapped && (
                    <motion.span
                      key={`ripple-${item.id}`}
                      initial={{ opacity: 0.35, scale: 0.5 }}
                      animate={{ opacity: 0, scale: 1.45 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.42, ease: "easeOut" }}
                      className="pointer-events-none absolute inset-1 rounded-xl bg-cyan-400/25 transform-gpu"
                    />
                  )}
                </AnimatePresence>

                {/* Icon & Label (constant font weight prevents horizontal text jitter) */}
                <div
                  className={`relative z-10 flex flex-col items-center justify-center font-semibold transition-colors duration-200 ${
                    isCurrent
                      ? "text-[var(--bg-canvas)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-pure)]"
                  }`}
                >
                  <motion.div
                    animate={
                      isCurrent
                        ? { y: -1, scale: 1.12 }
                        : { y: 0, scale: 1 }
                    }
                    transition={{
                      type: "spring",
                      stiffness: 420,
                      damping: 24,
                    }}
                    className="transform-gpu"
                  >
                    <Icon className="w-4 h-4 mb-0.5" />
                  </motion.div>
                  <span className="text-[10px] tracking-tight leading-none mt-0.5">
                    {item.label}
                  </span>
                </div>
              </motion.div>
            );

            if (item.isExternal) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onPointerDown={() => triggerFeedback(item.id, 1500)}
                  onClick={item.onClick}
                  className="focus:outline-none block rounded-xl"
                >
                  {inner}
                </a>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                onPointerDown={() => triggerFeedback(item.id, 1200)}
                onClick={item.onClick}
                className="focus:outline-none block rounded-xl"
              >
                {inner}
              </Link>
            );
          })}
        </div>
      </LayoutGroup>
    </nav>
  );
}
