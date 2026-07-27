"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import Brand from "./Brand";
import Icon, { type IconName } from "./Icon";
import SubscriptionPicker from "./SubscriptionPicker";
import ThemeToggle from "./ThemeToggle";

/** Hamburger glyph reused by the mobile top bar in AppShell. */
export function MenuIcon() {
  return <Icon name="menu" className="nav-ico" />;
}

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
}
interface NavGroup {
  label?: string;
  items: NavItem[];
}

const GROUPS: NavGroup[] = [
  { items: [{ href: "/", label: "Overview", icon: "overview" }] },
  {
    label: "FinOps",
    items: [
      { href: "/costs", label: "Costs", icon: "costs" },
      { href: "/showback", label: "Showback", icon: "budgets" },
      { href: "/recommendations", label: "Recommendations", icon: "recommendations" },
      { href: "/budgets", label: "Budgets", icon: "budgets" },
      { href: "/k8s", label: "Kubernetes", icon: "kubernetes" },
    ],
  },
  {
    label: "Governance",
    items: [
      { href: "/policies", label: "Policies", icon: "policies" },
      { href: "/collections", label: "Collections", icon: "collections" },
      { href: "/bindings", label: "Bindings", icon: "bindings" },
      { href: "/compliance", label: "Compliance", icon: "compliance" },
      { href: "/iam", label: "IAM risk", icon: "iamRisk" },
      { href: "/waivers", label: "Waivers", icon: "waivers" },
      { href: "/guardrails", label: "Guardrails", icon: "guardrails" },
      { href: "/remediation", label: "Remediation", icon: "remediation" },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/runs", label: "Runs", icon: "runs" },
      { href: "/executions", label: "Executions", icon: "executions" },
      { href: "/events", label: "Events", icon: "events" },
    ],
  },
  {
    label: "Inventory",
    items: [{ href: "/assets", label: "Assets", icon: "assets" }],
  },
  {
    label: "Accounts",
    items: [
      { href: "/subscriptions", label: "Subscriptions", icon: "subscriptions" },
      { href: "/account-groups", label: "Account groups", icon: "accountGroups" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/notifications", label: "Notifications", icon: "notifications" },
      { href: "/audit", label: "Audit", icon: "audit" },
    ],
  },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export default function Sidebar({ collapsed, onToggleCollapse, onCloseMobile }: SidebarProps) {
  const pathname = usePathname() || "/";
  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <Link href="/" className="sidebar-brand" onClick={onCloseMobile}>
          {/* Lockup carries the single "CloudWarden" name; the collapsed rail hides
              the wordmark (.brand-name) via CSS, leaving the mark to label the link. */}
          <Brand variant="lockup" />
        </Link>
        <button className="drawer-close" aria-label="Close navigation" onClick={onCloseMobile}>
          <Icon name="close" className="nav-ico" />
        </button>
      </div>

      {/* Global per-account analysis scope (M16) — re-scopes every page at once. */}
      <SubscriptionPicker />

      <nav className="sidebar-nav" aria-label="Primary">
        {GROUPS.map((group, gi) => (
          <div
            className="nav-group"
            key={group.label ?? `group-${gi}`}
            role="group"
            aria-label={group.label}
          >
            {group.label && <div className="nav-group-label">{group.label}</div>}
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="nav-link"
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  onClick={onCloseMobile}
                >
                  <Icon name={item.icon} className="nav-ico" />
                  <span className="nav-label">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-foot">
        <ThemeToggle />
        <button
          className="collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand" : "Collapse"}
        >
          <Icon name="chevronLeft" className="nav-ico" />
          <span className="nav-label">Collapse</span>
        </button>
      </div>
    </aside>
  );
}
