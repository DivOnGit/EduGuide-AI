import React, { useState } from "react";
import {
  GraduationCap, Brain, Rocket, ChevronRight, ArrowLeft,
  Clock, Shield, BarChart3, TrendingUp, Loader, AlertCircle
} from "lucide-react";

const CareerPathAI = () => {
  const [step, setStep] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [profile, setProfile] = useState({
    year: "",
    branch: "",
    interests: "",
    timeCommitment: ""
  });
  const [roadmap, setRoadmap] = useState(null);

  const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

  const branches = [
    "Computer Science Engineering",
    "Information Technology",
    "Electronics & Communication",
    "Mechanical Engineering",
    "Electrical Engineering",
    "Civil Engineering"
  ];

  // --- Helper: Safely parse JSON ---
  const tryParseJSON = (text) => {
    try {
      return JSON.parse(text);
    } catch {
      const cleaned = text
        .replace(/```json|```/gi, "")
        .replace(/[“”]/g, '"')
        .replace(/[\u0000-\u001F]+/g, "")
        .replace(/\n/g, " ")
        .replace(/\t/g, " ")
        .replace(/,\s*([}\]])/g, "$1")
        .trim();
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          return JSON.parse(match[0]);
        } catch {
          return null;
        }
      }
      return null;
    }
  };

  // --- Core function ---
  const generateRoadmap = async () => {
    setIsGenerating(true);
    setError(null);
    setStep(2);

    if (!GEMINI_API_KEY) {
      setError("Missing API key in .env file (VITE_GEMINI_API_KEY)");
      setStep(1);
      setIsGenerating(false);
      return;
    }

    try {
      // ✨ Structured prompt enforcing valid JSON
      const prompt = `
You are a structured data generator. Your task is to output ONLY valid JSON that follows this schema strictly.

DO NOT include markdown, natural text, or explanations. Output must begin with '{' and end with '}'.

SCHEMA:
{
  "title": "string",
  "duration": "string",
  "difficulty": "string",
  "totalProjects": "number",
  "marketDemand": "string",
  "estimatedOutcome": "string",
  "phases": [
    {
      "phase": "string",
      "duration": "string",
      "skills": ["string"],
      "projects": ["string"],
      "resources": ["string"]
    }
  ]
}

Now generate a detailed career roadmap JSON for this BTech student profile:
${JSON.stringify(profile, null, 2)}

Return ONLY the JSON. No intro, no markdown, no commentary.
`;

      // --- Request Gemini ---
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              topK: 40,
              topP: 0.9,
              maxOutputTokens: 2048
            }
          })
        }
      );

      const data = await res.json();
      console.log("🔍 Raw Gemini Output:", data);

      // --- Extract text safely ---
      let responseText = "";
      const parts = data.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.text) responseText += part.text;
        else if (typeof part === "string") responseText += part;
        else if (part.inline_data?.data)
          responseText += atob(part.inline_data.data);
      }

      if (!responseText.trim()) {
        throw new Error("Gemini API did not return readable text");
      }

      // --- Try to parse JSON ---
      let roadmapData = tryParseJSON(responseText);

      // --- If still invalid, ask Gemini to fix it ---
      if (!roadmapData) {
        console.warn("⚠️ Invalid JSON detected. Asking Gemini to repair...");
        const repairPrompt = `
The following text is almost JSON but invalid.
Fix it and return ONLY valid JSON (no markdown, no explanations):

${responseText}
`;

        const fixRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: repairPrompt }] }]
            })
          }
        );

        const fixData = await fixRes.json();
        const fixedText =
          fixData.candidates?.[0]?.content?.parts?.[0]?.text || "";
        roadmapData = tryParseJSON(fixedText);
      }

      if (!roadmapData || !roadmapData.title || !roadmapData.phases) {
        throw new Error("Gemini returned invalid JSON.");
      }

      setRoadmap({
        ...roadmapData,
        personalizedFor: `${profile.year} Year ${profile.branch}`
      });
      setStep(3);
    } catch (err) {
      console.error("❌ Generation failed:", err);
      setError(err.message || "Failed to generate roadmap.");
      setStep(1);
    } finally {
      setIsGenerating(false);
    }
  };

  // --- UI Screens ---
  if (step === 0)
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center px-4">
        <div className="text-center text-white">
          <Brain className="w-20 h-20 mx-auto mb-6 text-blue-400 animate-pulse" />
          <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-4">
            EduGuide AI
          </h1>
          <p className="text-lg md:text-xl opacity-80 mb-10">
            Your Personal BTech Career Navigator 🚀
          </p>
          <button
            onClick={() => setStep(1)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-10 py-4 rounded-2xl font-semibold text-lg flex items-center gap-3 mx-auto transition-all duration-300 shadow-lg hover:shadow-indigo-500/50 hover:scale-105"
          >
            Start Your Journey <Rocket className="w-5 h-5" />
          </button>
        </div>
      </div>
    );

  if (step === 1)
    return (
      <div className="min-h-screen bg-slate-900 text-white py-10 px-4 md:px-6">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-8 flex items-center gap-3">
            <GraduationCap className="w-8 h-8 text-blue-400" />
            Tell Us About Yourself
          </h2>

          {error && (
            <div className="mb-6 p-4 bg-red-900/30 border border-red-500 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold">Error</p>
                <p className="text-sm text-red-300">{error}</p>
              </div>
            </div>
          )}

          <div className="space-y-6">
            <Dropdown
              label="Academic Year"
              value={profile.year}
              options={["1st", "2nd", "3rd", "4th"]}
              onChange={(v) => setProfile({ ...profile, year: v })}
            />
            <Dropdown
              label="Branch"
              value={profile.branch}
              options={branches}
              onChange={(v) => setProfile({ ...profile, branch: v })}
            />
            <Textarea
              label="Interests & Career Goals"
              value={profile.interests}
              onChange={(e) => setProfile({ ...profile, interests: e.target.value })}
              placeholder="e.g., Web Development, AI, Data Science..."
            />
            <Dropdown
              label="Weekly Time Commitment"
              value={profile.timeCommitment}
              options={[
                "5–10 hours/week",
                "10–15 hours/week",
                "15–20 hours/week",
                "20+ hours/week"
              ]}
              onChange={(v) => setProfile({ ...profile, timeCommitment: v })}
            />
          </div>

          <div className="flex justify-between mt-8">
            <button
              onClick={() => setStep(0)}
              className="px-6 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-medium flex items-center gap-2 transition-all hover:scale-105"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={generateRoadmap}
              disabled={!profile.year || !profile.branch || !profile.interests || !profile.timeCommitment}
              className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:cursor-not-allowed rounded-xl font-semibold flex items-center gap-2 transition-all hover:scale-105 disabled:hover:scale-100"
            >
              Generate Roadmap <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );

  if (step === 2)
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white px-4">
        <div className="text-center">
          <Loader className="w-16 h-16 animate-spin mx-auto text-blue-400 mb-6" />
          <h3 className="text-2xl font-semibold mb-2">Crafting Your Roadmap...</h3>
          <p className="text-gray-400">Analyzing your profile and career goals</p>
        </div>
      </div>
    );

  if (step === 3 && roadmap)
    return (
      <div className="min-h-screen bg-slate-900 text-white py-10 px-4 md:px-6">
        <div className="max-w-5xl mx-auto">
          <button
            onClick={() => setStep(1)}
            className="mb-6 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg flex items-center gap-2 transition-all hover:scale-105"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Profile
          </button>

          <h2 className="text-4xl font-bold mb-3">{roadmap.title}</h2>
          <p className="text-gray-400 text-lg">{roadmap.estimatedOutcome}</p>
          <p className="text-sm text-indigo-400 mt-2">
            ✨ Personalized for: {roadmap.personalizedFor}
          </p>

          {roadmap.phases && (
            <>
              <h3 className="text-2xl font-bold mt-8 mb-4">📚 Learning Phases</h3>
              <div className="space-y-6">
                {roadmap.phases.map((p, i) => (
                  <div key={i} className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                    <h4 className="text-xl font-semibold text-indigo-300 mb-2">
                      Phase {i + 1}: {p.phase}
                    </h4>
                    <p className="text-sm text-gray-400 mb-3">⏱️ Duration: {p.duration}</p>
                    {p.skills && <p className="text-sm text-gray-300 mb-2">💡 Skills: {p.skills.join(", ")}</p>}
                    {p.projects && <p className="text-sm text-gray-300 mb-2">🚀 Projects: {p.projects.join(", ")}</p>}
                    {p.resources && <p className="text-sm text-gray-300">📖 Resources: {p.resources.join(", ")}</p>}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );

  return null;
};

// Helper Components
const Dropdown = ({ label, value, options, onChange }) => (
  <div>
    <label className="block mb-2 font-medium">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
    >
      <option value="">Select {label}</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  </div>
);

const Textarea = ({ label, value, onChange, placeholder }) => (
  <div>
    <label className="block mb-2 font-medium">{label}</label>
    <textarea
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none h-24 resize-none transition-all"
    />
  </div>
);

export default CareerPathAI;
