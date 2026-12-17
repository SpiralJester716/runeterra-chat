import { defineConfig, loadEnv } from "vite";
import handler from "./api/functions.js";
async function localApi(req, res) {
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
  return handler(req, res);
}
export default defineConfig(({ mode, command }) => {
  if (command === "build") return {};
  const demo = mode === "demo";
  if (!demo)
    Object.assign(process.env, loadEnv(mode, process.cwd(), "GEMINI_"));
  const setup = (server) => {
    server.middlewares.use("/api/functions", (req, res, next) =>
      localApi(req, res).catch(next),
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
