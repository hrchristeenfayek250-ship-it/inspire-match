
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const stages = [
  "Applied",
  "Screening",
  "Interview",
  "Shortlisted",
  "Hired",
  "Rejected",
];



export default function DashboardPage() {
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJobId, setSelectedJobId] = useState("all");
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        setCandidates([]);
        setJobs([]);
        return;
      }

      const {
        data: memberships,
        error: membershipError,
      } = await supabase
        .from("company_members")
        .select("company_id")
        .eq("user_id", user.id)
        .limit(2);

      if (membershipError) throw membershipError;

      if (!memberships || memberships.length !== 1) {
        setCandidates([]);
        setJobs([]);
        setError(
          "Your account needs one company membership to display recruitment data."
        );
        return;
      }

      const companyId = memberships[0].company_id;

      const filter =
        `company_id.eq.${companyId},` +
        `and(company_id.is.null,user_id.eq.${user.id})`;

      const [candidateResponse, jobResponse] =
        await Promise.all([
          supabase
            .from("candidates")
            .select("*")
            .or(filter)
            .order("created_at", {
              ascending: false,
            }),

          supabase
            .from("jobs")
            .select("*")
            .or(filter)
            .order("created_at", {
              ascending: false,
            }),
        ]);

      if (candidateResponse.error) {
        throw candidateResponse.error;
      }

      if (jobResponse.error) {
        throw jobResponse.error;
      }

      setCandidates(candidateResponse.data || []);
      setJobs(jobResponse.data || []);
    } catch (e) {
      console.error("Could not load dashboard:", e);

      setCandidates([]);
      setJobs([]);

      setError(
        "Could not load recruitment data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const analytics = useMemo(() => {
    const count = (stage) =>
      candidates.filter(
        (c) =>
          String(c.status || "").toLowerCase() ===
          stage.toLowerCase()
      ).length;

    const now = new Date();

    const monthly = Array.from(
      { length: 6 },
      (_, i) => {
        const start = new Date(
          now.getFullYear(),
          now.getMonth() - 5 + i,
          1
        );

        const end = new Date(
          start.getFullYear(),
          start.getMonth() + 1,
          1
        );

        return {
          label: start.toLocaleDateString("en-US", {
            month: "short",
          }),

          count: candidates.filter((c) => {
            const date = new Date(c.created_at);

            return (
              c.created_at &&
              !Number.isNaN(date.getTime()) &&
              date >= start &&
              date < end
            );
          }).length,
        };
      }
    );

    const distribution = stages.map((stage) => ({
      stage,
      count: count(stage),
    }));

    const last30 = candidates.filter((c) => {
      const date = new Date(c.created_at);

      return (
        c.created_at &&
        !Number.isNaN(date.getTime()) &&
        date <= now &&
        date >=
          new Date(now.getTime() - 30 * 86400000)
      );
    }).length;

    
    const hired = count("Hired");

    const hiredCandidates = candidates.filter(
      (c) =>
        String(c.status || "").toLowerCase() === "hired"
    );

    const hiringDurations = hiredCandidates
      .map((c) => {
        const start = c.applied_at || c.created_at;
        const end = c.hired_at;

        if (!start || !end) return null;

        const startDate = new Date(start);
        const endDate = new Date(end);

        if (
          Number.isNaN(startDate.getTime()) ||
          Number.isNaN(endDate.getTime()) ||
          endDate < startDate
        ) {
          return null;
        }

        return (
          (endDate.getTime() - startDate.getTime()) /
          86400000
        );
      })
      .filter((days) => days !== null);

    const averageTimeToHire = hiringDurations.length
      ? (
          hiringDurations.reduce((sum, days) => sum + days, 0) /
          hiringDurations.length
        ).toFixed(1)
      : null;

    
    const fillDurations = jobs
      .filter(
        (job) =>
          String(job.status || "").toLowerCase() === "closed"
      )
      .map((job) => {
        const start = job.opened_at || job.created_at;
        const end = job.closed_at;

        if (!start || !end) return null;

        const startDate = new Date(start);
        const endDate = new Date(end);

        if (
          Number.isNaN(startDate.getTime()) ||
          Number.isNaN(endDate.getTime()) ||
          endDate < startDate
        ) {
          return null;
        }

        return (
          (endDate.getTime() - startDate.getTime()) /
          86400000
        );
      })
      .filter((days) => days !== null);

    const averageTimeToFill = fillDurations.length
      ? (
          fillDurations.reduce(
            (sum, days) => sum + days,
            0
          ) / fillDurations.length
        ).toFixed(1)
      : null;

    return {
      monthly,
      distribution,
      last30,
      hired,
      averageTimeToHire,
      hiringDurationsCount: hiringDurations.length,
      averageTimeToFill,
      fillDurationsCount: fillDurations.length,

      activeJobs: jobs.filter(
        (j) => String(j.status || "").toLowerCase() !== "closed"
      ).length,

      unassigned: candidates.filter(
        (c) => !c.job_id
      ).length,

      hiredShare: candidates.length
        ? Math.round(
            (hired / candidates.length) * 100
          )
        : 0,
    };


  }, [candidates, jobs]);



  const columns = ["Applied", "Screening", "Interview", "Shortlisted"];
  const activeJobs = jobs.filter(j => String(j.status || "").toLowerCase() !== "closed");
  const filtered = selectedJobId === "all" ? candidates : candidates.filter(c => String(c.job_id || "") === selectedJobId);
  const grouped = columns.map(stage => ({ stage, people: filtered.filter(c => String(c.status || "Applied").toLowerCase() === stage.toLowerCase()) }));
  const selectedCandidate = filtered.find(c => String(c.id) === String(selectedCandidateId)) || filtered[0] || null;
  const selectedJob = jobs.find(j => String(j.id) === selectedJobId);
  const displayName = (candidate) => candidate?.full_name || candidate?.name || "Unnamed candidate";
  const initials = (value) => String(value).split(/\s+/).filter(Boolean).slice(0,2).map(s => s[0]).join("").toUpperCase() || "C";
  return (
    <div className="im10-dashboard">
      <header className="im10-dash-header">
        <div><h1>Recruitment Dashboard</h1><p>Manage jobs, review candidates and move hiring forward.</p></div>
        <div className="im10-actions"><Link className="im10-btn" href="/app/reports">View reports</Link><Link className="im10-btn im10-btn-primary" href="/app/jobs">＋ Manage jobs</Link></div>
      </header>
      {error && <div className="im10-alert" role="alert">{error} <button type="button" onClick={loadDashboard}>Retry</button></div>}
      <section className="im10-kpis" aria-label="Recruitment metrics">
        {[
          ["Open roles", analytics.activeJobs, "Active hiring requisitions"],
          ["Active candidates", candidates.filter(c => !["hired","rejected"].includes(String(c.status||"").toLowerCase())).length, "In the hiring process"],
          ["Avg. time to hire", analytics.averageTimeToHire == null ? "—" : analytics.averageTimeToHire + " days", "Based on saved hire dates"],
          ["Hired", analytics.hired, "Successful placements"]
        ].map(([name, value, note]) =>
          <div className="im10-kpi" key={name}><span>{name}</span><strong>{loading ? "—" : value}</strong><small>{note}</small></div>
        )}
      </section>
      <div className="im10-dash-grid">
        <div className="im10-dash-main">
          <section className="im10-panel">
            <div className="im10-panel-head">
              <div><h2>{selectedJob ? selectedJob.title || "Job pipeline" : "Candidate pipeline"}</h2><small>{loading ? "Loading..." : filtered.length + " candidates"} · Drag and stage changes are available in the full Pipeline</small></div>
              <select className="im10-job-choice" aria-label="Filter candidates by job" value={selectedJobId} onChange={e => { setSelectedJobId(e.target.value); setSelectedCandidateId(null); }}>
                <option value="all">All job openings</option>
                {jobs.map(j => <option key={j.id} value={String(j.id)}>{j.title || "Untitled job"}</option>)}
              </select>
            </div>
            {loading ? <div className="im10-empty">Loading your recruitment pipeline...</div> : (
              <div className="im10-board">
                {grouped.map(({stage,people}) => <div className="im10-board-col" key={stage}>
                  <h3>{stage} <span>{people.length}</span></h3>
                  {people.length ? people.slice(0,8).map(candidate => {
                    const isSelected = String(selectedCandidate?.id) === String(candidate.id);
                    return <button type="button" key={candidate.id} className="im10-candidate-card" aria-pressed={isSelected}
                      onClick={() => setSelectedCandidateId(String(candidate.id))}>
                      <strong>{displayName(candidate)}</strong>
                      <small>{candidate.current_title || candidate.job_title || "Candidate"}</small>
                      <em>{candidate.location || "View details"} · {stage}</em>
                    </button>;
                  }) : <p className="im10-column-empty">No candidates</p>}
                  {people.length > 8 && <Link href="/app/pipeline" className="im10-btn">+ {people.length-8} more</Link>}
                </div>)}
              </div>
            )}
          </section>
          <section className="im10-panel">
            <div className="im10-panel-head"><h2>Active job openings</h2><Link className="im10-btn" href="/app/jobs">All jobs →</Link></div>
            {loading ? <div className="im10-empty">Loading jobs...</div> : activeJobs.length ? (
              <div className="im10-schedule-links">
                {activeJobs.slice(0,5).map(job => <Link key={job.id} href={"/app/jobs/"+encodeURIComponent(job.id)}><span>{job.title || "Untitled role"}<small style={{display:"block",color:"var(--im10-muted)",fontWeight:400}}>{[job.department,job.location].filter(Boolean).join(" · ") || "Open requisition"}</small></span><span>↗</span></Link>)}
              </div>
            ) : <div className="im10-empty">No open job requisitions yet.</div>}
          </section>
        </div>
        <div className="im10-dash-rail">
          <section className="im10-panel">
            <div className="im10-panel-head"><h2>Candidate details</h2><small>{selectedCandidate ? "Selected profile" : "No selection"}</small></div>
            {selectedCandidate ? <>
              <div className="im10-person"><span className="im10-avatar">{initials(displayName(selectedCandidate))}</span><div><strong>{displayName(selectedCandidate)}</strong><small>{selectedCandidate.current_title || "Candidate"}</small></div></div>
              <div className="im10-detail-data">
                <div><span>Recruitment stage</span><strong>{selectedCandidate.status || "Applied"}</strong></div>
                <div><span>Location</span><strong>{selectedCandidate.location || "Not provided"}</strong></div>
                <div><span>Job opening</span><strong>{jobs.find(j => String(j.id) === String(selectedCandidate.job_id))?.title || "Talent pool / Unassigned"}</strong></div>
              </div>
              <div className="im10-detail-actions"><Link className="im10-btn im10-btn-primary" href={"/app/candidates/"+encodeURIComponent(selectedCandidate.id)}>View profile →</Link><Link className="im10-btn" href="/app/matching">AI Matching</Link></div>
            </> : <div className="im10-empty">Select a candidate from the board to review their details.</div>}
          </section>
          <section className="im10-panel">
            <div className="im10-panel-head"><h2>Recruitment shortcuts</h2></div>
            <div className="im10-schedule-links">
              <Link href="/app/interviews">Interviews & scheduling <span>↗</span></Link>
              <Link href="/app/ai-shortlisting">AI shortlisting <span>↗</span></Link>
              <Link href="/app/offers">Offer approvals <span>↗</span></Link>
              <Link href="/app/pipeline">Full recruitment board <span>↗</span></Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
