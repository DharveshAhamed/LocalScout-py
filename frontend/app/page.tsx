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

type FilterTab = "All" | "New" | "Drafted" | "Skipped";
type PageView = "jobs" | "startup";

export default function DashboardPage() {
  const [dark, setDark] = useState(false);
  const [view, setView] = useState<PageView>("jobs");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filterTab, setFilterTab] = useState<FilterTab>("All");
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [draftingId, setDraftingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("python");
  const [location, setLocation] = useState("Kerala");

  const [modalData, setModalData] = useState<{
    job: Job;
    result: DraftResult;
  } | null>(null);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  const [startupCompany, setStartupCompany] = useState("");
  const [startupWebsite, setStartupWebsite] = useState("");
  const [startupRole, setStartupRole] = useState(
    "Python / AI Developer Fresher"
  );
  const [pitching, setPitching] = useState(false);
  const [pitchResult, setPitchResult] = useState<StartupPitchResult | null>(
    null
  );

  useEffect(() => {
    Promise.resolve().then(() => {
      const saved = localStorage.getItem("localscout-theme");
      if (saved === "dark") setDark(true);
    });
  }, []);

  function toggleTheme() {
    setDark((prev) => {
      const next = !prev;
      localStorage.setItem("localscout-theme", next ? "dark" : "light");
      return next;
    });
  }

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

  const scoredJobs = jobs.filter((j) => j.match_score !== null);
  const avgMatch =
    scoredJobs.length > 0
      ? Math.round(
          scoredJobs.reduce((acc, j) => acc + (j.match_score ?? 0), 0) /
            scoredJobs.length
        )
      : null;

  const filteredJobs =
    filterTab === "All"
      ? jobs
      : jobs.filter((j) => j.status === filterTab);

  // Swiss Grid theme tokens
  const pageBg = dark
    ? "bg-zinc-950 text-zinc-100"
    : "bg-white text-zinc-900";
  const border = dark ? "border-zinc-800" : "border-zinc-200";
  const divider = dark ? "divide-zinc-800" : "divide-zinc-200";
  const surface = dark ? "bg-zinc-900/60" : "bg-zinc-50/70";
  const inputBg = dark
    ? "border-zinc-800 bg-zinc-900 text-zinc-100 placeholder-zinc-500 focus:border-zinc-500"
    : "border-zinc-200 bg-white text-zinc-900 placeholder-zinc-400 focus:border-zinc-900";
  const muted = dark ? "text-zinc-400" : "text-zinc-500";
  const primaryBtn = dark
    ? "bg-white text-zinc-950 hover:bg-zinc-200"
    : "bg-zinc-950 text-white hover:bg-zinc-800";
  const secondaryBtn = dark
    ? "border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50";

  return (
    <div className={`min-h-screen transition-colors ${pageBg}`}>
      {/* Top Navbar */}
      <nav className={`border-b ${border}`}>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-6">
            <span className="text-base font-semibold tracking-tight">
              LocalScout
            </span>
            <div className="flex items-center gap-1 text-sm">
              <button
                onClick={() => setView("jobs")}
                className={`rounded-md px-3 py-1.5 font-medium transition ${
                  view === "jobs"
                    ? dark
                      ? "bg-zinc-800 text-white"
                      : "bg-zinc-100 text-zinc-950"
                    : `${muted} hover:opacity-80`
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setView("startup")}
                className={`rounded-md px-3 py-1.5 font-medium transition ${
                  view === "startup"
                    ? dark
                      ? "bg-zinc-800 text-white"
                      : "bg-zinc-100 text-zinc-950"
                    : `${muted} hover:opacity-80`
                }`}
              >
                Startup Pitch
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleProcessNew}
              disabled={processing || counts.New === 0}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition disabled:opacity-40 ${secondaryBtn}`}
            >
              {processing ? "Processing..." : "Process Top 5 New"}
            </button>
            <button
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${secondaryBtn}`}
            >
              {dark ? "Light Mode" : "Dark Mode"}
            </button>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Alerts */}
        {banner && (
          <div
            className={`mb-6 rounded-md border px-4 py-2.5 text-xs ${
              dark
                ? "border-emerald-900 bg-emerald-950/40 text-emerald-300"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {banner}
          </div>
        )}
        {error && (
          <div
            className={`mb-6 rounded-md border px-4 py-2.5 text-xs ${
              dark
                ? "border-rose-900 bg-rose-950/40 text-rose-300"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {error}
          </div>
        )}

        {view === "startup" ? (
          /* Startup Pitch View */
          <section className="grid gap-6 md:grid-cols-2">
            <form
              onSubmit={handleStartupPitch}
              className={`space-y-4 rounded-lg border p-6 ${border} ${surface}`}
            >
              <div>
                <h2 className="text-sm font-semibold">
                  Kerala Startup Cold Pitch
                </h2>
                <p className={`mt-1 text-xs ${muted}`}>
                  Summarize a startup&apos;s website, check Hunter.io, and draft
                  a pitch.
                </p>
              </div>
              <div>
                <label className={`mb-1 block text-xs font-medium ${muted}`}>
                  Company Name
                </label>
                <input
                  required
                  value={startupCompany}
                  onChange={(e) => setStartupCompany(e.target.value)}
                  placeholder="e.g. TinkerHub or InApp"
                  className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-1 block text-xs font-medium ${muted}`}>
                  Website URL
                </label>
                <input
                  required
                  value={startupWebsite}
                  onChange={(e) => setStartupWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${inputBg}`}
                />
              </div>
              <div>
                <label className={`mb-1 block text-xs font-medium ${muted}`}>
                  Target Role
                </label>
                <input
                  required
                  value={startupRole}
                  onChange={(e) => setStartupRole(e.target.value)}
                  className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${inputBg}`}
                />
              </div>
              <button
                type="submit"
                disabled={pitching}
                className={`w-full rounded-md px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${primaryBtn}`}
              >
                {pitching ? "Researching & Drafting..." : "Generate Pitch"}
              </button>
            </form>

            <div className={`rounded-lg border p-6 ${border}`}>
              {pitchResult ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-3 border-inherit">
                    <h3 className="text-sm font-semibold">
                      {pitchResult.company}
                    </h3>
                    <span className={`font-mono text-xs ${muted}`}>
                      {pitchResult.hr_email}
                    </span>
                  </div>
                  <p className={`text-xs leading-relaxed ${muted}`}>
                    {pitchResult.website_summary}
                  </p>
                  <div>
                    <p
                      className={`text-[11px] font-medium uppercase tracking-wider ${muted}`}
                    >
                      Subject
                    </p>
                    <p className="mt-1 text-sm font-medium">
                      {pitchResult.draft.subject}
                    </p>
                  </div>
                  <div>
                    <p
                      className={`text-[11px] font-medium uppercase tracking-wider ${muted}`}
                    >
                      Body
                    </p>
                    <pre
                      className={`mt-1 whitespace-pre-wrap rounded-md border p-3 font-sans text-sm ${border} ${surface}`}
                    >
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
                    className={`rounded-md px-4 py-2 text-xs font-medium transition ${primaryBtn}`}
                  >
                    {copiedLabel === "pitch" ? "Copied" : "Copy Pitch"}
                  </button>
                </div>
              ) : (
                <p className={`text-sm ${muted}`}>
                  Enter a startup&apos;s name and website to generate a
                  tailored cold pitch.
                </p>
              )}
            </div>
          </section>
        ) : (
          /* Jobs Swiss Grid View */
          <>
            {/* Scan Bar */}
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search role (e.g. python)"
                className={`flex-1 rounded-md border px-3 py-2 text-sm focus:outline-none ${inputBg}`}
              />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location (e.g. Kerala)"
                className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none sm:w-48 ${inputBg}`}
              />
              <button
                onClick={handleScan}
                disabled={scanning}
                className={`rounded-md px-5 py-2 text-sm font-medium transition disabled:opacity-50 ${primaryBtn}`}
              >
                {scanning ? "Scanning..." : "Scan Jobs"}
              </button>
            </div>

            {/* 3-Card KPI Strip */}
            <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className={`rounded-lg border p-4 ${border}`}>
                <p
                  className={`text-[11px] font-medium uppercase tracking-wider ${muted}`}
                >
                  New Roles
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {counts.New}
                </p>
                <p className={`mt-0.5 text-xs ${muted}`}>
                  {counts.All} total tracked
                </p>
              </div>
              <div className={`rounded-lg border p-4 ${border}`}>
                <p
                  className={`text-[11px] font-medium uppercase tracking-wider ${muted}`}
                >
                  Drafted
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {counts.Drafted}
                </p>
                <p className={`mt-0.5 text-xs ${muted}`}>
                  {counts.Skipped} skipped
                </p>
              </div>
              <div className={`rounded-lg border p-4 ${border}`}>
                <p
                  className={`text-[11px] font-medium uppercase tracking-wider ${muted}`}
                >
                  Avg Match
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {avgMatch !== null ? `${avgMatch}%` : "—"}
                </p>
                <p className={`mt-0.5 text-xs ${muted}`}>
                  Across {scoredJobs.length} scored roles
                </p>
              </div>
            </section>

            {/* Filter Tabs */}
            <div className="mb-4 flex flex-wrap items-center gap-1.5">
              {(["All", "New", "Drafted", "Skipped"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilterTab(tab)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    filterTab === tab
                      ? primaryBtn
                      : `border ${secondaryBtn}`
                  }`}
                >
                  {tab} ({counts[tab]})
                </button>
              ))}
            </div>

            {/* Crisp Data Table */}
            <div className={`overflow-x-auto rounded-lg border ${border}`}>
              {loadingJobs ? (
                <p className={`p-6 text-sm ${muted}`}>
                  Loading jobs from Supabase...
                </p>
              ) : filteredJobs.length === 0 ? (
                <p className={`p-8 text-center text-sm ${muted}`}>
                  No jobs in this view. Click <strong>Scan Jobs</strong> to
                  fetch fresh listings.
                </p>
              ) : (
                <table className={`w-full text-left text-sm divide-y ${divider}`}>
                  <thead className={surface}>
                    <tr>
                      <th
                        className={`px-4 py-3 text-[11px] font-medium uppercase tracking-wider ${muted}`}
                      >
                        Role &amp; Company
                      </th>
                      <th
                        className={`px-4 py-3 text-[11px] font-medium uppercase tracking-wider ${muted}`}
                      >
                        Location
                      </th>
                      <th
                        className={`px-4 py-3 text-[11px] font-medium uppercase tracking-wider ${muted}`}
                      >
                        Status
                      </th>
                      <th
                        className={`px-4 py-3 text-[11px] font-medium uppercase tracking-wider ${muted}`}
                      >
                        Score
                      </th>
                      <th
                        className={`px-4 py-3 text-right text-[11px] font-medium uppercase tracking-wider ${muted}`}
                      >
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${divider}`}>
                    {filteredJobs.map((job) => (
                      <tr
                        key={job.job_id}
                        className={
                          dark
                            ? "hover:bg-zinc-900/40"
                            : "hover:bg-zinc-50/80"
                        }
                      >
                        <td className="px-4 py-3.5">
                          <p className="font-medium">{job.title}</p>
                          <p className={`text-xs ${muted}`}>{job.company}</p>
                          {job.why_fit && (
                            <p className={`mt-1 max-w-md text-xs ${muted}`}>
                              {job.why_fit}
                            </p>
                          )}
                        </td>
                        <td className={`px-4 py-3.5 text-xs ${muted}`}>
                          {job.location}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                job.status === "Drafted"
                                  ? "bg-emerald-500"
                                  : job.status === "Skipped"
                                    ? "bg-zinc-400"
                                    : "bg-sky-500"
                              }`}
                            />
                            {job.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs tabular-nums">
                          {job.match_score !== null
                            ? `${job.match_score}%`
                            : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => handleDraftJob(job)}
                              disabled={draftingId === job.job_id}
                              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition disabled:opacity-40 ${secondaryBtn}`}
                            >
                              {draftingId === job.job_id
                                ? "Drafting..."
                                : "Score & Draft"}
                            </button>
                            {job.apply_url && (
                              <a
                                href={job.apply_url}
                                target="_blank"
                                rel="noreferrer"
                                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${secondaryBtn}`}
                              >
                                Apply ↗
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>

      {/* Draft Modal */}
      {modalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            className={`max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border p-6 shadow-2xl ${border} ${pageBg}`}
          >
            <div className="mb-4 flex items-start justify-between gap-4 border-b pb-4 border-inherit">
              <div>
                <h3 className="text-base font-semibold">
                  {modalData.job.title}
                </h3>
                <p className={`text-xs ${muted}`}>
                  {modalData.job.company} &middot; Match:{" "}
                  <span className="font-mono">
                    {modalData.result.score.match_score}%
                  </span>{" "}
                  ({modalData.result.status})
                </p>
              </div>
              <button
                onClick={() => setModalData(null)}
                className={`rounded-md border px-2.5 py-1 text-xs ${secondaryBtn}`}
              >
                Close
              </button>
            </div>

            <p className={`mb-4 rounded-md border p-3 text-xs ${border} ${surface}`}>
              {modalData.result.score.why_fit}
            </p>

            {modalData.result.draft ? (
              <div className="space-y-3">
                <p className={`font-mono text-xs ${muted}`}>
                  To:{" "}
                  {modalData.result.hr_email || "Not found — use Apply link"}
                </p>
                <div>
                  <p
                    className={`text-[11px] font-medium uppercase tracking-wider ${muted}`}
                  >
                    Subject
                  </p>
                  <p
                    className={`mt-1 rounded-md border p-2.5 text-sm ${border} ${surface}`}
                  >
                    {modalData.result.draft.subject}
                  </p>
                </div>
                <div>
                  <p
                    className={`text-[11px] font-medium uppercase tracking-wider ${muted}`}
                  >
                    Body
                  </p>
                  <pre
                    className={`mt-1 whitespace-pre-wrap rounded-md border p-3 font-sans text-sm ${border} ${surface}`}
                  >
                    {modalData.result.draft.body}
                  </pre>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() =>
                      copyText(modalData.result.draft!.subject, "subject")
                    }
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium ${secondaryBtn}`}
                  >
                    {copiedLabel === "subject" ? "Copied" : "Copy Subject"}
                  </button>
                  <button
                    onClick={() =>
                      copyText(modalData.result.draft!.body, "body")
                    }
                    className={`rounded-md px-3 py-1.5 text-xs font-medium ${primaryBtn}`}
                  >
                    {copiedLabel === "body" ? "Copied" : "Copy Email Body"}
                  </button>
                </div>
              </div>
            ) : (
              <p className={`text-sm ${muted}`}>
                Marked <strong>Skipped</strong> (score below 60 or 3+ years
                experience required).
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
