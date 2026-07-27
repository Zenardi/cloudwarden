"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { SubscriptionScopeProvider } from "../lib/subscriptionScope";
import AuthGate from "./AuthGate";
import Brand from "./Brand";
import Sidebar, { MenuIcon } from "./Nav";

const COLLAPSE_KEY = "cw.sidebar.collapsed";

/**
 * App shell: a grid of grouped left sidebar + content. Owns the desktop
 * collapse preference (persisted) and the mobile drawer state. The `/login`
 * route renders chrome-less (no sidebar) so the unauthenticated screen stays
 * clean and there's no redirect-loop surface.
 */
export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const noChrome = pathname === "/login";

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  // True while the drawer has been opened, so we only pull focus back to the
  // hamburger on a real close (never on first mount).
  const drawerWasOpen = useRef(false);

  // Restore the collapse preference after mount (avoids SSR hydration mismatch).
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      /* localStorage unavailable — keep default */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [collapsed, hydrated]);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock body scroll while the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  // Trap keyboard focus inside the open drawer and close it on Escape — a modal
  // dialog must not leak focus to the (inert) page behind it (WCAG 2.4.3/2.1.2).
  useEffect(() => {
    if (!mobileOpen) return;
    const drawer = shellRef.current?.querySelector<HTMLElement>(".sidebar");
    if (!drawer) return;
    const focusable = () =>
      Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
    // Land focus on the close affordance so the keyboard starts inside the drawer.
    (drawer.querySelector<HTMLElement>(".drawer-close") ?? focusable()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const els = focusable();
      if (els.length === 0) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  // Restore focus to the hamburger when the drawer closes, so keyboard/AT users
  // return to where they were rather than the top of the document.
  useEffect(() => {
    if (mobileOpen) {
      drawerWasOpen.current = true;
    } else if (drawerWasOpen.current) {
      drawerWasOpen.current = false;
      hamburgerRef.current?.focus();
    }
  }, [mobileOpen]);

  // One scope provider wraps every route (M16), so switching accounts in the sidebar
  // re-scopes the whole app and the selection survives client-side navigation. It sits
  // outside the noChrome branch so toggling to/from `/login` doesn't remount it.
  if (noChrome) {
    return (
      <SubscriptionScopeProvider>
        <div className="app-shell" data-nochrome="true">
          <main className="content">
            <div className="container">
              <AuthGate>{children}</AuthGate>
            </div>
          </main>
        </div>
      </SubscriptionScopeProvider>
    );
  }

  return (
    <SubscriptionScopeProvider>
      <div
        className="app-shell"
        ref={shellRef}
        data-collapsed={collapsed ? "true" : "false"}
        data-mobile-open={mobileOpen ? "true" : "false"}
      >
        <div className="mobile-bar">
          <button
            ref={hamburgerRef}
            className="hamburger"
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <MenuIcon />
          </button>
          <span className="mobile-brand">
            <Brand variant="lockup" size={20} />
          </span>
        </div>

        <div className="scrim" onClick={() => setMobileOpen(false)} aria-hidden />

        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <main className="content">
          <div className="container">
            <AuthGate>{children}</AuthGate>
          </div>
        </main>
      </div>
    </SubscriptionScopeProvider>
  );
}
