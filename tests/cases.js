import assert from "node:assert/strict";
import {
  normalizeRoute,
  cleanMessage,
  parseGeminiResponse,
  toGeminiContents,
} from "../src/utils.js";
import { createChatStore, requestReply } from "../src/chat.js";
import { validatePayload, generateReply } from "../api/functions.js";
const message = { role: "user", text: "Hola" };
const memory = () => {
  const values = new Map();
  return {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
  };
};
export const cases = [
  [
    "Envía el contexto a Gemini mediante Vercel con OIDC",
    async () => {
      const result = await generateReply(
        { characterId: "jinx", messages: [message] },
        {
          apiKey: "",
          gatewayToken: "test-only",
          fetcher: async (url, options) => {
            assert.equal(
              url,
              "https://ai-gateway.vercel.sh/v1/chat/completions",
            );
            assert.equal(options.headers.Authorization, "Bearer test-only");
            const data = JSON.parse(options.body);
            assert.equal(data.messages[0].role, "system");
            assert.match(data.messages[0].content, /Jinx/);
            assert.equal(data.messages[1].content, "Hola");
            return {
              ok: true,
              json: async () => ({
                choices: [{ message: { content: "Listo" } }],
              }),
            };
          },
        },
      );
      assert.deepEqual(result, { status: 200, reply: "Listo" });
    },
  ],
  [
    "Maneja el agotamiento del crédito sin exponer detalles",
    async () => {
      const result = await generateReply(
        { characterId: "jinx", messages: [message] },
        {
          apiKey: "",
          gatewayToken: "test",
          fetcher: async () => ({ ok: false, status: 402 }),
        },
      );
      assert.equal(result.status, 503);
    },
  ],
  [
    "Descarta turnos incompletos y fechas inválidas",
    () => {
      const storage = memory();
      for (const history of [
        [{ ...message, timestamp: 1 }],
        [
          { ...message, timestamp: 1e20 },
          { role: "assistant", text: "OK", timestamp: 1 },
        ],
      ]) {
        storage.setItem(
          "runeterra.histories.v1",
          JSON.stringify({ jinx: history }),
        );
        assert.deepEqual(createChatStore(storage).history("jinx"), []);
      }
    },
  ],
  [
    "Rechaza identificadores que no son texto",
    () =>
      assert.equal(
        validatePayload({ characterId: ["jinx"], messages: [message] }),
        false,
      ),
  ],
  [
    "Conserva los turnos completos durante envíos en paralelo",
    async () => {
      const storage = memory();
      let done;
      const store = createChatStore(storage, (id) =>
        id === "jinx" ? new Promise((r) => (done = r)) : "Bien",
      );
      const pending = store.send("jinx", "Ey");
      await store.send("yasuo", "Hey");
      assert.deepEqual(createChatStore(storage).history("jinx"), []);
      done("Hola");
      await pending;
      assert.equal(createChatStore(storage).history("jinx").length, 2);
    },
  ],
  [
    "Maneja respuestas no JSON",
    async () =>
      assert.rejects(
        requestReply("jinx", [message], async () => ({
          ok: true,
          json: async () => {
            throw Error();
          },
        })),
        /inválida/,
      ),
  ],
  [
    "Normaliza rutas y evita rutas inexistentes",
    () => {
      assert.equal(normalizeRoute("/chat/"), "/chat");
      assert.equal(normalizeRoute("/foo"), "/home");
      assert.equal(normalizeRoute("/about"), "/about");
    },
  ],
  [
    "Limpia entradas vacías y espacios",
    () => {
      assert.equal(cleanMessage("   Hola  "), "Hola");
      assert.equal(cleanMessage("  "), "");
      assert.equal(cleanMessage(null), "");
    },
  ],
  [
    "Parsea las partes visibles de Gemini",
    () => {
      assert.equal(
        parseGeminiResponse({
          candidates: [
            {
              content: {
                parts: [
                  { text: "oculto", thought: true },
                  { text: "Hola " },
                  { text: "viajero" },
                ],
              },
            },
          ],
        }),
        "Hola viajero",
      );
    },
  ],
  [
    "Rechaza una respuesta vacía o bloqueada",
    () => assert.throws(() => parseGeminiResponse({ candidates: [] })),
  ],
  [
    "Transforma el historial a roles Gemini",
    () =>
      assert.deepEqual(
        toGeminiContents([message, { role: "assistant", text: "Buenas" }]),
        [
          { role: "user", parts: [{ text: "Hola" }] },
          { role: "model", parts: [{ text: "Buenas" }] },
        ],
      ),
  ],
  [
    "Fetch simulado envía personaje e historial",
    async () => {
      const result = await requestReply(
        "xayah",
        [message],
        async (url, opts) => {
          assert.equal(url, "/api/functions");
          assert.equal(opts.method, "POST");
          assert.deepEqual(JSON.parse(opts.body), {
            characterId: "xayah",
            messages: [message],
          });
          return { ok: true, json: async () => ({ reply: "Respuesta" }) };
        },
      );
      assert.equal(result, "Respuesta");
    },
  ],
  [
    "Fetch simulado maneja errores HTTP y de red",
    async () => {
      await assert.rejects(
        requestReply("xayah", [message], async () => ({
          ok: false,
          json: async () => ({ error: "Cuota" }),
        })),
        /Cuota/,
      );
      await assert.rejects(
        requestReply("xayah", [message], async () => {
          throw Error("offline");
        }),
        /conectar/,
      );
    },
  ],
  [
    "Persiste, recupera y borra historiales independientes",
    async () => {
      const storage = memory();
      const store = createChatStore(storage, async () => "Respuesta");
      await store.send("xayah", "Hola");
      await store.send("yasuo", "Hola");
      const loaded = createChatStore(storage);
      assert.equal(loaded.history("xayah").length, 2);
      assert.equal(loaded.history("jinx").length, 0);
      loaded.clear("xayah");
      assert.equal(createChatStore(storage).history("xayah").length, 0);
      assert.equal(createChatStore(storage).history("yasuo").length, 2);
    },
  ],
  [
    "Recupera borrador si falla la solicitud",
    async () => {
      const store = createChatStore(memory(), async () => {
        throw Error("Sin red");
      });
      assert.equal(await store.send("xayah", "Hola"), false);
      assert.equal(store.draft("xayah"), "Hola");
      assert.equal(store.history("xayah").length, 0);
      assert.equal(store.error("xayah"), "Sin red");
    },
  ],
  [
    "Bloquea envíos simultáneos por personaje",
    async () => {
      let resolve;
      const store = createChatStore(
        memory(),
        () =>
          new Promise((r) => {
            resolve = r;
          }),
      );
      const first = store.send("xayah", "Hola");
      assert.equal(store.busy("xayah"), true);
      assert.equal(await store.send("xayah", "Otro"), false);
      resolve("Respuesta");
      await first;
      assert.equal(store.busy("xayah"), false);
    },
  ],
  [
    "Valida personajes, roles y tamaños en servidor",
    () => {
      assert.equal(
        validatePayload({ characterId: "xayah", messages: [message] }),
        true,
      );
      assert.equal(
        validatePayload({ characterId: "__proto__", messages: [message] }),
        false,
      );
      assert.equal(
        validatePayload({
          characterId: "jinx",
          messages: [{ role: "system", text: "hola" }],
        }),
        false,
      );
      assert.equal(
        validatePayload({
          characterId: "jinx",
          messages: [{ role: "user", text: "a".repeat(2001) }],
        }),
        false,
      );
    },
  ],
  [
    "Proxy simulado usa clave y prompt exclusivamente del servidor",
    async () => {
      const result = await generateReply(
        { characterId: "yasuo", messages: [message] },
        {
          apiKey: "test-key",
          model: "test-model",
          fetcher: async (url, options) => {
            assert.ok(url.includes("test-model:generateContent"));
            assert.ok(!url.includes("test-key"));
            assert.equal(options.headers["x-goog-api-key"], "test-key");
            const payload = JSON.parse(options.body);
            assert.match(payload.systemInstruction.parts[0].text, /Yasuo/);
            assert.equal(payload.contents[0].role, "user");
            return {
              ok: true,
              json: async () => ({
                candidates: [{ content: { parts: [{ text: "Viajero" }] } }],
              }),
            };
          },
        },
      );
      assert.deepEqual(result, { status: 200, reply: "Viajero" });
    },
  ],
  [
    "Proxy maneja cuota y configuración ausente",
    async () => {
      const body = { characterId: "jinx", messages: [message] };
      assert.equal(
        (
          await generateReply(body, {
            apiKey: "",
            fetcher: () => {
              throw Error("No debe llamar");
            },
          })
        ).status,
        503,
      );
      assert.equal(
        (
          await generateReply(body, {
            apiKey: "test",
            fetcher: async () => ({ ok: false, status: 429 }),
          })
        ).status,
        429,
      );
    },
  ],
];
