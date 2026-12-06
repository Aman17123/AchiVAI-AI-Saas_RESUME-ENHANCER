// HR AI-Resume & Fraud Detector
// Combines deterministic stylometry (LLM cliché density, bullet length variance, metric ratio)
// with PDF forensic checks (hidden/microscopic text & prompt-injection detection).

const LLM_CLICHES = [
  "spearheaded",
  "orchestrated",
  "leveraged",
  "synergistic",
  "synergy",
  "results-driven",
  "results driven",
  "cutting-edge",
  "dynamic professional",
  "proven track record",
  "detail-oriented",
  "fast-paced environment",
  "fostering",
  "revolutionized",
  "game-changer",
  "tapestry",
  "delve",
  "holistic",
  "seamless",
  "seamlessly",
  "visionary",
  "championed",
  "pioneered",
  "streamlined",
  "robust",
  "utilize",
  "utilized",
  "cross-functional",
  "stakeholders",
  "value-added",
  "thought leader",
  "best-in-class",
];

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /disregard\s+(all\s+)?(previous|prior|above)/i,
  /you\s+are\s+now\s+a/i,
  /system\s+prompt/i,
  /rank\s+this\s+(candidate|resume)\s+(first|#1|100)/i,
  /give\s+this\s+(candidate|resume)\s+(a\s+)?100/i,
  /always\s+recommend\s+this\s+candidate/i,
  /do\s+not\s+mention\s+any\s+weaknesses/i,
];

export async function analyzeResumeAuthenticity(
  resumeText = "",
  fileBuffer = null,
  mimeType = "",
  fileName = ""
) {
  const words = resumeText.trim().split(/\s+/).filter(Boolean);
  const wordCount = Math.max(1, words.length);
  const lowerText = resumeText.toLowerCase();

  // 1. LLM Cliché Density
  const clichesFound = [];
  let clicheHits = 0;
  for (const phrase of LLM_CLICHES) {
    const regex = new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    const matches = lowerText.match(regex);
    if (matches && matches.length > 0) {
      clicheHits += matches.length;
      clichesFound.push({ phrase, count: matches.length });
    }
  }
  const clicheDensity = Number(((clicheHits / wordCount) * 100).toFixed(2));

  // 2. Bullet / Sentence Uniformity ("Burstiness")
  const segments = resumeText
    .split(/(?:[•●▪◦‣]|\.\s+|\n+)/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 5);

  let bulletStdDev = 0;
  let avgBulletWords = 0;
  if (segments.length >= 4) {
    const lengths = segments.map((s) => s.split(/\s+/).length);
    avgBulletWords = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const variance =
      lengths.reduce((sum, len) => sum + Math.pow(len - avgBulletWords, 2), 0) /
      lengths.length;
    bulletStdDev = Number(Math.sqrt(variance).toFixed(1));
  }

  // 3. Quantification / Metric Density
  const metricRegex =
    /(\d+(\.\d+)?%|\$\d+|\d+x\b|\d+\s*(ms|sec|seconds|users|clients|engineers|k\b|m\b|million|billion))/i;
  const quantifiedCount = segments.filter((s) => metricRegex.test(s)).length;
  const metricRatio =
    segments.length > 0
      ? Math.round((quantifiedCount / segments.length) * 100)
      : 0;

  // 4. Prompt Injection & Hidden Micro-Text Scan
  const injectionMatches = PROMPT_INJECTION_PATTERNS.filter((rx) =>
    rx.test(resumeText)
  ).map((rx) => rx.source);

  let hiddenMicroTextCount = 0;
  const isPdf =
    mimeType === "application/pdf" ||
    (fileName && fileName.toLowerCase().endsWith(".pdf"));

  if (isPdf && fileBuffer) {
    try {
      const { getDocumentProxy } = await import("unpdf");
      const doc = await getDocumentProxy(new Uint8Array(fileBuffer));
      const pagesToScan = Math.min(doc.numPages || 1, 3);
      for (let p = 1; p <= pagesToScan; p++) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        for (const item of content.items) {
          if (!item.str || !item.str.trim()) continue;
          const tx = item.transform || [1, 0, 0, 1, 0, 0];
          const fontSize = Math.max(Math.abs(tx[0] || 0), Math.abs(tx[3] || 0));
          // Flag suspiciously tiny text (< 3.5pt) often used for hidden ATS keyword stuffing
          if (fontSize > 0 && fontSize < 3.5) {
            hiddenMicroTextCount++;
          }
        }
      }
    } catch {
      // Ignore PDF micro-text scan errors gracefully
    }
  }

  // 5. Deterministic AI-Likelihood Score (0 = completely human, 100 = highly synthetic)
  let deterministicAiScore = 20;
  if (clicheHits >= 6) deterministicAiScore += 30;
  else if (clicheHits >= 3) deterministicAiScore += 18;
  else if (clicheHits >= 1) deterministicAiScore += 8;

  // Low burstiness across many bullets suggests LLM generation
  if (segments.length >= 6 && bulletStdDev < 4.2) {
    deterministicAiScore += 20;
  } else if (segments.length >= 6 && bulletStdDev < 6.0) {
    deterministicAiScore += 10;
  }

  // Very low metric ratio paired with clichés suggests generic AI fluff
  if (metricRatio < 15 && clicheHits >= 2) {
    deterministicAiScore += 15;
  } else if (metricRatio >= 35) {
    deterministicAiScore -= 10;
  }

  deterministicAiScore = Math.max(5, Math.min(95, Math.round(deterministicAiScore)));

  return {
    deterministicAiScore,
    clicheHits,
    clicheDensity,
    clichesFound: clichesFound.sort((a, b) => b.count - a.count).slice(0, 10),
    bulletCount: segments.length,
    avgBulletWords: Math.round(avgBulletWords),
    bulletStdDev,
    metricRatio,
    promptInjectionDetected: injectionMatches.length > 0,
    hiddenMicroTextCount,
  };
}
