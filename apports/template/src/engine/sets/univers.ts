// UNIVERS — ajout de la version française : des lieux du monde entier au choix, en plus des décors d'origine.
// Même repère partout : le sujet est près de l'origine, la caméra est côté +Z, le lieu se développe vers -Z,
// des rangées à gauche et à droite laissent la bande |x| < 8 libre pour jouer. Unités : studs (un avatar = 5,2).
// Tout est une fonction de la graine : deux onglets de rendu dessinent exactement le même lieu.
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeCanvas, noiseCanvas, toTexture } from "../tex/textures";
import { groundRelief, rubbleMaterial } from "../tex/relief";
import { vfx, type Vfx } from "../vfx";

type V3 = [number, number, number];
export type LieuParams = Record<string, any>;
type Ctx = { s: THREE.Scene; r: () => number; p: LieuParams; seed: number; fx: Vfx[] };

// ---------------------------------------------------------------- outils
const mat = (color: string, roughness = 0.88, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const mailles = (o: THREE.Object3D) => { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const pose = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], at: V3, rot: V3 = [0, 0, 0], sc: V3 = [1, 1, 1]) => {
  const x = new THREE.Mesh(geo, m); x.position.set(...at); x.rotation.set(...rot); x.scale.set(...sc); g.add(x); return x;
};
const boite = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const choix = <T,>(c: Ctx, a: T[]) => a[Math.floor(c.r() * a.length) % a.length];
const entre = (c: Ctx, a: number, b: number) => a + (b - a) * c.r();

/** sol continu avec grain et relief */
const sol = (c: Ctx, clair: string, sombre: string, o: { cells?: number; grain?: number; repeat?: number; strength?: number; brins?: string } = {}) => {
  const cv = noiseCanvas({ size: 1024, seed: c.seed + 3, dark: sombre, light: clair, baseCells: o.cells ?? 8, octaves: 6, contrast: 1.1, grain: o.grain ?? 0.16 });
  if (o.brins) { // brins d'herbe, paille
    const g = cv.getContext("2d")!; g.strokeStyle = o.brins; g.lineCap = "round";
    for (let i = 0; i < 2600; i++) { const x = c.r() * 1024, y = c.r() * 1024, a = c.r() * 6.28; g.globalAlpha = 0.25 + c.r() * 0.4; g.lineWidth = 1 + c.r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); g.stroke(); }
    g.globalAlpha = 1;
  }
  const n = o.repeat ?? 55;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), groundRelief(cv, c.seed + 4, { repeat: [n, n], strength: o.strength ?? 1.3, cavity: 0.2, roughness: 0.92 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; c.s.add(m); return m;
};
/** bande plate posée sur le sol (route, allée, tapis, sable mouillé) */
const bande = (c: Ctx, x: number, z: number, w: number, l: number, m: THREE.Material, y = 0.03) => {
  const b = new THREE.Mesh(new THREE.PlaneGeometry(w, l), m); b.rotation.x = -Math.PI / 2; b.position.set(x, y, z); b.receiveShadow = true; c.s.add(b); return b;
};
/** répète une pièce le long de -Z, à gauche et à droite */
const rangees = (c: Ctx, o: { x: number; z0: number; z1: number; pas: [number, number]; cotes?: number[]; alea?: number }, f: (cote: number, i: number) => THREE.Object3D) => {
  for (const cote of o.cotes ?? [-1, 1]) {
    let z = o.z0 - (cote > 0 ? o.pas[0] * 0.4 : 0), i = 0;
    while (z > o.z1) {
      const g = mailles(f(cote, i)); g.position.set(cote * (o.x + c.r() * (o.alea ?? 2)), 0, z); c.s.add(g);
      z -= entre(c, o.pas[0], o.pas[1]); i++;
    }
  }
};
/** sème des objets en évitant le couloir de jeu */
const semer = (c: Ctx, n: number, x: [number, number], z: [number, number], couloir: number, f: (i: number) => THREE.Object3D) => {
  for (let i = 0; i < n; i++) {
    let px = entre(c, x[0], x[1]); if (Math.abs(px) < couloir) px = (px < 0 ? -1 : 1) * (couloir + c.r() * (x[1] - couloir));
    const g = mailles(f(i)); g.position.x = px; g.position.z = entre(c, z[0], z[1]); g.rotation.y += c.r() * 6.28; c.s.add(g);
  }
};
const toile = (w: number, h: number, dessin: (g: CanvasRenderingContext2D) => void) => { const { canvas, ctx } = makeCanvas(w, h); dessin(ctx); return toTexture(canvas); };

// ---------------------------------------------------------------- matières
const enduit = (c: Ctx, clair: string, sombre: string, k = 0) => new THREE.MeshStandardMaterial({ roughness: 0.93, map: toTexture(noiseCanvas({ size: 256, seed: c.seed + 20 + k, dark: sombre, light: clair, baseCells: 5, octaves: 5, contrast: 1, grain: 0.14 }), [1, 1]) });
const chaume = (c: Ctx, clair = "#c9a052", sombre = "#7d5a28") => {
  const t = toile(512, 512, (g) => {
    g.fillStyle = sombre; g.fillRect(0, 0, 512, 512);
    const a = new THREE.Color(sombre), b = new THREE.Color(clair), k = new THREE.Color();
    for (let i = 0; i < 5200; i++) { k.copy(a).lerp(b, 0.2 + c.r() * 0.8); g.strokeStyle = "#" + k.getHexString(); g.lineWidth = 1 + c.r() * 2.4; const x = c.r() * 512, y = c.r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (c.r() - 0.5) * 8, y + 30 + c.r() * 34); g.stroke(); }
    g.fillStyle = "rgba(50,28,8,0.34)"; for (let y = 0; y < 512; y += 102) g.fillRect(0, y, 512, 12);
  });
  t.repeat.set(3, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
};
const tole = (c: Ctx, couleur: string, rouille = 0.4) => {
  const t = toile(256, 256, (g) => {
    for (let x = 0; x < 256; x += 16) { const d = g.createLinearGradient(x, 0, x + 16, 0), k = new THREE.Color(couleur); d.addColorStop(0, "#" + k.clone().multiplyScalar(0.62).getHexString()); d.addColorStop(0.5, "#" + k.clone().multiplyScalar(1.15).getHexString()); d.addColorStop(1, "#" + k.clone().multiplyScalar(0.62).getHexString()); g.fillStyle = d; g.fillRect(x, 0, 16, 256); }
    for (let i = 0; i < 60 * rouille; i++) { g.fillStyle = `rgba(130,62,24,${0.12 + c.r() * 0.3})`; g.beginPath(); g.ellipse(c.r() * 256, c.r() * 256, 4 + c.r() * 18, 8 + c.r() * 34, 0, 0, 7); g.fill(); }
  });
  t.repeat.set(2, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0.15 });
};
/** façade : mur + fenêtres + porte, dessinés à plat */
const facade = (c: Ctx, o: { w: number; h: number; mur: string; cadre: string; vitre: string; allume?: string; taux?: number; cols: number; etages: number; porte?: string; bande?: string; balcon?: string; plein?: boolean }) =>
  toile(512, 512, (g) => {
    const S = 512; g.fillStyle = o.mur; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 260; i++) { g.fillStyle = c.r() < 0.5 ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.045)"; g.fillRect(c.r() * S, c.r() * S, 20 + c.r() * 90, 6 + c.r() * 50); }
    const d = g.createLinearGradient(0, S * 0.75, 0, S); d.addColorStop(0, "rgba(60,30,10,0)"); d.addColorStop(1, "rgba(60,30,10,0.32)"); g.fillStyle = d; g.fillRect(0, S * 0.75, S, S * 0.25);
    const H = S / o.etages, W = S / o.cols;
    for (let e = 0; e < o.etages; e++) {
      if (o.bande) { g.fillStyle = o.bande; g.fillRect(0, (e + 1) * H - 8, S, 8); }
      for (let a = 0; a < o.cols; a++) {
        const bas = e === o.etages - 1, milieu = a === Math.floor(o.cols / 2), x = a * W, y = e * H;
        const ww = W * (o.plein ? 0.84 : 0.5), hh = H * (o.plein ? 0.74 : 0.46), fx = x + (W - ww) / 2, fy = y + H * (o.plein ? 0.13 : 0.22);
        if (bas && milieu && o.porte) { const pw = W * 0.5, ph = H * 0.78; g.fillStyle = o.cadre; g.fillRect(x + (W - pw) / 2 - 7, S - ph - 7, pw + 14, ph + 7); g.fillStyle = o.porte; g.fillRect(x + (W - pw) / 2, S - ph, pw, ph); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x + W / 2 - 2, S - ph, 4, ph); continue; }
        g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(fx - 3, fy - 2, ww + 12, hh + 12);
        g.fillStyle = o.cadre; g.fillRect(fx - 6, fy - 6, ww + 12, hh + 12);
        g.fillStyle = c.r() < (o.taux ?? 0) ? o.allume ?? "#ffd890" : o.vitre; g.fillRect(fx, fy, ww, hh);
        g.fillStyle = "rgba(255,255,255,0.16)"; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + ww * 0.55, fy); g.lineTo(fx + ww * 0.15, fy + hh); g.lineTo(fx, fy + hh); g.fill();
        if (!o.plein) { g.fillStyle = o.cadre; g.fillRect(fx + ww / 2 - 2.5, fy, 5, hh); }
        if (o.balcon && !bas) { g.fillStyle = o.balcon; g.fillRect(fx - 16, fy + hh * 0.72, ww + 32, 5); for (let q = 0; q <= 8; q++) g.fillRect(fx - 16 + (q * (ww + 28)) / 8, fy + hh * 0.72, 4, hh * 0.5); g.fillRect(fx - 16, fy + hh * 1.2, ww + 32, 9); }
      }
    }
  });
const toitPrisme = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g; g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5, -0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0.5, 1, 1, 0, 1, 0, 1, 1], 2));
  g.setIndex([0, 1, 2, 4, 3, 5, 0, 2, 5, 0, 5, 3, 1, 4, 5, 1, 5, 2]); g = g.toNonIndexed(); g.computeVertexNormals(); return g; }; })();

// ---------------------------------------------------------------- pièces
const caseRonde = (c: Ctx, ray: number, h: number, mur: THREE.Material, toit: THREE.Material, frise: string) => {
  const g = new THREE.Group();
  pose(g, new THREE.CylinderGeometry(ray, ray * 1.04, h, 22), mur, [0, h / 2, 0]);
  pose(g, new THREE.CylinderGeometry(ray * 1.05, ray * 1.06, 0.5, 22), mat(frise), [0, h * 0.62, 0]);
  pose(g, new THREE.ConeGeometry(ray * 1.5, ray * 1.35, 20), toit, [0, h + ray * 0.56, 0]);
  pose(g, new THREE.ConeGeometry(ray * 0.42, ray * 0.5, 12), toit, [0, h + ray * 1.22, 0]);
  return g;
};
const porteCase = (g: THREE.Group, ray: number, vers: number, h = 4.6) => {
  const d = new THREE.Group(); pose(d, boite(2.9, h + 0.4, 0.5), mat("#5a3a20"), [0, (h + 0.4) / 2, ray * 1.0]); pose(d, boite(2.2, h, 0.6), mat("#1e120b"), [0, h / 2, ray * 1.02]); d.rotation.y = vers; g.add(d);
};
const baobab = (c: Ctx, k = 1) => {
  const g = new THREE.Group(), ec = mat("#8a7260", 1), fe = mat("#6f8a3a", 1, { flatShading: true });
  pose(g, new THREE.CylinderGeometry(2.6 * k, 4.0 * k, 15 * k, 11), ec, [0, 7.5 * k, 0]);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + c.r() * 0.3, l = (6 + c.r() * 4) * k, b = new THREE.Group(); pose(b, new THREE.CylinderGeometry(0.35 * k, 1.1 * k, l, 7), ec, [0, l / 2, 0]); pose(b, new THREE.IcosahedronGeometry((2.1 + c.r()) * k, 0), fe, [0, l, 0], [0, c.r() * 3, 0], [1.4, 0.65, 1.4]); b.position.y = 14 * k; b.rotation.set(0, a, 0.75 + c.r() * 0.35, "YXZ"); g.add(b); }
  return g;
};
const palmier = (c: Ctx, h = 14, feuille = "#4f8a34") => {
  const g = new THREE.Group(), ec = mat("#8b6a44", 1), fe = mat(feuille, 0.8, { side: THREE.DoubleSide, flatShading: true }), pench = (c.r() - 0.5) * 0.24;
  let x = 0, y = 0; const n = 6; for (let i = 0; i < n; i++) { const l = h / n, a = pench * i; pose(g, new THREE.CylinderGeometry(0.42 - i * 0.03, 0.56 - i * 0.03, l * 1.06, 8), ec, [x + (Math.sin(a) * l) / 2, y + (Math.cos(a) * l) / 2, 0], [0, 0, -a]); x += Math.sin(a) * l; y += Math.cos(a) * l; }
  const palme = new THREE.ConeGeometry(0.75, 6.6, 4); palme.scale(1, 1, 0.18); palme.translate(0, 3.1, 0);
  for (let i = 0; i < 11; i++) { const b = new THREE.Group(); pose(b, palme, fe, [0, 0, 0]); b.position.set(x, y, 0); b.rotation.set(0, i * 0.571 + c.r() * 0.3, -(1.15 + (i % 3) * 0.36), "YXZ"); g.add(b); }
  for (let i = 0; i < 3; i++) pose(g, new THREE.SphereGeometry(0.42, 8, 6), ec, [x + Math.cos(i * 2.1) * 0.55, y - 0.45, Math.sin(i * 2.1) * 0.55]);
  return g;
};
const arbre = (c: Ctx, feuille: string, tronc = "#6a4a30", k = 1) => {
  const g = new THREE.Group(), fe = mat(feuille, 0.95, { flatShading: true }), h = (6 + c.r() * 3) * k;
  pose(g, new THREE.CylinderGeometry(0.5 * k, 0.8 * k, h, 7), mat(tronc, 1), [0, h / 2, 0]);
  for (let i = 0; i < 5; i++) pose(g, new THREE.IcosahedronGeometry((2.5 + c.r() * 1.2) * k, 1), fe, [Math.cos(i * 1.26) * 1.9 * k * (i ? 1 : 0), h + (i ? c.r() * 1.4 : 2) * k, Math.sin(i * 1.26) * 1.9 * k * (i ? 1 : 0)], [c.r() * 3, c.r() * 3, 0]);
  return g;
};
const sapin = (c: Ctx, feuille: string, neige: boolean, k = 1) => {
  const g = new THREE.Group(), fe = mat(feuille, 0.95, { flatShading: true }), bl = mat("#f4f8ff", 0.9, { flatShading: true });
  pose(g, new THREE.CylinderGeometry(0.4 * k, 0.6 * k, 3 * k, 6), mat("#5a3f2a"), [0, 1.5 * k, 0]);
  for (let i = 0; i < 4; i++) { const ry = (3.4 - i * 0.75) * k, y = (3.6 + i * 2.3) * k; pose(g, new THREE.ConeGeometry(ry, 3.8 * k, 9), fe, [0, y, 0], [0, i, 0]); if (neige) pose(g, new THREE.ConeGeometry(ry * 0.72, 2.6 * k, 9), bl, [0, y + 0.72 * k, 0], [0, i, 0]); }
  return g;
};
const rocher = (c: Ctx, couleur: string, t: number) => { const g = new THREE.Group(); pose(g, new THREE.DodecahedronGeometry(t, 0), mat(couleur, 1, { flatShading: true }), [0, t * 0.35, 0], [c.r(), c.r() * 3, c.r()], [1, 0.7, 1.1]); return g; };
const voiture = (c: Ctx, couleur: string) => {
  const g = new THREE.Group(), m = mat(couleur, 0.35), v = mat("#1c2730", 0.15), n = mat("#15151a");
  pose(g, boite(4.6, 1.7, 10), m, [0, 1.75, 0]); pose(g, boite(4.1, 1.6, 5.4), v, [0, 3.3, -0.3]); pose(g, boite(4.2, 0.3, 5.0), m, [0, 4.2, -0.3]);
  for (const x of [-2.2, 2.2]) for (const z of [-3, 3]) pose(g, new THREE.CylinderGeometry(1.05, 1.05, 0.7, 14), n, [x, 1.05, z], [0, 0, Math.PI / 2]);
  for (const x of [-1.6, 1.6]) { pose(g, boite(0.9, 0.5, 0.1), mat("#fff6d8", 0.3, { emissive: "#fff0c0", emissiveIntensity: 0.5 }), [x, 1.9, 5.03]); pose(g, boite(0.9, 0.5, 0.1), mat("#c02018"), [x, 1.9, -5.03]); }
  return g;
};
const moto = (c: Ctx, couleur: string) => {
  const g = new THREE.Group(), n = mat("#17171a"), m = mat(couleur, 0.4);
  for (const z of [-1.7, 1.7]) pose(g, new THREE.TorusGeometry(0.82, 0.2, 7, 16), n, [0, 1, z], [0, Math.PI / 2, 0]);
  pose(g, boite(0.7, 0.8, 1.7), m, [0, 2, 0.4]); pose(g, boite(0.7, 0.3, 2.1), n, [0, 2.3, -1.1]); pose(g, boite(0.4, 0.8, 1.2), mat("#777c84", 0.4), [0, 1.2, 0]); pose(g, boite(2.1, 0.16, 0.16), n, [0, 3.1, 1.2]); pose(g, boite(0.2, 1.9, 0.2), n, [0, 2.1, 1.45], [-0.3, 0, 0]);
  return g;
};
const lampadaire = (h = 13, allume = false) => { const g = new THREE.Group(), n = mat("#3a3f47", 0.5); pose(g, new THREE.CylinderGeometry(0.16, 0.26, h, 8), n, [0, h / 2, 0]); pose(g, boite(3, 0.22, 0.3), n, [1.3, h, 0]); pose(g, boite(1.4, 0.2, 0.6), mat("#fff4d4", 0.4, { emissive: "#ffe2a0", emissiveIntensity: allume ? 3 : 0.15 }), [2.4, h - 0.16, 0]); return g; };
const etal = (c: Ctx, a: string, b: string) => {
  const g = new THREE.Group(), bois = mat("#7a5230", 1), t = toile(256, 64, (q) => { for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? a : b; q.fillRect(i * 32, 0, 32, 64); } });
  for (const x of [-3.4, 3.4]) for (const z of [-2, 2]) pose(g, boite(0.26, z > 0 ? 6.6 : 7.6, 0.26), bois, [x, z > 0 ? 3.3 : 3.8, z]);
  pose(g, boite(8, 0.16, 5.4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), [0, 7.15, 0], [0.22, 0, 0]);
  pose(g, boite(7.4, 0.3, 3), bois, [0, 2.4, 0.6]); pose(g, boite(7.4, 2.2, 0.2), mat("#94683e"), [0, 1.2, 2]);
  const fruits = ["#e0522a", "#f0b020", "#5c9a34", "#c22a3a", "#f07c1e", "#7a3a7e"];
  for (let k = 0; k < 4; k++) { const col = mat(choix(c, fruits), 0.6), x = -2.7 + k * 1.8; pose(g, new THREE.CylinderGeometry(0.82, 0.6, 0.6, 12), mat("#c89a58"), [x, 2.85, 0.8]); for (let i = 0; i < 9; i++) pose(g, new THREE.IcosahedronGeometry(0.27, 1), col, [x + Math.cos(i * 0.9) * 0.45 * (i < 8 ? 1 : 0), 3.25 + (i > 5 ? 0.3 : 0), 0.8 + Math.sin(i * 0.9) * 0.45 * (i < 8 ? 1 : 0)]); }
  return g;
};
const jarre = (couleur: string, k = 1) => { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(0.95 * k, 14, 10), mat(couleur), [0, 0.85 * k, 0], [0, 0, 0], [1, 0.95, 1]); pose(g, new THREE.CylinderGeometry(0.5 * k, 0.42 * k, 0.5 * k, 14), mat(couleur), [0, 1.9 * k, 0]); return g; };
const collines = (c: Ctx, couleur: string, n = 9, z = -330, h = 34) => { for (let i = 0; i < n; i++) { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(1, 18, 10), mat(couleur, 1), [0, 0, 0], [0, 0, 0], [70 + c.r() * 60, h * (0.6 + c.r() * 0.8), 50]); g.position.set((i - n / 2) * 92 + c.r() * 40, -4, z - c.r() * 80); c.s.add(g); } };

// ---------------------------------------------------------------- les lieux
type Lieu = (c: Ctx) => void;

/** Afrique : village de cases rondes, sol de latérite, greniers, baobab */
const villageAfricain: Lieu = (c) => {
  const p = c.p; sol(c, p.sol ?? "#c98a58", p.solSombre ?? "#96552f", { cells: 6, repeat: 45 });
  const murs = [enduit(c, "#c08a5c", "#8d5a36"), enduit(c, "#b5764a", "#7c4826", 1), enduit(c, "#d0a67a", "#a07248", 2)], toit = chaume(c), fr = ["#f0e6d0", "#7a2a1a", "#2a1a12"];
  rangees(c, { x: 15, z0: 2, z1: -150, pas: [17, 23], alea: 5 }, (cote, i) => { const ray = entre(c, 4.6, 6.2), g = caseRonde(c, ray, entre(c, 6.4, 7.4), murs[i % 3], toit, fr[i % 3]); porteCase(g, ray, cote < 0 ? 1.15 : -1.15); return g; });
  rangees(c, { x: 33, z0: -14, z1: -170, pas: [19, 27], alea: 9 }, (_, i) => caseRonde(c, entre(c, 4, 5.6), 6.4, murs[(i + 1) % 3], toit, fr[(i + 1) % 3]));
  semer(c, 5, [-26, 26], [-60, -18], 12, () => { const g = new THREE.Group(); for (let k = 0; k < 4; k++) pose(g, boite(0.4, 1.8, 0.4), mat("#5a3a20"), [k % 2 ? 1 : -1, 0.9, k > 1 ? 1 : -1]); pose(g, new THREE.CylinderGeometry(1.9, 1.6, 3.6, 14), murs[2], [0, 3.6, 0]); pose(g, new THREE.ConeGeometry(2.7, 2.4, 14), toit, [0, 6.5, 0]); return g; });
  const b = mailles(baobab(c, p.baobab ?? 1.25)); b.position.set(p.baobabX ?? 4, 0, -66); c.s.add(b);
  semer(c, 9, [-70, 70], [-160, -50], 30, () => arbre(c, choix(c, ["#5f8a38", "#7a9440", "#4a7a34"]), "#6a4a30", 1.2));
  semer(c, 7, [-11, 11], [-26, -3], 8.6, () => jarre(choix(c, ["#8a4a2a", "#a05a34", "#5a3020"]), 0.8 + c.r() * 0.5));
  semer(c, 24, [-60, 60], [-110, 4], 9, () => { const g = new THREE.Group(), m = mat("#a8974a", 1, { flatShading: true }); for (let i = 0; i < 6; i++) pose(g, new THREE.ConeGeometry(0.16, 1.5 + c.r(), 4), m, [(c.r() - 0.5) * 1.1, 0.6, (c.r() - 0.5) * 1.1], [(c.r() - 0.5) * 0.6, 0, (c.r() - 0.5) * 0.6]); return g; });
  collines(c, "#a9905c", 8, -300, 20);
};

/** Afrique : marché, étals à auvents, boutiques à toit de tôle */
const marcheAfricain: Lieu = (c) => {
  sol(c, "#c79468", "#97613c", { cells: 7, repeat: 50 }); const coul: [string, string][] = [["#d8402a", "#f6ead2"], ["#1f7a5a", "#f2c438"], ["#2a5aa8", "#f2efe6"], ["#f08a24", "#7a2a6a"]];
  rangees(c, { x: 11.5, z0: 0, z1: -90, pas: [10, 12], alea: 1 }, (cote, i) => { const [a, b] = coul[(i + (cote > 0 ? 2 : 0)) % 4], g = etal(c, a, b), o = new THREE.Group(); g.rotation.y = cote < 0 ? Math.PI / 2 : -Math.PI / 2; o.add(g); return o; });
  const murs = ["#e2b45c", "#4f9a9a", "#d8785a", "#e8dcc0", "#7aa05a"];
  rangees(c, { x: 27, z0: 2, z1: -130, pas: [17, 20], alea: 2 }, (cote, i) => { const w = entre(c, 13, 17), h = entre(c, 9, 12), g = new THREE.Group(), f = new THREE.MeshStandardMaterial({ roughness: 0.92, map: facade(c, { w, h, mur: murs[(i + (cote > 0 ? 2 : 0)) % 5], cadre: "#f4ecd8", vitre: "#3a4a4e", cols: 3, etages: 1, porte: "#5a3a24", taux: c.p.allume ?? 0.1 }) }), u = mat(murs[(i + (cote > 0 ? 2 : 0)) % 5]);
    pose(g, boite(12, h, w), cote < 0 ? [f, u, u, u, u, u] : [u, f, u, u, u, u], [0, h / 2, 0]); pose(g, boite(15, 0.3, w + 2.4), tole(c, choix(c, ["#9aa2a6", "#b0664a", "#7f9aa8"])), [-cote * 0.8, h + 0.7, 0], [0, 0, cote * 0.08]); return g; });
  semer(c, 16, [-8, 8], [-70, -6], 7.2, () => { const g = new THREE.Group(), k = choix(c, ["#c8a060", "#e8e0d0", "#b88a4a"]); pose(g, new THREE.SphereGeometry(1, 10, 8), mat(k), [0, 0.8, 0], [0, 0, 0], [1, 1.1, 0.8]); return g; });
  semer(c, 8, [-50, 50], [-130, -30], 38, () => palmier(c, entre(c, 15, 20)));
  const o = mailles(arbre(c, "#4f8238", "#6a4a30", 2)); o.position.set(-2, 0, -100); c.s.add(o);
  collines(c, "#9c9a6a", 8, -300, 18);
};

/** Afrique : grande rue d'une ville, immeubles colorés, motos, taxis jaunes */
const rueAfricaine: Lieu = (c) => {
  sol(c, "#b98a64", "#8a5c3e", { cells: 8, repeat: 60 }); bande(c, 0, -150, 17, 420, new THREE.MeshStandardMaterial({ roughness: 0.95, map: toTexture(noiseCanvas({ size: 512, seed: c.seed + 9, dark: "#4e4a4a", light: "#6e6864", baseCells: 10, grain: 0.2 }), [3, 60]) }));
  const murs = ["#e8c070", "#d87a5a", "#78b0a8", "#efe2c8", "#c8d08a", "#e09aa0", "#88a8d0"], toits = ["#9aa2a6", "#a8583c", "#6a8aa0"];
  rangees(c, { x: 22, z0: 4, z1: -220, pas: [17.5, 21], alea: 2 }, (cote, i) => {
    const n = 1 + Math.floor(c.r() * 3), w = entre(c, 14, 17.5), h = n * 8 + 2, mur = murs[(i * 2 + (cote > 0 ? 3 : 0)) % 7], g = new THREE.Group(), u = mat(mur);
    const f = new THREE.MeshStandardMaterial({ roughness: 0.92, map: facade(c, { w, h, mur, cadre: "#f7f0e0", vitre: "#2f4148", cols: 3, etages: n, porte: choix(c, ["#2a6a8a", "#7a3a20", "#2f6a3a"]), taux: c.p.allume ?? 0.1, balcon: n > 1 ? "#f2ead8" : undefined, bande: "#00000018" }) });
    pose(g, boite(14, h, w), cote < 0 ? [f, u, u, u, u, u] : [u, f, u, u, u, u], [0, h / 2, 0]);
    if (c.r() < 0.55) pose(g, boite(15.5, 0.35, w + 1.6), tole(c, choix(c, toits)), [0, h + 0.6, 0], [0, 0, cote * 0.07]); else { pose(g, boite(14.6, 1.1, w + 0.6), u, [0, h + 0.4, 0]); pose(g, new THREE.CylinderGeometry(1.3, 1.3, 2.6, 14), mat("#20242a"), [2, h + 2.2, 3]); }
    pose(g, boite(3.6, 0.2, w * 0.8), mat(choix(c, ["#d8402a", "#2a5aa8", "#1f7a5a", "#f0a020"])), [-cote * 8.4, 6.6, 0], [0, 0, cote * 0.16]); return g; });
  for (const [x, z, k, col] of [[-5, -34, 0, "#f2b81c"], [5.2, -58, Math.PI, "#f2b81c"], [-5, -92, 0, "#e8e6e0"]] as [number, number, number, string][]) { const v = mailles(voiture(c, col)); v.position.set(x, 0, z); v.rotation.y = k; c.s.add(v); }
  semer(c, 7, [-12.5, 12.5], [-70, -8], 10.4, () => moto(c, choix(c, ["#c8281e", "#1e4aa8", "#e8b020", "#1a1a1c"])));
  rangees(c, { x: 11.5, z0: -20, z1: -200, pas: [34, 34], alea: 0 }, (cote) => { const g = lampadaire(14, c.p.nuit); g.rotation.y = cote < 0 ? 0 : Math.PI; const o = new THREE.Group(); o.add(g); return o; });
  semer(c, 9, [-46, 46], [-200, -10], 37, () => palmier(c, entre(c, 18, 24)));
};

/** Monde : grande ville moderne, tours de verre, taxis */
const villeModerne: Lieu = (c) => {
  sol(c, "#a9a9ac", "#8c8c90", { cells: 12, repeat: 70, strength: 0.6 }); const asph = new THREE.MeshStandardMaterial({ roughness: 0.9, map: toile(256, 512, (g) => { g.fillStyle = "#45464c"; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 2500; i++) { g.fillStyle = c.r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.09)"; g.fillRect(c.r() * 256, c.r() * 512, 3, 3); } g.fillStyle = "#e8e6de"; g.fillRect(125, 60, 7, 250); g.fillStyle = "#e8e6de"; g.fillRect(6, 0, 5, 512); g.fillRect(245, 0, 5, 512); }) });
  asph.map!.repeat.set(1, 30); bande(c, 0, -190, 19, 520, asph);
  for (const x of [-13.5, 13.5]) { const k = pose(new THREE.Group(), boite(8, 0.5, 520), mat("#c4c4c6"), [x, 0.25, -190]); k.receiveShadow = true; c.s.add(k); }
  for (let i = 0; i < 7; i++) bande(c, -8 + i * 2.7, -16, 1.5, 7, mat("#eceae2"), 0.05);
  const tons = [["#7aa2c0", "#3a566c"], ["#c9b8a0", "#4a5a66"], ["#8f9aa8", "#2e4254"], ["#b86a50", "#35454e"], ["#dcdcd8", "#48626e"], ["#5f7f8f", "#24384a"]];
  rangees(c, { x: 27, z0: 6, z1: -330, pas: [20, 24], alea: 2 }, (cote, i) => { const [mur, v] = tons[(i + (cote > 0 ? 3 : 0)) % 6], h = entre(c, 34, 92), w = entre(c, 16, 20), n = Math.round(h / 6), g = new THREE.Group(), u = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1, map: facade(c, { w, h, mur, cadre: mur, vitre: v, allume: "#ffe0a0", taux: c.p.allume ?? 0.08, cols: 5, etages: Math.max(4, Math.round(n / 1.5)), plein: true }) }), t = mat(mur);
    if (c.p.nuit) { u.emissiveMap = u.map; u.emissive = new THREE.Color("#ffd89a"); u.emissiveIntensity = 0.35; }
    pose(g, boite(19, h, w), [u, u, t, t, u, u], [0, h / 2, 0]); pose(g, boite(19.6, 5.4, w + 0.6), mat("#2c333b", 0.4), [0, 2.7, 0]); pose(g, boite(2.6, 0.3, w * 0.8), mat(choix(c, ["#c8342c", "#2a6aa0", "#2f7a52", "#e0a028"])), [-cote * 10.6, 5.6, 0]); pose(g, boite(7, 3.5, 7), t, [0, h + 1.7, 0]); return g; });
  for (const [x, z, k, col] of [[-4.6, -36, 0, "#f4c020"], [4.6, -54, Math.PI, "#c02a24"], [-4.6, -78, 0, "#e8e8ea"], [4.6, -96, Math.PI, "#f4c020"], [-4.6, -120, 0, "#2a4a80"]] as [number, number, number, string][]) { const v = mailles(voiture(c, col)); v.position.set(x, 0, z); v.rotation.y = k; c.s.add(v); }
  rangees(c, { x: 10.8, z0: -8, z1: -240, pas: [32, 32], alea: 0 }, (cote) => { const o = new THREE.Group(), g = lampadaire(14, c.p.nuit); g.position.y = 0.4; g.rotation.y = cote < 0 ? 0 : Math.PI; o.add(g); return o; });
  rangees(c, { x: 15.2, z0: -20, z1: -220, pas: [32, 32], alea: 0 }, () => arbre(c, "#5d8f45", "#5a4232", 0.85));
};

/** Monde : quartier résidentiel, maisons à pelouse */
const quartier: Lieu = (c) => {
  sol(c, "#86b458", "#5f8f3e", { cells: 10, brins: "#a8cc72", repeat: 60 }); const asph = new THREE.MeshStandardMaterial({ roughness: 0.95, map: toTexture(noiseCanvas({ size: 256, seed: 8, dark: "#55565a", light: "#6c6d70", baseCells: 12, grain: 0.2 }), [4, 80]) }); bande(c, 0, -150, 16, 460, asph);
  for (const x of [-10.4, 10.4]) bande(c, x, -150, 4, 460, mat("#cfcabf"), 0.05);
  const murs = ["#f0e6d2", "#b8d0dc", "#e8c8a0", "#d89a88", "#c4d4b0"], toits = ["#8a4636", "#4a5866", "#6a5040"];
  rangees(c, { x: 29, z0: 2, z1: -230, pas: [26, 30], alea: 3 }, (cote, i) => { const mur = murs[(i + (cote > 0 ? 2 : 0)) % 5], w = entre(c, 17, 20), h = 11, g = new THREE.Group(), u = mat(mur), f = new THREE.MeshStandardMaterial({ roughness: 0.9, map: facade(c, { w, h, mur, cadre: "#ffffff", vitre: "#4a6474", cols: 3, etages: 2, porte: choix(c, ["#a8342a", "#2a5a7a", "#3a6a3a"]), taux: c.p.allume ?? 0.1 }) });
    pose(g, boite(15, h, w), cote < 0 ? [f, u, u, u, u, u] : [u, f, u, u, u, u], [0, h / 2, 0]); pose(g, toitPrisme(), mat(choix(c, toits)), [0, h, 0], [0, 0, 0], [17.5, 7, w + 2]); pose(g, boite(1.8, 5, 1.8), mat("#9a5a48"), [2, h + 5, w * 0.25]); pose(g, boite(6, 0.15, 3.2), mat("#cfcabf"), [-cote * 10.4, 0.06, 0]); for (let k = -3; k <= 3; k++) if (k) pose(g, new THREE.IcosahedronGeometry(1.1, 1), mat("#4f8a3a", 1, { flatShading: true }), [-cote * 8.7, 0.8, k * 2.5]); return g; });
  semer(c, 16, [-80, 80], [-210, -8], 46, () => arbre(c, choix(c, ["#4f8f3c", "#6aa048", "#7aa83a"]), "#6a4a34", 1.2));
  rangees(c, { x: 14.5, z0: -14, z1: -200, pas: [28, 28], alea: 0 }, () => arbre(c, "#5f9a44", "#6a4a34", 0.75)); const v = mailles(voiture(c, "#2f6aa8")); v.position.set(-5, 0, -48); c.s.add(v); collines(c, "#8fae84", 8, -330, 24);
};

/** Monde : plage tropicale, mer animée, parasols, pirogues */
const plage: Lieu = (c) => {
  sol(c, c.p.sol ?? "#f2dcae", "#d4b47e", { cells: 7, repeat: 40, strength: 1 });
  const eau = vfx.get("water")({ pos: [0, 0.14, -232], size: [1200, 400], deep: c.p.mer ?? "#2f9fb8", light: "#7fd6d8", lineAmount: 0.4, scale: 0.16, ...(c.p.eau ?? {}) }, c.seed); c.s.add(eau.object); c.fx.push(eau);
  bande(c, 0, -29, 1200, 9, mat("#c9a877", 0.6), 0.04); const ec = new THREE.MeshBasicMaterial({ color: "#f6fcfc", transparent: true, opacity: 0.8 }); bande(c, 0, -32.6, 1200, 1.4, ec, 0.17);
  semer(c, 9, [-46, 46], [-22, 4], 13, () => palmier(c, entre(c, 14, 20)));
  const par = [["#e2402e", "#fff6e4"], ["#1f7aa8", "#fff6e4"], ["#f2b420", "#e2402e"]];
  for (const [x, z, k] of [[-10, -12, 0], [10.5, -17, 1], [-21, -19, 2], [22, -9, 0]]) { const g = new THREE.Group(), [a, b] = par[k], t = toile(256, 32, (q) => { for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? a : b; q.fillRect(i * 32, 0, 32, 32); } }); pose(g, new THREE.CylinderGeometry(0.12, 0.12, 8, 8), mat("#f2eee2"), [0, 4, 0]); pose(g, new THREE.ConeGeometry(4, 1.9, 16, 1, true), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }), [0, 7.9, 0]); pose(g, boite(2.4, 0.12, 5), mat(a), [2.6, 0.12, 1]); g.position.set(x, 0, z); g.rotation.z = 0.06; c.s.add(mailles(g)); }
  for (const [x, z, col] of [[-17, -40, "#2a6aa8"], [24, -52, "#c8402a"], [3, -78, "#e0a828"]] as [number, number, string][]) { const g = new THREE.Group(); pose(g, boite(2.6, 1.3, 11), mat(col), [0, 0.7, 0]); for (const s of [-1, 1]) pose(g, new THREE.ConeGeometry(1.3, 4, 4), mat(col), [0, 0.9, s * 7], [(s * Math.PI) / 2, Math.PI / 4, 0], [1, 1, 0.5]); pose(g, boite(2.8, 0.3, 11.2), mat("#f4ead0"), [0, 1.4, 0]); g.position.set(x, 0, z); g.rotation.y = 1.1 + x * 0.02; c.s.add(mailles(g)); }
  semer(c, 10, [-60, 60], [-27, 6], 14, () => rocher(c, "#a89a84", 0.8 + c.r() * 1.2));
  for (const [x, h] of [[-150, 30], [130, 40], [190, 24]]) { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(1, 16, 9), mat("#5f8f6a", 1), [0, 0, 0], [0, 0, 0], [60, h, 30]); g.position.set(x, 0, -380); c.s.add(g); }
};

/** Monde : forêt, clairière et sentier */
const foret: Lieu = (c) => {
  const magie = c.p.magique === true; sol(c, magie ? "#4a7a6a" : "#7da24e", magie ? "#2a4a4c" : "#4f7434", { cells: 9, brins: magie ? "#7ac0a0" : "#a6c468", repeat: 50 });
  bande(c, 0, -80, 8, 240, new THREE.MeshStandardMaterial({ roughness: 1, map: toTexture(noiseCanvas({ size: 256, seed: 4, dark: "#7a5a3a", light: "#a8845a", baseCells: 8, grain: 0.2 }), [1, 24]) }));
  const fe = magie ? ["#3a8a8a", "#7a5ab0", "#3aa07a"] : ["#4a7f34", "#5f9440", "#3a6a30", "#7ea044"];
  semer(c, 74, [-72, 72], [-170, 2], 12, () => (c.r() < 0.3 && !magie ? sapin(c, "#35602e", false, 1.3 + c.r() * 0.7) : arbre(c, choix(c, fe), "#5a4030", 1.2 + c.r() * 1.1)));
  semer(c, 34, [-30, 30], [-70, 3], 7.5, () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) pose(g, new THREE.IcosahedronGeometry(0.8 + c.r() * 0.5, 1), mat(choix(c, fe), 1, { flatShading: true }), [i - 1, 0.6, c.r()]); return g; });
  semer(c, 18, [-18, 18], [-50, 1], 6.2, () => { const g = new THREE.Group(), k = magie ? "#6af0d8" : choix(c, ["#c8342a", "#d89a4a"]); pose(g, new THREE.CylinderGeometry(0.18, 0.24, 0.9, 8), mat("#f2e8d8"), [0, 0.45, 0]); pose(g, new THREE.SphereGeometry(0.62, 12, 6, 0, 6.29, 0, 1.6), mat(k, 0.6, magie ? { emissive: k, emissiveIntensity: 1.6 } : {}), [0, 0.8, 0]); return g; });
  semer(c, 9, [-24, 24], [-60, 0], 9, () => rocher(c, "#8a8a80", 1 + c.r() * 1.4));
};

/** Orient et désert : dunes, maisons d'adobe, coupoles, pyramides */
const desert: Lieu = (c) => {
  sol(c, "#e8c282", "#c2904e", { cells: 5, repeat: 36, strength: 1.5 }); const sable = enduit(c, "#e8c284", "#cc9a58");
  for (let i = 0; i < 11; i++) { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(1, 20, 10), sable, [0, 0, 0], [0, c.r(), 0], [50 + c.r() * 40, 7 + c.r() * 9, 26]); g.position.set((i - 5) * 46, -2, -130 - c.r() * 120); c.s.add(g); }
  if (c.p.pyramides !== false) for (const [x, z, k] of [[-64, -250, 70], [46, -300, 92], [130, -260, 48]]) { const m = rubbleMaterial({ seed: 5, size: 512, light: "#e2bb7c", dark: "#c09452", mortar: "#8a6434", repeat: [5, 4], strength: 2, courses: { rows: 22, width: [1.5, 3], rowVar: 0.1, joint: 0.1, round: 0.1, wobble: 0.05 } }).material, g = new THREE.Group(); pose(g, new THREE.ConeGeometry(k * 0.9, k, 4), m, [0, k / 2 - 1, 0], [0, 0.55, 0]); g.position.set(x, 0, z); c.s.add(mailles(g)); }
  const murs = [enduit(c, "#e0b880", "#c0925a", 1), enduit(c, "#f0e2c6", "#d4bc94", 2), enduit(c, "#cc9a66", "#a87444", 3)];
  if (c.p.maisons !== false) rangees(c, { x: 17, z0: 0, z1: -105, pas: [15, 19], alea: 3 }, (cote, i) => { const g = new THREE.Group(), h = entre(c, 8, 13), w = entre(c, 11, 14), m = murs[i % 3]; pose(g, boite(12, h, w), m, [0, h / 2, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) pose(g, boite(1.5, 1.5, 1.5), m, [a * 5.2, h + 0.7, b * (w / 2 - 0.8)]); if (i % 3 === 1) { pose(g, new THREE.SphereGeometry(4, 20, 10, 0, 6.29, 0, 1.571), mat(choix(c, ["#2f8a96", "#f0e6d0", "#c89a3a"]), 0.5), [0, h, 0]); pose(g, new THREE.ConeGeometry(0.25, 2, 8), mat("#d8a838", 0.3, { metalness: 0.5 }), [0, h + 4.8, 0]); }
    const x = -cote * 6.02; pose(g, boite(0.3, 5, 2.8), mat("#4a2c18"), [x, 2.5, 0]); pose(g, new THREE.CylinderGeometry(1.4, 1.4, 0.3, 18), mat("#4a2c18"), [x, 5, 0], [0, 0, Math.PI / 2]); for (const z of [-w * 0.32, w * 0.32]) pose(g, boite(0.3, 1.8, 1.3), mat("#2a1c14"), [x, h * 0.66, z]); pose(g, boite(3.4, 0.16, 5), mat(choix(c, ["#b8342a", "#2a6a8a", "#d8962a"])), [-cote * 7.6, 6.9, 0], [0, 0, cote * 0.2]); return g; });
  semer(c, 10, [-44, 44], [-120, 0], 11, () => palmier(c, entre(c, 12, 18), "#5f8f3a")); semer(c, 8, [-12, 12], [-40, -4], 8.8, () => jarre(choix(c, ["#b06a3a", "#d8b078", "#2f7a86"]), 1)); semer(c, 14, [-70, 70], [-100, 4], 12, () => rocher(c, "#b88a54", 0.7 + c.r() * 1.6));
};

/** Asie : rue de village, toits relevés, portique, cerisiers, lanternes */
const villageAsiatique: Lieu = (c) => {
  sol(c, "#b8b09c", "#8f8874", { cells: 10, repeat: 55 }); const dalle = rubbleMaterial({ seed: c.seed + 2, light: "#b8b4aa", dark: "#8e8a82", mortar: "#5e5a52", repeat: [2, 40], size: 512, strength: 1.6, courses: { rows: 8, width: [1, 2], rowVar: 0.2, joint: 0.1, round: 0.2, wobble: 0.1 } }).material; bande(c, 0, -140, 13, 340, dalle);
  const tuile = tole(c, "#46525e", 0), rouge = mat("#b02a20", 0.6), bois = mat("#4a2e20");
  const toitA = (g: THREE.Group, w: number, d: number, y: number) => { const geo = new THREE.CylinderGeometry(0.42, 1, 1, 4, 3, false); const q = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const yy = q.getY(i) + 0.5, f = 1 + 0.16 * Math.pow(1 - yy, 3); q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); } geo.rotateY(Math.PI / 4); geo.computeVertexNormals(); pose(g, geo, tuile, [0, y + 1.5, 0], [0, 0, 0], [w * 0.8, 3, d * 0.8]); pose(g, boite(w * 0.5, 0.6, d * 0.5), tuile, [0, y + 3.1, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) pose(g, new THREE.ConeGeometry(0.35, 1.8, 5), tuile, [a * w * 0.64, y + 0.7, b * d * 0.64], [b * 0.7, 0, -a * 0.7]); };
  rangees(c, { x: 17, z0: 2, z1: -170, pas: [17, 20], alea: 1.5 }, (cote, i) => { const g = new THREE.Group(), w = 13, h = 8, f = new THREE.MeshStandardMaterial({ roughness: 0.9, map: toile(512, 320, (q) => { q.fillStyle = "#efe6d2"; q.fillRect(0, 0, 512, 320); q.fillStyle = "#4a2e20"; for (let x = 0; x <= 512; x += 102) q.fillRect(x - 7, 0, 14, 320); q.fillRect(0, 0, 512, 16); q.fillRect(0, 210, 512, 12); q.fillRect(0, 300, 512, 20); for (let a = 0; a < 5; a++) if (a % 2 === 0) { q.fillStyle = c.r() < (c.p.allume ?? 0.6) ? "#ffdf9a" : "#f8f2e2"; q.fillRect(a * 102 + 10, 40, 82, 165); q.fillStyle = "#6a4630"; for (let k = 1; k < 4; k++) { q.fillRect(a * 102 + 10 + k * 20, 40, 3, 165); q.fillRect(a * 102 + 10, 40 + k * 41, 82, 3); } } }) }), u = mat("#e8dec8");
    pose(g, boite(11, h, w), cote < 0 ? [f, u, u, u, u, u] : [u, f, u, u, u, u], [0, h / 2, 0]); toitA(g, 14, 16, h); if (i % 3 === 2) { pose(g, boite(7.5, 5, 8.5), u, [0, h + 5, 0]); toitA(g, 10, 11, h + 7.5); }
    for (const z of [-5, 0, 5]) { pose(g, new THREE.SphereGeometry(0.75, 12, 8), mat("#e0382a", 0.6, { emissive: "#ff5a28", emissiveIntensity: c.p.nuit ? 2.2 : 0.5 }), [-cote * 6.8, 6.4, z], [0, 0, 0], [1, 1.2, 1]); pose(g, boite(0.5, 0.14, 0.5), bois, [-cote * 6.8, 7.35, z]); } return g; });
  const t = new THREE.Group(); for (const x of [-7.4, 7.4]) pose(t, new THREE.CylinderGeometry(0.75, 0.9, 18, 14), rouge, [x, 9, 0]); pose(t, boite(21, 1.5, 1.8), rouge, [0, 18.4, 0]); pose(t, boite(23, 0.7, 2.3), mat("#26262c"), [0, 19.5, 0]); pose(t, boite(17, 1, 1.2), rouge, [0, 14.6, 0]); t.position.z = c.p.portiqueZ ?? -44; c.s.add(mailles(t));
  rangees(c, { x: 10, z0: -12, z1: -150, pas: [21, 25], alea: 1 }, () => arbre(c, choix(c, ["#f2a8c0", "#f6c4d4", "#e88aa8"]), "#4a3430", 0.95));
  collines(c, "#8aa4a8", 5, -420, 60); const m = new THREE.Group(); pose(m, new THREE.ConeGeometry(150, 120, 26), mat("#7f93b0", 1), [0, 58, 0]); pose(m, new THREE.ConeGeometry(51, 41, 26), mat("#f4f7fc", 1), [0, 99, 0]); m.position.set(20, 0, -520); c.s.add(m);
};

/** Nord : village sous la neige, chalets, sapins ; la neige tombe avec "chute": true */
const villageNeige: Lieu = (c) => {
  sol(c, "#f6f9ff", "#d6e2f2", { cells: 6, repeat: 40, strength: 0.9, grain: 0.05 }); const bl = mat("#f6f9ff", 0.95), rondin = new THREE.MeshStandardMaterial({ roughness: 0.95, map: toile(64, 256, (g) => { for (let y = 0; y < 256; y += 32) { const d = g.createLinearGradient(0, y, 0, y + 32); d.addColorStop(0, "#5a3a24"); d.addColorStop(0.4, "#a8744a"); d.addColorStop(1, "#482c1a"); g.fillStyle = d; g.fillRect(0, y, 64, 32); } }) });
  rangees(c, { x: 19, z0: 0, z1: -160, pas: [21, 26], alea: 4 }, (cote, i) => { const g = new THREE.Group(), w = entre(c, 13, 16), h = 8; pose(g, boite(12, h, w), rondin, [0, h / 2, 0]); pose(g, toitPrisme(), mat("#6a4630"), [0, h, 0], [0, 0, 0], [15.4, 7, w + 2.2]); pose(g, toitPrisme(), bl, [0, h + 0.75, 0], [0, 0, 0], [15.6, 7, w + 2.6]); pose(g, boite(1.9, 6, 1.9), mat("#7a7470"), [1.5, h + 5, 2]); pose(g, boite(2.3, 0.6, 2.3), bl, [1.5, h + 8.2, 2]); const x = -cote * 6.1; pose(g, boite(0.3, 5, 2.8), mat("#8a2f24"), [x, 2.5, 0]); for (const z of [-4.4, 4.4]) { pose(g, boite(0.3, 2.6, 2.6), mat("#f4ecdc"), [x, 4.5, z]); pose(g, boite(0.34, 2.1, 2.1), mat("#ffd080", 0.5, { emissive: "#ffb040", emissiveIntensity: c.p.nuit ? 2 : 0.8 }), [x * 1.005, 4.5, z]); } if (i < 3) { const f = vfx.get("steam")({ pos: [cote * 20.5, h + 9, -i * 23], count: 8, spread: 1, rise: 10, size: 3, color: "#e4e8f0", opacity: 0.35 }, c.seed + i); c.s.add(f.object); c.fx.push(f); } return g; });
  semer(c, 46, [-90, 90], [-190, 0], 33, () => sapin(c, "#2f5f4c", true, 1.1 + c.r() * 0.9)); rangees(c, { x: 10.6, z0: -10, z1: -130, pas: [30, 36], alea: 1 }, () => sapin(c, "#2f5f4c", true, 0.75));
  semer(c, 12, [-24, 24], [-60, 2], 8.5, () => { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(1, 14, 8), bl, [0, 0, 0], [0, 0, 0], [2 + c.r() * 2, 0.8, 1.6]); return g; });
  const h = new THREE.Group(); pose(h, new THREE.SphereGeometry(1.5, 18, 12), bl, [0, 1.3, 0]); pose(h, new THREE.SphereGeometry(1.1, 18, 12), bl, [0, 3.4, 0]); pose(h, new THREE.SphereGeometry(0.8, 18, 12), bl, [0, 5, 0]); pose(h, new THREE.ConeGeometry(0.16, 1, 8), mat("#f08020"), [0, 5, 1.1], [Math.PI / 2, 0, 0]); for (const x of [-0.28, 0.28]) pose(h, new THREE.SphereGeometry(0.1, 8, 6), mat("#16161a"), [x, 5.25, 0.72]); pose(h, new THREE.CylinderGeometry(0.6, 0.6, 1, 14), mat("#22222a"), [0, 6, 0]); pose(h, new THREE.CylinderGeometry(1, 1, 0.14, 14), mat("#22222a"), [0, 5.55, 0]); h.position.set(8.5, 0, -15); h.rotation.y = -0.4; c.s.add(mailles(h));
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(), k = 70 + c.r() * 60; pose(g, new THREE.ConeGeometry(k, k, 7), mat("#8fa4c0", 1, { flatShading: true }), [0, k / 2, 0], [0, i, 0]); pose(g, new THREE.ConeGeometry(k * 0.5, k * 0.5, 7), mat("#f4f8ff", 1, { flatShading: true }), [0, k * 0.755, 0], [0, i, 0]); g.position.set((i - 3) * 105, -5, -420 - c.r() * 60); c.s.add(g); }
};

/** Espace : base sur une lune, cratères, dôme, fusée, planète dans le ciel */
const espace: Lieu = (c) => {
  sol(c, c.p.sol ?? "#a8a4b4", c.p.solSombre ?? "#6e6a7c", { cells: 5, repeat: 34, strength: 2.2 }); const roche = c.p.roche ?? "#8a8698";
  semer(c, 15, [-70, 70], [-150, 0], 13, () => { const g = new THREE.Group(), k = 2.5 + c.r() * 5; pose(g, new THREE.TorusGeometry(k, k * 0.2, 7, 22), mat(roche, 1, { flatShading: true }), [0, 0.1, 0], [Math.PI / 2, 0, 0]); pose(g, new THREE.CircleGeometry(k * 0.9, 22), mat("#4e4a5c", 1), [0, 0.05, 0], [-Math.PI / 2, 0, 0]); return g; });
  semer(c, 34, [-60, 60], [-130, 3], 9, () => rocher(c, roche, 0.5 + c.r() * 2)); const blanc = mat("#eceef4", 0.45), or = mat("#e8902a", 0.5), verre = mat("#7ad0f0", 0.15, { emissive: "#3aa0d8", emissiveIntensity: 0.9 });
  for (const [x, z, k] of [[-25, -32, 9], [26, -50, 11], [-40, -78, 8]]) { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(k, 24, 12, 0, 6.29, 0, 1.571), blanc, [0, 0, 0]); pose(g, new THREE.CylinderGeometry(k * 1.03, k * 1.05, 1.4, 24), or, [0, 0.7, 0]); pose(g, boite(4.2, 5.6, k * 0.8), blanc, [0, 2.8, k * 0.85]); pose(g, boite(2.8, 4.4, 0.3), verre, [0, 2.4, k * 1.26]); for (let i = 0; i < 5; i++) pose(g, new THREE.SphereGeometry(0.8, 10, 8), verre, [Math.cos(0.3 + i * 0.63) * k * 0.85, k * 0.5, Math.sin(0.3 + i * 0.63) * k * 0.85]); g.position.set(x, 0, z); g.rotation.y = x < 0 ? 0.6 : -0.6; c.s.add(mailles(g)); }
  const f = new THREE.Group(); pose(f, new THREE.CylinderGeometry(3.4, 4, 24, 20), blanc, [0, 15, 0]); pose(f, new THREE.ConeGeometry(3.4, 9, 20), or, [0, 31.5, 0]); pose(f, new THREE.CylinderGeometry(3.6, 3.7, 1.8, 20), or, [0, 20, 0]); pose(f, new THREE.SphereGeometry(1.2, 14, 10), verre, [0, 24, 3]); for (let i = 0; i < 3; i++) { const b = new THREE.Group(); pose(b, boite(0.6, 9, 5), or, [0, 5, 5.2], [-0.35, 0, 0]); b.rotation.y = i * 2.094 + 0.5; f.add(b); } f.position.set(c.p.fuseeX ?? 6, 0, -84); c.s.add(mailles(f));
  const pl = new THREE.Group(), t = toTexture(noiseCanvas({ size: 512, seed: 12, dark: c.p.planete ?? "#2a6ac0", light: "#e4f0e4", baseCells: 4, octaves: 6, contrast: 1.7 })); pose(pl, new THREE.SphereGeometry(95, 40, 24), new THREE.MeshBasicMaterial({ map: t, fog: false }), [0, 0, 0]); pl.position.set(-190, 250, -760); c.s.add(pl);
  const pts = new Float32Array(2400); for (let i = 0; i < 800; i++) { const a = c.r() * 6.28, e = Math.acos(c.r()), R = 4200; pts[i * 3] = Math.cos(a) * Math.sin(e) * R; pts[i * 3 + 1] = Math.cos(e) * R + 120; pts[i * 3 + 2] = -Math.abs(Math.sin(a) * Math.sin(e) * R); } const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pts, 3)); c.s.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: "#ffffff", size: 3, sizeAttenuation: false, fog: false })));
};

/** École : cour devant un long bâtiment, mât et drapeau, arbre (couleurs au choix) */
const courEcole: Lieu = (c) => {
  sol(c, c.p.sol ?? "#cba27a", c.p.solSombre ?? "#a27650", { cells: 7, repeat: 45 }); const mur = c.p.mur ?? "#f0d896", bas = c.p.bas ?? "#a8482e", toit = tole(c, c.p.toit ?? "#a4523a", 0.1);
  const bat = (w: number, ry: number, x: number, z: number) => { const g = new THREE.Group(), n = Math.round(w / 11), t = toile(1024, 256, (q) => { q.fillStyle = mur; q.fillRect(0, 0, 1024, 256); q.fillStyle = bas; q.fillRect(0, 190, 1024, 66); const W = 1024 / n; for (let i = 0; i < n; i++) { q.fillStyle = "#6a3a24"; q.fillRect(i * W + W * 0.08, 82, W * 0.22, 174); for (const k of [0.4, 0.7]) { q.fillStyle = "#f8f2e2"; q.fillRect(i * W + W * k - 5, 77, W * 0.22 + 10, 88); q.fillStyle = "#3a5560"; q.fillRect(i * W + W * k, 82, W * 0.22, 78); q.fillStyle = "#f8f2e2"; for (let a = 1; a < 4; a++) q.fillRect(i * W + W * k, 82 + a * 19, W * 0.22, 4); } } }), f = new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }), u = mat(mur); pose(g, boite(w, 10, 11), [u, u, u, u, f, u], [0, 5, 0]); pose(g, boite(w + 3, 0.4, 19), toit, [0, 11.5, 1.6], [0.1, 0, 0]); for (let i = 0; i <= n; i++) pose(g, boite(0.5, 10.4, 0.5), mat("#f8f2e2"), [-w / 2 + (i * w) / n, 5.2, 9.6]); pose(g, boite(w, 0.5, 5), mat("#c8bca8"), [0, 0.25, 7.8]); g.position.set(x, 0, z); g.rotation.y = ry; c.s.add(mailles(g)); };
  bat(76, 0, 0, -44); bat(44, Math.PI / 2, -42, -14); bat(44, -Math.PI / 2, 42, -14);
  const d = new THREE.Group(); pose(d, new THREE.CylinderGeometry(0.15, 0.22, 20, 8), mat("#e8e8ea", 0.4), [0, 10, 0]); const cols: string[] = c.p.drapeau ?? ["#3a9ad8", "#ffffff", "#f2a83a"]; cols.forEach((k, i) => pose(d, boite(1.9, 3.8, 0.1), mat(k), [1.1 + i * 1.9, 17.6, 0])); pose(d, new THREE.CylinderGeometry(2, 2.3, 0.8, 16), mat("#d8d0c0"), [0, 0.4, 0]); d.position.set(c.p.matX ?? 9, 0, -20); c.s.add(mailles(d));
  for (const [x, z, k] of [[-21, -22, 1.7], [24, -27, 1.5]]) { const a = mailles(arbre(c, "#5a8a3a", "#6a4a30", k)); a.position.set(x, 0, z); c.s.add(a); }
  semer(c, 6, [-28, 28], [-32, -6], 12, () => { const g = new THREE.Group(), b = mat("#8a5a34"); pose(g, boite(5, 0.25, 1.2), b, [0, 1.5, 0]); for (const x of [-2, 2]) pose(g, boite(0.3, 1.5, 1), b, [x, 0.75, 0]); return g; });
};

/** École : intérieur d'une classe, tableau, tables ; la pièce est ouverte côté caméra */
const salleClasse: Lieu = (c) => {
  const mur = c.p.mur ?? "#efe0b8", bas = c.p.bas ?? "#6a9a8a"; sol(c, "#b8a48c", "#988470", { cells: 14, repeat: 60, strength: 0.5 });
  const t = toile(512, 256, (g) => { g.fillStyle = mur; g.fillRect(0, 0, 512, 256); g.fillStyle = bas; g.fillRect(0, 170, 512, 86); g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(0, 166, 512, 5); }), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  const g = new THREE.Group(); pose(g, boite(34, 13, 0.6), m, [0, 6.5, -13]); pose(g, boite(0.6, 13, 34), m, [-17, 6.5, 4]); pose(g, boite(0.6, 13, 34), m, [17, 6.5, 4]); pose(g, boite(34, 0.4, 34), mat("#f2ece0"), [0, 13.2, 4]);
  const tb = new THREE.MeshStandardMaterial({ roughness: 0.9, map: toile(1024, 448, (q) => { q.fillStyle = "#2c5a46"; q.fillRect(0, 0, 1024, 448); for (let i = 0; i < 40; i++) { q.fillStyle = "rgba(255,255,255,0.025)"; q.fillRect(c.r() * 1000, c.r() * 430, 160, 26); } q.fillStyle = "#f2f4ec"; q.font = "bold 92px CaptionFont, sans-serif"; q.textAlign = "center"; String(c.p.tableau ?? "Bonjour !").split("\n").forEach((l, i, a) => q.fillText(l, 512, 250 + (i - (a.length - 1) / 2) * 108)); }) });
  pose(g, boite(17, 7.2, 0.25), mat("#8a5c34"), [0, 7, -12.6]); pose(g, boite(16.2, 6.4, 0.3), tb, [0, 7, -12.55]); pose(g, boite(6, 2.8, 2.6), mat("#8a5c34"), [-10, 1.4, -8.4]);
  for (const z of [-5, 5]) { pose(g, boite(0.3, 5, 6), mat("#f8f2e4"), [-16.6, 7.4, z]); pose(g, boite(0.34, 4.4, 5.4), mat("#cfe8f8", 0.4, { emissive: "#d8f0ff", emissiveIntensity: 0.75 }), [-16.55, 7.4, z]); }
  const affiche = (x: number, k: string) => { pose(g, boite(0.1, 3.4, 2.8), mat(k), [16.6, 7.6, x]); pose(g, boite(0.12, 2, 2), mat("#fff8e8"), [16.55, 7.7, x]); }; affiche(-6, "#e0782a"); affiche(-1.5, "#2a7ab0"); affiche(3, "#c8302a"); c.s.add(mailles(g)); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = false; }); // murs et plafond laissent entrer la lumiere
  if (c.p.tables !== false) for (const x of [-10.5, 10.5]) for (const z of [-2.5, 3.5, 9.5]) { const a = new THREE.Group(), b = mat("#a87444"); pose(a, boite(5.6, 0.25, 2.2), b, [0, 2.7, 0]); pose(a, boite(5.6, 0.22, 1.2), b, [0, 1.6, 2.1]); for (const k of [-2.4, 2.4]) { pose(a, boite(0.25, 2.6, 2), mat("#5a5f66"), [k, 1.3, 0]); pose(a, boite(0.25, 1.5, 1), mat("#5a5f66"), [k, 0.75, 2.1]); } pose(a, boite(1.2, 0.2, 1.5), mat(choix(c, ["#d8402a", "#2a6aa8", "#f0b020"])), [-1, 2.95, 0]); a.position.set(x, 0, z); c.s.add(mailles(a)); }
};

export const LIEUX: Record<string, Lieu> = { villageAfricain, marcheAfricain, rueAfricaine, villeModerne, quartier, plage, foret, desert, villageAsiatique, villageNeige, espace, courEcole, salleClasse };

export const construireLieu = (id: string, scene: THREE.Scene, p: LieuParams, seed: number): Vfx[] => {
  const s = (p.seed as number) ?? 41 + id.length * 13; // même lieu d'un plan à l'autre, sauf si "seed" est donné
  const c: Ctx = { s: scene, r: rng(s), p, seed: s, fx: [] }; void seed;
  LIEUX[id](c);
  if (p.neige || p.chute) { const f = vfx.get("flocons")({ ...(typeof p.chute === "object" ? p.chute : {}) }, s); scene.add(f.object); c.fx.push(f); }
  return c.fx;
};
