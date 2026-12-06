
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
  const [search, setSearch] = useState("");
  const [todayInterviews, setTodayInterviews] = useState([]);
  const [applications, setApplications] = useState([]);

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

      const today = new Date();
      const begin = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const finish = new Date(begin); finish.setDate(finish.getDate() + 1);
      const [interviewRes, applicationRes] = await Promise.all([
        supabase.from("interviews").select("id,scheduled_at,type,status,application_id").eq("company_id",companyId).gte("scheduled_at",begin.toISOString()).lt("scheduled_at",finish.toISOString()).order("scheduled_at",{ascending:true}).limit(8),
        supabase.from("applications").select("id,candidate_id,job_id,stage").eq("company_id",companyId)
      ]);
      setTodayInterviews(interviewRes.error ? [] : interviewRes.data || []);
      setApplications(applicationRes.error ? [] : applicationRes.data || []);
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
  const displayName = c => c?.full_name || c?.name || "Unnamed candidate";
  const normalized = search.trim().toLowerCase();
  const filtered = candidates.filter(c => {
    const text = [displayName(c),c.current_title,c.location,c.skills].join(" ").toLowerCase();
    return (!normalized || text.includes(normalized)) && (selectedJobId === "all" || String(c.job_id) === selectedJobId);
  });
  const selected = filtered.find(c => String(c.id) === String(selectedCandidateId)) || filtered[0];
  const group = stage => filtered.filter(c => String(c.status||"Applied").toLowerCase() === stage.toLowerCase());
  const score = selected && Number(selected.match_score ?? selected.ai_match_score);
  const validScore = Number.isFinite(score) && score >= 0 && score <= 100;
  const todayDate = new Date();
  const todayLabel = todayDate.toLocaleDateString("en-US",{month:"short",day:"numeric"});
  const exportCsv = () => {
    const rows = [["Candidate","Title","Stage","Location"],...filtered.map(c => [displayName(c),c.current_title||"",c.status||"Applied",c.location||""])];
    const esc = v => '"' + String(v).replace(/"/g,'""') + '"';
    const csv = "\uFEFF" + rows.map(row=>row.map(esc).join(",")).join("\r\n");
    const blob = new Blob([csv],{type:"text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url;a.download="inspire-match-candidates.csv";a.click();
    URL.revokeObjectURL(url);
  };
  const initials = name => name.split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase();
  return (
    <div className="imref-dashboard">
      <header className="imref-header">
        <div><h1>Recruitment Dashboard</h1><p>Manage interviews, candidates and hiring decisions in one workspace.</p></div>
        <div className="imref-tools">
          <input className="imref-search" type="search" placeholder="Search candidates, jobs, skills" aria-label="Search" value={search} onChange={e=>setSearch(e.target.value)}/>
          <button type="button" className="imref-btn" disabled={loading} onClick={exportCsv}>Export</button>
          <Link className="imref-btn imref-primary" href="/app/jobs">Post a job</Link>
        </div>
      </header>
      {error && <p className="imref-alert" role="alert">{error} <button type="button" onClick={loadDashboard}>Retry</button></p>}
      <section className="imref-kpis" aria-label="Key numbers">
        {[
          ["Open roles",analytics.activeJobs,"Open requisitions"],
          ["Active candidates",candidates.filter(c=>!["hired","rejected"].includes(String(c.status||"").toLowerCase())).length,"Recruitment profiles"],
          ["Avg. time to hire",analytics.averageTimeToHire === null ? "—" : analytics.averageTimeToHire+" days","Based on recorded dates"],
          ["Hired",analytics.hired,"Completed placements"]
        ].map(([label,value,note])=><div className="imref-kpi" key={label}><span>{label}</span><strong>{loading?"—":value}</strong><em>{note}</em></div>)}
      </section>
      <div className="imref-grid">
        <section className="imref-panel">
          <div className="imref-panel-head">
            <h2>{selectedJobId === "all" ? "Candidate pipeline" : jobs.find(j=>String(j.id)===selectedJobId)?.title || "Candidate pipeline"} <small>Pipeline · {loading?"—":filtered.length} candidates</small></h2>
            <select className="imref-job-filter" value={selectedJobId} onChange={e=>{setSelectedJobId(e.target.value);setSelectedCandidateId(null);}} aria-label="Select job">
              <option value="all">All jobs</option>
              {jobs.map(job=><option key={job.id} value={String(job.id)}>{job.title||"Untitled job"}</option>)}
            </select>
          </div>
          <div className="imref-board">
            {columns.map(stage=><div className="imref-col" key={stage}>
              <h3>{stage}<span>{group(stage).length}</span></h3>
              {group(stage).slice(0,12).map(c=><button type="button" key={c.id} className="imref-card" aria-pressed={String(selected?.id)===String(c.id)} onClick={()=>setSelectedCandidateId(String(c.id))}>
                <b>{displayName(c)}</b>
                <small>{c.current_title || c.job_title || "Candidate"}</small>
                {Number.isFinite(Number(c.match_score ?? c.ai_match_score)) && <><div className="imref-bar"><i style={{width:Math.min(100,Math.max(0,Number(c.match_score ?? c.ai_match_score)))+"%"}}/></div><div className="imref-sc"><span>Match</span><span>{Number(c.match_score ?? c.ai_match_score)}%</span></div></>}
              </button>)}
              {!group(stage).length && <p className="imref-col-empty">No candidates</p>}
              {group(stage).length>12 && <Link href="/app/pipeline" className="imref-more">View more →</Link>}
            </div>)}
          </div>
        </section>
        <div className="imref-stack">
          <section className="imref-panel imref-detail" aria-live="polite">
            {selected ? <>
              <div className="imref-who"><div className="imref-avatar">{initials(displayName(selected))}</div><div><b>{displayName(selected)}</b><div className="imref-muted">{selected.current_title || "Candidate"}</div></div></div>
              {validScore ? <div className="imref-row"><div className="imref-ring" style={{background:"conic-gradient(var(--match) "+score+"%, var(--line) 0)"}}><span>{score}%</span></div><div><b>Match score</b><div className="imref-muted">Recorded AI matching score</div></div></div> : <div className="imref-ai"><b>Match score.</b> Run AI matching for an assessment of this candidate.</div>}
              <div><b>Recruitment stage</b><div className="imref-skills"><span className="imref-tag">{selected.status || "Applied"}</span></div></div>
              <div><b>Profile details</b><div className="imref-skills"><span className="imref-tag">{selected.location||"Location not provided"}</span><span className="imref-tag">{selected.experience_years==null?"Experience not provided":selected.experience_years+" years"}</span></div></div>
              <div className="imref-ai"><b>AI summary.</b> {selected.ai_summary || selected.match_summary || "Open AI Matching to review evidence and suitability for a job."}</div>
              <div className="imref-acts"><Link className="imref-btn" href={"/app/candidates/"+encodeURIComponent(selected.id)}>View profile</Link><Link className="imref-btn imref-primary" href="/app/pipeline">Manage stage →</Link></div>
            </>:<div className="imref-empty">Select a candidate on the board to inspect their profile.</div>}
          </section>
          <section className="imref-panel">
            <h2 className="imref-schedule-head">Today's schedule <small>{todayLabel}</small></h2>
            {todayInterviews.length ? <ul className="imref-list">
              {todayInterviews.map(interview=>{
                const application=applications.find(a=>String(a.id)===String(interview.application_id));
                const candidate=candidates.find(c=>String(c.id)===String(application?.candidate_id));
                const time=new Date(interview.scheduled_at).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
                return <li key={interview.id}><div>{interview.type || "Interview"}<small>{candidate?displayName(candidate):"Scheduled interview"} · {time}</small></div><span className="imref-pill">{interview.status||"Scheduled"}</span></li>;
              })}
            </ul> : <div className="imref-empty">No interviews scheduled for today.</div>}
            <Link className="imref-schedule-link" href="/app/interviews">View interview calendar →</Link>
          </section>
        </div>
      </div>
    </div>
  );
}
