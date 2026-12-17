import { prompts } from "../server/prompts.js";
import { parseGeminiResponse, toGeminiContents } from "../src/utils.js";
export function validatePayload(body) {
  if (
    !body ||
    typeof body.characterId !== "string" ||
    !Object.hasOwn(prompts, body.characterId) ||
    !Array.isArray(body.messages) ||
    !body.messages.length ||
    body.messages.length > 99 ||
    body.messages.length % 2 === 0
  )
    return false;
  return (
    body.messages.every(
      (m, i) =>
        m &&
        m.role === (i % 2 === 0 ? "user" : "assistant") &&
        typeof m.text === "string" &&
        m.text.trim() &&
        m.text.length <= (m.role === "user" ? 2000 : 12000),
    ) && body.messages.reduce((n, m) => n + m.text.length, 0) <= 200000
  );
}
export async function generateReply(
  body,
  {
    fetcher = globalThis.fetch,
    apiKey = process.env.GEMINI_API_KEY,
    model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  } = {},
) {
  if (!validatePayload(body))
    return {
      status: 400,
      error: "Los datos de la conversación no son válidos o exceden el límite.",
    };
  if (!apiKey)
    return {
      status: 503,
      error: "El servidor aún no tiene configurada la API de Gemini.",
    };
  if (!/^[a-zA-Z0-9._-]+$/.test(model))
    return {
      status: 503,
      error: "El modelo de Gemini no está configurado correctamente.",
    };
  try {
    const response = await fetcher(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: prompts[body.characterId] }] },
          contents: toGeminiContents(body.messages),
          generationConfig: { temperature: 0.8, maxOutputTokens: 2048 },
        }),
        signal: AbortSignal.timeout(35000),
      },
    );
    if (!response.ok) {
      if (response.status === 429)
        return {
          status: 429,
          error:
            "Se alcanzó el límite de Gemini. Intentá nuevamente más tarde.",
        };
      if ([401, 403, 404].includes(response.status))
        return {
          status: 503,
          error: "Gemini no está disponible con la configuración actual.",
        };
      return {
        status: 502,
        error: "Gemini no pudo procesar la solicitud. Intentá de nuevo.",
      };
    }
    const reply = parseGeminiResponse(await response.json());
    if (reply.length > 12000)
      return {
        status: 502,
        error: "Respuesta demasiado larga. Pedí una versión breve.",
      };
    return { status: 200, reply };
  } catch {
    return {
      status: 502,
      error: "No se obtuvo una respuesta válida de Gemini. Intentá nuevamente.",
    };
  }
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método no permitido." });
  }
  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "JSON inválido." });
    }
  }
  const { status, ...result } = await generateReply(body);
  return res.status(status).json(result);
}
