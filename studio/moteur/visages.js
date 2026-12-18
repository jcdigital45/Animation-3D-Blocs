// Visages : dessins à plat posés devant la tête. Une expression = yeux + sourcils + bouche ; les mots et les clignements se superposent.
import * as THREE from "three";
import { toile } from "./textures.js";

// yeux : type, [taille], regard · sourcils : [hauteur, pente (+ = fâché), épaisseur] ou null · bouche : type, largeur, plus : joues, larme, sueur
export const VISAGES = {
  parle: { y: ["rond", 1], s: [0, 0], b: ["ouverte", 0.6] }, joie: { y: ["rond", 1.06], s: [0.04, -0.1], b: ["sourire_ouvert", 1], joues: 1 }, rire: { y: ["arc", 1], s: [0.05, -0.1], b: ["sourire_ouvert", 1.1], joues: 1 },
  content: { y: ["arc", 0.95], s: [0.03, 0], b: ["sourire", 0.9], joues: 1 }, doux: { y: ["rond", 0.95], s: [0.03, -0.12], b: ["sourire", 0.8], joues: 0.6 }, fier: { y: ["ferme", 1], s: [0.03, 0.06], b: ["sourire", 1] },
  malin: { y: ["mi", 1], s: [0.03, 0.12, 1], b: ["coin", 1] }, regle: { y: ["rond", 0.98], s: [-0.03, 0.2], b: ["ouverte", 0.75] }, fache: { y: ["mi", 1], s: [-0.06, 0.34], b: ["triste", 0.75] }, rage: { y: ["rond", 1], s: [-0.08, 0.42], b: ["dents", 1] },
  inquiet: { y: ["rond", 1.05, [0.1, 0]], s: [0.05, -0.3], b: ["triste", 0.6] }, nerveux: { y: ["rond", 1.12], s: [0.06, -0.3], b: ["zigzag", 0.9], sueur: 1 }, panique: { y: ["grand", 1], s: [0.1, -0.25], b: ["cri", 1] }, choc: { y: ["grand", 1.08], s: [0.12, -0.05], b: ["o", 0.8] },
  sidere: { y: ["point", 1], s: [0.1, 0], b: ["trait", 0.5] }, vide: { y: ["noir", 1], s: null, b: ["trait", 0.55] }, triste: { y: ["rond", 1.02, [0, 0.12]], s: [0.02, -0.4], b: ["triste", 0.9] }, pleure: { y: ["arc_bas", 1], s: [0.02, -0.42], b: ["pleurs", 1], larme: 1 },
  degout: { y: ["plisse", 1], s: [-0.03, 0.2], b: ["langue", 0.8] }, blase: { y: ["mi", 1], s: [0, 0], b: ["trait", 0.8] }, pense: { y: ["rond", 1, [0.16, -0.18]], s: [0.05, 0.08, 1], b: ["coin", 0.6] }, emerveille: { y: ["etoile", 1], s: [0.1, -0.1], b: ["sourire_ouvert", 0.9], joues: 1 }, amoureux: { y: ["coeur", 1], s: [0.08, -0.1], b: ["sourire", 1], joues: 1 }, dort: { y: ["ferme", 1], s: [0.02, 0], b: ["o", 0.3] },
};
const N = 512, ENCRE = "#1a0f10", cache = new Map();
const bouche = (g, type, k) => {
  const x = 256, y = 388, L = 88 * k; g.lineWidth = 13; g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = ENCRE;
  const gueule = (chemin, langue = 1, dents = 1) => { g.save(); g.fillStyle = "#4a1119"; chemin(); g.fill(); g.clip(); if (langue) { g.fillStyle = "#e2606a"; g.beginPath(); g.ellipse(x, y + 46 * k, L * 0.62, 34 * k, 0, 0, 7); g.fill(); } if (dents) { g.fillStyle = "#fff"; g.fillRect(x - L, y - 60, L * 2, dents); } g.restore(); g.lineWidth = 10; chemin(); g.stroke(); };
  const B = { sourire: () => { g.beginPath(); g.arc(x, y - 40, L * 0.98, 0.22 * Math.PI, 0.78 * Math.PI); g.stroke(); }, triste: () => { g.beginPath(); g.arc(x, y + 62, L * 0.9, 1.24 * Math.PI, 1.76 * Math.PI); g.stroke(); }, trait: () => { g.beginPath(); g.moveTo(x - L * 0.6, y); g.lineTo(x + L * 0.6, y); g.stroke(); },
    coin: () => { g.beginPath(); g.moveTo(x - L * 0.6, y + 10); g.quadraticCurveTo(x + L * 0.2, y + 22, x + L * 0.75, y - 22); g.stroke(); }, zigzag: () => { g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(x - L + (i * L) / 3, y + (i % 2 ? -13 : 13)); g.stroke(); },
    ouverte: () => gueule(() => { g.beginPath(); g.ellipse(x, y + 4, L * 0.62, 34 * k, 0, 0, 7); }, 1, 42), petite: () => gueule(() => { g.beginPath(); g.ellipse(x, y + 2, 34, 15, 0, 0, 7); }, 0, 0), o: () => gueule(() => { g.beginPath(); g.ellipse(x, y + 8, 34 * k, 42 * k, 0, 0, 7); }, 0, 0),
    sourire_ouvert: () => gueule(() => { g.beginPath(); g.moveTo(x - L, y - 34); g.quadraticCurveTo(x, y - 22, x + L, y - 34); g.bezierCurveTo(x + L * 0.95, y + 70, x - L * 0.95, y + 70, x - L, y - 34); g.closePath(); }, 1, 50), cri: () => gueule(() => { g.beginPath(); g.roundRect(x - 70, y - 48, 140, 112, 54); }, 1, 34),
    pleurs: () => gueule(() => { g.beginPath(); g.moveTo(x - L, y + 40); g.bezierCurveTo(x - L * 0.8, y - 50, x + L * 0.8, y - 50, x + L, y + 40); g.quadraticCurveTo(x, y + 20, x - L, y + 40); }, 1, 34), langue: () => { B.zigzag(); g.fillStyle = "#e2606a"; g.beginPath(); g.ellipse(x + 20, y + 28, 22, 30, 0, 0, 7); g.fill(); g.stroke(); },
    dents: () => { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(x - L, y - 28, L * 2, 60, 22); g.fill(); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(x - L, y + 2); g.lineTo(x + L, y + 2); for (let i = -2; i <= 2; i++) { g.moveTo(x + i * L * 0.36, y - 28); g.lineTo(x + i * L * 0.36, y + 32); } g.stroke(); } };
  B[type]();
};
const oeil = (g, cx, cote, [type, k = 1, vise = [0, 0]], regard, cligne) => {
  const y = 250, R = 59 * k; g.save(); g.lineCap = "round"; g.strokeStyle = g.fillStyle = ENCRE; g.lineWidth = 14; const arc = (dy, a, b) => { g.beginPath(); g.arc(cx, y + dy, 48, a, b); g.stroke(); };
  if (cligne && !["arc", "arc_bas", "ferme", "plisse"].includes(type)) type = "ferme";
  if (type === "arc") arc(24, 1.14 * Math.PI, 1.86 * Math.PI); else if (type === "ferme" || type === "arc_bas") arc(-18, 0.16 * Math.PI, 0.84 * Math.PI);
  else if (type === "plisse") { g.beginPath(); g.moveTo(cx - 30 * cote, y - 26); g.lineTo(cx + 26 * cote, y); g.lineTo(cx - 30 * cote, y + 26); g.stroke(); }
  else if (type === "noir" || type === "point") { if (type === "noir") { g.beginPath(); g.ellipse(cx, y, 40, 50, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(cx + 10, y - 16, 9, 0, 7); g.fill(); } else { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(cx, y, 50, 56, 0, 0, 7); g.fill(); g.lineWidth = 9; g.stroke(); g.fillStyle = ENCRE; g.beginPath(); g.arc(cx, y, 11, 0, 7); g.fill(); } }
  else if (type === "coeur") { g.fillStyle = "#f0304c"; g.beginPath(); g.moveTo(cx, y + 46); g.bezierCurveTo(cx - 92, y - 10, cx - 42, y - 72, cx, y - 26); g.bezierCurveTo(cx + 42, y - 72, cx + 92, y - 10, cx, y + 46); g.fill(); g.fillStyle = "#ffffffb0"; g.beginPath(); g.ellipse(cx - 24, y - 22, 9, 13, 0.6, 0, 7); g.fill(); }
  else {
    const G = type === "grand" ? 1.2 : 1, h = R * 1.14 * G; g.beginPath(); g.ellipse(cx, y, R * G, h, 0, 0, 7); g.fillStyle = "#fff"; g.fill(); g.save(); g.clip();
    const px = cx + (vise[0] + regard[0]) * 90 + cote * -5, py = y + (vise[1] + regard[1]) * 90, p = type === "grand" ? 0.4 : 0.64;
    if (type === "etoile") { g.fillStyle = "#ffb800"; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 19 : 44, a = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(cx + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } else { g.fillStyle = "#3a1f14"; g.beginPath(); g.ellipse(px, py, R * p, R * p * 1.12, 0, 0, 7); g.fill(); g.fillStyle = "#0c0607"; g.beginPath(); g.ellipse(px, py, R * p * 0.66, R * p * 0.78, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(px + R * p * 0.34, py - R * p * 0.42, R * p * 0.32, 0, 7); g.arc(px - R * p * 0.36, py + R * p * 0.4, R * p * 0.15, 0, 7); g.fill(); }
    if (type === "mi") { g.fillStyle = "#0000002e"; g.fillRect(cx - 80, y - 80, 160, 80); } g.restore(); g.lineWidth = 8; g.beginPath(); g.ellipse(cx, y, R * G, h, 0, 0, 7); g.stroke();
    if (type === "mi") { g.lineWidth = 15; g.beginPath(); g.moveTo(cx - R - 4, y - 8); g.lineTo(cx + R + 4, y - 8); g.stroke(); g.globalCompositeOperation = "destination-out"; g.fillRect(cx - 80, y - 90, 160, 75); } else { g.lineWidth = 14; g.beginPath(); g.ellipse(cx, y, R * G, h, 0, 1.16 * Math.PI, 1.84 * Math.PI); g.stroke(); }
  }
  g.restore();
};
/** Texture du visage. bouche : remplace la bouche pendant un mot ; cligne : yeux fermés ; regard : [x, y] de -0.3 à 0.3 */
export const visage = (nom, { bouche: b, cligne = false, regard = [0, 0] } = {}) => {
  const V = VISAGES[nom]; if (!V) throw new Error(`visage inconnu « ${nom} ». Choix : ${Object.keys(VISAGES).join(", ")}`);
  const cle = [nom, b, cligne, regard].join(); let t = cache.get(cle); if (t) return t;
  const [c, g] = toile(N);
  if (V.joues) for (const x of [92, 420]) { const d = g.createRadialGradient(x, 338, 4, x, 338, 52); d.addColorStop(0, `rgba(255,80,80,${0.42 * V.joues})`); d.addColorStop(1, "rgba(255,80,80,0)"); g.fillStyle = d; g.fillRect(x - 55, 284, 110, 110); }
  oeil(g, 160, -1, V.y, regard, cligne); oeil(g, 352, 1, V.y, regard, cligne);
  if (V.s) for (const s of [-1, 1]) { const [h, p, seul] = V.s, k = seul && s > 0 ? h + 0.1 : h, q = seul && s > 0 ? -0.12 : p, x = 256 + s * 98, y = 158 - k * 150; g.strokeStyle = ENCRE; g.lineWidth = 21; g.lineCap = "round"; g.beginPath(); g.moveTo(x - s * 42, y + q * 62); g.quadraticCurveTo(x, y - 12, x + s * 44, y - q * 46); g.stroke(); }
  if (b && !["cri", "dents", "pleurs"].includes(V.b[0])) bouche(g, b, b === "ouverte" ? 0.85 : 0.6); else bouche(g, V.b[0], V.b[1]);
  if (V.larme) for (const x of [138, 374]) { g.fillStyle = "#6cc8ff"; g.beginPath(); g.roundRect(x - 13, 284, 26, 150, 13); g.fill(); g.fillStyle = "#ffffff90"; g.beginPath(); g.roundRect(x - 6, 294, 7, 110, 4); g.fill(); }
  if (V.sueur) { g.fillStyle = "#7cd0ff"; g.strokeStyle = "#2a78b0"; g.lineWidth = 5; g.beginPath(); g.moveTo(446, 118); g.bezierCurveTo(482, 168, 470, 196, 446, 196); g.bezierCurveTo(422, 196, 410, 168, 446, 118); g.fill(); g.stroke(); }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cache.set(cle, t); return t;
};
