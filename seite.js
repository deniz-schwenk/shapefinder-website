// Vorstellungsseite: Schieber, gemeinsame Auswahl in zwei Zeichnungen, Ebenen, Stile, Drehen, Kopieren. Ohne Abhängigkeiten, läuft auch direkt aus dem Ordner.
"use strict";
const EN = document.documentElement.lang === "en", T = (de, en) => (EN ? en : de);
const e = (id) => document.getElementById(id), NS = "http://www.w3.org/2000/svg", LABEL = "inkscape:label";
const setze = (id, text) => { e(id).innerHTML = text; const s = e(id).querySelector("svg"); s.removeAttribute("width"); s.removeAttribute("height"); return s; };

// Foto und Zeichnung
for (const s of document.querySelectorAll(".schieber")) { const r = s.querySelector("input"); r.addEventListener("input", () => s.style.setProperty("--x", r.value + "%")); }

// Zweimal dieselbe Zeichnung im Dokument: Klassen und Kennungen der zweiten bekommen einen Vorsatz
const eigen = (s, v) => s.replace(/ id="/g, ` id="${v}`).replace(/url\(#/g, `url(#${v}`).replace(/href="#/g, `href="#${v}`);
const teileBild = setze("teile", eigen(SF.motiv, "t-")), ebenenBild = setze("ebenenbild", eigen(SF.motiv, "e-")), flach = setze("klassisch", SF.klassisch);
for (const [s, wort] of [[teileBild, T("Zeichnung von Shapefinder", "Shapefinder drawing")], [ebenenBild, T("Zeichnung mit schaltbaren Ebenen", "Drawing with layers you can toggle")], [flach, T("Einfaches Farbtracing", "Simple colour tracing")]]) { s.setAttribute("role", "img"); s.setAttribute("aria-label", wort); s.querySelector("title")?.remove(); }

// Auswahl: Ein heller Schleier dämpft die Zeichnung, darüber liegt das getroffene Stück
const pfade = [...flach.querySelectorAll("path")];
function auswahl(svg, was, wort) {
  let alt = null;
  const schicht = document.createElementNS(NS, "g"), b = svg.viewBox.baseVal, r = document.createElementNS(NS, "rect");
  for (const [k, v] of [["x", b.x], ["y", b.y], ["width", b.width], ["height", b.height], ["fill", "#fff"], ["opacity", ".78"]]) r.setAttribute(k, v);
  schicht.style.pointerEvents = "none"; svg.append(schicht);
  return (ziel) => {
    const g = ziel && svg.contains(ziel) ? was(ziel) : null;
    if (!g || g === alt) return;
    alt = g; const k = g.cloneNode(true); k.removeAttribute("id"); schicht.replaceChildren(r, k); wort(g);
  };
}
const teilVon = (z) => { let g = z.closest("g"); while (g && g.parentNode !== teileBild && g.parentNode.parentNode !== teileBild) g = g.parentNode; return g; };
const waehleK = auswahl(flach, (z) => z.closest("path"), (p) => { e("wort-k").textContent = `${T("Pfad", "Path")} ${pfade.indexOf(p) + 1}`; });
const waehleT = auswahl(teileBild, teilVon, (g) => { e("wort-t").textContent = g.getAttribute(LABEL); });
/** u, v: Stelle in der Zeichnung von 0 bis 1 */
function beide(u, v) {
  for (const [svg, w] of [[flach, waehleK], [teileBild, waehleT]]) { const r = svg.getBoundingClientRect(); w(document.elementFromPoint(r.left + u * r.width, r.top + v * r.height)); }
}
for (const svg of [flach, teileBild]) for (const art of ["pointermove", "pointerdown"]) svg.addEventListener(art, (ev) => { const r = svg.getBoundingClientRect(); beide((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height); });
// Beim ersten Erscheinen ist schon etwas ausgewählt: die Nase auf dem Bildschirm
new IntersectionObserver((x, o) => { if (x[0].isIntersecting) { o.disconnect(); beide(0.66, 0.43); } }, { threshold: 0.9 }).observe(e("teile"));

// Ebenen: gleichnamige Gruppen schaltet ein Knopf
const FARBEN = ["#1d3fd6", "#c2410c", "#0f7a4a", "#a3155f", "#6d28d9", "#0e7490", "#a16207"], gruppen = new Map();
for (const g of ebenenBild.children) { const n = g.tagName === "g" && g.getAttribute(LABEL); if (n) gruppen.set(n, [...(gruppen.get(n) ?? []), g]); }
[...gruppen].reverse().forEach(([name, gs], i) => {
  const k = document.createElement("button"); k.type = "button"; k.textContent = name; k.setAttribute("aria-pressed", "true"); k.style.setProperty("--f", FARBEN[i % FARBEN.length]);
  k.addEventListener("click", () => { const an = k.getAttribute("aria-pressed") !== "true"; k.setAttribute("aria-pressed", an); for (const g of gs) g.classList.toggle("aus", !an); });
  e("ebenenliste").append(k);
});

// Stile
const STILE = { tonal: "Tonal", flat: "Flat colour", clean: "Clean vector", outline: "Outline", line: "Line art", monochrome: "Monochrome", technical: "Technical drawing", icon: "Icon", blueprint: "Blueprint", duotone: "Duotone", poster: "Poster", halftone: "Halftone", engraving: "Engraving", sticker: "Sticker" };
for (const [art, name] of Object.entries(STILE)) {
  const k = document.createElement("button"); k.type = "button"; k.textContent = name; k.setAttribute("aria-pressed", art === "line");
  k.addEventListener("click", () => { for (const x of e("stilwahl").children) x.setAttribute("aria-pressed", x === k); e("stilbild").src = `assets/stile/${art}.svg`; e("stilbild").alt = T(`Retro-Computer im Stil ${name}`, `Retro computer in the ${name} style`); });
  e("stilwahl").append(k);
}

// Zeig auf die Stelle: Alles folgt allein aus der Zeit t in Sekunden, so bleiben Pause und Wiederholung einfach
{
  const fig = e("vorgang"), svg = fig.querySelector("svg"), ring = e("ring"), stift = e("stift"), zitat = fig.querySelector("blockquote"), knopf = e("vorgangknopf");
  const ENDE = 7, EINGEKREIST = 4, lang = ring.getTotalLength(), ruhig = matchMedia("(prefers-reduced-motion: reduce)");
  const zwischen = (t, a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  ring.style.strokeDasharray = lang;
  let t = 0, zuletzt = 0, laeuft = false;
  function male() {
    const r = svg.getBoundingClientRect(), v = r.width / r.height || 16 / 9, breit = v > 1.5, h1 = breit ? 242 : 250;
    const ganz = [734 - 505 * v, -21, 1010 * v, 1010], nah = [773 - (breit ? 0.38 : 0.5) * h1 * v, 887 - h1 * 0.62, h1 * v, h1], z = zwischen(t, 0.6, 1.9);
    // Die Breite schrumpft in gleichen Verhältnissen, die Mitte wandert passend dazu: So fährt die Kamera gerade auf den Fuß zu
    const b = ganz[2] * (nah[2] / ganz[2]) ** z, k = (ganz[2] - b) / (ganz[2] - nah[2]);
    svg.setAttribute("viewBox", [ganz[0] + (nah[0] - ganz[0]) * k, ganz[1] + (nah[1] - ganz[1]) * k, b, b / v].map((x) => x.toFixed(2)).join(" "));
    const zug = zwischen(t, 2.1, 3.3), p = ring.getPointAtLength(lang * zug), weg = 1 - zwischen(t, 5.9, 6.3), rede = zwischen(t, 3.4, 3.7);
    ring.style.strokeDashoffset = lang * (1 - zug); ring.style.opacity = zug ? weg : 0;
    stift.setAttribute("cx", p.x); stift.setAttribute("cy", p.y); stift.style.visibility = t > 1.9 && t < 3.5 ? "visible" : "hidden";
    zitat.style.opacity = rede; zitat.style.transform = `translateY(${(1 - rede) * 12}px)`;
    const neu = zwischen(t, 5.2, 5.9); e("neukreis").setAttribute("r", neu === 1 ? 2000 : neu * 110);
    e("vorgangwort").textContent = t < 5.5 ? T("Vorher", "Before") : T("Nachher", "After");
    knopf.textContent = ruhig.matches ? (t < ENDE ? T("Nachher zeigen", "Show after") : T("Vorher zeigen", "Show before")) : laeuft ? "Pause" : t >= ENDE ? T("Noch einmal", "Play again") : T("Abspielen", "Play");
  }
  function bild(jetzt) { if (!laeuft) return; t = Math.min(ENDE, t + Math.min(0.1, (jetzt - zuletzt) / 1000)); zuletzt = jetzt; if (t >= ENDE) laeuft = false; male(); if (laeuft) requestAnimationFrame(bild); }
  const los = () => { if (t >= ENDE) t = 0; laeuft = true; zuletzt = performance.now(); requestAnimationFrame(bild); male(); };
  knopf.hidden = false;
  knopf.addEventListener("click", () => { if (ruhig.matches) { laeuft = false; t = t < ENDE ? ENDE : EINGEKREIST; male(); } else if (laeuft) { laeuft = false; male(); } else los(); });
  addEventListener("resize", male);
  if (ruhig.matches) t = EINGEKREIST; else new IntersectionObserver((x, o) => { if (x[0].isIntersecting) { o.disconnect(); los(); } }, { threshold: 0.6 }).observe(svg);
  male();
}

// Drehen: 36 Richtungen in drei Höhen, vorab gerechnet
let seite = 0, hoehe = 1; const bild = (h, s) => `assets/dreh/h${h}s${String(s * 10).padStart(3, "0")}.webp`;
function zeige() {
  e("drehbild").src = bild(hoehe, seite); e("seite").value = seite; e("hoehe").value = hoehe;
  const [foto, ab, frei] = SF.anteile[hoehe][seite]; [foto, ab, frei].forEach((v, i) => { document.querySelectorAll(".balken i")[i].style.width = v + "%"; });
  e("anteilwort").textContent = T(`${foto} % der sichtbaren Fläche stammen aus dem Foto, ${ab} % sind abgeleitet, ${frei} % erfunden.`, `${foto}% of the visible area comes from the photo, ${ab}% is derived, ${frei}% is invented.`);
}
const geladen = [];
new IntersectionObserver((x, o) => { if (x[0].isIntersecting) { o.disconnect(); for (const h of [1, 0, 2]) for (let s = 0; s < 36; s++) { const i = new Image(); i.src = bild(h, s); geladen.push(i); } } }, { rootMargin: "600px" }).observe(e("dreher"));
e("seite").addEventListener("input", () => { seite = +e("seite").value; zeige(); });
e("hoehe").addEventListener("input", () => { hoehe = +e("hoehe").value; zeige(); });
let zieht = null; const dr = e("dreher");
dr.addEventListener("pointerdown", (ev) => { zieht = { x: ev.clientX, y: ev.clientY, s: seite, h: hoehe }; dr.setPointerCapture(ev.pointerId); });
dr.addEventListener("pointermove", (ev) => {
  if (!zieht) return;
  seite = (((zieht.s - Math.round((ev.clientX - zieht.x) / 14)) % 36) + 36) % 36;
  hoehe = Math.max(0, Math.min(2, zieht.h + Math.round((ev.clientY - zieht.y) / 90))); zeige();
});
for (const art of ["pointerup", "pointercancel"]) dr.addEventListener(art, () => { zieht = null; });
zeige();

// Einrichten: Reiter und Kopierknöpfe
const reiter = [...document.querySelectorAll("[role=tab]")];
const oeffne = (r) => { for (const x of reiter) { const an = x === r; x.setAttribute("aria-selected", an); x.tabIndex = an ? 0 : -1; e(x.getAttribute("aria-controls")).hidden = !an; } };
reiter.forEach((r, i) => { r.addEventListener("click", () => oeffne(r)); r.addEventListener("keydown", (ev) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (d) { const z = reiter[(i + d + reiter.length) % reiter.length]; oeffne(z); z.focus(); } }); });
for (const p of document.querySelectorAll("pre")) {
  const h = document.createElement("div"), k = document.createElement("button"); h.className = "kopie"; k.type = "button"; k.textContent = T("Kopieren", "Copy"); p.replaceWith(h); h.append(p, k);
  k.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(p.textContent.trim()); k.textContent = T("Kopiert", "Copied"); } catch { getSelection().selectAllChildren(p); k.textContent = T("Markiert", "Selected"); }
    setTimeout(() => { k.textContent = T("Kopieren", "Copy"); }, 1600);
  });
}
