
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ATSNavigation from "@/components/ATSNavigation";

export default function ApprovalCenterPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [decisionDraft, setDecisionDraft] = useState(null);
  const [decisionComments, setDecisionComments] = useState("");
  const [decisionSaving, setDecisionSaving] = useState(false);
  const [decisionError, setDecisionError] = useState("");
  const [decisionSuccess, setDecisionSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadApprovals() {
      try {
        const { data: auth, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;
        if (!auth.user) {
          throw new Error("Please sign in to continue.");
        }

        const { data, error: rpcError } =
          await supabase.rpc("get_my_hiring_decisions");

        if (rpcError) throw rpcError;

        if (active) {
          setItems(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Could not load approvals.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadApprovals();
    return () => { active = false; };
  }, []);

  async function refreshApprovals() {
    if (refreshing || decisionSaving) return;

    setRefreshing(true);
    setError("");
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!auth.user) throw new Error("Please sign in to continue.");

      const { data, error: rpcError } =
        await supabase.rpc("get_my_hiring_decisions");
      if (rpcError) throw rpcError;

      setItems(Array.isArray(data) ? data : []);
      setDecisionError("");
    } catch (err) {
      setError(err.message || "Could not refresh your hiring decisions.");
    } finally {
      setRefreshing(false);
    }
  }

  async function submitDecision() {
    if (!decisionDraft || decisionSaving) return;
    const { offerId, action } = decisionDraft;
    const comments = decisionComments.trim();
    if (!["approved", "rejected", "changes_requested"].includes(action)) return;
    if (action !== "approved" && !comments) {
      setDecisionError("Please add a reason for this decision.");
      return;
    }
    setDecisionError("");
    setDecisionSuccess("");
    setDecisionSaving(true);
    try {
      const { data: result, error: rpcError } = await supabase.rpc(
        "decide_offer_approval",
        { p_offer_id: offerId, p_action: action, p_comments: comments || null }
      );
      if (rpcError) throw rpcError;

      setItems((previous) =>
        previous.filter((item) => String(item.offer_id) !== String(offerId))
      );
      setDecisionDraft(null);
      setDecisionComments("");
      setDecisionSuccess(
        typeof result === "string" && result
          ? result : "Your decision was saved successfully."
      );

      const { data: refreshed, error: refreshError } =
        await supabase.rpc("get_my_hiring_decisions");
      if (refreshError) {
        setDecisionError("Decision saved, but the list could not be refreshed. Reload this page.");
      } else {
        setItems(Array.isArray(refreshed) ? refreshed : []);
      }
    } catch (err) {
      setDecisionError(err.message || "Could not save the decision.");
    } finally {
      setDecisionSaving(false);
    }
  }

  function openDecision(offerId, action) {
    if (decisionSaving) return;
    setDecisionDraft({ offerId, action });
    setDecisionComments("");
    setDecisionError("");
    setDecisionSuccess("");
  }

  const isPending = (item) =>
    ["pending", "pending approval", "awaiting approval"]
      .includes(String(item.step_status || "").toLowerCase());

  const pendingCount = items.filter(isPending).length;
  const visibleItems = items;

  return (
    <div className="ac-shell">
      <style>{`
        .ac-shell {
          min-height: 100vh;
          background: #f5f8f6;
          color: #173b30;
          font-family: Arial, sans-serif;
        }
        .ac-layout {
          display: grid;
          grid-template-columns: 254px minmax(0, 1fr);
          min-height: 100vh;
        }
        .ac-sidebar {
          background: #fff;
          border-right: 1px solid #e3ebe6;
          padding: 25px 15px;
        }
        .ac-brand {
          display: block;
          padding: 10px 12px 30px;
          color: #126442;
          font-size: 21px;
          font-weight: 800;
          text-decoration: none;
        }
        .ac-nav { display: grid; gap: 4px; }
        .ac-nav a {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px 15px;
          border-radius: 10px;
          color: #66776e;
          font-size: 13px;
          font-weight: 600;
          text-decoration: none;
        }
        .ac-nav a.active {
          background: #e7f3eb;
          color: #126442;
          font-weight: 800;
        }
        .ac-main {
          padding: 36px clamp(20px, 4vw, 60px) 70px;
          max-width: 1500px;
          width: 100%;
          min-width: 0;
          margin: 0 auto;
        }
        .ac-eyebrow {
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
          color: #168052;
        }
        .ac-title {
          font-size: clamp(28px, 3vw, 39px);
          font-weight: 800;
          letter-spacing: -1.2px;
          margin: 12px 0;
        }
        .ac-subtitle {
          font-size: 14px;
          color: #73867b;
          line-height: 1.7;
        }
        .ac-hero {
          margin-top: 28px;
          padding: 28px 32px;
          border-radius: 20px;
          background: linear-gradient(120deg, #103f30, #197550);
          color: #fff;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 24px;
          flex-wrap: wrap;
        }
        .ac-hero h2 {
          font-size: 23px;
          margin: 10px 0;
          color: #fff;
        }
        .ac-hero p {
          margin: 0;
          color: #d5ebe0;
          font-size: 13px;
          line-height: 1.7;
        }
        .ac-hero-tag {
          border: 1px solid #75ad92;
          border-radius: 30px;
          padding: 10px 15px;
          color: #e5fff0;
          font-size: 12px;
          font-weight: 700;
        }
        .ac-stats {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
          margin-top: 24px;
        }
        .ac-stat {
          background: white;
          border: 1px solid #e2ebe5;
          border-radius: 17px;
          padding: 23px;
          box-shadow: 0 4px 20px rgba(15, 65, 42, .025);
        }
        .ac-stat-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          color: #74877b;
          font-size: 12px;
          font-weight: 700;
        }
        .ac-stat-icon {
          background: #e9f5ed;
          color: #14734c;
          padding: 10px 12px;
          border-radius: 11px;
          font-size: 18px;
        }
        .ac-stat-value {
          margin-top: 16px;
          font-size: 34px;
          font-weight: 800;
          color: #153f30;
        }
        .ac-panel {
          margin-top: 27px;
          border: 1px solid #e2ebe5;
          border-radius: 19px;
          background: white;
          overflow: hidden;
        }
        .ac-panel-header {
          padding: 25px 28px;
          border-bottom: 1px solid #eaf0eb;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 18px;
          flex-wrap: wrap;
        }
        .ac-panel-header h2 {
          font-size: 19px;
          margin: 0 0 7px;
        }
        .ac-panel-header p {
          margin: 0;
          color: #7b8c80;
          font-size: 12px;
        }
        .ac-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .ac-filter {
          background: #f5f8f6;
          border: 1px solid #e1e9e3;
          border-radius: 9px;
          padding: 9px 15px;
          color: #617568;
          cursor: pointer;
          font-size: 12px;
          font-weight: 700;
        }
        .ac-filter.selected {
          background: #176b4a;
          border-color: #176b4a;
          color: white;
        }
        .ac-empty {
          padding: 65px 20px;
          text-align: center;
        }
        .ac-empty-icon {
          display: grid;
          place-items: center;
          margin: 0 auto 18px;
          width: 70px;
          height: 70px;
          border-radius: 20px;
          background: #e8f5ec;
          color: #14734c;
          font-size: 32px;
          font-weight: 800;
        }
        .ac-empty h3 {
          font-size: 19px;
          margin: 0 0 10px;
        }
        .ac-empty p {
          font-size: 13px;
          line-height: 1.8;
          color: #819085;
          max-width: 400px;
          margin: auto;
        }
        .ac-decision {
          padding: 22px 28px;
          border-bottom: 1px solid #edf1ee;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
        }
        .ac-decision:last-child { border-bottom: 0; }
        .ac-decision-actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
        .ac-action { border-radius:9px; padding:10px 13px; font-size:12px; font-weight:700; cursor:pointer; }
        .ac-action:disabled { opacity:0.55; cursor:not-allowed; }
        .ac-action-approve { background:#176b4a; color:#fff; border:1px solid #176b4a; }
        .ac-action-reject { background:#fff; color:#b42318; border:1px solid #efc4bd; }
        .ac-action-changes { background:#fff; color:#754e18; border:1px solid #e7d4ad; }
        .ac-decision-form { width:100%; display:grid; gap:11px; padding:16px; background:#f7faf8; border:1px solid #e2ebe5; border-radius:12px; }
        .ac-decision-form textarea { width:100%; padding:10px; border-radius:8px; border:1px solid #d7e2db; font:inherit; min-height:70px; resize:vertical; }
        .ac-feedback { margin:18px 28px 0; font-size:13px; font-weight:600; }
        .ac-decision h3 {
          margin: 0 0 8px;
          font-size: 16px;
        }
        .ac-decision p {
          margin: 0;
          font-size: 12px;
          color: #829186;
        }
        .ac-status {
          background: #eaf5ed;
          color: #177249;
          padding: 8px 13px;
          border-radius: 30px;
          font-size: 11px;
          font-weight: 800;
          text-transform: capitalize;
        }
        .ac-note {
          margin-top: 18px;
          font-size: 12px;
          color: #839388;
          line-height: 1.7;
        }
        .ac-error {
          padding: 22px 28px;
          color: #b42318;
          background: #fff7f6;
        }
        @media (max-width: 900px) {
          .ac-layout { grid-template-columns: 1fr; }
          .ac-sidebar {
            border-right: 0;
            border-bottom: 1px solid #e3ebe6;
          }
          .ac-stats { grid-template-columns: 1fr; }
          .ac-main { padding: 24px 18px 50px; }
          .ac-hero { padding: 24px; }
          .ac-panel-header { padding: 20px; }
        }
      `}</style>

      <div className="ac-layout">
        <aside className="ac-sidebar">
          <Link href="/app/dashboard" className="ac-brand">
            Inspire Match
          </Link>
          <ATSNavigation
            className="ac-nav"
            linkClassName="ac-nav-link"
          />
        </aside>

        <main className="ac-main">
          <div className="ac-eyebrow">
            RECRUITMENT OPERATIONS
          </div>
          <h1 className="ac-title">Approval Center</h1>
          <p className="ac-subtitle">
            A centralized workspace for reviewing and tracking
            hiring decisions across your recruitment process.
          </p>

          <section className="ac-hero ref-module-head">
            <div>
              <div className="ac-eyebrow" style={{ color: "#a9e9c6" }}>
                HIRING GOVERNANCE
              </div>
              <h2>Better decisions. Clearer approvals.</h2>
              <p>
                Keep hiring decisions organized, transparent,
                and aligned with your approval process.
              </p>
            </div>
            <div className="ac-hero-tag">
              Secure Hiring Review
            </div>
          </section>

          <section className="ac-stats ref-kpi-row">
            {[
              { label: "Assigned to Me", value: items.length, icon: "▤" },
              { label: "Pending Review", value: pendingCount, icon: "◷" }
            ].map((stat) => (
              <div className="ac-stat" key={stat.label}>
                <div className="ac-stat-top">
                  <span>{stat.label}</span>
                  <span className="ac-stat-icon">{stat.icon}</span>
                </div>
                <div className="ac-stat-value">
                  {loading ? "—" : error ? "—" : stat.value}
                </div>
              </div>
            ))}
          </section>

          <section className="ac-panel">
            <div className="ac-panel-header">
              <div>
                <h2>My Hiring Decisions</h2>
                <p>
                  Current approval steps assigned to you or to your company role. Completed decisions remain in the approval history.
                </p>
              </div>
              <button
                type="button"
                className="ac-action ac-action-approve"
                onClick={refreshApprovals}
                disabled={loading || refreshing || decisionSaving}
                aria-label="Refresh assigned approval decisions"
              >
                {refreshing ? "Refreshing..." : "Refresh Decisions"}
              </button>
            </div>

            {decisionSuccess && (
              <p className="ac-feedback" role="status" style={{ color: "#176b4a" }}>
                {decisionSuccess}
              </p>
            )}
            {decisionError && (
              <p className="ac-feedback" role="alert" style={{ color: "#b42318" }}>
                {decisionError}
              </p>
            )}

            {loading && (
              <div className="ac-empty">
                <p>Loading your hiring decisions...</p>
              </div>
            )}

            {!loading && error && (
              <div className="ac-error" role="alert">
                {error}
              </div>
            )}

            {!loading && !error && visibleItems.length === 0 && (
              <div className="ac-empty">
                <div className="ac-empty-icon">✓</div>
                <h3>
                  No Pending Decisions
                </h3>
                <p>
                  There are no active approval steps assigned to your account at the moment. New decisions will appear here when available.
                </p>
              </div>
            )}

            {!loading && !error && visibleItems.map((item, index) => (
              <div
                className="ac-decision"
                key={`${item.offer_id}-${item.step_name}-${index}`}
              >
                <div>
                  <h3>{item.job_title || "Hiring Decision"}</h3>
                  <p>{item.step_name || "Hiring review"}</p>
                </div>
                <span className="ac-status">
                  {item.step_status || "Pending"}
                </span>
                {isPending(item) && (
                  <div className="ac-decision-actions">
                    <button type="button" className="ac-action ac-action-approve"
                      disabled={decisionSaving}
                      onClick={() => openDecision(item.offer_id, "approved")}>
                      Approve
                    </button>
                    <button type="button" className="ac-action ac-action-reject"
                      disabled={decisionSaving}
                      onClick={() => openDecision(item.offer_id, "rejected")}>
                      Reject
                    </button>
                    <button type="button" className="ac-action ac-action-changes"
                      disabled={decisionSaving}
                      onClick={() => openDecision(item.offer_id, "changes_requested")}>
                      Request Changes
                    </button>
                  </div>
                )}
                {decisionDraft?.offerId === item.offer_id && (
                  <div className="ac-decision-form">
                    <strong>
                      Confirm {decisionDraft.action === "approved" ? "Approval"
                        : decisionDraft.action === "rejected" ? "Rejection" : "Request for Changes"}
                    </strong>
                    <label htmlFor="approval-decision-comments">
                      {decisionDraft.action === "approved" ? "Comment (optional)" : "Reason (required)"}
                    </label>
                    <textarea
                      id="approval-decision-comments"
                      value={decisionComments}
                      onChange={(e) => setDecisionComments(e.target.value)}
                      disabled={decisionSaving}
                      placeholder="Add a clear note for the HR team..."
                    />
                    <div className="ac-decision-actions">
                      <button type="button" className="ac-action ac-action-approve"
                        onClick={submitDecision}
                        disabled={decisionSaving ||
                          (decisionDraft.action !== "approved" && !decisionComments.trim())}>
                        {decisionSaving ? "Saving..." : "Confirm Decision"}
                      </button>
                      <button type="button" className="ac-action ac-action-reject"
                        disabled={decisionSaving}
                        onClick={() => { setDecisionDraft(null); setDecisionComments(""); setDecisionError(""); }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </section>

          <p className="ac-note">
            Hiring decisions only. Compensation details are not requested by
            this page. Each action is authorized and recorded by the database
            against the current approval step assigned to you.
          </p>
        </main>
      </div>
    </div>
  );
}

