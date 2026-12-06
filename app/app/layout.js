"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import ATSNavigation from "@/components/ATSNavigation";
import { supabase } from "@/lib/supabase";
import "./inspire-design.css";
import "./approved-theme.css";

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
    <div className="im6-app im10-shell">
      {mobileOpen && <button type="button" className="im10-mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`im10-sidebar ${mobileOpen ? "im10-sidebar-open" : ""}`}>
        <Link className="im10-brand" href="/app/dashboard" onClick={() => setMobileOpen(false)}>
          <span className="im10-brand-mark" aria-hidden="true">✦</span>
          <span>Inspire Match</span>
        </Link>
        <span className="im10-nav-caption">WORKSPACE</span>
        <div className="im10-nav-holder"><ATSNavigation className="im10-navigation" onNavigate={() => setMobileOpen(false)} /></div>
        <div className="im10-sidebar-bottom">
          <span className="im10-ai-star" aria-hidden="true">✦</span>
          <strong>Intelligent hiring</strong>
          <small>Designed for focused, connected recruiting.</small>
        </div>
      </aside>
      <div className="im10-content-area">
        <div className="im10-topbar">
          <button className="im10-menu" type="button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>☰</button>
          <div className="im10-breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{title}</strong></div>
          <div className="im10-topbar-right">
            <Link className="im10-top-link" href="/app/jobs">Jobs</Link>
            <Link className="im10-top-icon" href="/app/notifications" title="Notifications" aria-label="Notifications">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
            </Link>
            <button className="im10-top-icon" type="button" onClick={signOut} disabled={loggingOut} aria-label="Sign out" title="Sign out">⇥</button>
          </div>
        </div>
        <main className="im10-content">
          <div className="im6-page im10-page">{children}</div>
        </main>
      </div>
    </div>
  );
}
