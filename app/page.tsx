"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { QueueData, RequestItem, Skill } from "@/lib/types";

const emptyQueue: QueueData = { agents: [], requests: [] };
const skills: Skill[] = ["api", "ui", "data", "security"];

export default function Home() {
  const [queue, setQueue] = useState<QueueData>(emptyQueue);
  const [priority, setPriority] = useState("all");
  const [assignment, setAssignment] = useState("all");
  const [title, setTitle] = useState("");
  const [newPriority, setNewPriority] = useState("2");
  const [skill, setSkill] = useState<Skill>("api");
  const [effort, setEffort] = useState("1");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const response = await fetch("/api/queue", { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Could not load queue.");
    setQueue(payload as QueueData);
  }, []);

  useEffect(() => {
    refresh().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load queue."))
      .finally(() => setLoading(false));
  }, [refresh]);

  const visibleRequests = useMemo(() => queue.requests.filter((request) => {
    if (priority !== "all" && String(request.priority) !== priority) return false;
    if (assignment === "assigned" && !request.assignedAgentId) return false;
    if (assignment === "unassigned" && request.assignedAgentId) return false;
    return true;
  }).sort((a, b) => a.priority - b.priority || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)), [queue.requests, priority, assignment]);

  const agentName = (id: string | null) => queue.agents.find((agent) => agent.id === id)?.name ?? id;

  async function createRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/queue", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, priority: Number(newPriority), skill, effortPoints: Number(effort) }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not create request.");
      setTitle("");
      await refresh();
      setMessage(`Request added: ${payload.request.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create request.");
    } finally { setBusy(false); }
  }

  async function runAssignment() {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/assign", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Assignment failed.");
      await refresh();
      const left = payload.unassignedRequestIds.length;
      setMessage(`Assigned ${payload.assignedCount} request${payload.assignedCount === 1 ? "" : "s"}. ${left} remain unassigned (${payload.reasons.no_matching_skill} with no matching skill, ${payload.reasons.no_capacity} without enough capacity).`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Assignment failed.");
    } finally { setBusy(false); }
  }

  const assignedCount = queue.requests.filter((request) => request.assignedAgentId).length;
  const unassignedCount = queue.requests.length - assignedCount;

  return <main className="shell">
    <header className="topbar">
      <a className="brand" href="#top" aria-label="QuickOps home"><span className="brand-mark">Q</span><span>quickops<span className="brand-dot">.</span></span></a>
      <div className="top-meta"><span className="live-dot" /> TEAM OPERATIONS <span className="meta-divider">/</span> TRIAGE DESK</div>
      <div className="avatar" aria-label="Coordinator">CO</div>
    </header>

    <section className="hero" id="top">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> OPERATIONS / REQUEST QUEUE</div><h1>Keep work<br /><em>in motion.</em></h1><p>A clear view of what needs attention, who can take it, and where capacity is running low.</p></div>
      <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit-core"><span>Q</span></div><span className="orbit-node node-one"/><span className="orbit-node node-two"/><span className="orbit-node node-three"/><span className="art-label label-top">SKILL MATCH</span><span className="art-label label-bottom">CAPACITY AWARE</span></div>
      <div className="hero-index"><span>01</span><span className="index-rule"/><span>LIVE QUEUE</span></div>
    </section>

    <section className="stats" aria-label="Queue summary">
      <div className="stat"><span className="stat-label">TOTAL REQUESTS</span><strong>{queue.requests.length.toString().padStart(2, "0")}</strong><span className="stat-foot">In the queue</span></div>
      <div className="stat"><span className="stat-label">ASSIGNED</span><strong>{assignedCount.toString().padStart(2, "0")}<small> / {queue.requests.length.toString().padStart(2, "0")}</small></strong><span className="stat-foot"><span className="status-dot green"/> Routed to an agent</span></div>
      <div className="stat"><span className="stat-label">NEEDS ATTENTION</span><strong className={unassignedCount ? "warm" : ""}>{unassignedCount.toString().padStart(2, "0")}</strong><span className="stat-foot"><span className="status-dot amber"/> Waiting for capacity</span></div>
      <div className="stat team-stat"><span className="stat-label">AVAILABLE TEAM</span><div className="team-list">{queue.agents.map((agent) => { const used = queue.requests.filter((r) => r.assignedAgentId === agent.id).reduce((sum, r) => sum + r.effortPoints, 0); return <div className="team-row" key={agent.id}><span className="team-initial">{agent.name.slice(0, 1)}</span><span>{agent.name}</span><span className="team-cap">{agent.capacityPoints - used}<i>/{agent.capacityPoints} pts</i></span></div>; })}</div></div>
    </section>

    {message && <div className="notice success" role="status"><span>✓</span>{message}<button onClick={() => setMessage("")} aria-label="Dismiss message">×</button></div>}
    {error && <div className="notice failure" role="alert"><span>!</span>{error}<button onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}

    <section className="work-area">
      <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> WORKSPACE</div><h2>Request queue <span className="count-pill">{visibleRequests.length}</span></h2></div><button className="run-button" onClick={runAssignment} disabled={busy || loading}><span className="run-icon">↗</span>{busy ? "Working…" : "Run assignment"}</button></div>
      <div className="queue-controls"><div className="filters"><label className="filter"><span>PRIORITY</span><select value={priority} onChange={(e) => setPriority(e.target.value)}><option value="all">All priorities</option><option value="1">Priority 1</option><option value="2">Priority 2</option><option value="3">Priority 3</option></select></label><label className="filter"><span>ASSIGNMENT</span><select value={assignment} onChange={(e) => setAssignment(e.target.value)}><option value="all">All requests</option><option value="assigned">Assigned</option><option value="unassigned">Unassigned</option></select></label></div><div className="sort-note"><span className="sort-glyph">↓</span> PRIORITY, THEN OLDEST</div></div>
      <div className="table-wrap"><table><thead><tr><th>REQUEST</th><th>PRIORITY</th><th>SKILL</th><th>EFFORT</th><th>ASSIGNED TO</th><th>STATUS</th></tr></thead><tbody>
        {loading ? <tr><td colSpan={6} className="empty-state">Loading the queue…</td></tr> : visibleRequests.length === 0 ? <tr><td colSpan={6} className="empty-state">No requests match these filters.</td></tr> : visibleRequests.map((request) => <RequestRow key={request.id} request={request} assignee={agentName(request.assignedAgentId)} />)}
      </tbody></table></div>
      <div className="table-footer"><span>SHOWING {visibleRequests.length} OF {queue.requests.length} REQUESTS</span><span><span className="status-dot green"/> ASSIGNED <span className="footer-divider">·</span> <span className="status-dot amber"/> UNASSIGNED</span></div>
    </section>

    <section className="add-section"><div className="add-intro"><div className="eyebrow"><span className="eyebrow-line"/> NEW INTAKE</div><h2>Add a<br /><em>request.</em></h2><p>Capture the details. The assignment run will take it from there.</p><div className="add-accent">+</div></div><form className="request-form" onSubmit={createRequest}><label className="field title-field"><span>REQUEST TITLE</span><input value={title} onChange={(e) => setTitle(e.target.value)} minLength={3} maxLength={120} required placeholder="e.g. Investigate delayed webhook" /></label><label className="field"><span>PRIORITY</span><select value={newPriority} onChange={(e) => setNewPriority(e.target.value)}><option value="1">1 — Critical</option><option value="2">2 — Normal</option><option value="3">3 — Low</option></select></label><label className="field"><span>REQUIRED SKILL</span><select value={skill} onChange={(e) => setSkill(e.target.value as Skill)}>{skills.map((item) => <option key={item} value={item}>{item.toUpperCase()}</option>)}</select></label><label className="field"><span>EFFORT POINTS</span><select value={effort} onChange={(e) => setEffort(e.target.value)}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} {n === 1 ? "point" : "points"}</option>)}</select></label><div className="form-actions"><span>Fields marked with * are required.</span><button className="add-button" disabled={busy}>Add to queue <span>↗</span></button></div></form></section>

    <footer className="footer"><a className="brand footer-brand" href="#top"><span className="brand-mark">Q</span><span>quickops<span className="brand-dot">.</span></span></a><span>TECH. SPEED. EXCELLENCE.</span><span>OPS QUEUE <i>·</i> LOCAL WORKSPACE</span></footer>
  </main>;
}

function RequestRow({ request, assignee }: { request: RequestItem; assignee: string | null | undefined }) {
  const date = new Date(request.createdAt);
  const reason = request.unassignedReason === "no_matching_skill" ? "No matching skill" : request.unassignedReason === "no_capacity" ? "No capacity" : "Awaiting assignment";
  return <tr><td><div className="request-cell"><span className="request-id">{request.id}</span><strong>{request.title}</strong><span className="request-date">{date.toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span></div></td><td><span className={`priority-badge p${request.priority}`}><i/> P{request.priority}</span></td><td><span className={`skill-tag skill-${request.skill}`}>{request.skill}</span></td><td><span className="effort-value">{request.effortPoints}<span> pts</span></span></td><td>{request.assignedAgentId ? <span className="assignee"><span className="assignee-initial">{assignee?.slice(0, 1)}</span>{assignee}</span> : <span className="muted-dash">—</span>}</td><td>{request.assignedAgentId ? <span className="state-pill assigned"><i/> Assigned</span> : <span className={`state-pill pending ${request.unassignedReason ? "has-reason" : ""}`} title={request.unassignedReason ?? undefined}><i/>{reason}</span>}</td></tr>;
}
