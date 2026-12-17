import {
  cleanMessage,
  readStorage,
  writeStorage,
  validHistory,
} from "./utils.js";
const KEY = "runeterra.histories.v1";
export async function requestReply(
  characterId,
  messages,
  fetcher = globalThis.fetch,
) {
  let response;
  try {
    response = await fetcher("/api/functions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        characterId,
        messages: messages.map(({ role, text }) => ({ role, text })),
      }),
      signal: AbortSignal.timeout(45000),
    });
  } catch {
    throw new Error(
      "No se pudo conectar. Revisá tu conexión e intentá de nuevo.",
    );
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("El servidor devolvió una respuesta inválida.");
  }
  if (!response.ok)
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : "No se pudo obtener una respuesta.",
    );
  if (typeof data?.reply !== "string" || !data.reply.trim())
    throw new Error("La respuesta llegó vacía.");
  return data.reply.trim();
}
export function createChatStore(
  storage,
  request = requestReply,
  onChange = () => {},
) {
  const saved = readStorage(storage, KEY, {});
  const histories = Object.fromEntries(
    ["xayah", "yasuo", "jinx"].map((id) => [
      id,
      validHistory(saved?.[id]) ? saved[id] : [],
    ]),
  );
  const pending = new Set(),
    errors = {},
    drafts = {};
  let persisted = true;
  const persist = () => {
    const complete = Object.fromEntries(
      Object.entries(histories).map(([id, h]) => [
        id,
        h.length % 2 ? h.slice(0, -1) : h,
      ]),
    );
    persisted = writeStorage(storage, KEY, complete);
  };
  return {
    history: (id) => histories[id] || [],
    busy: (id) => pending.has(id),
    error: (id) => errors[id] || "",
    draft: (id) => drafts[id] || "",
    setDraft: (id, text) => {
      drafts[id] = text;
    },
    saved: (id) => persisted && (histories[id]?.length || 0) >= 2,
    async send(id, input) {
      const text = cleanMessage(input);
      if (!text || text.length > 2000 || pending.has(id) || !histories[id])
        return false;
      if (histories[id].length >= 100) {
        errors[id] =
          "Llegaste al límite de esta conversación. Borrá el historial para continuar.";
        onChange(id);
        return false;
      }
      if (
        histories[id].reduce((total, m) => total + m.text.length, text.length) >
        200000
      ) {
        errors[id] =
          "El historial es demasiado largo. Borrá la conversación para continuar.";
        onChange(id);
        return false;
      }
      errors[id] = "";
      drafts[id] = "";
      pending.add(id);
      histories[id].push({ role: "user", text, timestamp: Date.now() });
      onChange(id);
      try {
        const reply = await request(id, histories[id]);
        histories[id].push({
          role: "assistant",
          text: reply,
          timestamp: Date.now(),
        });
        persist();
        return true;
      } catch (e) {
        histories[id].pop();
        drafts[id] = text;
        errors[id] = e.message || "Ocurrió un error.";
        return false;
      } finally {
        pending.delete(id);
        onChange(id);
      }
    },
    clear(id) {
      if (pending.has(id) || !histories[id]) return false;
      histories[id] = [];
      errors[id] = "";
      drafts[id] = "";
      persist();
      onChange(id);
      return true;
    },
  };
}
