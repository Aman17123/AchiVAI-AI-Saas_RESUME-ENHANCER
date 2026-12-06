"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Wand2,
  UserCheck,
  ScanSearch,
  GitBranch,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

const suites = [
  {
    icon: Wand2,
    tag: "Candidate Suite",
    title: "1-Click Auto-Tailor & PDF Sync",
    desc: "Reconstructs your uploaded resume into our structured builder, injects missing JD keywords truthfully, and generates a tailored cover letter & recruiter DM.",
    highlights: [
      "Projected ATS score boost",
      "Side-by-side before/after diffs",
      "Opens directly in Classic & Modern builders",
    ],
    cta: "Auto-Tailor Resume",
    href: "/upload",
    accent: "bg-[#021F81] text-white",
  },
  {
    icon: UserCheck,
    tag: "HR & Recruiter Suite",
    title: "HR AI-Resume & Fraud Detector",
    desc: "Built for hiring teams to spot ChatGPT-written boilerplate, robotic bullet uniformity, hidden micro-text, and PDF prompt-injection attempts.",
    highlights: [
      "AI-likelihood & stylometry score",
      "Hidden <3.5pt PDF & injection scan",
      "Targeted screening-call questions",
    ],
    cta: "Run HR Authenticity Check",
    href: "/upload",
    accent: "bg-zinc-900 text-white",
  },
  {
    icon: ScanSearch,
    tag: "Parser Simulator",
    title: "ATS Parser X-Ray (MRI)",
    desc: "Compares raw PDF byte-stream order against 2D spatial reading order to catch multi-column scrambling before Taleo or Workday discards your file.",
    highlights: [
      "Linear vs. 2D stream visualizer",
      "Contact & glyph integrity audit",
      "Deterministic Machine Readability Index",
    ],
    cta: "Inspect PDF Stream",
    href: "/upload",
    accent: "bg-zinc-900 text-white",
  },
  {
    icon: GitBranch,
    tag: "Code Verification",
    title: "GitHub Proof-of-Work Engine",
    desc: "Cross-references claimed technical skills on a resume against real public GitHub repositories, dependency manifests, and commit activity.",
    highlights: [
      "Supports repo or profile URLs",
      "Manifest & language grounding",
      "Flags unverified skill claims",
    ],
    cta: "Verify GitHub Repo",
    href: "/upload",
    accent: "bg-zinc-900 text-white",
  },
];

export default function AdvancedSuiteSection() {
  return (
    <section className="w-full py-24 px-6 bg-[#FAFAFB] border-b border-zinc-200/80 font-[family-name:var(--font-geist-sans)]">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-[family-name:var(--font-geist-mono)] uppercase tracking-wider text-[#021F81] mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Now Available · Candidate &amp; HR Suite</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-semibold text-zinc-950 tracking-[-0.02em] leading-tight">
              Beyond Basic Keyword Checks
            </h2>
            <p className="text-zinc-600 mt-3 text-sm sm:text-base leading-relaxed">
              Whether you&apos;re a candidate tailoring your resume in one click
              or an HR recruiter verifying authenticity, run every forensic
              check from a single upload.
            </p>
          </div>

          <Link
            href="/upload"
            className="inline-flex items-center justify-center gap-2 bg-[#021F81] hover:bg-[#0329a6] text-white px-5 py-2.5 rounded-xl text-xs font-semibold shadow-sm transition-colors shrink-0 w-fit"
          >
            <span>Try All Features Now</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {suites.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6 sm:p-7 flex flex-col justify-between hover:border-zinc-300 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <span
                    className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${item.accent}`}
                  >
                    <item.icon className="h-5 w-5" />
                  </span>
                  <span className="font-[family-name:var(--font-geist-mono)] text-[11px] font-medium text-zinc-600 bg-zinc-100 border border-zinc-200/80 px-2.5 py-0.5 rounded-full">
                    {item.tag}
                  </span>
                </div>

                <h3 className="text-lg font-semibold text-zinc-950 tracking-tight mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed mb-5">
                  {item.desc}
                </p>

                <ul className="space-y-2 mb-6">
                  {item.highlights.map((h) => (
                    <li
                      key={h}
                      className="flex items-center gap-2 text-xs text-zinc-700 font-medium"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#021F81] shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-zinc-100 flex items-center justify-between">
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#021F81] hover:text-[#0329a6] transition-colors"
                >
                  <span>{item.cta}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <span className="font-[family-name:var(--font-geist-mono)] text-[11px] text-zinc-400">
                  Live on /upload
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
