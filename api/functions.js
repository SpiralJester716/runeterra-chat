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
    gatewayToken,
    apiKey = process.env.GEMINI_API_KEY,
    model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  } = {},
) {
  if (!validatePayload(body))
    return {
      status: 400,
      error: "Los datos de la conversación no son válidos o exceden el límite.",
    };
  if (!apiKey && !gatewayToken)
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
    const viaGateway = !apiKey;
    const response = viaGateway
      ? await fetcher("https://ai-gateway.vercel.sh/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + gatewayToken,
          },
          body: JSON.stringify({
            model: "google/gemini-3.1-flash-lite",
            messages: [
              { role: "system", content: prompts[body.characterId] },
              ...body.messages.map(({ role, text }) => ({
                role,
                content: text,
              })),
            ],
            max_tokens: 1024,
            temperature: 0.8,
          }),
          signal: AbortSignal.timeout(35000),
        })
      : await fetcher(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: prompts[body.characterId] }],
              },
              contents: toGeminiContents(body.messages),
              generationConfig: { temperature: 0.8, maxOutputTokens: 2048 },
            }),
            signal: AbortSignal.timeout(35000),
          },
        );
    if (!response.ok) {
      if (viaGateway && response.status === 403) {
        const details = await response.json().catch(() => ({}));
        const reason = String(details?.error?.message ?? "");
        const categories = [
          "free tier",
          "verification",
          "verify",
          "model",
          "credits",
          "billing",
          "payment",
          "denied",
          "forbidden",
          "eligib",
          "oidc",
          "token",
          "access",
          "blocked",
          "enabled",
          "allowed",
          "onboard",
          "terms",
          "restricted",
          "unauthorized",
          "region",
          "support",
          "team",
          "authentication",
        ];
        console.warn(
          "AI Gateway rejection",
          categories
            .filter((key) => reason.toLowerCase().includes(key))
            .join(", "),
          String(details?.error?.type || "")
            .replace(/[^a-z_]/g, "")
            .slice(0, 32),
        );
      }
      if (response.status === 402)
        return {
          status: 503,
          error: "No hay crédito disponible para el modelo en Vercel.",
        };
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
    const data = await response.json();
    const reply = viaGateway
      ? data?.choices?.[0]?.message?.content?.trim()
      : parseGeminiResponse(data);
    if (!reply) throw new Error("Respuesta vacía");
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
  let gatewayToken;
  if (process.env.VERCEL === "1" && !process.env.GEMINI_API_KEY) {
    try {
      const { getVercelOidcToken } = await import("@vercel/oidc");
      gatewayToken = await getVercelOidcToken();
    } catch {
      console.warn("OIDC no disponible");
    }
  }
  const { status, ...result } = await generateReply(body, { gatewayToken });
  return res.status(status).json(result);
}
