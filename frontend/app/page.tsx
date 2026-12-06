"use client";

import { useEffect, useState } from "react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface Job {
  job_id: string;
  title: string;
  company: string;
  location: string;
  apply_url: string | null;
  description: string | null;
  status: string;
  match_score: number | null;
  why_fit: string | null;
  hr_contact: string | null;
}

interface DraftResult {
  job_id: string;
  status: string;
  score: {
    match_score: number;
    why_fit: string;
    is_genuine_fresher: boolean;
  };
  hr_email?: string | null;
  draft?: {
    subject: string;
    body: string;
  };
}

interface StartupPitchResult {
  company: string;
  website_summary: string;
  hr_email: string;
  draft: {
    subject: string;
    body: string;
  };
}

type TabOption = "All" | "New" | "Drafted" | "Skipped" | "Startup";

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [activeTab, setActiveTab] = useState<TabOption>("All");
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [draftingId, setDraftingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Scan inputs
  const [query, setQuery] = useState("python");
  const [location, setLocation] = useState("Kerala");

  // Draft modal state
  const [modalData, setModalData] = useState<{
    job: Job;
    result: DraftResult;
  } | null>(null);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  // Kerala startup outreach state
  const [startupCompany, setStartupCompany] = useState("");
  const [startupWebsite, setStartupWebsite] = useState("");
  const [startupRole, setStartupRole] = useState(
    "Python / AI Developer Fresher"
  );
  const [pitching, setPitching] = useState(false);
  const [pitchResult, setPitchResult] = useState<StartupPitchResult | null>(
    null
  );

  async function refreshJobs() {
    setLoadingJobs(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/jobs`);
      if (!res.ok) throw new Error(`Failed to fetch jobs (${res.status})`);
      const data: Job[] = await res.json();
      setJobs(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach FastAPI backend."
      );
    } finally {
      setLoadingJobs(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    async function loadInitial() {
      try {
        const res = await fetch(`${API_BASE}/jobs`);
        if (!res.ok) throw new Error(`Failed to fetch jobs (${res.status})`);
        const data: Job[] = await res.json();
        if (!ignore) setJobs(data);
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not reach FastAPI backend."
          );
        }
      } finally {
        if (!ignore) setLoadingJobs(false);
      }
    }
    loadInitial();
    return () => {
      ignore = true;
    };
  }, []);

  async function handleScan() {
    setScanning(true);
    setBanner(null);
    setError(null);
    try {
      const params = new URLSearchParams({
        query: query.trim() || "python",
        location: location.trim() || "Kerala",
        days_old: "14",
      });
      const res = await fetch(`${API_BASE}/scan?${params.toString()}`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(`Scan failed (${res.status})`);
      const data = await res.json();
      setBanner(
        `Scan complete: ${data.adzuna_fetched} Adzuna + ${data.serpapi_fetched} SerpApi fetched, ${data.new_saved} new jobs saved.`
      );
      await refreshJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed.");
    } finally {
      setScanning(false);
    }
  }

  async function handleProcessNew() {
    setProcessing(true);
    setBanner(null);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/process-new?limit=5`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(`Processing failed (${res.status})`);
      const data = await res.json();
      setBanner(`Processed ${data.processed} new jobs.`);
      await refreshJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Processing failed.");
    } finally {
      setProcessing(false);
    }
  }

  async function handleDraftJob(job: Job) {
    setDraftingId(job.job_id);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/jobs/${encodeURIComponent(job.job_id)}/draft`,
        { method: "POST" }
      );
      if (!res.ok) throw new Error(`Drafting failed (${res.status})`);
      const result: DraftResult = await res.json();
      setModalData({ job, result });
      await refreshJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Drafting failed.");
    } finally {
      setDraftingId(null);
    }
  }

  async function handleStartupPitch(e: React.FormEvent) {
    e.preventDefault();
    setPitching(true);
    setError(null);
    setPitchResult(null);
    try {
      const res = await fetch(`${API_BASE}/outreach-startup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: startupCompany,
          website: startupWebsite,
          target_role: startupRole,
        }),
      });
      if (!res.ok) throw new Error(`Startup outreach failed (${res.status})`);
      const data: StartupPitchResult = await res.json();
      setPitchResult(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Startup outreach failed."
      );
    } finally {
      setPitching(false);
    }
  }

  function copyText(text: string, label: string) {
    navigator.clipboard.writeText(text);
    setCopiedLabel(label);
    setTimeout(() => setCopiedLabel(null), 2000);
  }

  const counts = {
    All: jobs.length,
    New: jobs.filter((j) => j.status === "New").length,
    Drafted: jobs.filter((j) => j.status === "Drafted").length,
    Skipped: jobs.filter((j) => j.status === "Skipped").length,
  };

  const filteredJobs =
    activeTab === "All" || activeTab === "Startup"
      ? jobs
      : jobs.filter((j) => j.status === activeTab);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Header */}
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-800 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              LocalScout
            </h1>
            <p className="text-sm text-slate-400">
              AI Job Discovery, Fresher Scoring &amp; Startup Outreach
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Role (e.g. python)"
              className="w-36 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
              className="w-32 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              onClick={handleScan}
              disabled={scanning}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {scanning ? "Scanning..." : "Scan Jobs"}
            </button>
            <button
              onClick={handleProcessNew}
              disabled={processing || counts.New === 0}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {processing ? "Processing..." : "Process Top 5 New"}
            </button>
          </div>
        </header>

        {/* Alerts */}
        {banner && (
          <div className="mb-6 rounded-lg border border-emerald-800 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-200">
            {banner}
          </div>
        )}
        {error && (
          <div className="mb-6 rounded-lg border border-rose-800 bg-rose-950/60 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-2">
          {(["All", "New", "Drafted", "Skipped"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeTab === tab
                  ? "bg-white text-slate-900"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          ))}
          <button
            onClick={() => setActiveTab("Startup")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "Startup"
                ? "bg-amber-400 text-slate-950"
                : "bg-slate-900 text-amber-300 hover:bg-slate-800"
            }`}
          >
            Kerala Startup Pitch
          </button>
        </div>

        {/* Kerala Startup Pitch View */}
        {activeTab === "Startup" ? (
          <section className="grid gap-6 md:grid-cols-2">
            <form
              onSubmit={handleStartupPitch}
              className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-6"
            >
              <h2 className="text-lg font-semibold text-white">
                Research &amp; Pitch a Kerala Startup
              </h2>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Company Name
                </label>
                <input
                  required
                  value={startupCompany}
                  onChange={(e) => setStartupCompany(e.target.value)}
                  placeholder="e.g. TinkerHub or InApp"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Website URL
                </label>
                <input
                  required
                  value={startupWebsite}
                  onChange={(e) => setStartupWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Target Role
                </label>
                <input
                  required
                  value={startupRole}
                  onChange={(e) => setStartupRole(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={pitching}
                className="w-full rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                {pitching ? "Researching & Drafting..." : "Generate Pitch"}
              </button>
            </form>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
              {pitchResult ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-white">
                      {pitchResult.company}
                    </h3>
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
                      {pitchResult.hr_email}
                    </span>
                  </div>
                  <p className="rounded-lg bg-slate-950 p-3 text-xs text-slate-300">
                    <strong className="text-amber-300">Summary:</strong>{" "}
                    {pitchResult.website_summary}
                  </p>
                  <div>
                    <p className="text-xs font-medium text-slate-400">
                      Subject
                    </p>
                    <p className="mt-1 text-sm font-medium text-white">
                      {pitchResult.draft.subject}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-400">Body</p>
                    <pre className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-950 p-3 font-sans text-sm text-slate-200">
                      {pitchResult.draft.body}
                    </pre>
                  </div>
                  <button
                    onClick={() =>
                      copyText(
                        `Subject: ${pitchResult.draft.subject}\n\n${pitchResult.draft.body}`,
                        "pitch"
                      )
                    }
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
                  >
                    {copiedLabel === "pitch" ? "Copied!" : "Copy Pitch"}
                  </button>
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  Enter a startup&apos;s name and website to summarize what they
                  build, look up an HR email via Hunter.io, and draft a
                  tailored pitch.
                </p>
              )}
            </div>
          </section>
        ) : loadingJobs ? (
          <p className="text-sm text-slate-400">Loading jobs from Supabase...</p>
        ) : filteredJobs.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
            No jobs in this tab yet. Click <strong>Scan Jobs</strong> to fetch
            fresh listings.
          </div>
        ) : (
          /* Job Cards Grid */
          <section className="grid gap-4 md:grid-cols-2">
            {filteredJobs.map((job) => (
              <article
                key={job.job_id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <div>
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-white">
                      {job.title}
                    </h2>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {job.match_score !== null && (
                        <span className="rounded-full bg-indigo-950 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
                          {job.match_score}/100
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          job.status === "Drafted"
                            ? "bg-emerald-950 text-emerald-300"
                            : job.status === "Skipped"
                              ? "bg-slate-800 text-slate-400"
                              : "bg-sky-950 text-sky-300"
                        }`}
                      >
                        {job.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-300">
                    {job.company} &middot;{" "}
                    <span className="text-slate-400">{job.location}</span>
                  </p>

                  {job.why_fit && (
                    <p className="mt-3 rounded-lg bg-slate-950/80 p-3 text-xs leading-relaxed text-slate-300">
                      {job.why_fit}
                    </p>
                  )}

                  {job.hr_contact && (
                    <p className="mt-2 text-xs text-emerald-300">
                      HR Contact: {job.hr_contact}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-800 pt-3">
                  <button
                    onClick={() => handleDraftJob(job)}
                    disabled={draftingId === job.job_id}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                  >
                    {draftingId === job.job_id
                      ? "Scoring & Drafting..."
                      : "Score & Draft"}
                  </button>
                  {job.apply_url && (
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
                    >
                      Apply Link
                    </a>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
      </div>

      {/* Draft Modal */}
      {modalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  {modalData.job.title}
                </h3>
                <p className="text-sm text-slate-400">
                  {modalData.job.company} &middot; Score:{" "}
                  {modalData.result.score.match_score}/100 (
                  {modalData.result.status})
                </p>
              </div>
              <button
                onClick={() => setModalData(null)}
                className="rounded-lg px-2.5 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                Close
              </button>
            </div>

            <p className="mb-4 rounded-lg bg-slate-950 p-3 text-xs text-slate-300">
              {modalData.result.score.why_fit}
            </p>

            {modalData.result.draft ? (
              <div className="space-y-3">
                <p className="text-xs text-emerald-300">
                  To: {modalData.result.hr_email || "Not found — use Apply Link"}
                </p>
                <div>
                  <p className="text-xs font-medium text-slate-400">Subject</p>
                  <p className="mt-1 rounded-lg bg-slate-950 p-2.5 text-sm text-white">
                    {modalData.result.draft.subject}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Body</p>
                  <pre className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-950 p-3 font-sans text-sm text-slate-200">
                    {modalData.result.draft.body}
                  </pre>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() =>
                      copyText(modalData.result.draft!.subject, "subject")
                    }
                    className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    {copiedLabel === "subject" ? "Copied!" : "Copy Subject"}
                  </button>
                  <button
                    onClick={() =>
                      copyText(modalData.result.draft!.body, "body")
                    }
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-500"
                  >
                    {copiedLabel === "body" ? "Copied!" : "Copy Email Body"}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-amber-300">
                This role was marked <strong>Skipped</strong> (either score was
                below 60 or it required 3+ years of experience).
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
