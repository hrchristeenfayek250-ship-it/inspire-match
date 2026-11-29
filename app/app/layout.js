"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import ATSNavigation from "@/components/ATSNavigation";
import { supabase } from "@/lib/supabase";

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
    <div className="im6-app">
      {mobileOpen && (
        <button type="button" className="im6-scrim" aria-label="Close navigation"
          onClick={() => setMobileOpen(false)} />
      )}
      <aside className={`im6-sidebar ${mobileOpen ? "im6-sidebar-open" : ""}`}>
        <div className="im6-brand-row">
          <Link href="/app/dashboard" className="im6-brand" onClick={() => setMobileOpen(false)}>
            <span className="im6-brand-symbol" aria-hidden="true">I</span>
            <span className="im6-brand-words"><strong>inspire match</strong><small>RECRUITMENT PLATFORM</small></span>
          </Link>
          <button className="im6-mobile-close" aria-label="Close navigation" type="button"
            onClick={() => setMobileOpen(false)}>×</button>
        </div>
        <div className="im6-workspace-label"><span className="im6-workspace-dot" /> WORKSPACE</div>
        <div className="im6-nav-scroll">
          <ATSNavigation className="im6-nav" onNavigate={() => setMobileOpen(false)} />
        </div>
        <div className="im6-sidebar-footer">
          <Link href="/app/team" onClick={() => setMobileOpen(false)}><span aria-hidden="true">⚙</span> Team & workspace</Link>
          <button type="button" disabled={loggingOut} onClick={signOut}><span aria-hidden="true">⇥</span> {loggingOut ? "Signing out..." : "Sign out"}</button>
        </div>
      </aside>
      <div className="im6-stage">
        <header className="im6-topbar">
          <div className="im6-topbar-left">
            <button type="button" className="im6-hamburger" aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}><span aria-hidden="true">☰</span></button>
            <div className="im6-location"><span>Workspace</span><span aria-hidden="true">/</span><strong>{title}</strong></div>
          </div>
          <div className="im6-topbar-right">
            <Link href="/app/candidates/upload" className="im6-top-action"><span aria-hidden="true">＋</span> Add candidate</Link>
            <Link href="/app/notifications" className="im6-notification-link" aria-label="Notifications" title="Notifications">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
            </Link>
          </div>
        </header>
        <div className="im6-page">
          <div className="im6-mobile-page-heading" aria-hidden="true"><strong>{title}</strong><span>{subtitle}</span></div>
          {children}
        </div>
      </div>
    </div>
  );
}
