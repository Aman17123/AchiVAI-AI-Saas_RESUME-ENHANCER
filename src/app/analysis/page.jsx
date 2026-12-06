"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowUpRight,
  RotateCcw,
  TrendingUp,
  ScanSearch,
  Terminal,
  GitBranch,
  GitFork,
  Star,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Layers,
  Check,
  Copy,
  Sparkles,
  FileCheck2,
  Code2,
  Wand2,
  UserCheck,
  ShieldAlert,
  Send,
  FileText,
  ArrowRight,
} from "lucide-react";
import Navbar from "../_component/Navbar";

function ScoreRing({ score, label = "ATS Match", size = 140 }) {
  const r = 54;
  const circumference = 2 * Math.PI * r;
  const safeScore = Math.max(0, Math.min(100, Math.round(score || 0)));
  const filled = (safeScore / 100) * circumference;

  const strokeColor =
    safeScore >= 80 ? "#10b981" : safeScore >= 60 ? "#f59e0b" : "#f43f5e";
  const badgeClasses =
    safeScore >= 80
      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
      : safeScore >= 60
      ? "bg-amber-50 text-amber-700 border-amber-200/80"
      : "bg-rose-50 text-rose-700 border-rose-200/80";
  const statusLabel =
    safeScore >= 80 ? "Strong Fit" : safeScore >= 60 ? "Moderate" : "Needs Work";

  return (
    <div className="flex flex-col items-center shrink-0">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90 block">
          <circle
            cx="64"
            cy="64"
            r={r}
            fill="none"
            stroke="#f4f4f5"
            strokeWidth="9"
          />
          <circle
            cx="64"
            cy="64"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="9"
            strokeLinecap={safeScore > 0 ? "round" : "butt"}
            strokeDasharray={circumference}
            strokeDashoffset={circumference - filled}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="font-[family-name:var(--font-geist-mono)] tabular-nums text-[34px] leading-none font-bold text-zinc-950 tracking-tight">
            {safeScore}
          </span>
          <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-widest mt-1.5 leading-none">
            {label}
          </span>
        </div>
      </div>

      <span
        className={`mt-2.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border whitespace-nowrap ${badgeClasses}`}
      >
        {statusLabel}
      </span>
    </div>
  );
}

export default function AnalysisPage() {
  const router = useRouter();
  const [result, setResult] = useState(() => {
    try {
      const raw = sessionStorage.getItem("achivai_result");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "xray" | "pow" | "hr" | "tailor"
  const [streamMode, setStreamMode] = useState("linear"); // "linear" | "spatial"
  const [copiedStream, setCopiedStream] = useState(false);

  // Proof-of-work state
  const [powData, setPowData] = useState(result?.powVerification || null);
  const [repoInput, setRepoInput] = useState(result?.githubUrl || "");
  const [isVerifyingRepo, setIsVerifyingRepo] = useState(false);
  const [repoError, setRepoError] = useState("");

  // Auto-Tailor state
  const [tailorData, setTailorData] = useState(result?.tailoredOutput || null);
  const [isTailoring, setIsTailoring] = useState(false);
  const [tailorError, setTailorError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  useEffect(() => {
    if (!result) router.replace("/upload");
  }, [result, router]);

  const sectionEntries = useMemo(() => {
    const s = result?.sectionsAnalyzed || {};
    return Object.entries(s).filter(([, v]) => v && String(v).trim());
  }, [result]);

  const handleVerifyRepo = async (e) => {
    e?.preventDefault();
    if (!repoInput.trim()) return;

    setIsVerifyingRepo(true);
    setRepoError("");

    try {
      const res = await fetch("/api/verify-repo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          githubUrl: repoInput.trim(),
          resumeText: result?.resumeRawSnippet || "",
          candidateSkills: result?.matchedKeywords || [],
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to inspect repository.");

      setPowData(data);
      const updatedResult = {
        ...result,
        powVerification: data,
        githubUrl: repoInput.trim(),
      };
      setResult(updatedResult);
      sessionStorage.setItem("achivai_result", JSON.stringify(updatedResult));
    } catch (err) {
      setRepoError(err.message || "Failed to verify GitHub repository.");
    } finally {
      setIsVerifyingRepo(false);
    }
  };

  const copyToClipboard = (text, key = "stream") => {
    navigator.clipboard.writeText(text);
    if (key === "stream") {
      setCopiedStream(true);
      setTimeout(() => setCopiedStream(false), 2000);
    } else {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 2000);
    }
  };

  const handleAutoTailor = async () => {
    setActiveTab("tailor");
    if (tailorData) return;

    setIsTailoring(true);
    setTailorError("");
    try {
      const res = await fetch("/api/tailor-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: result?.resumeFullText || result?.resumeRawSnippet || "",
          jobDescription: result?.jobDescription || "",
          missingKeywords: result?.missingKeywords || [],
          suggestedRole: result?.suggestedRole || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Auto-tailor failed.");

      setTailorData(data);
      const updatedResult = { ...result, tailoredOutput: data };
      setResult(updatedResult);
      sessionStorage.setItem("achivai_result", JSON.stringify(updatedResult));
      if (data.tailoredResume) {
        sessionStorage.setItem(
          "achivai_tailored_resume",
          JSON.stringify(data.tailoredResume)
        );
      }
    } catch (err) {
      setTailorError(err.message || "Failed to tailor resume.");
    } finally {
      setIsTailoring(false);
    }
  };

  const openTailoredInBuilder = (templateId) => {
    if (!tailorData?.tailoredResume) return;
    sessionStorage.setItem(
      "achivai_tailored_resume",
      JSON.stringify(tailorData.tailoredResume)
    );
    router.push(`/template/${templateId}?tailored=1`);
  };

  if (!result) {
    return (
      <div className="min-h-screen bg-[#FAFAFB] flex items-center justify-center font-[family-name:var(--font-geist-sans)]">
        <div className="flex items-center gap-3 text-zinc-500 text-sm">
          <div className="w-5 h-5 border-2 border-zinc-300 border-t-zinc-900 rounded-full animate-spin" />
          <span>Loading analysis report...</span>
        </div>
      </div>
    );
  }

  const matched = result.matchedKeywords || [];
  const missing = result.missingKeywords || [];
  const totalKeywords = matched.length + missing.length;
  const keywordMatchPct =
    totalKeywords > 0 ? Math.round((matched.length / totalKeywords) * 100) : 0;

  const xray = result.atsXRay || null;
  const mriScore = xray?.mriScore ?? 85;
  const powScore = powData?.powScore ?? 0;
  const hr = result.hrForensics || null;
  const hrAiProb = hr?.aiProbabilityScore ?? 25;
  const hrLikelihood = hr?.aiGeneratedLikelihood || "Low";

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-zinc-900 pb-24 font-[family-name:var(--font-geist-sans)] antialiased">
      <Navbar
        logoColor="#021F81"
        buttonColor="#021F81"
        scrollBgColor="rgba(255,255,255,0.92)"
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-28 pb-12">
        {/* Top Breadcrumb & Status */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <button
            onClick={() => router.push("/upload")}
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-zinc-950 transition-colors cursor-pointer w-fit"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Analyze another resume</span>
          </button>

          <div className="inline-flex items-center gap-2 text-[11px] font-medium text-zinc-600 bg-white border border-zinc-200/80 px-3 py-1 rounded-full shadow-2xs w-fit">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Hybrid ATS &amp; Code Verification Report</span>
          </div>
        </div>

        {/* Master Summary Card */}
        <section className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6 sm:p-8 mb-6">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
            <ScoreRing score={result.atsScore} label="ATS Match" />

            <div className="flex-1 min-w-0 space-y-2.5 text-center md:text-left">
              {result.suggestedRole && (
                <p className="font-[family-name:var(--font-geist-mono)] text-[11px] font-medium tracking-wider text-[#021F81] uppercase">
                  Target Role · {result.suggestedRole}
                </p>
              )}
              <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-950 tracking-[-0.02em] leading-tight">
                Resume Integrity &amp; ATS Audit
              </h1>
              <p className="text-sm sm:text-[15px] text-zinc-600 leading-relaxed max-w-3xl">
                {result.feedback ||
                  "Multi-layer evaluation across keyword alignment, binary stream readability, and repository verification."}
              </p>

              {/* Clean Inline Signals */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-zinc-50 text-zinc-700 border border-zinc-200/80">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="font-[family-name:var(--font-geist-mono)] tabular-nums">
                    {matched.length}
                  </span>{" "}
                  matched
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-zinc-50 text-zinc-700 border border-zinc-200/80">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <span className="font-[family-name:var(--font-geist-mono)] tabular-nums">
                    {missing.length}
                  </span>{" "}
                  missing
                </span>
                {xray && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-zinc-50 text-zinc-700 border border-zinc-200/80">
                    <ScanSearch className="h-3.5 w-3.5 text-zinc-500" />
                    MRI{" "}
                    <span className="font-[family-name:var(--font-geist-mono)] tabular-nums">
                      {mriScore}%
                    </span>
                  </span>
                )}
                {powData && !powData.error && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-zinc-50 text-zinc-700 border border-zinc-200/80">
                    <ShieldCheck className="h-3.5 w-3.5 text-zinc-500" />
                    PoW{" "}
                    <span className="font-[family-name:var(--font-geist-mono)] tabular-nums">
                      {powScore}%
                    </span>
                  </span>
                )}
                <button
                  onClick={handleAutoTailor}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-md bg-[#021F81] hover:bg-[#0329a6] text-white transition-colors cursor-pointer"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>1-Click Auto-Tailor</span>
                </button>
              </div>
            </div>
          </div>

          {/* Aligned 3-Column KPI Footer */}
          <div className="mt-6 pt-5 border-t border-zinc-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-zinc-50/80 border border-zinc-200/70">
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
                Readability (MRI)
              </span>
              <span
                className={`font-[family-name:var(--font-geist-mono)] tabular-nums text-base font-semibold ${
                  mriScore >= 80
                    ? "text-emerald-600"
                    : mriScore >= 60
                    ? "text-amber-600"
                    : "text-rose-600"
                }`}
              >
                {mriScore}%
              </span>
            </div>

            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-zinc-50/80 border border-zinc-200/70">
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
                Proof of Work
              </span>
              <span
                className={`font-[family-name:var(--font-geist-mono)] tabular-nums text-base font-semibold ${
                  powData && !powData.error
                    ? powScore >= 70
                      ? "text-emerald-600"
                      : "text-amber-600"
                    : "text-zinc-400"
                }`}
              >
                {powData && !powData.error ? `${powScore}%` : "Not Linked"}
              </span>
            </div>

            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-zinc-50/80 border border-zinc-200/70">
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
                Plan Tier
              </span>
              <span className="text-sm font-semibold text-zinc-900 capitalize">
                {result.plan || "Free"}
              </span>
            </div>
          </div>
        </section>

        {/* Segmented Navigation */}
        <div className="mb-8 flex items-center justify-between gap-4 overflow-x-auto pb-1">
          <div className="inline-flex items-center p-1 rounded-xl bg-zinc-200/60 border border-zinc-200/80">
            <button
              onClick={() => setActiveTab("overview")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "overview"
                  ? "bg-white text-zinc-950 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Overview &amp; Keywords</span>
            </button>

            <button
              onClick={() => setActiveTab("xray")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "xray"
                  ? "bg-white text-zinc-950 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <ScanSearch className="h-3.5 w-3.5" />
              <span>ATS Parser X-Ray</span>
              <span className="font-[family-name:var(--font-geist-mono)] text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200/70">
                MRI
              </span>
            </button>

            <button
              onClick={() => setActiveTab("pow")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "pow"
                  ? "bg-white text-zinc-950 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Proof of Work</span>
              <span className="font-[family-name:var(--font-geist-mono)] text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200/70">
                GitHub
              </span>
            </button>

            <button
              onClick={() => setActiveTab("hr")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "hr"
                  ? "bg-white text-zinc-950 shadow-xs"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>HR Authenticity</span>
              <span className="font-[family-name:var(--font-geist-mono)] text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200/70">
                AI Check
              </span>
            </button>

            <button
              onClick={handleAutoTailor}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === "tailor"
                  ? "bg-[#021F81] text-white shadow-xs"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Auto-Tailor</span>
              <span
                className={`font-[family-name:var(--font-geist-mono)] text-[10px] px-1.5 py-0.5 rounded border ${
                  activeTab === "tailor"
                    ? "bg-white/15 text-white border-white/20"
                    : "bg-zinc-100 text-zinc-600 border-zinc-200/70"
                }`}
              >
                1-Click
              </span>
            </button>
          </div>
        </div>

        {/* TAB 1: OVERVIEW & KEYWORDS */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Keyword Alignment Card */}
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="h-4 w-4 text-zinc-700" />
                      <h2 className="text-base font-semibold text-zinc-950 tracking-tight">
                        Keyword Signal Alignment
                      </h2>
                    </div>
                    {totalKeywords > 0 && (
                      <span className="font-[family-name:var(--font-geist-mono)] tabular-nums text-xs font-medium text-zinc-600">
                        {keywordMatchPct}% coverage
                      </span>
                    )}
                  </div>

                  {totalKeywords > 0 && (
                    <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden mb-6">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-700"
                        style={{ width: `${keywordMatchPct}%` }}
                      />
                    </div>
                  )}

                  {/* Matched */}
                  <div className="mb-6">
                    <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider mb-2.5">
                      Present in Resume ({matched.length})
                    </p>
                    {matched.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {matched.map((k, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-emerald-50/70 text-emerald-800 border border-emerald-200/70"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            {k}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-400">
                        No matching keywords detected.
                      </p>
                    )}
                  </div>

                  {/* Missing */}
                  <div>
                    <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider mb-2.5">
                      Missing High-Value Signals ({missing.length})
                    </p>
                    {missing.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {missing.map((k, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-rose-50/70 text-rose-800 border border-rose-200/70"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            {k}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-700 font-medium">
                        No critical missing keywords detected.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Actionable Optimizations Card */}
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-5">
                    <Sparkles className="h-4 w-4 text-[#021F81]" />
                    <h2 className="text-base font-semibold text-zinc-950 tracking-tight">
                      Priority Optimizations
                    </h2>
                  </div>

                  {result.suggestions?.length > 0 ? (
                    <ol className="divide-y divide-zinc-100">
                      {result.suggestions.map((s, i) => (
                        <li
                          key={i}
                          className="py-3 first:pt-0 last:pb-0 flex items-start gap-3 text-sm text-zinc-700 leading-relaxed"
                        >
                          <span className="font-[family-name:var(--font-geist-mono)] tabular-nums text-[11px] font-semibold text-zinc-400 pt-0.5 shrink-0">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-xs text-zinc-400">
                      No optimization suggestions returned.
                    </p>
                  )}
                </div>

                <div className="pt-5 border-t border-zinc-100 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-zinc-500">
                    Apply these fixes in an ATS-verified layout.
                  </p>
                  <Link
                    href="/template"
                    className="inline-flex items-center justify-center gap-1.5 bg-[#021F81] hover:bg-[#0329a6] text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Open Resume Builder</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-80" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Section-by-Section Quality Audit */}
            {sectionEntries.length > 0 && (
              <section className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-zinc-700" />
                    <h2 className="text-base font-semibold text-zinc-950 tracking-tight">
                      Section-by-Section Audit
                    </h2>
                  </div>
                  <span className="font-[family-name:var(--font-geist-mono)] text-xs text-zinc-400">
                    {sectionEntries.length} sections
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sectionEntries.map(([section, text]) => (
                    <div
                      key={section}
                      className="p-4 rounded-xl bg-zinc-50/70 border border-zinc-200/70 hover:border-zinc-300/90 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xs font-semibold text-zinc-900 uppercase tracking-wider">
                          {section}
                        </h3>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#021F81]/60" />
                      </div>
                      <p className="text-xs text-zinc-600 leading-relaxed">
                        {text}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB 2: ATS PARSER X-RAY */}
        {activeTab === "xray" && (
          <div className="space-y-6">
            {/* Sleek Obsidian X-Ray Header */}
            <section className="bg-zinc-950 text-zinc-50 rounded-2xl border border-zinc-800 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-[11px] font-[family-name:var(--font-geist-mono)] uppercase tracking-wider text-zinc-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>Deterministic Parser Simulator</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                    Machine Readability Index:{" "}
                    <span className="font-[family-name:var(--font-geist-mono)] tabular-nums">
                      {mriScore}/100
                    </span>
                  </h2>
                  <p className="text-zinc-400 text-sm max-w-xl leading-relaxed">
                    {xray?.verdict ||
                      "Evaluated against Taleo, Workday, and Greenhouse document stream ingestion engines."}
                  </p>
                </div>

                <div className="grid grid-cols-3 divide-x divide-zinc-800 bg-zinc-900/80 rounded-xl border border-zinc-800">
                  <div className="px-4 py-3 text-center">
                    <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">
                      Pages
                    </p>
                    <p className="font-[family-name:var(--font-geist-mono)] tabular-nums text-lg font-semibold mt-0.5">
                      {xray?.numPages || 1}
                    </p>
                  </div>
                  <div className="px-4 py-3 text-center">
                    <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">
                      Layout
                    </p>
                    <p className="font-[family-name:var(--font-geist-mono)] text-lg font-semibold mt-0.5">
                      {xray?.isMultiColumn ? "2-Col" : "1-Col"}
                    </p>
                  </div>
                  <div className="px-4 py-3 text-center">
                    <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">
                      Collision
                    </p>
                    <p
                      className={`font-[family-name:var(--font-geist-mono)] text-lg font-semibold mt-0.5 ${
                        xray?.columnJumps > 4
                          ? "text-rose-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {xray?.columnJumps > 4 ? "High" : "Low"}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4 Sub-Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-zinc-800/80">
                {[
                  {
                    label: "Stream Continuity",
                    val: xray?.metrics?.streamContinuity ?? 90,
                    bar: "bg-blue-400",
                  },
                  {
                    label: "Contact Integrity",
                    val: xray?.metrics?.contactIntegrity ?? 85,
                    bar: "bg-emerald-400",
                  },
                  {
                    label: "Glyph Health",
                    val: xray?.metrics?.glyphHealth ?? 95,
                    bar: "bg-amber-400",
                  },
                  {
                    label: "Standard Headers",
                    val: xray?.metrics?.structureScore ?? 80,
                    bar: "bg-cyan-400",
                  },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="bg-zinc-900/70 border border-zinc-800/80 rounded-xl p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="text-zinc-400">{m.label}</span>
                      <span className="font-[family-name:var(--font-geist-mono)] tabular-nums font-semibold text-zinc-100">
                        {m.val}%
                      </span>
                    </div>
                    <div className="w-full bg-zinc-800 h-1 rounded-full overflow-hidden">
                      <div
                        className={`${m.bar} h-full rounded-full transition-all duration-700`}
                        style={{ width: `${m.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Diagnostic Findings */}
            <section className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-zinc-950 tracking-tight flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <span>Parser Diagnostics</span>
                </h3>
                <span className="font-[family-name:var(--font-geist-mono)] text-xs text-zinc-500">
                  {xray?.issues?.length || 0} findings
                </span>
              </div>

              {xray?.issues && xray.issues.length > 0 ? (
                <div className="space-y-3">
                  {xray.issues.map((issue) => {
                    const borderAccent =
                      issue.severity === "high"
                        ? "border-l-rose-500"
                        : issue.severity === "medium"
                        ? "border-l-amber-500"
                        : "border-l-emerald-500";
                    return (
                      <div
                        key={issue.id}
                        className={`p-4 rounded-xl bg-zinc-50/70 border border-zinc-200/80 border-l-4 ${borderAccent}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                            {issue.severity === "high" && (
                              <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                            )}
                            {issue.severity === "medium" && (
                              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                            )}
                            {issue.severity === "success" && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            )}
                            <span>{issue.title}</span>
                          </h4>
                          <span className="font-[family-name:var(--font-geist-mono)] text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-zinc-200 text-zinc-700 shrink-0">
                            {issue.impact}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">
                          {issue.description}
                        </p>
                        {issue.evidence && (
                          <div className="mt-2.5 text-xs bg-zinc-900 text-zinc-200 px-3 py-2 rounded-lg font-[family-name:var(--font-geist-mono)] overflow-x-auto">
                            <span className="text-zinc-400">stream: </span>
                            {issue.evidence}
                          </div>
                        )}
                        <p className="text-xs text-zinc-800 mt-2.5 font-medium">
                          <span className="text-[#021F81] font-semibold">
                            Recommendation:
                          </span>{" "}
                          {issue.recommendation}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center bg-zinc-50 rounded-xl border border-zinc-200/60">
                  <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-zinc-900">
                    Clean Binary Stream
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    No layout collisions or unmapped glyphs detected.
                  </p>
                </div>
              )}
            </section>

            {/* Terminal Stream Visualizer */}
            <section className="bg-[#0B0D12] rounded-2xl border border-zinc-800 shadow-lg overflow-hidden">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-5 py-3.5 bg-zinc-950 border-b border-zinc-800 gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                  </div>
                  <span className="text-xs font-[family-name:var(--font-geist-mono)] text-zinc-400 flex items-center gap-1.5">
                    <Terminal className="h-3.5 w-3.5 text-zinc-400" />
                    ats-stream-emulator
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex rounded-lg bg-zinc-900 border border-zinc-800 p-0.5 text-xs font-medium">
                    <button
                      onClick={() => setStreamMode("linear")}
                      className={`px-3 py-1 rounded-md transition cursor-pointer ${
                        streamMode === "linear"
                          ? "bg-zinc-800 text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Linear Stream
                    </button>
                    <button
                      onClick={() => setStreamMode("spatial")}
                      className={`px-3 py-1 rounded-md transition cursor-pointer ${
                        streamMode === "spatial"
                          ? "bg-zinc-800 text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Spatial 2D
                    </button>
                  </div>

                  <button
                    onClick={() =>
                      copyToClipboard(
                        streamMode === "linear"
                          ? xray?.linearStreamSnippet || ""
                          : xray?.spatialStreamSnippet || ""
                      )
                    }
                    className="p-1.5 text-zinc-400 hover:text-white rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition cursor-pointer"
                    title="Copy stream"
                  >
                    {copiedStream ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="p-5 font-[family-name:var(--font-geist-mono)] text-xs text-zinc-300 leading-relaxed overflow-x-auto max-h-96 select-text">
                <div className="mb-3 text-zinc-500 text-[11px] pb-2 border-b border-zinc-800/80">
                  {streamMode === "linear"
                    ? "// Raw PDF byte-stream order (simulates legacy parsers like Taleo)"
                    : "// 2D coordinate-clustered reading order (simulates Greenhouse / modern parsers)"}
                </div>
                <pre className="whitespace-pre-wrap">
                  {streamMode === "linear"
                    ? xray?.linearStreamSnippet || "No stream data available."
                    : xray?.spatialStreamSnippet || "No spatial data available."}
                </pre>
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: PROOF OF WORK */}
        {activeTab === "pow" && (
          <div className="space-y-6">
            {/* Obsidian PoW Header */}
            <section className="bg-zinc-950 text-zinc-50 rounded-2xl border border-zinc-800 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-[11px] font-[family-name:var(--font-geist-mono)] uppercase tracking-wider text-zinc-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>GitHub Codebase Grounding</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                    Skill Credibility:{" "}
                    <span className="font-[family-name:var(--font-geist-mono)] tabular-nums">
                      {powData && !powData.error
                        ? `${powScore}/100`
                        : "Unverified"}
                    </span>
                  </h2>
                  <p className="text-zinc-400 text-sm max-w-xl leading-relaxed">
                    Cross-references resume technology claims against repository
                    manifests, language distribution, and commit history.
                  </p>
                </div>

                {powData && !powData.error && (
                  <div className="bg-zinc-900/80 border border-zinc-800 p-4 rounded-xl min-w-52">
                    <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider mb-1">
                      Inspected Repository
                    </p>
                    <a
                      href={powData.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-medium text-white hover:text-blue-400 transition-colors inline-flex items-center gap-1.5"
                    >
                      <GitBranch className="h-3.5 w-3.5 text-zinc-400" />
                      <span className="truncate max-w-[180px]">
                        {powData.repoName}
                      </span>
                      <ExternalLink className="h-3 w-3 text-zinc-500" />
                    </a>
                    <div className="flex items-center gap-3 mt-2.5 font-[family-name:var(--font-geist-mono)] text-[11px] text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3" /> {powData.stars || 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <GitFork className="h-3 w-3" /> {powData.forks || 0}
                      </span>
                      <span className="inline-flex items-center gap-1 text-zinc-300">
                        <Code2 className="h-3 w-3" /> {powData.primaryLanguage}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Repo Input Form */}
              <form
                onSubmit={handleVerifyRepo}
                className="mt-6 pt-6 border-t border-zinc-800/80"
              >
                <label className="block text-xs font-medium text-zinc-400 mb-2">
                  GitHub repository or profile URL
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <GitBranch className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                    <input
                      type="text"
                      value={repoInput}
                      onChange={(e) => setRepoInput(e.target.value)}
                      placeholder="https://github.com/username/repository or https://github.com/username"
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:border-zinc-500 transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isVerifyingRepo || !repoInput.trim()}
                    className="px-5 py-2.5 bg-white hover:bg-zinc-200 disabled:opacity-50 text-zinc-950 rounded-lg font-medium text-xs transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    {isVerifyingRepo ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-zinc-900 border-t-transparent rounded-full animate-spin" />
                        <span>Inspecting...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Run Audit</span>
                      </>
                    )}
                  </button>
                </div>
                {repoError && (
                  <p className="text-xs text-rose-400 mt-2.5 flex items-center gap-1.5">
                    <XCircle className="h-3.5 w-3.5 shrink-0" /> {repoError}
                  </p>
                )}
              </form>
            </section>

            {/* Verification Results */}
            {powData && !powData.error ? (
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Verified Skills */}
                <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-base font-semibold text-zinc-950 tracking-tight flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>Verified Skills</span>
                    </h3>
                    <span className="font-[family-name:var(--font-geist-mono)] text-xs text-zinc-500">
                      {powData.verifiedSkills?.length || 0} found
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mb-5">
                    Confirmed directly via repository manifests, configs, and
                    language volume.
                  </p>

                  {powData.verifiedSkills?.length > 0 ? (
                    <div className="space-y-2.5">
                      {powData.verifiedSkills.map((skill, i) => (
                        <div
                          key={i}
                          className="p-3.5 rounded-xl bg-zinc-50/70 border border-zinc-200/80 flex items-start justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              <span className="text-sm font-semibold text-zinc-900">
                                {skill.skill}
                              </span>
                              {skill.isClaimedInResume && (
                                <span className="text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2 py-0.5 rounded-full">
                                  In Resume
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-600 mt-1">
                              {skill.evidence}
                            </p>
                          </div>
                          <span className="font-[family-name:var(--font-geist-mono)] text-[10px] font-medium text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200/80 shrink-0">
                            Verified
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-400">
                      No matching stack indicators found in this repository.
                    </p>
                  )}
                </div>

                {/* Unverified Claims */}
                <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="text-base font-semibold text-zinc-950 tracking-tight flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                        <span>Unverified Claims</span>
                      </h3>
                      <span className="font-[family-name:var(--font-geist-mono)] text-xs text-zinc-500">
                        {powData.unverifiedSkills?.length || 0} flagged
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 mb-5">
                      Technologies listed on your resume without supporting
                      artifacts in the selected repository.
                    </p>

                    {powData.unverifiedSkills &&
                    powData.unverifiedSkills.length > 0 ? (
                      <div className="space-y-2.5">
                        {powData.unverifiedSkills.map((item, i) => (
                          <div
                            key={i}
                            className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200/80"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-sm font-semibold text-zinc-900">
                                {item.skill}
                              </p>
                              <span className="font-[family-name:var(--font-geist-mono)] text-[10px] font-medium px-2 py-0.5 rounded bg-white border border-amber-200 text-amber-800">
                                Unverified
                              </span>
                            </div>
                            <p className="text-xs text-zinc-600">
                              {item.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 text-center bg-zinc-50 rounded-xl border border-zinc-200/60">
                        <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto mb-2" />
                        <p className="text-sm font-semibold text-zinc-900">
                          All Tracked Claims Grounded
                        </p>
                        <p className="text-xs text-zinc-500 mt-1">
                          Every audited skill on your resume is backed by code
                          in this repository.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 mt-6">
                    <p className="text-[11px] font-medium text-zinc-500 leading-relaxed">
                      Note: Proof-of-Work audits inspect one public repository
                      at a time. Skills used in private or separate projects
                      will appear as unverified here.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-12 text-center max-w-xl mx-auto">
                <div className="w-11 h-11 rounded-xl bg-zinc-100 border border-zinc-200/80 flex items-center justify-center mx-auto mb-4">
                  <GitBranch className="h-5 w-5 text-zinc-700" />
                </div>
                <h3 className="text-base font-semibold text-zinc-950">
                  No Repository Linked
                </h3>
                <p className="text-xs text-zinc-500 mt-2 max-w-md mx-auto leading-relaxed">
                  Paste a public GitHub repository or profile URL above to
                  cross-verify your resume&apos;s technical stack against real
                  manifests and commits.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: HR AUTHENTICITY & AI-RESUME DETECTOR */}
        {activeTab === "hr" && (
          <div className="space-y-6">
            {/* Obsidian HR Forensic Header */}
            <section className="bg-zinc-950 text-zinc-50 rounded-2xl border border-zinc-800 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-[11px] font-[family-name:var(--font-geist-mono)] uppercase tracking-wider text-zinc-400">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        hrLikelihood === "High"
                          ? "bg-rose-400"
                          : hrLikelihood === "Moderate"
                          ? "bg-amber-400"
                          : "bg-emerald-400"
                      }`}
                    />
                    <span>HR Forensic &amp; AI-Detection Audit</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                    AI-Generated Likelihood:{" "}
                    <span
                      className={
                        hrLikelihood === "High"
                          ? "text-rose-400"
                          : hrLikelihood === "Moderate"
                          ? "text-amber-400"
                          : "text-emerald-400"
                      }
                    >
                      {hrLikelihood}
                    </span>
                  </h2>
                  <p className="text-zinc-400 text-sm max-w-2xl leading-relaxed">
                    {hr?.hrVerdict ||
                      "Evaluates LLM cliché density, bullet burstiness, hidden PDF text, and prompt-injection patterns."}
                  </p>
                </div>

                <div className="grid grid-cols-3 divide-x divide-zinc-800 bg-zinc-900/80 rounded-xl border border-zinc-800 shrink-0">
                  <div className="px-4 py-3 text-center">
                    <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">
                      AI Signal
                    </p>
                    <p
                      className={`font-[family-name:var(--font-geist-mono)] tabular-nums text-lg font-semibold mt-0.5 ${
                        hrAiProb >= 65
                          ? "text-rose-400"
                          : hrAiProb >= 38
                          ? "text-amber-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {hrAiProb}%
                    </p>
                  </div>
                  <div className="px-4 py-3 text-center">
                    <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">
                      Human Auth
                    </p>
                    <p className="font-[family-name:var(--font-geist-mono)] tabular-nums text-lg font-semibold mt-0.5 text-zinc-100">
                      {100 - hrAiProb}%
                    </p>
                  </div>
                  <div className="px-4 py-3 text-center">
                    <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">
                      Injection
                    </p>
                    <p
                      className={`font-[family-name:var(--font-geist-mono)] text-lg font-semibold mt-0.5 ${
                        hr?.stylometry?.promptInjectionDetected ||
                        (hr?.stylometry?.hiddenMicroTextCount || 0) > 5
                          ? "text-rose-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {hr?.stylometry?.promptInjectionDetected ||
                      (hr?.stylometry?.hiddenMicroTextCount || 0) > 5
                        ? "Flagged"
                        : "Clean"}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4 Stylometry Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-zinc-800/80">
                <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-xl p-3.5">
                  <p className="text-[11px] text-zinc-400">LLM Clichés</p>
                  <p className="font-[family-name:var(--font-geist-mono)] tabular-nums text-lg font-semibold text-zinc-100 mt-1">
                    {hr?.stylometry?.clicheHits ?? 0}{" "}
                    <span className="text-xs font-normal text-zinc-500">hits</span>
                  </p>
                </div>
                <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-xl p-3.5">
                  <p className="text-[11px] text-zinc-400">Bullet Variance</p>
                  <p className="font-[family-name:var(--font-geist-mono)] tabular-nums text-lg font-semibold text-zinc-100 mt-1">
                    {hr?.stylometry?.bulletStdDev ?? 0}{" "}
                    <span className="text-xs font-normal text-zinc-500">σ</span>
                  </p>
                </div>
                <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-xl p-3.5">
                  <p className="text-[11px] text-zinc-400">Metric Density</p>
                  <p className="font-[family-name:var(--font-geist-mono)] tabular-nums text-lg font-semibold text-zinc-100 mt-1">
                    {hr?.stylometry?.metricRatio ?? 0}%
                  </p>
                </div>
                <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-xl p-3.5">
                  <p className="text-[11px] text-zinc-400">Micro-Text (&lt;3.5pt)</p>
                  <p className="font-[family-name:var(--font-geist-mono)] tabular-nums text-lg font-semibold text-zinc-100 mt-1">
                    {hr?.stylometry?.hiddenMicroTextCount ?? 0}{" "}
                    <span className="text-xs font-normal text-zinc-500">nodes</span>
                  </p>
                </div>
              </div>
            </section>

            {/* Cross-Check Alert if GitHub PoW is also present */}
            {powData && !powData.error && (
              <div
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  hrAiProb >= 50 && powScore < 60
                    ? "bg-rose-50/70 border-rose-200 text-rose-900"
                    : "bg-white border-zinc-200/80 text-zinc-800"
                }`}
              >
                <ShieldAlert
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    hrAiProb >= 50 && powScore < 60
                      ? "text-rose-600"
                      : "text-[#021F81]"
                  }`}
                />
                <div className="text-xs leading-relaxed">
                  <p className="font-semibold text-sm">
                    {hrAiProb >= 50 && powScore < 60
                      ? "HR Alert: High AI Polish with Low Code Grounding"
                      : "Cross-Verification: AI Stylometry + GitHub Proof-of-Work"}
                  </p>
                  <p className="mt-0.5 opacity-85">
                    Resume shows{" "}
                    <span className="font-semibold">{hrAiProb}%</span> AI-writing
                    signal alongside{" "}
                    <span className="font-semibold">{powScore}%</span> GitHub
                    codebase grounding ({powData.repoName}).
                  </p>
                </div>
              </div>
            )}

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Flagged AI-Sounding Sentences */}
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6">
                <h3 className="text-base font-semibold text-zinc-950 tracking-tight mb-1 flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-500" />
                  <span>Flagged Synthetic Phrasing</span>
                </h3>
                <p className="text-xs text-zinc-500 mb-5">
                  Sentences exhibiting classic LLM template syntax or unbacked
                  buzzwords.
                </p>

                {hr?.flaggedSentences?.length > 0 ? (
                  <div className="space-y-3">
                    {hr.flaggedSentences.map((item, i) => (
                      <div
                        key={i}
                        className="p-3.5 rounded-xl bg-zinc-50/80 border border-zinc-200/80 border-l-4 border-l-amber-500"
                      >
                        <p className="text-xs font-medium text-zinc-900 italic">
                          &ldquo;{item.sentence}&rdquo;
                        </p>
                        <p className="text-xs text-zinc-600 mt-1.5">
                          <span className="font-semibold text-zinc-800">
                            Signal:
                          </span>{" "}
                          {item.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center bg-zinc-50 rounded-xl border border-zinc-200/60">
                    <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-zinc-900">
                      No Obvious LLM Boilerplate Flagged
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">
                      Language reads naturally without heavy synthetic templates.
                    </p>
                  </div>
                )}

                {hr?.stylometry?.clichesFound?.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-zinc-100">
                    <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider mb-2">
                      Detected Overused Buzzwords
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {hr.stylometry.clichesFound.map((c, idx) => (
                        <span
                          key={idx}
                          className="font-[family-name:var(--font-geist-mono)] text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/80"
                        >
                          {c.phrase} ×{c.count}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* HR Screening Call Questions */}
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <h3 className="text-base font-semibold text-zinc-950 tracking-tight flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-[#021F81]" />
                      <span>HR Screening Questions</span>
                    </h3>
                    {hr?.hrScreeningQuestions?.length > 0 && (
                      <button
                        onClick={() =>
                          copyToClipboard(
                            hr.hrScreeningQuestions
                              .map((q, idx) => `${idx + 1}. ${q}`)
                              .join("\n"),
                            "hrq"
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200/70 transition cursor-pointer"
                      >
                        {copiedKey === "hrq" ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy All</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 mb-5">
                    Targeted questions for recruiters to verify real ownership
                    beyond resume polish.
                  </p>

                  {hr?.hrScreeningQuestions?.length > 0 ? (
                    <ol className="divide-y divide-zinc-100">
                      {hr.hrScreeningQuestions.map((q, i) => (
                        <li
                          key={i}
                          className="py-3 first:pt-0 last:pb-0 flex items-start gap-3 text-sm text-zinc-700 leading-relaxed"
                        >
                          <span className="font-[family-name:var(--font-geist-mono)] tabular-nums text-[11px] font-semibold text-zinc-400 pt-0.5 shrink-0">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-xs text-zinc-400">
                      No screening questions generated for this resume.
                    </p>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 mt-6">
                  <p className="text-[11px] font-medium text-zinc-500 leading-relaxed">
                    Disclaimer: AI-writing detection is probabilistic and should
                    be used alongside technical interviews and Proof-of-Work
                    verification.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: 1-CLICK AUTO-TAILOR & BUILDER SYNC */}
        {activeTab === "tailor" && (
          <div className="space-y-6">
            {isTailoring ? (
              <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-12 text-center">
                <div className="w-8 h-8 border-2 border-zinc-300 border-t-[#021F81] rounded-full animate-spin mx-auto mb-4" />
                <h3 className="text-base font-semibold text-zinc-950">
                  Rebuilding &amp; Tailoring Your Resume...
                </h3>
                <p className="text-xs text-zinc-500 mt-1.5 max-w-md mx-auto">
                  Parsing your experience, injecting missing ATS keywords
                  truthfully, and generating your cover letter &amp; recruiter
                  outreach message.
                </p>
              </div>
            ) : tailorError ? (
              <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center">
                <XCircle className="h-8 w-8 text-rose-500 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-zinc-950">
                  Auto-Tailor Failed
                </h3>
                <p className="text-xs text-rose-600 mt-1 mb-4">{tailorError}</p>
                <button
                  onClick={() => {
                    setTailorData(null);
                    handleAutoTailor();
                  }}
                  className="px-4 py-2 bg-zinc-900 text-white text-xs font-medium rounded-lg hover:bg-zinc-800 transition cursor-pointer"
                >
                  Retry Auto-Tailor
                </button>
              </div>
            ) : tailorData ? (
              <>
                {/* Score Jump + Open in Builder Banner */}
                <section className="bg-zinc-950 text-zinc-50 rounded-2xl border border-zinc-800 p-6 sm:p-8 shadow-sm">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-2">
                      <div className="inline-flex items-center gap-2 text-[11px] font-[family-name:var(--font-geist-mono)] uppercase tracking-wider text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>Tailored Resume Ready for Export</span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white flex flex-wrap items-center gap-3">
                        <span>Projected ATS Score:</span>
                        <span className="inline-flex items-center gap-2 font-[family-name:var(--font-geist-mono)] tabular-nums">
                          <span className="text-zinc-400 line-through text-lg">
                            {result.atsScore}
                          </span>
                          <ArrowRight className="h-4 w-4 text-emerald-400" />
                          <span className="text-emerald-400">
                            {tailorData.projectedAtsScore}/100
                          </span>
                        </span>
                      </h2>
                      <p className="text-zinc-400 text-sm max-w-xl leading-relaxed">
                        Your uploaded resume has been parsed, optimized for the
                        target role, and formatted for our ATS-safe PDF builder.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        onClick={() => openTailoredInBuilder("classic")}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold transition cursor-pointer"
                      >
                        <FileText className="h-4 w-4" />
                        <span>Open in Classic ATS Builder</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => openTailoredInBuilder("modern")}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700 rounded-lg text-xs font-semibold transition cursor-pointer"
                      >
                        <Layers className="h-4 w-4" />
                        <span>Open in Modern Builder</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Before / After Diffs */}
                {tailorData.changesApplied?.length > 0 && (
                  <section className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6">
                    <h3 className="text-base font-semibold text-zinc-950 tracking-tight mb-1 flex items-center gap-2">
                      <Wand2 className="h-4 w-4 text-[#021F81]" />
                      <span>Key Rewrites &amp; Keyword Injections</span>
                    </h3>
                    <p className="text-xs text-zinc-500 mb-5">
                      Side-by-side comparison of high-impact improvements
                      applied to your resume.
                    </p>

                    <div className="space-y-4">
                      {tailorData.changesApplied.map((ch, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-zinc-200/80 overflow-hidden"
                        >
                          <div className="px-4 py-2 bg-zinc-50 border-b border-zinc-200/80 flex items-center justify-between gap-2">
                            <span className="font-[family-name:var(--font-geist-mono)] text-[11px] font-semibold uppercase tracking-wider text-zinc-700">
                              {ch.section}
                            </span>
                            <span className="text-[11px] text-zinc-500">
                              {ch.reason}
                            </span>
                          </div>
                          <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-200/80">
                            <div className="p-4 bg-rose-50/30">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-600 mb-1">
                                Before
                              </p>
                              <p className="text-xs text-zinc-700 leading-relaxed">
                                {ch.before}
                              </p>
                            </div>
                            <div className="p-4 bg-emerald-50/30">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 mb-1">
                                After (ATS Optimized)
                              </p>
                              <p className="text-xs text-zinc-900 font-medium leading-relaxed">
                                {ch.after}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Outreach Pack: Cover Letter + Recruiter Cold DM */}
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-base font-semibold text-zinc-950 tracking-tight flex items-center gap-2">
                        <FileText className="h-4 w-4 text-zinc-700" />
                        <span>Tailored Cover Letter</span>
                      </h3>
                      <button
                        onClick={() =>
                          copyToClipboard(tailorData.coverLetter || "", "cover")
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200/70 transition cursor-pointer"
                      >
                        {copiedKey === "cover" ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-zinc-600 whitespace-pre-line leading-relaxed bg-zinc-50/70 p-4 rounded-xl border border-zinc-200/70">
                      {tailorData.coverLetter}
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-base font-semibold text-zinc-950 tracking-tight flex items-center gap-2">
                        <Send className="h-4 w-4 text-[#021F81]" />
                        <span>Recruiter Cold DM (LinkedIn / Email)</span>
                      </h3>
                      <button
                        onClick={() =>
                          copyToClipboard(tailorData.recruiterDm || "", "dm")
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200/70 transition cursor-pointer"
                      >
                        {copiedKey === "dm" ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-zinc-600 whitespace-pre-line leading-relaxed bg-zinc-50/70 p-4 rounded-xl border border-zinc-200/70">
                      {tailorData.recruiterDm}
                    </p>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
