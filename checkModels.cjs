// checkModels.js
require("dotenv").config();
const fetch = (...args) => import("node-fetch").then(({ default: fetch }) => fetch(...args));

const API_KEY = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.error("❌ No API key found in .env file!");
  process.exit(1);
}

(async () => {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1/models?key=${API_KEY}`);
    const data = await res.json();

    if (!data.models) {
      console.log("No models returned. Check if your key is valid or billing is enabled.");
      console.log(data);
      return;
    }

    console.log("✅ Available Models for this API key:\n");
    data.models.forEach((model) => {
      console.log("Model Name:", model.name);
      console.log("Supported Methods:", model.supportedMethods);
      console.log("Display Name:", model.displayName);
      console.log("-------------------------------");
    });
  } catch (err) {
    console.error("❌ Error listing models:", err);
  }
})();
