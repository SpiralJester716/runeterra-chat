import { demoReply } from "./demo.js";
import { characters, getCharacter } from "./characters.js";
import { createChatStore } from "./chat.js";
import {
  normalizeRoute,
  formatTime,
  readStorage,
  writeStorage,
} from "./utils.js";
const main = document.querySelector("#main");
const themeButton = document.querySelector("#theme");
const demo =
  import.meta.env.MODE === "demo" ||
  new URLSearchParams(location.search).get("demo") === "1";
let storage;
try {
  storage = demo ? window.sessionStorage : window.localStorage;
} catch {
  storage = {
    getItem: () => null,
    setItem: () => {
      throw Error("Storage unavailable");
    },
  };
}
let selected = getCharacter(
  readStorage(storage, "runeterra.selected", "xayah"),
).id;
let route = normalizeRoute(location.pathname);
const store = createChatStore(storage, demo ? demoReply : undefined, (id) => {
  if (route === "/chat" && id === selected) renderChat();
});
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme === "light" ? "light" : "dark";
  themeButton.textContent = theme === "light" ? "☾" : "☀";
  themeButton.setAttribute("aria-pressed", String(theme === "light"));
}
applyTheme(readStorage(storage, "runeterra.theme", "dark"));
themeButton.addEventListener("click", () => {
  const theme =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  writeStorage(storage, "runeterra.theme", theme);
});
function portrait(c) {
  return `<span class="portrait ${c.id}" style="--accent:${c.color}" aria-hidden="true"><span>${c.symbol}</span></span>`;
}
function art(c) {
  return `<div class="art ${c.id}" style="--accent:${c.color}" aria-hidden="true"><div class="art-symbol">${c.symbol}</div><div class="art-lines"></div><span class="art-index">${String(characters.indexOf(c) + 1).padStart(2, "0")} / 03</span><span class="art-region">${c.region.toUpperCase()}</span></div>`;
}
function renderHome() {
  main.innerHTML = `<section class="hero"><div class="hero-copy"><p class="eyebrow"><span class="dot"></span> UNA EXPERIENCIA DE CONVERSACIÓN CON IA</p><h1>Más allá<br>del <em>Nexo.</em></h1><p class="hero-description">Las leyendas tienen algo que decir. Explorá Runeterra a través de conversaciones con tus campeones favoritos.</p><a class="primary" href="/chat" data-route>Empezar a chatear <span>↗</span></a></div><div class="hero-emblem" aria-hidden="true"><div class="ring r1"></div><div class="ring r2"></div><div class="ring r3"></div><span class="emblem-star">✦</span><span class="emblem-caption">THE NEXUS · 01</span></div></section><section class="gallery"><div class="section-heading"><div><p class="eyebrow">01 / CAMPEONES</p><h2>Elegí tu leyenda.</h2></div><p>3 personalidades · Infinitas conversaciones</p></div><div class="character-grid">${characters.map((c) => `<article class="character-card">${art(c)}<div class="card-copy"><div class="character-name"><h3>${c.name}</h3><span>${c.title}</span></div><p>${c.description}</p><button class="character-button" data-character="${c.id}">Conversar con ${c.name} <span>↗</span></button></div></article>`).join("")}</div></section>`;
}
function renderAbout() {
  main.innerHTML = `<section class="about"><p class="eyebrow">03 / ACERCA DE</p><h1>Detrás del <em>Nexo.</em></h1><p class="hero-description">Runeterra: Ecos del Nexo es una prueba de concepto educativa de ComicSansCon, inspirada en el universo de League of Legends.</p><div class="about-grid"><article><h2>El proyecto</h2><p>Una SPA responsive escrita en JavaScript, HTML y CSS. Utiliza History API para navegar sin recargas y Vercel Functions para conversar con Google Gemini sin exponer la clave de API.</p></article><article><h2>Los personajes</h2><p>Xayah, Yasuo y Jinx tienen personalidades y contextos independientes. Gemini genera respuestas de ficción que pueden contener errores; no son diálogos oficiales.</p></article><article><h2>Privacidad</h2><p>Las conversaciones completas se envían a Gemini al responder y se guardan en el navegador. Podés borrar el historial de cada campeón. No compartas datos sensibles.</p></article><article><h2>Tecnología</h2><p>Fetch API · async/await · CSS Grid y Flexbox · localStorage · Vitest · Vercel.</p></article></div><a class="primary" href="/chat" data-route>Ir al chat ↗</a></section>`;
}
function renderChat() {
  const c = getCharacter(selected),
    busy = store.busy(selected),
    history = store.history(selected),
    saved = store.saved(selected);
  const previous = document.activeElement;
  const focused = previous?.id === "message";
  const selection = focused
    ? [previous.selectionStart, previous.selectionEnd]
    : null;
  main.innerHTML = `<section class="chat-layout"><aside class="sidebar"><p class="eyebrow">02 / CONVERSACIONES</p><h2>Campeones</h2><div class="champion-list">${characters.map((x) => `<button class="champion-tab ${x.id === selected ? "active" : ""}" data-character="${x.id}" aria-pressed="${x.id === selected}">${portrait(x)}<span><strong>${x.name}</strong><small>${x.title}</small></span><span class="tab-arrow">›</span></button>`).join("")}</div><div class="sidebar-note"><span>✦</span><p>Elegí un campeón. Cada conversación conserva su propio contexto.</p></div></aside><section class="chat-panel" aria-label="Chat con ${c.name}"><header class="chat-header">${portrait(c)}<div class="chat-identity"><h2>${c.name} <span>${c.title}</span></h2><small><span class="dot"></span> Personaje IA · ${c.region}</small></div><button class="outline clear" data-clear ${busy ? "disabled" : ""} aria-label="Borrar historial de ${c.name}">Borrar <span aria-hidden="true">⌫</span></button></header><div class="chat-status"><span>${saved ? "✓ Historial guardado" : "Conversación nueva"}</span><span>${demo ? "DEMO · SIN IA" : "GOOGLE GEMINI"}</span></div><div class="messages" id="messages" role="log" aria-live="polite" aria-label="Mensajes"><div class="date-divider">INICIO DE LA CONVERSACIÓN</div></div>${(demo || history.length === 0) && !busy ? `<div class="suggestions" aria-label="Sugerencias">${c.suggestions.map((s) => `<button data-suggestion="${s}">${s}</button>`).join("")}</div>` : ""}<div id="chat-error" class="error" role="alert" hidden></div><form id="chat-form" class="composer"><label class="sr-only" for="message">Mensaje</label><textarea id="message" maxlength="2000" rows="2" placeholder="Escribile a ${c.name}…" ${busy ? "disabled" : ""}></textarea><button class="send" type="submit" aria-label="Enviar mensaje" ${busy ? "disabled" : ""}>↑</button></form><div class="composer-note"><span>Enter para enviar · Shift + Enter para otra línea</span><span>${demo ? "Respuestas de ejemplo" : "Respuestas generadas por IA"}</span></div></section></section>`;
  const messages = document.querySelector("#messages");
  function addMessage(m, i) {
    const row = document.createElement("article");
    row.className = `message ${m.role}`;
    const meta = document.createElement("div");
    meta.className = "message-meta";
    const name = document.createElement("strong");
    name.textContent = m.role === "user" ? "Vos" : c.name;
    meta.append(name);
    if (m.timestamp) {
      const time = document.createElement("time");
      time.dateTime = new Date(m.timestamp).toISOString();
      time.textContent = formatTime(m.timestamp);
      meta.append(time);
    }
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = m.text;
    const content = document.createElement("div");
    content.className = "message-content";
    content.append(meta, bubble);
    if (m.role === "assistant") {
      const copy = document.createElement("button");
      copy.className = "copy";
      copy.textContent = "Copiar";
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(m.text);
          copy.textContent = "Copiado ✓";
        } catch {
          copy.textContent = "No se pudo copiar";
        }
      });
      content.append(copy);
    }
    if (m.role === "assistant") {
      const p = document.createElement("div");
      p.innerHTML = portrait(c);
      row.append(p.firstElementChild);
    }
    row.append(content);
    messages.append(row);
  }
  addMessage({ role: "assistant", text: c.greeting });
  history.forEach(addMessage);
  if (busy) {
    const typing = document.createElement("div");
    typing.className = "typing";
    typing.setAttribute("role", "status");
    typing.innerHTML = "<span></span><span></span><span></span> Escribiendo…";
    messages.append(typing);
  }
  const error = document.querySelector("#chat-error");
  if (store.error(selected)) {
    error.textContent = store.error(selected);
    error.hidden = false;
    if (!demo) {
      const link = document.createElement("a");
      link.href = "/chat?demo=1";
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = " Abrir ejemplos sin IA ↗";
      link.style.textDecoration = "underline";
      link.style.color = "inherit";
      error.append(link);
    }
  }
  const input = document.querySelector("#message");
  input.value = store.draft(selected);
  input.addEventListener("input", () => store.setDraft(selected, input.value));
  const form = document.querySelector("#chat-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = selected;
    void store.send(id, input.value).then(() => {
      if (
        route === "/chat" &&
        selected === id &&
        document.activeElement === document.body
      )
        document.querySelector("#message")?.focus({ preventScroll: true });
    });
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
  if (focused && !busy) {
    input.focus();
    input.setSelectionRange(...selection);
  }
  requestAnimationFrame(() => {
    messages.scrollTop = messages.scrollHeight;
  });
}
function render() {
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.pathname === route) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (route === "/chat") renderChat();
  else if (route === "/about") renderAbout();
  else renderHome();
  document.title = `${route === "/chat" ? "Chat" : route === "/about" ? "Acerca de" : "Inicio"} | Runeterra`;
}
function navigate(path) {
  const next = normalizeRoute(path);
  if (location.pathname !== next) history.pushState({}, "", next);
  route = next;
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
document.addEventListener("click", (e) => {
  const link = e.target.closest("a[data-route]");
  if (
    link &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.shiftKey &&
    !e.altKey &&
    e.button === 0
  ) {
    e.preventDefault();
    navigate(link.pathname);
    return;
  }
  const pick = e.target.closest("[data-character]");
  if (pick) {
    selected = getCharacter(pick.dataset.character).id;
    writeStorage(storage, "runeterra.selected", selected);
    if (route !== "/chat") navigate("/chat");
    else renderChat();
    return;
  }
  const suggestion = e.target.closest("[data-suggestion]");
  if (suggestion) {
    store.setDraft(selected, suggestion.dataset.suggestion);
    const input = document.querySelector("#message");
    input.value = store.draft(selected);
    input.focus();
    return;
  }
  if (e.target.closest("[data-clear]") && confirm("¿Borrar esta conversación?"))
    store.clear(selected);
});
window.addEventListener("popstate", () => {
  route = normalizeRoute(location.pathname);
  render();
});
if (location.pathname !== route) history.replaceState({}, "", route);
render();
