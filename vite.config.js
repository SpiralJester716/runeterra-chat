import { defineConfig, loadEnv } from "vite";
import handler, { validatePayload } from "./api/functions.js";
import { characters } from "./src/characters.js";

const samples = {
  xayah: [
    "Poder volver a casa sin encontrar otro templo levantado sobre nuestra magia. ¿Te parece tanto pedir?",
    "Rakan distrae a todo el mundo mientras yo busco la salida. Y sí, a veces hasta me hace reír.",
    "Algunos escuchan. La mayoría entiende mejor el filo de una pluma.",
  ],
  yasuo: [
    "Que puedo dejar atrás un camino sin olvidar a quienes lo recorrieron conmigo.",
    "Primero escucho. Cuando la hoja se mueve, la ráfaga ya decidió su rumbo.",
    "Yone era mi hermano mayor. Todavía oigo sus pasos cuando entreno solo.",
  ],
  jinx: [
    "¡Ruidoso! Si escuchás tres golpes y un silbido, corré. Si escuchás cuatro, ya llegaste tarde.",
    "Pintar una pared entera antes de que los vigilantes se den vuelta. ¡El rosa les queda genial!",
    "Demasiadas ventanas limpias. ¡Un desperdicio de pintura!",
  ],
};
async function localApi(req, res, demo) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(data));
  };
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024)
      return res.status(413).json({ error: "Solicitud demasiado grande." });
    chunks.push(chunk);
  }
  req.body = Buffer.concat(chunks).toString();
  if (demo && req.method === "POST") {
    let body;
    try {
      body = JSON.parse(req.body);
    } catch {}
    if (!validatePayload(body))
      return res.status(400).json({ error: "Datos inválidos." });
    const c = characters.find((x) => x.id === body.characterId);
    const index = c.suggestions.indexOf(body.messages.at(-1).text);
    await new Promise((resolve) => setTimeout(resolve, 450));
    return res.json({
      reply:
        samples[c.id][index] ??
        "Demo local de " +
          c.name +
          ". Probá una pregunta sugerida al iniciar la conversación. Para respuestas libres configurá Gemini y ejecutá npm run dev.",
    });
  }
  return handler(req, res);
}
export default defineConfig(({ mode, command }) => {
  if (command === "build") return {};
  const demo = mode === "demo";
  if (!demo)
    Object.assign(process.env, loadEnv(mode, process.cwd(), "GEMINI_"));
  const setup = (server) => {
    server.middlewares.use("/api/functions", (req, res, next) =>
      localApi(req, res, demo).catch(next),
    );
  };
  return {
    plugins: [
      {
        name: "local-chat",
        configureServer: setup,
        configurePreviewServer: setup,
      },
    ],
  };
});
