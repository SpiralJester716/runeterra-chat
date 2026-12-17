export function normalizeRoute(path) {
  const clean = path.replace(/\/+$/, "") || "/";
  return ["/home", "/chat", "/about"].includes(clean) ? clean : "/home";
}
export function cleanMessage(text) {
  return typeof text === "string" ? text.trim() : "";
}
export function parseGeminiResponse(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts)
    ? parts
        .filter((p) => !p.thought && typeof p.text === "string")
        .map((p) => p.text)
        .join("")
        .trim()
    : "";
  if (!text) throw new Error("Gemini no devolvió una respuesta de texto.");
  return text;
}
export function toGeminiContents(messages) {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.text }],
  }));
}
export function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
export function readStorage(storage, key, fallback) {
  try {
    return JSON.parse(storage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function writeStorage(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function validHistory(value) {
  return (
    Array.isArray(value) &&
    value.length <= 100 &&
    value.length % 2 === 0 &&
    value.every(
      (m, i) =>
        m &&
        m.role === (i % 2 === 0 ? "user" : "assistant") &&
        typeof m.text === "string" &&
        m.text.trim() &&
        m.text.length <= (i % 2 ? 12000 : 2000) &&
        Number.isFinite(m.timestamp) &&
        Number.isFinite(new Date(m.timestamp).getTime()),
    )
  );
}
