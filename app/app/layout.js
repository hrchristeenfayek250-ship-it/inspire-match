"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import ATSNavigation from "@/components/ATSNavigation";
import { supabase } from "@/lib/supabase";
import "./inspire-design.css";

const LABELS = {
  dashboard: "Overview", jobs: "Jobs", candidates: "Candidates",
  pipeline: "Hiring Pipeline", interviews: "Interviews", offers: "Employment Offers",
  matching: "AI Talent Matching", "ai-shortlisting": "AI Shortlisting",
  reports: "Analytics & Reports", "recruitment-operations": "Recruitment Operations",
  team: "Team", executive: "Executive", today: "My Day",
  notifications: "Notifications", "inspire-connect": "Inspire Connect",
  "hiring-manager": "Hiring Manager Workspace", billing: "Billing",
  approvals: "Approval Center", "ask-inspire": "Ask Inspire AI",
  "recycle-bin": "Recycle Bin", "applications-inbox": "Applications",
};
const WITHOUT_SHELL = new Set(["/app/login", "/app/accept-invite", "/app/company-setup"]);

export default function AppLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  if (WITHOUT_SHELL.has(pathname)) return children;

  const segments = pathname.split("/").filter(Boolean).slice(1);
  const section = segments[0] || "dashboard";
  const title = LABELS[section] || section.replaceAll("-", " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const extra = segments.slice(1).filter((s) => s !== "app" && !/^\d+$/.test(s));
  const subtitle = extra.length ? extra.map((s) => LABELS[s] || s.replaceAll("-", " ")).join(" / ") : "Recruitment workspace";

  async function signOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      router.replace("/app/login");
      router.refresh();
    } catch (error) {
      alert(error?.message || "Could not sign out. Try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="im6-app im8-app">
      <header className="im8-header">
        <div className="im8-header-main">
          <Link href="/app/dashboard" className="im8-logo" onClick={() => setMobileOpen(false)}>
            <span className="im8-logo-symbol" aria-hidden="true">i<span>.</span></span>
            <span className="im8-logo-wordmark"><strong>inspire match</strong><small>HIRING OPERATING SYSTEM</small></span>
          </Link>
          <div className="im8-header-divider" aria-hidden="true" />
          <span className="im8-workspace-label">Recruitment Workspace</span>
          <div className="im8-header-spacer" />
          <Link className="im8-create" href="/app/candidates/upload">
            <span aria-hidden="true">＋</span> Add candidate
          </Link>
          <Link className="im8-icon-button" href="/app/notifications" aria-label="Notifications" title="Notifications">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
          </Link>
          <button className="im8-signout" type="button" disabled={loggingOut} onClick={signOut} title="Sign out" aria-label="Sign out">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></svg>
          </button>
          <button className="im8-menu-button" type="button" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} onClick={() => setMobileOpen(v => !v)}>{mobileOpen ? "×" : "☰"}</button>
        </div>
        <div className={`im8-navigation-wrap ${mobileOpen ? "im8-nav-open" : ""}`}>
          <div className="im8-navigation-inner">
            <ATSNavigation className="im8-navigation" onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      </header>
      {mobileOpen && <button type="button" className="im8-overlay" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
      <main className="im8-main">
        <div className="im8-current-page" aria-label="Current workspace section">
          <span className="im8-current-dot" aria-hidden="true"/>
          <span>{title}</span>
          {extra.length > 0 && <span className="im8-current-sub">{subtitle}</span>}
        </div>
        <div className="im6-page im8-page">
          {children}
        </div>
      </main>
    </div>
  );
}
