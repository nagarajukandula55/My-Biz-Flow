"use client";

import { useState, useTransition, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut, Loader2 } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { getIconComponent } from "@/lib/designer/icons";
import { signOutAction } from "@/app/login/actions";
import { ThemeToggle } from "./ThemeToggle";
import { AlertsBell } from "./AlertsBell";
import type { Alert } from "@/lib/alerts";

export type NavDotVariant = "teal" | "amber" | "neutral";

export type NavSubItem = {
  key: string;
  label: string;
  /** Path segment(s) relative to /partner/[partnerId]/, e.g. "billing/new". */
  href: string;
  /** Optional heading rendered above the first sub-item of each run sharing it. */
  section?: string;
  /**
   * One extra level of nesting — a sub-item that is itself a group
   * (e.g. "Masters" collecting Brands/Models/Solutions/etc.) rather than
   * a single page. Rendered as a further-indented expand/collapse list.
   */
  subItems?: NavSubItem[];
};

export type NavItem = {
  key: string;
  label: string;
  dot: NavDotVariant;
  /** Super-Admin-set icon override (src/lib/designer/icons.ts key) — falls back to the dot when unset. */
  icon?: string;
  /** Path segment(s) relative to /partner/[partnerId]/. Defaults to `key`. */
  href?: string;
  subItems?: NavSubItem[];
};

export type NavGroup = {
  title: string;
  items: NavItem[];
};

const DOT_CLASS: Record<NavDotVariant, string> = {
  teal: "bg-teal",
  amber: "bg-accent",
  neutral: "bg-text-muted",
};

const ICON_CLASS: Record<NavDotVariant, string> = {
  teal: "text-teal",
  amber: "text-accent",
  neutral: "text-text-muted",
};

/**
 * The partner sidebar — lives in src/app/partner/[partnerId]/layout.tsx (a
 * shared layout), NOT inside AppShell/each page, so it persists across
 * client-side navigations instead of unmounting and remounting on every
 * click (which reset collapse state and caused a visible full-shell
 * flash — see AppShell.tsx's history). Active-state highlighting is
 * computed here from the current pathname rather than passed down as a
 * static server-computed flag, since one Sidebar instance now serves
 * every page in the partner section.
 */
export function Sidebar({
  partnerId,
  navGroups,
  alerts,
  logoDataUrl,
  partnerName,
}: {
  partnerId: string;
  navGroups: NavGroup[];
  /** Server-computed in the partner layout (computeAlerts) — see AlertsBell. */
  alerts: Alert[];
  /**
   * This partner's own uploaded logo (Settings > Business Details, stored
   * as a `data:` URL — see src/lib/partnerData.ts's updatePartnerLogo).
   * Null renders the app's own BrandLogo, same as before any partner has
   * uploaded one.
   */
  logoDataUrl?: string | null;
  /** This partner's own business name (Partner.businessName) — shown next
   * to the logo so it's clear which business is currently signed in,
   * since the same MyBizFlow app/branding is shared across every partner. */
  partnerName?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  // Plain <Link> gives no visual feedback between the click and the new
  // page's server render finishing, which read as "unresponsive" on a slow
  // connection (user report). Wrapping the actual navigation in a
  // transition lets each link show its own pending state (dimmed + a small
  // spinner) for exactly the link that was clicked, cleared automatically
  // once the transition (and the route's async render) settles.
  const [isPending, startTransition] = useTransition();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  function navigate(e: MouseEvent<HTMLAnchorElement>, href: string) {
    // Let modified clicks (open in new tab/window, middle-click) behave
    // exactly like a normal link — only intercept a plain left click.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (href === pathname) return;
    e.preventDefault();
    setPendingHref(href);
    startTransition(() => {
      router.push(href);
    });
  }

  function hrefFor(relative: string) {
    return `/partner/${partnerId}/${relative}`;
  }

  function isActive(relative: string) {
    const href = hrefFor(relative);
    return pathname === href || pathname === `${href}/` ||
      (relative === "logistics-service" && pathname.startsWith(`${href}/`));
  }

  /** True when `sub` or any of its nested subItems is the current page. */
  function subTreeActive(sub: NavSubItem): boolean {
    if (isActive(sub.href)) return true;
    return !!sub.subItems?.some((s) => subTreeActive(s));
  }

  // Groups start expanded; a user can collapse ones they don't need.
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  // Per-module sub-item lists start expanded only when a sub-item under
  // them is the current page.
  const [manuallyToggled, setManuallyToggled] = useState<Record<string, boolean>>({});

  function toggleGroup(title: string) {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  }

  function toggleItem(key: string) {
    setManuallyToggled((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <aside className="sticky top-0 flex h-screen w-64 flex-shrink-0 flex-col bg-sidebar-bg print:hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-4">
        <div className="flex min-w-0 items-center gap-2">
          {logoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a data: URL, not a file next/image can optimise.
            <img src={logoDataUrl} alt="Business logo" className="h-6 w-6 flex-shrink-0 rounded bg-white object-contain p-0.5" />
          ) : (
            <BrandLogo height={24} />
          )}
          {partnerName && (
            <span className="truncate text-sm font-semibold text-sidebar-text" title={partnerName}>
              {partnerName}
            </span>
          )}
        </div>
        <AlertsBell partnerId={partnerId} alerts={alerts} />
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 pb-4">
        {navGroups.map((group) => {
          const isCollapsed = collapsedGroups[group.title];
          return (
            <div key={group.title}>
              <button
                type="button"
                onClick={() => toggleGroup(group.title)}
                className="flex w-full items-center justify-between rounded-md px-1.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-sidebar-text-dim hover:text-sidebar-text"
              >
                {group.title}
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
                  strokeWidth={2.5}
                />
              </button>
              {!isCollapsed && (
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = getIconComponent(item.icon);
                    const itemRelative = item.href ?? item.key;
                    const itemHref = hrefFor(itemRelative);
                    const hasSubItems = item.subItems && item.subItems.length > 0;
                    const subActive = hasSubItems && item.subItems!.some((s) => isActive(s.href));
                    const active = isActive(itemRelative) || subActive;
                    const isExpanded = manuallyToggled[item.key] ?? subActive;
                    return (
                      <li key={item.key}>
                        <div
                          className={`group flex items-center gap-1 rounded-md pr-1 text-[13px] font-medium ${
                            active
                              ? "bg-sidebar-active text-sidebar-text"
                              : "text-sidebar-text-dim hover:bg-sidebar-active/60 hover:text-sidebar-text"
                          }`}
                        >
                          <Link
                            href={itemHref}
                            prefetch={false}
                            onClick={(e) => navigate(e, itemHref)}
                            className={`flex flex-1 items-center gap-2 px-2.5 py-1.5 ${
                              isPending && pendingHref === itemHref ? "opacity-50" : ""
                            }`}
                          >
                            {isPending && pendingHref === itemHref ? (
                              <Loader2
                                className={`h-3.5 w-3.5 flex-shrink-0 animate-spin ${ICON_CLASS[item.dot]}`}
                                strokeWidth={2.25}
                              />
                            ) : Icon ? (
                              <Icon
                                className={`h-3.5 w-3.5 flex-shrink-0 ${ICON_CLASS[item.dot]}`}
                                strokeWidth={2.25}
                              />
                            ) : (
                              <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${DOT_CLASS[item.dot]}`} />
                            )}
                            {item.label}
                          </Link>
                          {hasSubItems && (
                            <button
                              type="button"
                              onClick={() => toggleItem(item.key)}
                              aria-label={isExpanded ? "Collapse" : "Expand"}
                              className="rounded p-1 text-sidebar-text-dim hover:text-sidebar-text"
                            >
                              <ChevronDown
                                className={`h-3 w-3 transition-transform ${isExpanded ? "" : "-rotate-90"}`}
                                strokeWidth={2.5}
                              />
                            </button>
                          )}
                        </div>
                        {hasSubItems && isExpanded && (
                          <ul className="ml-4 mt-0.5 space-y-0.5 border-l border-sidebar-active/60 pl-3">
                            {item.subItems!.map((sub, subIndex) => {
                              const subHref = hrefFor(sub.href);
                              const active2 = isActive(sub.href);
                              const hasNested = sub.subItems && sub.subItems.length > 0;
                              const nestedActive = hasNested && sub.subItems!.some((s) => subTreeActive(s));
                              const nestedExpanded = manuallyToggled[sub.key] ?? nestedActive;
                              // One heading per RUN of consecutive sub-items
                              // sharing a section — modules whose sub-items
                              // carry no section render exactly as before.
                              const prevSection = item.subItems![subIndex - 1]?.section;
                              const showSection = !!sub.section && sub.section !== prevSection;
                              return (
                                <li key={sub.key}>
                                  {showSection && (
                                    <p
                                      className={`px-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wide text-sidebar-text-dim ${
                                        subIndex === 0 ? "" : "pt-2"
                                      }`}
                                    >
                                      {sub.section}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-1">
                                    <Link
                                      href={subHref}
                                      prefetch={false}
                                      onClick={(e) => navigate(e, subHref)}
                                      className={`flex flex-1 items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium ${
                                        active2 || nestedActive
                                          ? "text-sidebar-text"
                                          : "text-sidebar-text-dim hover:text-sidebar-text"
                                      } ${isPending && pendingHref === subHref ? "opacity-50" : ""}`}
                                    >
                                      {isPending && pendingHref === subHref && (
                                        <Loader2 className="h-3 w-3 flex-shrink-0 animate-spin" strokeWidth={2.5} />
                                      )}
                                      {sub.label}
                                    </Link>
                                    {hasNested && (
                                      <button
                                        type="button"
                                        onClick={() => toggleItem(sub.key)}
                                        aria-label={nestedExpanded ? "Collapse" : "Expand"}
                                        className="rounded p-1 text-sidebar-text-dim hover:text-sidebar-text"
                                      >
                                        <ChevronDown
                                          className={`h-3 w-3 transition-transform ${nestedExpanded ? "" : "-rotate-90"}`}
                                          strokeWidth={2.5}
                                        />
                                      </button>
                                    )}
                                  </div>
                                  {hasNested && nestedExpanded && (
                                    <ul className="ml-3 mt-0.5 space-y-0.5 border-l border-sidebar-active/60 pl-3">
                                      {sub.subItems!.map((nested) => {
                                        const nestedHref = hrefFor(nested.href);
                                        const nestedItemActive = isActive(nested.href);
                                        return (
                                          <li key={nested.key}>
                                            <Link
                                              href={nestedHref}
                                              prefetch={false}
                                              onClick={(e) => navigate(e, nestedHref)}
                                              className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium ${
                                                nestedItemActive
                                                  ? "text-sidebar-text"
                                                  : "text-sidebar-text-dim hover:text-sidebar-text"
                                              } ${isPending && pendingHref === nestedHref ? "opacity-50" : ""}`}
                                            >
                                              {isPending && pendingHref === nestedHref && (
                                                <Loader2 className="h-3 w-3 flex-shrink-0 animate-spin" strokeWidth={2.5} />
                                              )}
                                              {nested.label}
                                            </Link>
                                          </li>
                                        );
                                      })}
                                    </ul>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      <div className="space-y-0.5 border-t border-sidebar-active/60 px-2.5 py-2.5">
        <ThemeToggle />
        <form action={signOutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-sidebar-text-dim hover:bg-sidebar-active/60 hover:text-sidebar-text"
          >
            <LogOut className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={2.25} />
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
