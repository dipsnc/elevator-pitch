import Groq from "groq-sdk";

export default async function handler(req, res) {
  // Set CORS headers
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,OPTIONS,PATCH,DELETE,POST,PUT"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  // Handle OPTIONS request
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  // Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  // Parse and validate input
  const { 
    prompt, 
    system, 
    temperature = 0.7, 
    max_tokens = 500,
    model = "llama-3.3-70b-versatile"
  } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Missing required field: prompt" });
  }

  // Check for API key
  const GROQ_API_KEY = process.env.GROQ_API_KEY;
  if (!GROQ_API_KEY) {
    return res.status(500).json({ error: "GROQ_API_KEY not configured on server" });
  }

  const groq = new Groq({ apiKey: GROQ_API_KEY });

  try {
    const messages = [];
    if (system) {
      messages.push({ role: "system", content: system });
    }
    messages.push({ role: "user", content: prompt });

    const completion = await groq.chat.completions.create({
      messages,
      model,
      temperature,
      max_tokens,
    });

    const output = completion.choices[0]?.message?.content || "";
    return res.status(200).json({ output });

  } catch (error) {
    console.error("Groq API Error:", error);
    
    // Handle specific Groq errors if possible, otherwise return generic error
    const message = error.message || "An error occurred while generating text";
    return res.status(error.status || 500).json({ error: message });
  }
}
