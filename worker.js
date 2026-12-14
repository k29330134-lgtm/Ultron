const OPENAI_IMAGE_ENDPOINT = "https://api.openai.com/v1/images/generations";
const OPENAI_RESPONSES_ENDPOINT = "https://api.openai.com/v1/responses";
const ALLOWED_ORIGIN = "https://k29330134-lgtm.github.io";

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) } });
}
async function handleChat(request, env, origin) {
  if (!env.OPENAI_API_KEY) return json({ error: "The AI service is missing its server-side API key." }, 500, origin);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON request." }, 400, origin); }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return json({ error: "Please enter a message." }, 400, origin);
  if (message.length > 12000) return json({ error: "Messages must be 12,000 characters or fewer." }, 400, origin);
  const payload = {
    model: env.CHAT_MODEL || "gpt-6.2-sol",
    instructions: "You are ULTRON, a capable personal AI assistant. Speak naturally and clearly, with a calm, concise British-English manner. Be helpful, thoughtful, accurate, and honest about uncertainty. Do not claim to control the user's phone, apps, files, or devices unless a connected tool actually performed that action. Use web search when current information or research is needed. Keep answers useful and conversational.",
    tools: [{ type: "web_search" }],
    input: message,
    store: true
  };
  if (typeof body.previous_response_id === "string" && /^resp_[A-Za-z0-9_-]+$/.test(body.previous_response_id)) payload.previous_response_id = body.previous_response_id;
  try {
    const upstream = await fetch(OPENAI_RESPONSES_ENDPOINT, {
      method: "POST",
      headers: { "Authorization": `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await upstream.json();
    if (!upstream.ok) {
      const message = result?.error?.message || `AI provider returned HTTP ${upstream.status}.`;
      return json({ error: message }, upstream.status === 429 ? 429 : 502, origin);
    }
    const reply = result.output_text || (result.output || []).flatMap(item => item.content || []).filter(item => item.type === "output_text").map(item => item.text).join("\n");
    if (!reply) return json({ error: "The AI provider returned no text reply." }, 502, origin);
    return json({ reply, response_id: result.id || null }, 200, origin);
  } catch {
    return json({ error: "Could not contact the AI provider." }, 502, origin);
  }
}
async function handleImage(request, env, origin) {
  if (!env.OPENAI_API_KEY) return json({ error: "The image service is missing its server-side API key." }, 500, origin);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON request." }, 400, origin); }
  const userPrompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!userPrompt) return json({ error: "Please enter an image description." }, 400, origin);
  if (userPrompt.length > 4000) return json({ error: "Image descriptions must be 4,000 characters or fewer." }, 400, origin);
  const prompt = [
    "Create one image that follows the user's request as literally and accurately as possible.",
    "The requested subject, objects, number of people or items, setting, composition, colours, materials, and style are controlled by the user's description.",
    "Do not introduce extra subjects, objects, text, logos, decorations, scenes, or stylistic elements that the user did not request.",
    "Do not omit or contradict any specified detail. If a detail is not specified, use the simplest unobtrusive choice that does not change the requested subject.",
    "", "USER'S IMAGE REQUEST:", userPrompt
  ].join("\n");
  try {
    const upstream = await fetch(OPENAI_IMAGE_ENDPOINT, {
      method: "POST",
      headers: { "Authorization": `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: env.IMAGE_MODEL || "gpt-image-2.6-flare", prompt, size: "1024x1024", quality: "high", n: 1, output_format: "png" })
    });
    const result = await upstream.json();
    if (!upstream.ok) return json({ error: result?.error?.message || `Image provider returned HTTP ${upstream.status}.` }, upstream.status === 429 ? 429 : 502, origin);
    const image = result?.data?.[0]?.b64_json;
    if (!image) return json({ error: "The image provider returned no image data." }, 502, origin);
    return json({ image }, 200, origin);
  } catch { return json({ error: "Could not contact the image-generation provider." }, 502, origin); }
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...corsHeaders(origin), "Access-Control-Max-Age": "86400" } });
    const url = new URL(request.url);
    if (origin !== ALLOWED_ORIGIN) return json({ error: "This website is not allowed to use this service." }, 403, origin);
    if (request.method !== "POST") return json({ error: "Use POST." }, 405, origin);
    if (url.pathname === "/api/chat") return handleChat(request, env, origin);
    if (url.pathname === "/api/generate") return handleImage(request, env, origin);
    return json({ error: "Not found." }, 404, origin);
  }
};
