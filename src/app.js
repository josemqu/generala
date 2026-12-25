import "@fontsource-variable/fredoka";
import confetti from "canvas-confetti";

const STORAGE_KEY = "generala.club.v1";
const THEME_KEY = "generala.theme.v1";
let theme = loadTheme();
let activeReveal = null;

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch { /* The system preference remains available without storage. */ }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme() {
  const root = document.documentElement;
  // Sin transiciones durante el cambio, para que todos los elementos tomen el tema a la vez.
  root.classList.add("theme-switching");
  root.dataset.theme = theme;
  document.querySelector('meta[name="color-scheme"]').content = theme;
  void root.offsetHeight;
  root.classList.remove("theme-switching");
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#211438" : "#5934a6";
}
applyTheme();

function switchTheme() {
  applyTheme();
  const toggle = document.querySelector("[data-toggle-theme]");
  toggle.innerHTML = `${icon(theme === "light" ? "moon" : "sun")}<span>${theme === "light" ? "Oscuro" : "Claro"}</span>`;
  toggle.setAttribute("aria-label", `Activar modo ${theme === "light" ? "oscuro" : "claro"}`);
}

// Lo que se mueve sin parar va en su propia capa, por encima de la página: se recorta a la parte visible para no tapar las barras.
function clipLiveLayers() {
  const bleed = 28; // Igual que --bleed en .dice-canvas.
  const navTop = document.querySelector(".bottom-nav").getBoundingClientRect().top;
  for (const [selector, property] of [[".dice-scene", "--dice-clip"], [".play-arrow", "--arrow-clip"]]) {
    const element = document.querySelector(selector);
    if (!element) continue;
    const box = element.getBoundingClientRect();
    const area = element.closest(".page").getBoundingClientRect();
    const sides = [area.top - box.top, box.right - area.right, box.bottom - (navTop || area.bottom), area.left - box.left];
    document.documentElement.style.setProperty(property, `inset(${sides.map((side) => `${Math.max(-bleed, side)}px`).join(" ")})`);
  }
}

// El tema nuevo aparece en un círculo que crece desde el cursor.
function revealTheme(event, button) {
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { switchTheme(); return; }
  let { clientX: x, clientY: y } = event;
  // Con el teclado no hay cursor (detail es 0): el círculo sale del centro del botón.
  if (event.detail === 0) {
    const box = button.getBoundingClientRect();
    x = box.left + box.width / 2;
    y = box.top + box.height / 2;
  }
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const root = document.documentElement;
  clipLiveLayers();
  root.classList.add("theme-reveal");
  const transition = document.startViewTransition(switchTheme);
  activeReveal = transition;
  transition.ready.then(() => root.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
    { duration: 500, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
  )).catch(() => { /* Otro cambio de tema interrumpió la animación. */ });
  transition.finished.finally(() => { if (activeReveal === transition) root.classList.remove("theme-reveal"); });
}

// El mismo dado de public/icon.svg, sin el fondo violeta: si cambia uno, cambiar el otro.
function brandMark() {
  return `<svg class="brand-mark" viewBox="126 118 260 288" aria-hidden="true"><rect x="126" y="146" width="260" height="260" rx="62" fill="#c0831f"/><rect x="126" y="118" width="260" height="260" rx="62" fill="#ffcf54"/><g fill="#3d2606"><circle cx="190" cy="182" r="24"/><circle cx="322" cy="182" r="24"/><circle cx="256" cy="248" r="24"/><circle cx="190" cy="314" r="24"/><circle cx="322" cy="314" r="24"/></g></svg>`;
}

// Figuras llenas sobre la misma grilla de 24, para que todas las jugadas pesen igual en tamaños chicos.
function playSymbol(id) {
  const shapes = {
    escalera: '<path d="M3.5 20v-5.5h5.7V9.2h5.6V4h5.7v16z"/>',
    full: '<path d="M12 2.8 20.2 12 12 21.2 3.8 12z"/>',
    poker: '<circle cx="12" cy="7" r="4.2"/><circle cx="6.6" cy="13.8" r="4.2"/><circle cx="17.4" cy="13.8" r="4.2"/><path d="M12 9.5v5l2.6 6.5H9.4L12 14.5z"/>',
    generala: '<path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/>',
    doble: '<path d="M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round">${shapes[id]}</svg>`;
}

function icon(name) {
  const paths = {
    die: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="16" cy="16" r="1"/>',
    history: '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
    players: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M17 5a3 3 0 0 1 0 6M19 21v-3a6 6 0 0 0-2-4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1"/>',
    moon: '<path d="M20.8 13.2A9 9 0 0 1 10.8 3.2a9 9 0 1 0 10 10Z"/>',
    reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.die}</svg>`;
}

const categories = [
  ...[1, 2, 3, 4, 5, 6].map((number) => ({ id: `n${number}`, label: `${number}`, short: `${number}`, type: "number", number })),
  { id: "escalera", label: "Escalera", short: "Escalera", options: [{ value: 0, label: "Tachada" }, { value: 20, label: "Armada" }, { value: 25, label: "Servida" }] },
  { id: "full", label: "Full", short: "Full", options: [{ value: 0, label: "Tachado" }, { value: 30, label: "Armado" }, { value: 35, label: "Servido" }] },
  { id: "poker", label: "Póker", short: "Póker", options: [{ value: 0, label: "Tachado" }, { value: 40, label: "Armado" }, { value: 45, label: "Servido" }] },
  { id: "generala", label: "Generala", short: "Generala", options: [{ value: 0, label: "Tachada" }, { value: 50, label: "Generala" }] },
  { id: "doble", label: "Doble generala", short: "Doble", options: [{ value: 0, label: "Tachada" }, { value: 100, label: "Doble generala" }] }
];

const defaultState = () => ({ players: [], games: [], currentGame: null });
let state = loadState();
let view = "game";
let selectedCell = null;
let dialog = null;
let toastTimer = null;
let storageError = false;
let focusReturn = null;
let renderedView = null;

function loadState() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return data && Array.isArray(data.players) && Array.isArray(data.games) ? data : defaultState();
  } catch { return defaultState(); }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageError = false;
    return true;
  } catch {
    storageError = true;
    return false;
  }
}

function uid() { return crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`; }
function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" })[char]); }
function formatDate(iso) { return new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)); }
function totalFor(scores) { return categories.reduce((sum, category) => sum + (Number(scores?.[category.id]) || 0), 0); }
function completeCount(game) { return game.playerIds.reduce((sum, id) => sum + categories.filter((category) => game.scores[id]?.[category.id] !== null && game.scores[id]?.[category.id] !== undefined).length, 0); }
// El turno es de quien tiene menos casilleros cargados; si hay empate, del primero en el orden de la mesa.
function turnPlayerId(game) {
  const filled = game.playerIds.map((id) => completeCount({ ...game, playerIds: [id] }));
  const min = Math.min(...filled);
  return min < categories.length ? game.playerIds[filled.indexOf(min)] : null;
}
function announce(message) { document.querySelector("#live-region").textContent = message; }

function getPlayer(id) { return state.players.find((player) => player.id === id); }

function showToast(message) {
  clearTimeout(toastTimer);
  document.querySelector(".toast")?.remove();
  const element = document.createElement("div");
  element.className = "toast";
  element.setAttribute("role", "status");
  element.textContent = message;
  document.body.appendChild(element);
  toastTimer = setTimeout(() => element.remove(), 2600);
}

function triggerWinConfetti() {
  if (typeof window === "undefined") return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const colors = ["#ffcf54", "#b69aff", "#ff8daf", "#fff5df"];

  confetti({
    particleCount: 75,
    spread: 90,
    origin: { y: 0.6 },
    colors,
    zIndex: 1000,
    disableForReducedMotion: true
  });

  const duration = 2000;
  const end = Date.now() + duration;

  const frame = () => {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.65 },
      colors,
      zIndex: 1000,
      disableForReducedMotion: true
    });
    confetti({
      particleCount: 3,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.65 },
      colors,
      zIndex: 1000,
      disableForReducedMotion: true
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  };
  requestAnimationFrame(frame);
}

function navTemplate() {
  const items = [
    ["game", "die", "Partida"],
    ["history", "history", "Historial"],
    ["players", "players", "Jugadores"]
  ];
  return items.map(([id, symbol, label]) => `<button class="nav-item ${view === id ? "active" : ""}" data-nav="${id}" aria-current="${view === id ? "page" : "false"}"><span class="nav-icon" aria-hidden="true">${icon(symbol)}</span>${label}</button>`).join("");
}

function shell(content) {
  return `<div class="app-shell ${view === "game" && state.currentGame?.started ? "app-shell--active-game" : ""}">
    <header class="topbar"><div class="topbar-inner">
      <div class="brand">${brandMark()}<div><strong>Generala<span class="brand-dot">.</span></strong><span class="brand-caption">EL CLUB DE LA MESA</span></div></div>
      <div class="topbar-actions"><nav class="desktop-nav" aria-label="Principal">${navTemplate()}</nav>
      <button class="theme-toggle" data-toggle-theme aria-label="Activar modo ${theme === "light" ? "oscuro" : "claro"}" title="Cambiar apariencia">${icon(theme === "light" ? "moon" : "sun")}<span>${theme === "light" ? "Oscuro" : "Claro"}</span></button></div>
    </div></header>
    ${storageError ? `<p class="storage-warning" role="alert">No pudimos guardar en este dispositivo. La partida seguirá abierta, pero podría perderse al cerrar la app.</p>` : ""}
    <main class="page ${view === "game" && !state.currentGame?.started ? "page--setup" : ""} ${view === "game" && state.currentGame?.started ? "page--game" : ""}">${content}</main>
    <nav class="bottom-nav" aria-label="Principal">${navTemplate()}</nav>
    ${selectedCell ? scoreSheetTemplate() : ""}
    ${dialog ? dialogTemplate() : ""}
  </div>`;
}

// Posición visible de la ficha amarilla en cada barra, aunque esté a mitad de una animación.
function readNavPills() {
  return [...document.querySelectorAll(".desktop-nav, .bottom-nav")].map((nav) => {
    const item = nav.querySelector(".nav-item.active");
    if (!item?.offsetWidth) return null;
    const pill = getComputedStyle(item, "::before");
    return { id: item.dataset.nav, left: item.getBoundingClientRect().left + (parseFloat(pill.translate) || 0), width: parseFloat(pill.width) };
  });
}

function slideNavPills(previous) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const timing = { duration: 220, easing: "cubic-bezier(.2, .8, .2, 1)" };
  document.querySelectorAll(".desktop-nav, .bottom-nav").forEach((nav, index) => {
    const from = previous[index];
    const item = nav.querySelector(".nav-item.active");
    if (!from || !item?.offsetWidth) return;
    const oldItem = nav.querySelector(`[data-nav="${from.id}"]`);
    const activeColor = getComputedStyle(item).color;
    const idleColor = getComputedStyle(oldItem).color;
    item.animate([{ translate: `${from.left - item.getBoundingClientRect().left}px 0`, width: `${from.width}px` }, { translate: "0px 0", width: `${item.offsetWidth}px` }], { ...timing, pseudoElement: "::before" });
    item.animate([{ color: idleColor }, { color: activeColor }], timing);
    oldItem.animate([{ color: activeColor }, { color: idleColor }], timing);
  });
}

let hero3d = null;
let hero3dStatus = "idle";

// Los dados 3D del inicio se cargan aparte. Si no hay WebGL o falla la carga, quedan los dados de CSS.
function showHeroDice() {
  const scene = document.querySelector(".dice-scene");
  if (!scene) { hero3d?.unmountDice(); return; }
  if (hero3dStatus === "failed") return;
  if (hero3d) {
    try { hero3d.mountDice(scene); } catch { hero3dStatus = "failed"; scene.classList.remove("is-3d"); }
    return;
  }
  scene.classList.add("is-loading");
  if (hero3dStatus === "loading") return;
  hero3dStatus = "loading";
  import("./dice3d.js")
    .then((module) => { hero3d = module; hero3dStatus = "ready"; })
    .catch(() => { hero3dStatus = "failed"; })
    .finally(() => { document.querySelector(".dice-scene")?.classList.remove("is-loading"); showHeroDice(); });
}

function render() {
  const app = document.querySelector("#app");
  const sameView = renderedView === view;
  const previousPage = document.querySelector(".page");
  const previousTable = document.querySelector(".score-scroll");
  const pageTop = sameView ? previousPage?.scrollTop || 0 : 0;
  const tableTop = sameView ? previousTable?.scrollTop || 0 : 0;
  const tableLeft = sameView ? previousTable?.scrollLeft || 0 : 0;
  const content = view === "game" ? (state.currentGame?.started ? gameTemplate() : setupTemplate()) : view === "history" ? historyTemplate() : playersTemplate();
  const navPills = renderedView && !sameView ? readNavPills() : null;
  app.innerHTML = shell(content);
  if (navPills) slideNavPills(navPills);
  renderedView = view;
  showHeroDice();
  document.querySelector(".page").scrollTop = pageTop;
  const table = document.querySelector(".score-scroll");
  if (table) { table.scrollTop = tableTop; table.scrollLeft = tableLeft; }
  const overlayOpen = Boolean(selectedCell || dialog);
  document.querySelectorAll(".topbar, .storage-warning, main, .bottom-nav").forEach((element) => { element.inert = overlayOpen; });
}

function restoreOverlayFocus() {
  const target = focusReturn;
  focusReturn = null;
  if (!target) return;
  const selector = target.selector || `[data-score-player="${target.playerId}"][data-score-category="${target.categoryId}"]`;
  requestAnimationFrame(() => document.querySelector(selector)?.focus({ preventScroll: true }));
}

function diceFace(number, extraClass = "") {
  return `<span class="dice-face dice-face--${number} ${extraClass}" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i class="pip pip-${i + 1}"></i>`).join("")}</span>`;
}

// Firma del autor (jm.quintana). No redibujar el logo ni cambiar sus medidas o colores.
function authorSignature() {
  return `<a class="author" href="https://jmquintana.vercel.app/es/" target="_blank" rel="noopener"><svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#15191a"/><g transform="translate(-1.5 -4)"><g fill="none" stroke="#ecefed" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 27v16c0 6-3 9-8 9"/><path d="M30 43V27m0 5c0-7 11-7 11 0v11m0-11c0-7 11-7 11 0v11"/></g><circle cx="19" cy="18" r="2.5" fill="#85d8d4"/><circle cx="52" cy="52" r="2.5" fill="#85d8d4"/></g></svg><span class="author-text"><span class="author-pre">Hecho por</span> <span class="author-name">jm.quintana<span class="author-arrow" aria-hidden="true">↗</span></span></span></a>`;
}

function setupTemplate() {
  const selected = state.currentGame?.playerIds || [];
  const available = state.players.filter((player) => !player.archived && !selected.includes(player.id));
  return `<section class="setup-stage">
    <div class="setup-heading"><span class="club-label">LOS DADOS NOS JUNTAN</span>${authorSignature()}<h1>Una mesa.<br>Mil revanchas<span>.</span></h1><p class="lede">Juntá a tu gente. Prepará los dados.<br>Nosotros llevamos los puntos.</p><div class="dice-scene" aria-hidden="true"><span class="scene-star star-one">✦</span><span class="scene-star star-two">✧</span>${diceFace(5, "hero-die hero-die-one")}${diceFace(3, "hero-die hero-die-two")}${diceFace(6, "hero-die hero-die-three")}<span class="dice-shadow"></span></div><div class="setup-facts"><span>${icon("players")} 2 a 8 jugadores</span><span>${icon("check")} Sin cuentas</span></div></div>
    <form class="player-builder" id="setup-form">
      <div class="builder-heading"><div><span class="form-kicker">NUEVA PARTIDA</span><h2>Armá tu equipo</h2></div><span class="player-count">${selected.length}<span> / 8</span></span></div><label for="player-name">Nombre del jugador</label>
      <div class="add-player-row"><input class="text-input" id="player-name" maxlength="24" autocomplete="off" enterkeyhint="done" placeholder="Ej. Abu, Sofi, Martín"><button class="button" type="submit" aria-label="Agregar jugador">Agregar</button></div>
      <div class="player-list" id="selected-players">${selected.length ? selected.map((id) => `<div class="player-chip" data-chip="${id}">${selected.length > 1 ? `<button type="button" class="chip-grip" data-move-player="${id}" aria-label="Mover a ${escapeHtml(getPlayer(id)?.name || "jugador")}" aria-describedby="move-help">${icon("grip")}</button>` : ""}<span class="number avatar-${Math.max(0, state.players.findIndex((player) => player.id === id)) % 4}">${escapeHtml((getPlayer(id)?.name || "J").slice(0, 1).toLocaleUpperCase("es"))}</span><strong>${escapeHtml(getPlayer(id)?.name || "Jugador")}</strong><button type="button" data-remove-player="${id}" aria-label="Quitar a ${escapeHtml(getPlayer(id)?.name || "jugador")}">${icon("close")}</button></div>`).join("") : `<div class="empty-builder"><span class="empty-seats" aria-hidden="true"><i>?</i><i>?</i><i>?</i></span><strong>Hay lugar para tu gente</strong><span>Agregá al menos 2 jugadores para empezar.</span></div>`}</div>
      <span id="move-help" hidden>Arrastrá, o usá las flechas arriba y abajo, para cambiar el orden.</span>
      ${available.length ? `<div class="suggestions"><p>Jugadores habituales <span id="forget-help">Mantené presionado un nombre para eliminarlo.<span class="sr-only"> Con teclado, usá la tecla Suprimir.</span></span></p><div class="suggestion-list">${available.map((player) => `<button class="suggestion" type="button" data-add-existing="${player.id}" aria-describedby="forget-help">+ ${escapeHtml(player.name)}</button>`).join("")}</div></div>` : ""}
      <button class="button start-game" type="button" data-start-game ${selected.length < 2 ? "disabled" : ""}>${icon("die")} ¡A jugar! <span class="play-arrow" aria-hidden="true">→</span></button>
    <p class="local-note">${icon("check")} Tu partida queda guardada en este dispositivo.</p></form>
  </section>`;
}

function scoreTableTemplate(game, interactive = false) {
  const totals = game.playerIds.map((id) => totalFor(game.scores[id]));
  const max = Math.max(...totals);
  const turnId = interactive ? turnPlayerId(game) : null;
  const turnClass = (id) => id === turnId ? ' class="is-turn"' : "";
  const namesHeight = game.playerIds.some((id) => (getPlayer(id)?.name.length || 0) > 7) ? 58 : 40;
  return `<table style="--names-height: ${namesHeight}px; --players: ${game.playerIds.length}" class="score-table" aria-label="${interactive ? "Tanteador de la partida" : "Planilla de la partida guardada"}"><colgroup><col class="category-col">${game.playerIds.map(() => "<col>").join("")}</colgroup><thead>
    <tr class="names-row"><th scope="col">Jugada</th>${game.playerIds.map((id) => `<th scope="col"${turnClass(id)}><span class="player-name">${escapeHtml(getPlayer(id)?.name || "Jugador")}</span>${id === turnId ? '<span class="sr-only"> (es su turno)</span>' : ""}</th>`).join("")}</tr>
    <tr class="totals-row"><th scope="row">Total</th>${totals.map((total, index) => `<td${turnClass(game.playerIds[index])}><span class="total-value ${max > 0 && total === max ? "is-leader" : ""}" ${max > 0 && total === max ? `aria-label="${total} puntos, puntaje más alto"` : ""}>${total}</span></td>`).join("")}</tr>
    </thead><tbody>${categories.map((category) => `<tr><th scope="row"><span class="category-label">${category.type === "number" ? diceFace(category.number, "table-die") + `<span class="sr-only">${category.number}</span>` : `<span class="category-symbol" aria-hidden="true">${playSymbol(category.id)}</span>${escapeHtml(category.short)}`}</span></th>${game.playerIds.map((id) => {
      const value = game.scores[id]?.[category.id];
      const empty = value === null || value === undefined;
      const label = `${category.label} de ${getPlayer(id)?.name || "Jugador"}: ${empty ? "sin cargar" : value === 0 ? "tachado, 0 puntos" : `${value} puntos`}`;
      const content = empty ? "·" : value === 0 ? "×" : value;
      return `<td${turnClass(id)}>${interactive ? `<button class="score-cell ${empty ? "empty" : value === 0 ? "crossed" : ""}" data-score-player="${id}" data-score-category="${category.id}" aria-label="${escapeHtml(label)}">${content}</button>` : `<span class="saved-score ${empty ? "empty" : value === 0 ? "crossed" : ""}" aria-label="${escapeHtml(label)}">${content}</span>`}</td>`;
    }).join("")}</tr>`).join("")}</tbody></table>`;
}

function gameTemplate() {
  const game = state.currentGame;
  const done = completeCount(game);
  const target = game.playerIds.length * categories.length;
  return `<section class="game-stage">
    <div class="game-head">
      <div><h1>La mesa está jugando</h1><p class="game-meta">${game.playerIds.length} jugadores · ${done} de ${target} casilleros</p></div>
      <div class="game-head-actions"><button class="icon-button" data-new-game aria-label="Abandonar y comenzar otra partida">${icon("reset")}</button><button class="button game-finish" data-finish-game ${done < target ? "disabled" : ""}>${icon("check")} Finalizar</button></div>
    </div>
    <div class="game-progress" role="progressbar" aria-label="Casilleros completados" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${target}"><span style="width:${done / target * 100}%"></span></div><div class="score-wrap"><div class="score-scroll" tabindex="0" aria-label="Tanteador desplazable, nombres y totales fijos">${scoreTableTemplate(game, true)}</div></div>
  </section>`;
}

function scoreOptions(category, playerId) {
  if (category.type === "number") return Array.from({ length: 6 }, (_, count) => ({ value: count * category.number, label: count === 0 ? "Tachado" : `${count} dado${count > 1 ? "s" : ""}` }));
  if (category.id === "doble" && !state.currentGame.scores[playerId]?.generala) return [{ value: 0, label: "Sin generala previa" }];
  return category.options;
}

function scoreSheetTemplate() {
  const category = categories.find((item) => item.id === selectedCell.categoryId);
  const player = getPlayer(selectedCell.playerId);
  const current = state.currentGame.scores[selectedCell.playerId]?.[selectedCell.categoryId];
  return `<div class="sheet-backdrop" data-close-sheet></div><section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-heading"><div class="sheet-grab"></div>
    <div class="sheet-title"><div><h2 id="sheet-heading">${escapeHtml(category.label)} · ${escapeHtml(player?.name || "Jugador")}</h2><p>${current === null || current === undefined ? "Elegí el resultado de la tirada" : `Puntaje actual: ${current}`}</p></div><button class="icon-button" data-close-sheet aria-label="Cerrar">${icon("close")}</button></div>
    <div class="score-options">${scoreOptions(category, selectedCell.playerId).map((option) => `<button class="score-option ${option.value === 0 ? "foul" : ""} ${current === option.value ? "selected" : ""}" aria-pressed="${current === option.value}" data-set-score="${option.value}"><strong>${option.value}</strong><span>${escapeHtml(option.label)}</span></button>`).join("")}</div>
    ${category.id === "doble" && !state.currentGame.scores[selectedCell.playerId]?.generala ? `<p class="sheet-note">La doble generala requiere una Generala cargada previamente.</p>` : ""}
  </section>`;
}

function historyTemplate() {
  const games = [...state.games].sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt));
  return `<section><div class="section-head"><h1>Historial de partidas</h1><p class="lede">Cada resultado queda guardado en este dispositivo.</p></div>
    ${games.length ? `<div class="history-list">${games.map((game) => { const scores = game.playerIds.map((id) => ({ id, total: totalFor(game.scores[id]) })).sort((a,b) => b.total-a.total); const winnerTotal = scores[0]?.total; const winners = scores.filter((score) => score.total === winnerTotal); return `<article class="history-item" data-history-id="${game.id}"><button class="history-summary" data-toggle-history="${game.id}" aria-expanded="false"><div><span class="winner-badge">${winners.map((winner) => escapeHtml(getPlayer(winner.id)?.name || "Jugador")).join(" y ")}</span><span class="date">${formatDate(game.finishedAt)} · ${game.playerIds.length} jugadores</span><span class="sr-only">Ver planilla</span></div><strong>${winnerTotal} pts</strong></button><div class="history-scores">${scores.map((score) => `<div class="history-score"><span>${escapeHtml(getPlayer(score.id)?.name || "Jugador")}</span><strong>${score.total} pts</strong></div>`).join("")}<div class="history-board">${scoreTableTemplate(game)}</div></div><div class="history-actions"><button class="text-danger" data-delete-game="${game.id}">Eliminar partida</button></div></article>`; }).join("")}</div>` : `<div class="empty-state"><span class="empty-die">${icon("history")}</span><h2>Todavía no hay partidas</h2><p>Terminá una partida y su resultado aparecerá acá.</p><button class="button" data-nav="game">Empezar una partida</button></div>`}
  </section>`;
}

function buildStats() {
  return state.players.map((player) => {
    const games = state.games.filter((game) => game.playerIds.includes(player.id));
    const totals = games.map((game) => totalFor(game.scores[player.id]));
    let wins = 0;
    games.forEach((game) => { const all = game.playerIds.map((id) => totalFor(game.scores[id])); if (totalFor(game.scores[player.id]) === Math.max(...all)) wins += 1; });
    const points = totals.reduce((sum, score) => sum + score, 0);
    const generalas = games.reduce((sum, game) => sum + (Number(game.scores[player.id]?.generala) > 0 ? 1 : 0) + (Number(game.scores[player.id]?.doble) > 0 ? 1 : 0), 0);
    return { ...player, games: games.length, wins, points, average: games.length ? Math.round(points / games.length) : 0, best: totals.length ? Math.max(...totals) : 0, generalas };
  }).sort((a, b) => b.wins - a.wins || b.points - a.points || a.name.localeCompare(b.name));
}

function playersTemplate() {
  const stats = buildStats();
  const gamesCount = state.games.length;
  const totalPoints = stats.reduce((sum, player) => sum + player.points, 0);
  const totalGeneralas = stats.reduce((sum, player) => sum + player.generalas, 0);
  return `<section><div class="section-head"><h1>Jugadores de la mesa</h1><p class="lede">Victorias, puntos y mejores marcas de todas las partidas guardadas.</p></div>
    <div class="stats-strip"><div class="stat-main"><strong>${stats.length}</strong><span>jugadores</span></div><div class="stat-main"><strong>${gamesCount}</strong><span>partidas</span></div><div class="stat-main"><strong>${totalPoints}</strong><span>puntos anotados</span></div><div class="stat-main"><strong>${totalGeneralas}</strong><span>generalas</span></div></div>
    ${stats.length ? `<div class="ranking"><div class="ranking-head"><span>#</span><span>Jugador</span><span>Ganó</span><span>Puntos</span></div>${stats.map((player, index) => `<div class="ranking-row"><span class="rank-number">${index + 1}</span><div class="ranking-name"><strong>${escapeHtml(player.name)}</strong><span>${player.games} ${player.games === 1 ? "partida" : "partidas"} · mejor ${player.best} · prom. ${player.average}</span></div><span class="ranking-value">${player.wins}</span><span class="ranking-value">${player.points}</span></div>`).join("")}</div>` : `<div class="empty-state"><span class="empty-die">${icon("players")}</span><h2>Faltan nombres en la mesa</h2><p>Los jugadores se crean al preparar la primera partida.</p><button class="button" data-nav="game">Armar la mesa</button></div>`}
  </section>`;
}

function dialogTemplate() {
  return `<div class="dialog-backdrop" role="presentation"><section class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-copy">${dialog.celebrate ? `<div class="dialog-dice" aria-hidden="true">${diceFace(6).repeat(5)}</div>` : ""}<h2 id="dialog-title">${escapeHtml(dialog.title)}</h2><p id="dialog-copy">${escapeHtml(dialog.message)}</p><div class="actions"><button class="button secondary" data-dialog-cancel>${escapeHtml(dialog.cancel || "Cancelar")}</button><button class="button ${dialog.danger ? "danger" : ""}" data-dialog-confirm>${escapeHtml(dialog.confirm || "Confirmar")}</button></div></section></div>`;
}

function addPlayer(name) {
  const cleanName = name.trim().replace(/\s+/g, " ");
  if (!cleanName) return;
  let player = state.players.find((item) => item.name.toLocaleLowerCase("es") === cleanName.toLocaleLowerCase("es"));
  if (!player) { player = { id: uid(), name: cleanName, createdAt: new Date().toISOString() }; state.players.push(player); }
  delete player.archived;
  if (!state.currentGame) state.currentGame = { id: uid(), playerIds: [], scores: {}, startedAt: null, started: false };
  if (state.currentGame.playerIds.includes(player.id)) { showToast(`${player.name} ya está en la mesa.`); return; }
  if (state.currentGame.playerIds.length >= 8) { showToast("La mesa admite hasta 8 jugadores."); return; }
  state.currentGame.playerIds.push(player.id);
  state.currentGame.scores[player.id] = Object.fromEntries(categories.map((category) => [category.id, null]));
  saveState(); render();
}

// Reordena sin volver a dibujar la pantalla, para no perder lo que haya escrito en el campo de nombre.
function movePlayer(id, index) {
  const ids = state.currentGame.playerIds;
  const from = ids.indexOf(id);
  if (index === from || index < 0 || index >= ids.length) return;
  ids.splice(index, 0, ids.splice(from, 1)[0]);
  const list = document.querySelector("#selected-players");
  const chip = list.children[from];
  list.insertBefore(chip, list.children[index > from ? index + 1 : index]);
  saveState();
  announce(`${getPlayer(id)?.name || "Jugador"}, puesto ${index + 1} de ${ids.length}`);
}

function startChipDrag(event, grip) {
  const list = document.querySelector("#selected-players");
  const page = document.querySelector(".page");
  const chips = [...list.children];
  const chip = grip.closest(".player-chip");
  const from = chips.indexOf(chip);
  const boxes = chips.map((item) => item.getBoundingClientRect());
  const box = boxes[from];
  const step = box.height + boxes[1].top - boxes[0].bottom;
  const minOffset = boxes[0].top - box.top;
  const maxOffset = boxes[boxes.length - 1].bottom - box.bottom;
  const startY = event.clientY, startScroll = page.scrollTop;
  let pointerY = startY, offset = 0, index = from, frame = 0;
  const update = () => {
    offset = Math.min(maxOffset, Math.max(minOffset, pointerY - startY + page.scrollTop - startScroll));
    chip.style.translate = `0 ${offset}px`;
    index = from;
    chips.forEach((item, i) => {
      if (i === from) return;
      const middle = boxes[i].top + boxes[i].height / 2;
      const up = i > from && box.bottom + offset > middle;
      const down = i < from && box.top + offset < middle;
      item.style.translate = up ? `0 ${-step}px` : down ? `0 ${step}px` : "";
      index += up ? 1 : down ? -1 : 0;
    });
  };
  // Cerca de los bordes, la pantalla acompaña el arrastre.
  const autoScroll = () => {
    const area = page.getBoundingClientRect();
    const bottom = document.querySelector(".bottom-nav").getBoundingClientRect().top || area.bottom;
    const speed = pointerY < area.top + 48 ? -6 : pointerY > bottom - 48 ? 6 : 0;
    if ((speed < 0 && offset > minOffset) || (speed > 0 && offset < maxOffset)) { page.scrollTop += speed; update(); }
    frame = requestAnimationFrame(autoScroll);
  };
  const onMove = (moveEvent) => { if (moveEvent.pointerId === event.pointerId) { pointerY = moveEvent.clientY; update(); } };
  const onEnd = (endEvent) => {
    if (endEvent.pointerId !== event.pointerId) return;
    cancelAnimationFrame(frame);
    grip.removeEventListener("pointermove", onMove);
    ["pointerup", "pointercancel"].forEach((type) => grip.removeEventListener(type, onEnd));
    const droppedTop = chip.getBoundingClientRect().top;
    list.classList.remove("is-sorting");
    chip.classList.remove("is-dragging");
    chips.forEach((item) => { item.style.translate = ""; });
    if (endEvent.type === "pointerup") movePlayer(grip.dataset.movePlayer, index);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    chip.animate([{ translate: `0 ${droppedTop - chip.getBoundingClientRect().top}px` }, { translate: "0 0" }], { duration: 140, easing: "ease-out" });
  };
  grip.setPointerCapture(event.pointerId);
  grip.addEventListener("pointermove", onMove);
  ["pointerup", "pointercancel"].forEach((type) => grip.addEventListener(type, onEnd));
  list.classList.add("is-sorting");
  chip.classList.add("is-dragging");
  frame = requestAnimationFrame(autoScroll);
}

// Si el jugador tiene partidas, se archiva en vez de borrarse: el historial y el ranking siguen necesitando su nombre.
function hasGames(id) { return state.games.some((game) => game.playerIds.includes(id)); }

function forgetPlayer(id) {
  if (hasGames(id)) getPlayer(id).archived = true;
  else state.players = state.players.filter((player) => player.id !== id);
}

function requestForgetPlayer(id) {
  const player = getPlayer(id);
  if (!player) return;
  focusReturn = { selector: `[data-add-existing="${id}"]` };
  requestDialog({
    title: `¿Eliminar a ${player.name}?`,
    message: `Ya no aparecerá entre los jugadores habituales.${hasGames(id) ? " Sus partidas y estadísticas se conservan." : ""}`,
    confirm: "Eliminar",
    danger: true,
    onConfirm: () => {
      forgetPlayer(id);
      dialog = null;
      focusReturn = { selector: "#setup-form [type='submit']" };
      const saved = saveState();
      render();
      showToast(saved ? `${player.name} ya no está en la lista.` : "El cambio sigue en esta sesión, pero no pudo guardarse en el dispositivo.");
    }
  });
}

const HOLD_MS = 550;
const HOLD_TOLERANCE = 10;
let swallowClick = false;

function startHold(event, chip) {
  const { pointerId, clientX, clientY } = event;
  let fired = false;
  chip.classList.add("is-holding");
  const timer = setTimeout(() => {
    fired = true;
    swallowClick = true;
    requestForgetPlayer(chip.dataset.addExisting);
  }, HOLD_MS);
  const finish = () => {
    clearTimeout(timer);
    chip.classList.remove("is-holding");
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerup", onEnd);
    document.removeEventListener("pointercancel", onEnd);
    // Al soltar, el navegador puede mandar un clic que caería sobre el diálogo recién abierto.
    if (fired) setTimeout(() => { swallowClick = false; }, 80);
  };
  const onMove = (move) => {
    if (move.pointerId === pointerId && !fired && Math.hypot(move.clientX - clientX, move.clientY - clientY) > HOLD_TOLERANCE) finish();
  };
  const onEnd = (end) => { if (end.pointerId === pointerId) finish(); };
  document.addEventListener("pointermove", onMove);
  document.addEventListener("pointerup", onEnd);
  document.addEventListener("pointercancel", onEnd);
}

function startGame() {
  if (!state.currentGame || state.currentGame.playerIds.length < 2) return;
  state.currentGame.started = true;
  state.currentGame.startedAt = new Date().toISOString();
  saveState(); render(); showToast("Mesa lista. ¡Que rueden los dados!");
}

function requestDialog(config) {
  if (!focusReturn) {
    const active = document.activeElement;
    const action = ["data-new-game", "data-finish-game", "data-delete-game"].find((name) => active?.hasAttribute(name));
    if (action) focusReturn = { selector: `[${action}="${active.getAttribute(action)}"]` };
  }
  dialog = config;
  render();
  setTimeout(() => document.querySelector(config.danger ? "[data-dialog-cancel]" : "[data-dialog-confirm]")?.focus(), 0);
}

document.addEventListener("submit", (event) => {
  if (event.target.id !== "setup-form") return;
  event.preventDefault(); const input = document.querySelector("#player-name"); addPlayer(input.value);
});

document.addEventListener("click", (event) => {
  if (!swallowClick) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);

document.addEventListener("contextmenu", (event) => {
  if (event.target.closest?.("[data-add-existing]")) event.preventDefault();
});

document.addEventListener("click", (event) => {
  const target = event.target.closest("button, [data-close-sheet]");
  if (!target) return;
  if (target.hasAttribute("data-toggle-theme")) {
    theme = theme === "light" ? "dark" : "light";
    try { localStorage.setItem(THEME_KEY, theme); } catch { showToast("La apariencia se aplicó, pero no pudo guardarse."); }
    revealTheme(event, target);
    return;
  }
  if (target.dataset.nav) { view = target.dataset.nav; selectedCell = null; render(); return; }
  if (target.dataset.addExisting) { addPlayer(getPlayer(target.dataset.addExisting)?.name || ""); return; }
  if (target.dataset.removePlayer) { const id = target.dataset.removePlayer; state.currentGame.playerIds = state.currentGame.playerIds.filter((item) => item !== id); delete state.currentGame.scores[id]; if (!state.currentGame.playerIds.length) state.currentGame = null; saveState(); render(); return; }
  if (target.hasAttribute("data-start-game")) { startGame(); return; }
  if (target.dataset.scorePlayer) { selectedCell = { playerId: target.dataset.scorePlayer, categoryId: target.dataset.scoreCategory }; focusReturn = { ...selectedCell }; render(); setTimeout(() => (document.querySelector(".score-option.selected") || document.querySelector(".score-option"))?.focus(), 0); return; }
  if (target.hasAttribute("data-close-sheet")) { selectedCell = null; render(); restoreOverlayFocus(); return; }
  if (target.dataset.setScore !== undefined) {
    const value = Number(target.dataset.setScore);
    const cell = { ...selectedCell };
    const current = state.currentGame.scores[cell.playerId][cell.categoryId];
    const apply = () => { state.currentGame.scores[cell.playerId][cell.categoryId] = value; const player = getPlayer(cell.playerId); const category = categories.find((item) => item.id === cell.categoryId); selectedCell = null; dialog = null; saveState(); render(); announce(`${category.label} de ${player.name}: ${value} puntos`); };
    if (current !== null && current !== undefined && current !== value) {
      const player = getPlayer(selectedCell.playerId); const category = categories.find((item) => item.id === selectedCell.categoryId);
      selectedCell = null;
      requestDialog({ title: "¿Corregir este puntaje?", message: `${category.label} de ${player.name} cambiará de ${current} a ${value} puntos.`, confirm: "Sí, corregir", onConfirm: apply });
    } else { apply(); restoreOverlayFocus(); }
    return;
  }
  if (target.hasAttribute("data-new-game")) { requestDialog({ title: "¿Abandonar esta partida?", message: "La planilla en curso se descartará. Los jugadores seguirán guardados.", confirm: "Abandonar", danger: true, onConfirm: () => { state.currentGame = null; dialog = null; saveState(); render(); } }); return; }
  if (target.hasAttribute("data-finish-game")) {
    const totals = state.currentGame.playerIds.map((id) => ({ id, total: totalFor(state.currentGame.scores[id]) }));
    const max = Math.max(...totals.map((item) => item.total));
    const winnerNames = totals.filter((item) => item.total === max).map((item) => getPlayer(item.id)?.name);
    const winners = winnerNames.join(" y ");
    triggerWinConfetti();
    requestDialog({
      title: `${winners} ${winnerNames.length > 1 ? "empatan" : "gana"} con ${max} pts`,
      message: "Al cerrar, la partida se guardará en el historial y actualizará las estadísticas.",
      confirm: "Guardar resultado",
      celebrate: true,
      onConfirm: () => {
        triggerWinConfetti();
        const finished = { ...state.currentGame, finishedAt: new Date().toISOString() };
        state.games.push(finished);
        state.currentGame = null;
        dialog = null;
        view = "history";
        const saved = saveState();
        render();
        showToast(saved ? "Partida guardada en el historial." : "El resultado sigue en esta sesión, pero no pudo guardarse en el dispositivo.");
      }
    });
    return;
  }
  if (target.dataset.toggleHistory) { const item = document.querySelector(`[data-history-id="${target.dataset.toggleHistory}"]`); const open = item.classList.toggle("open"); target.setAttribute("aria-expanded", open); return; }
  if (target.dataset.deleteGame) { const id = target.dataset.deleteGame; requestDialog({ title: "¿Eliminar esta partida?", message: "El resultado y su aporte a las estadísticas se borrarán de este dispositivo.", confirm: "Eliminar", danger: true, onConfirm: () => { state.games = state.games.filter((game) => game.id !== id); dialog = null; saveState(); render(); } }); return; }
  if (target.hasAttribute("data-dialog-cancel")) { dialog = null; render(); restoreOverlayFocus(); return; }
  if (target.hasAttribute("data-dialog-confirm")) { const action = dialog?.onConfirm; if (action) action(); restoreOverlayFocus(); return; }
});

document.addEventListener("pointerdown", (event) => {
  swallowClick = false;
  const chip = event.target.closest("[data-add-existing]");
  if (chip && event.button === 0 && event.isPrimary) { startHold(event, chip); return; }
  const grip = event.target.closest("[data-move-player]");
  if (grip && event.button === 0 && !document.querySelector(".is-sorting")) startChipDrag(event, grip);
});

document.addEventListener("keydown", (event) => {
  const grip = event.target.closest?.("[data-move-player]");
  if (grip && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
    event.preventDefault();
    if (document.querySelector(".is-sorting")) return;
    const id = grip.dataset.movePlayer;
    movePlayer(id, state.currentGame.playerIds.indexOf(id) + (event.key === "ArrowUp" ? -1 : 1));
    grip.focus();
    return;
  }
  const suggestion = event.target.closest?.("[data-add-existing]");
  if (suggestion && (event.key === "Delete" || event.key === "Backspace")) { event.preventDefault(); requestForgetPlayer(suggestion.dataset.addExisting); return; }
  if (event.key === "Escape") { if (dialog) dialog = null; else selectedCell = null; render(); restoreOverlayFocus(); return; }
  if (event.key === "Tab" && (dialog || selectedCell)) {
    const overlay = document.querySelector(dialog ? ".dialog" : ".sheet");
    const focusable = [...overlay.querySelectorAll("button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex='-1'])")];
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});

render();

if (import.meta.env.PROD && "serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("/sw.js").catch(() => {});
