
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


  const recentJobs = jobs.slice(0, 5);
  const recentCandidates = candidates.slice(0, 5);
  const stagesTotal = analytics.distribution.reduce((total, item) => total + item.count, 0);

  return (
    <div className="im8-dashboard">
      <header className="im8-heading">
        <div><span className="im8-overline">HIRING COMMAND CENTER</span><h1>Your hiring, in motion<span className="im8-heading-mark">.</span></h1><p>A focused view of your recruitment activity and what needs attention.</p></div>
        <div className="im8-heading-actions"><Link href="/app/pipeline" className="im8-action-quiet">Explore pipeline ↗</Link><Link href="/app/jobs" className="im8-action-primary">＋ Manage jobs</Link></div>
      </header>
      {error && <div className="im8-error" role="alert"><strong>Dashboard unavailable</strong><p>{error}</p><button type="button" onClick={loadDashboard}>Try again</button></div>}
      <section className="im8-today" aria-label="Hiring summary">
        <div className="im8-today-heading"><span className="im8-eyebrow">WORKSPACE PULSE</span><strong>{loading ? "Refreshing…" : "Current overview"}</strong></div>
        <div className="im8-pulse-metrics">
          {[
            ["Active jobs",analytics.activeJobs,"/app/jobs","Open requisitions","01"],
            ["Candidates",candidates.length,"/app/candidates","Talent database","02"],
            ["Screening",analytics.distribution[1].count,"/app/pipeline","To review","03"],
            ["Hired",analytics.hired,"/app/reports","Placements","04"]
          ].map(([name,value,href,note,number]) => <Link href={href} className="im8-pulse-item" key={name}><span className="im8-pulse-label">{name}<small>{number}</small></span><strong>{loading ? "—" : value}</strong><span className="im8-pulse-hint">{note}<span aria-hidden="true">↗</span></span></Link>)}
        </div>
      </section>
      <div className="im8-workgrid">
        <div className="im8-workgrid-primary">
          <section className="im8-list-panel">
            <div className="im8-panel-head"><div><span className="im8-eyebrow">OPEN REQUISITIONS</span><h2>Hiring in progress</h2><p>Pick up where your team left off.</p></div><Link href="/app/jobs">All jobs ↗</Link></div>
            {loading ? <div className="im8-empty">Loading jobs…</div> : recentJobs.length === 0 ? <div className="im8-empty"><strong>No jobs yet</strong><p>Create a requisition to start hiring.</p><Link href="/app/jobs">Manage jobs →</Link></div> : <div className="im8-rows">{recentJobs.map(job => <Link href={"/app/jobs/"+encodeURIComponent(job.id)} key={job.id} className="im8-job-row"><span className="im8-list-icon">{String(job.title||"J").charAt(0).toUpperCase()}</span><span className="im8-row-main"><strong>{job.title||"Untitled job"}</strong><small>{[job.department,job.location,job.employment_type].filter(Boolean).join(" · ")||"Recruitment opening"}</small></span><span className="im8-status">{job.status||"Open"}</span><span className="im8-row-arrow">→</span></Link>)}</div>}
          </section>
          <section className="im8-list-panel">
            <div className="im8-panel-head"><div><span className="im8-eyebrow">TALENT ACTIVITY</span><h2>Recent candidates</h2><p>Talent added to your workspace.</p></div><Link href="/app/candidates">All candidates ↗</Link></div>
            {loading ? <div className="im8-empty">Loading candidates…</div> : recentCandidates.length === 0 ? <div className="im8-empty"><strong>No candidates yet</strong><p>Upload a CV to start building your pipeline.</p><Link href="/app/candidates/upload">Upload CV →</Link></div> : <div className="im8-rows">{recentCandidates.map(candidate => <Link href={"/app/candidates/"+encodeURIComponent(candidate.id)} key={candidate.id} className="im8-job-row"><span className="im8-list-icon im8-person-icon">{String(candidate.full_name||"C").charAt(0).toUpperCase()}</span><span className="im8-row-main"><strong>{candidate.full_name||"Unnamed candidate"}</strong><small>{candidate.current_title||"Candidate profile"}</small></span><span className="im8-status">{candidate.status||"Unclassified"}</span><span className="im8-row-arrow">→</span></Link>)}</div>}
          </section>
        </div>
        <aside className="im8-focus-rail">
          <section className="im8-focus-card"><span className="im8-eyebrow">YOUR NEXT MOVE</span><h2>What would you like to do?</h2><p>Jump straight into the hiring workflow.</p><div className="im8-task-stack">
            <Link href="/app/candidates/upload"><span className="im8-task-symbol">↑</span><span><strong>Add talent</strong><small>Upload and parse a CV</small></span><span>↗</span></Link>
            <Link href="/app/interviews"><span className="im8-task-symbol">▦</span><span><strong>Plan interviews</strong><small>Schedule and evaluate</small></span><span>↗</span></Link>
            <Link href="/app/matching"><span className="im8-task-symbol">✧</span><span><strong>AI matching</strong><small>Find the right fit</small></span><span>↗</span></Link>
            <Link href="/app/offers"><span className="im8-task-symbol">▤</span><span><strong>Manage offers</strong><small>Review decisions</small></span><span>↗</span></Link>
          </div></section>
          <section className="im8-pipeline-card"><div className="im8-pipeline-title"><span className="im8-eyebrow">CANDIDATE JOURNEY</span><Link href="/app/pipeline">View board ↗</Link></div><h2>Pipeline breakdown</h2><p>Current candidate stages</p><div className="im8-stage-bars">
            {analytics.distribution.map((item,i) => <div className="im8-stage" key={item.stage}><div className="im8-stage-label"><span><i className={"im8-stage-dot im8-stage-dot-"+i}/>{item.stage}</span><strong>{loading?"—":item.count}</strong></div><div className="im8-stage-track"><div className={"im8-stage-fill im8-stage-fill-"+i} style={{width:(stagesTotal?item.count/stagesTotal*100:0)+"%"}}/></div></div>)}
          </div><div className="im8-pipeline-footer"><span>{loading?"—":analytics.last30} new in last 30 days</span><span>{loading?"—":analytics.unassigned} unassigned</span></div></section>
          <section className="im8-insight-strip"><span className="im8-eyebrow">HIRING EFFICIENCY</span><div><span>Time to hire</span><strong>{loading?"—":analytics.averageTimeToHire??"N/A"}{!loading&&analytics.averageTimeToHire!==null?<small> days</small>:null}</strong></div><div><span>Time to fill</span><strong>{loading?"—":analytics.averageTimeToFill??"N/A"}{!loading&&analytics.averageTimeToFill!==null?<small> days</small>:null}</strong></div><Link href="/app/reports">Detailed analytics →</Link></section>
        </aside>
      </div>
    </div>
  );
}
