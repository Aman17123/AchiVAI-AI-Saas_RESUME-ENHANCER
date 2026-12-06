import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createServerSupabaseClient } from "../../../lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const apiKey = process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "AI service is not configured." },
        { status: 500 }
      );
    }

    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json(
          { error: "Please sign in to auto-tailor your resume." },
          { status: 401 }
        );
      }
    }

    const body = await request.json();
    const {
      resumeText = "",
      jobDescription = "",
      missingKeywords = [],
      suggestedRole = "",
    } = body;

    if (!resumeText || resumeText.trim().length < 40) {
      return NextResponse.json(
        { error: "Resume text is required to auto-tailor." },
        { status: 400 }
      );
    }

    const prompt = `You are an expert executive resume writer and ATS optimization specialist.
Parse the candidate's raw resume text and reconstruct it into a clean, ATS-optimized, tailored resume JSON matching the target role/job description.

TARGET ROLE: ${suggestedRole || "Inferred from resume"}
MISSING KEYWORDS TO NATURALLY INCORPORATE (ONLY where truthful to the candidate's background): ${
      Array.isArray(missingKeywords) && missingKeywords.length
        ? missingKeywords.join(", ")
        : "None specified"
    }
JOB DESCRIPTION:
${jobDescription || "Not provided — optimize for the candidate's inferred target role."}

CANDIDATE RAW RESUME:
${resumeText.slice(0, 14000)}

Return STRICT JSON only (no markdown, no commentary) with EXACTLY this shape:
{
  "projectedAtsScore": number (integer 0-100, realistic projected score after these rewrites),
  "tailoredResume": {
    "name": "Full Name",
    "title": "Target Role Title",
    "email": "email if found else empty string",
    "phone": "phone if found else empty string",
    "location": "City, State/Country if found else empty string",
    "websiteOrGithub": "url if found else empty string",
    "linkedin": "url if found else empty string",
    "summary": "Crisp, high-impact 3-4 sentence ATS-optimized professional summary",
    "experience": [
      {
        "id": "exp-1",
        "title": "Job Title",
        "company": "Company Name",
        "location": "Location",
        "startDate": "YYYY-MM or Mon YYYY",
        "endDate": "Present or YYYY-MM",
        "description": "Bullet 1 with action verb + metric\\nBullet 2 with action verb + impact\\nBullet 3"
      }
    ],
    "education": [
      {
        "id": "edu-1",
        "institution": "University / School",
        "degree": "Degree",
        "fieldOfStudy": "Major",
        "location": "Location",
        "startDate": "YYYY",
        "endDate": "YYYY",
        "cgpa": "GPA if present else empty string",
        "description": "Honors/relevant coursework if present else empty string"
      }
    ],
    "skills": [
      {
        "id": "skl-1",
        "skillName": "Category (e.g. Frontend, Backend, Cloud & Tools)",
        "description": "Comma-separated skills"
      }
    ],
    "projects": [
      {
        "id": "proj-1",
        "projectName": "Project Name",
        "technologies": "Comma-separated tech stack",
        "startDate": "",
        "endDate": "",
        "projectUrl": "URL if present else empty string",
        "description": "Impact-focused project description"
      }
    ],
    "languages": [
      { "id": "lang-1", "language": "English", "proficiency": "Professional" }
    ],
    "certifications": [
      { "id": "cert-1", "certificationName": "", "issuer": "", "date": "", "credentialId": "", "credentialUrl": "" }
    ],
    "customSections": []
  },
  "changesApplied": [
    {
      "section": "Summary | Experience | Skills | Projects",
      "before": "Short excerpt of original phrasing",
      "after": "Rewritten ATS-optimized phrasing",
      "reason": "Brief explanation of why this improves ATS & recruiter conversion"
    }
  ],
  "coverLetter": "A crisp, 3-paragraph tailored cover letter referencing the candidate's real projects/experience and the target role.",
  "recruiterDm": "A punchy 3-4 sentence LinkedIn/email cold outreach message to a hiring manager."
}

Rules:
- NEVER invent fake companies, degrees, dates, or employers. Keep all factual entities faithful to the raw resume.
- Preserve real contact info (email, phone, GitHub, LinkedIn) from the raw resume.
- If certifications or languages are absent from the raw resume, return empty arrays [] for them.
- Return 3 to 5 high-impact items in changesApplied.`;

    let parsed = null;
    let lastError = null;
    const groqKey =
      process.env.GROQ_API_KEY || (apiKey.startsWith("gsk_") ? apiKey : null);

    if (groqKey) {
      const groqModels = [
        "openai/gpt-oss-120b",
        "llama-3.3-70b-versatile",
        "openai/gpt-oss-20b",
        "llama-3.1-8b-instant",
      ];
      for (const model of groqModels) {
        try {
          const res = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${groqKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                model,
                response_format: { type: "json_object" },
                messages: [{ role: "user", content: prompt }],
                temperature: 0.3,
              }),
              signal: AbortSignal.timeout(30000),
            }
          );
          if (res.ok) {
            const data = await res.json();
            const content = data.choices?.[0]?.message?.content;
            if (content) {
              parsed = JSON.parse(content);
              break;
            }
          }
        } catch (err) {
          lastError = err;
          console.warn(`[tailor-resume] Groq ${model} failed:`, err.message);
        }
      }
    }

    const geminiKey = process.env.GEMINI_API_KEY?.startsWith("gsk_")
      ? null
      : process.env.GEMINI_API_KEY;

    if (!parsed && geminiKey) {
      const genAI = new GoogleGenerativeAI(geminiKey);
      const candidateModels = [
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-3.8-flash",
        "gemini-3.6-flash",
        "gemini-flash-latest",
      ];
      for (const modelName of candidateModels) {
        try {
          const model = genAI.getGenerativeModel({
            model: modelName,
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.3,
            },
          });
          const result = await model.generateContent(prompt);
          const raw = result.response.text();
          try {
            parsed = JSON.parse(raw);
          } catch {
            const match = raw.match(/\{[\s\S]*\}/);
            if (match) parsed = JSON.parse(match[0]);
          }
          if (parsed) break;
        } catch (err) {
          lastError = err;
          console.warn(`[tailor-resume] Gemini ${modelName} failed:`, err.message);
        }
      }
    }

    if (!parsed || !parsed.tailoredResume) {
      throw lastError || new Error("Unable to generate tailored resume.");
    }

    return NextResponse.json({
      projectedAtsScore: Math.max(
        0,
        Math.min(100, Math.round(parsed.projectedAtsScore || 88))
      ),
      tailoredResume: parsed.tailoredResume,
      changesApplied: Array.isArray(parsed.changesApplied)
        ? parsed.changesApplied
        : [],
      coverLetter: parsed.coverLetter || "",
      recruiterDm: parsed.recruiterDm || "",
    });
  } catch (err) {
    console.error("tailor-resume error:", err);
    return NextResponse.json(
      { error: err.message || "Auto-tailor failed. Please try again." },
      { status: 500 }
    );
  }
}
