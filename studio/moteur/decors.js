// Les lieux. Partout : le sujet près de (0, 0), la caméra côté +Z, le lieu vers -Z, et le couloir |x| < 8 libre pour jouer.
// Un lieu est construit une seule fois par réglage, puis réutilisé d'un plan à l'autre.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { alea, champ, enRelief, enTexture, matiere, nuagee, pierres, toile as plan2d } from "./textures.js";
import { effet } from "./effets.js";

const ajouterEffet = (c, o, k = 0) => { const e = effet(o, c.seed + k); c.s.add(e.objet); c.fx.push(e); return e; };
// ---------------------------------------------------------------- outils
const mat = (color, _, plus = {}) => matiere({ color, ...plus });
const mailles = (o) => { o.traverse((m) => { if ((m).isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const pose = (g, geo, m, at, rot = [0, 0, 0], sc = [1, 1, 1]) => {
  const x = new THREE.Mesh(geo, m); x.position.set(...at); x.rotation.set(...rot); x.scale.set(...sc); g.add(x); return x;
};
const boite = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const choix = (c, a) => a[Math.floor(c.r() * a.length) % a.length];
const entre = (c, a, b) => a + (b - a) * c.r();

/** sol continu avec grain et relief */
const sol = (c, clair, sombre, o = {}) => {
  const cv = nuagee({ taille: 1024, graine: c.seed + 3, sombre: sombre, clair: clair, mailles: o.cells ?? 8, couches: 6, contraste: 1.1, grain: o.grain ?? 0.16 });
  if (o.brins) { // brins d'herbe, paille
    const g = cv.getContext("2d"); g.strokeStyle = o.brins; g.lineCap = "round";
    for (let i = 0; i < 2600; i++) { const x = c.r() * 1024, y = c.r() * 1024, a = c.r() * 6.28; g.globalAlpha = 0.25 + c.r() * 0.4; g.lineWidth = 1 + c.r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); g.stroke(); }
    g.globalAlpha = 1;
 }
  const n = o.repeat ?? 55;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), enRelief(cv, null, [n, n], o.force ?? o.strength ?? 1.3));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; c.s.add(m); return m;
};
/** bande plate posée sur le sol (route, allée, tapis, sable mouillé) */
const bande = (c, x, z, w, l, m, y = 0.03) => {
  const b = new THREE.Mesh(new THREE.PlaneGeometry(w, l), m); b.rotation.x = -Math.PI / 2; b.position.set(x, y, z); b.receiveShadow = true; c.s.add(b); return b;
};
/** répète une pièce le long de -Z, à gauche et à droite */
const rangees = (c, o, f) => {
  for (const cote of o.cotes ?? [-1, 1]) {
    let z = o.z0 - (cote > 0 ? o.pas[0] * 0.4 : 0), i = 0;
    while (z > o.z1) {
      const g = mailles(f(cote, i)); g.position.set(cote * (o.x + c.r() * (o.alea ?? 2)), 0, z); c.s.add(g);
      z -= entre(c, o.pas[0], o.pas[1]); i++;
 }
 }
};
/** sème des objets en évitant le couloir de jeu */
const semer = (c, n, x, z, couloir, f) => {
  for (let i = 0; i < n; i++) {
    let px = entre(c, x[0], x[1]); if (Math.abs(px) < couloir) px = (px < 0 ? -1 : 1) * (couloir + c.r() * (x[1] - couloir));
    const g = mailles(f(i)); g.position.x = px; g.position.z = entre(c, z[0], z[1]); g.rotation.y += c.r() * 6.28; c.s.add(g);
 }
};
const toile = (w, h, dessin) => { const [cv, g] = plan2d(w, h); dessin(g); return enTexture(cv); };

// ---------------------------------------------------------------- matières
const enduit = (c, clair, sombre, k = 0) => matiere({ roughness: 0.93, map: enTexture(nuagee({ taille: 256, graine: c.seed + 20 + k, sombre: sombre, clair: clair, mailles: 5, couches: 5, contraste: 1, grain: 0.14 }), [1, 1]) });
const chaume = (c, clair = "#c9a052", sombre = "#7d5a28") => {
  const t = toile(512, 512, (g) => {
    g.fillStyle = sombre; g.fillRect(0, 0, 512, 512);
    const a = new THREE.Color(sombre), b = new THREE.Color(clair), k = new THREE.Color();
    for (let i = 0; i < 5200; i++) { k.copy(a).lerp(b, 0.2 + c.r() * 0.8); g.strokeStyle = "#" + k.getHexString(); g.lineWidth = 1 + c.r() * 2.4; const x = c.r() * 512, y = c.r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (c.r() - 0.5) * 8, y + 30 + c.r() * 34); g.stroke(); }
    g.fillStyle = "rgba(50,28,8,0.34)"; for (let y = 0; y < 512; y += 102) g.fillRect(0, y, 512, 12);
 });
  t.repeat.set(3, 1); return matiere({ map: t, roughness: 1 });
};
const tole = (c, couleur, rouille = 0.4) => {
  const t = toile(256, 256, (g) => {
    for (let x = 0; x < 256; x += 16) { const d = g.createLinearGradient(x, 0, x + 16, 0), k = new THREE.Color(couleur); d.addColorStop(0, "#" + k.clone().multiplyScalar(0.62).getHexString()); d.addColorStop(0.5, "#" + k.clone().multiplyScalar(1.15).getHexString()); d.addColorStop(1, "#" + k.clone().multiplyScalar(0.62).getHexString()); g.fillStyle = d; g.fillRect(x, 0, 16, 256); }
    for (let i = 0; i < 60 * rouille; i++) { g.fillStyle = `rgba(130,62,24,${0.12 + c.r() * 0.3})`; g.beginPath(); g.ellipse(c.r() * 256, c.r() * 256, 4 + c.r() * 18, 8 + c.r() * 34, 0, 0, 7); g.fill(); }
 });
  t.repeat.set(2, 1); return matiere({ map: t, roughness: 0.6, metalness: 0.15 });
};
/** façade : mur + fenêtres + porte, dessinés à plat */
const facade = (c, o) =>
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
let prisme; /** toit à deux pentes : 1 x 1 x 1, faîtage le long de z */
const toitPrisme = () => prisme ??= (() => { const f = new THREE.Shape(); f.moveTo(-0.5, 0); f.lineTo(0.5, 0); f.lineTo(0, 1); f.closePath(); return new THREE.ExtrudeGeometry(f, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); })();

// ---------------------------------------------------------------- pièces
const caseRonde = (c, ray, h, mur, toit, frise) => {
  const g = new THREE.Group();
  pose(g, new THREE.CylinderGeometry(ray, ray * 1.04, h, 22), mur, [0, h / 2, 0]);
  pose(g, new THREE.CylinderGeometry(ray * 1.05, ray * 1.06, 0.5, 22), mat(frise), [0, h * 0.62, 0]);
  pose(g, new THREE.ConeGeometry(ray * 1.5, ray * 1.35, 20), toit, [0, h + ray * 0.56, 0]);
  pose(g, new THREE.ConeGeometry(ray * 0.42, ray * 0.5, 12), toit, [0, h + ray * 1.22, 0]);
  return g;
};
const porteCase = (g, ray, vers, h = 4.6) => {
  const d = new THREE.Group(); pose(d, boite(2.9, h + 0.4, 0.5), mat("#5a3a20"), [0, (h + 0.4) / 2, ray * 1.0]); pose(d, boite(2.2, h, 0.6), mat("#1e120b"), [0, h / 2, ray * 1.02]); d.rotation.y = vers; g.add(d);
};
const baobab = (c, k = 1) => {
  const g = new THREE.Group(), ec = mat("#8a7260", 1), fe = mat("#6f8a3a", 1, { flatShading: true });
  pose(g, new THREE.CylinderGeometry(2.6 * k, 4.0 * k, 15 * k, 11), ec, [0, 7.5 * k, 0]);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + c.r() * 0.3, l = (6 + c.r() * 4) * k, b = new THREE.Group(); pose(b, new THREE.CylinderGeometry(0.35 * k, 1.1 * k, l, 7), ec, [0, l / 2, 0]); pose(b, new THREE.IcosahedronGeometry((2.1 + c.r()) * k, 0), fe, [0, l, 0], [0, c.r() * 3, 0], [1.4, 0.65, 1.4]); b.position.y = 14 * k; b.rotation.set(0, a, 0.75 + c.r() * 0.35, "YXZ"); g.add(b); }
  return g;
};
const palmier = (c, h = 14, feuille = "#4f8a34") => {
  const g = new THREE.Group(), ec = mat("#8b6a44", 1), fe = mat(feuille, 0.8, { side: THREE.DoubleSide, flatShading: true }), pench = (c.r() - 0.5) * 0.24;
  let x = 0, y = 0; const n = 6; for (let i = 0; i < n; i++) { const l = h / n, a = pench * i; pose(g, new THREE.CylinderGeometry(0.42 - i * 0.03, 0.56 - i * 0.03, l * 1.06, 8), ec, [x + (Math.sin(a) * l) / 2, y + (Math.cos(a) * l) / 2, 0], [0, 0, -a]); x += Math.sin(a) * l; y += Math.cos(a) * l; }
  const palme = new THREE.ConeGeometry(0.75, 6.6, 4); palme.scale(1, 1, 0.18); palme.translate(0, 3.1, 0);
  for (let i = 0; i < 11; i++) { const b = new THREE.Group(); pose(b, palme, fe, [0, 0, 0]); b.position.set(x, y, 0); b.rotation.set(0, i * 0.571 + c.r() * 0.3, -(1.15 + (i % 3) * 0.36), "YXZ"); g.add(b); }
  for (let i = 0; i < 3; i++) pose(g, new THREE.SphereGeometry(0.42, 8, 6), ec, [x + Math.cos(i * 2.1) * 0.55, y - 0.45, Math.sin(i * 2.1) * 0.55]);
  return g;
};
const arbre = (c, feuille, tronc = "#6a4a30", k = 1) => {
  const g = new THREE.Group(), fe = mat(feuille, 0.95, { flatShading: true }), h = (6 + c.r() * 3) * k;
  pose(g, new THREE.CylinderGeometry(0.5 * k, 0.8 * k, h, 7), mat(tronc, 1), [0, h / 2, 0]);
  for (let i = 0; i < 5; i++) pose(g, new THREE.IcosahedronGeometry((2.5 + c.r() * 1.2) * k, 1), fe, [Math.cos(i * 1.26) * 1.9 * k * (i ? 1 : 0), h + (i ? c.r() * 1.4 : 2) * k, Math.sin(i * 1.26) * 1.9 * k * (i ? 1 : 0)], [c.r() * 3, c.r() * 3, 0]);
  return g;
};
const sapin = (c, feuille, neige, k = 1) => {
  const g = new THREE.Group(), fe = mat(feuille, 0.95, { flatShading: true }), bl = mat("#f4f8ff", 0.9, { flatShading: true });
  pose(g, new THREE.CylinderGeometry(0.4 * k, 0.6 * k, 3 * k, 6), mat("#5a3f2a"), [0, 1.5 * k, 0]);
  for (let i = 0; i < 4; i++) { const ry = (3.4 - i * 0.75) * k, y = (3.6 + i * 2.3) * k; pose(g, new THREE.ConeGeometry(ry, 3.8 * k, 9), fe, [0, y, 0], [0, i, 0]); if (neige) pose(g, new THREE.ConeGeometry(ry * 0.72, 2.6 * k, 9), bl, [0, y + 0.72 * k, 0], [0, i, 0]); }
  return g;
};
const rocher = (c, couleur, t) => { const g = new THREE.Group(); pose(g, new THREE.DodecahedronGeometry(t, 0), mat(couleur, 1, { flatShading: true }), [0, t * 0.35, 0], [c.r(), c.r() * 3, c.r()], [1, 0.7, 1.1]); return g; };
const voiture = (c, couleur) => {
  const g = new THREE.Group(), m = mat(couleur, 0.35), v = mat("#1c2730", 0.15), n = mat("#15151a");
  pose(g, boite(4.6, 1.7, 10), m, [0, 1.75, 0]); pose(g, boite(4.1, 1.6, 5.4), v, [0, 3.3, -0.3]); pose(g, boite(4.2, 0.3, 5.0), m, [0, 4.2, -0.3]);
  for (const x of [-2.2, 2.2]) for (const z of [-3, 3]) pose(g, new THREE.CylinderGeometry(1.05, 1.05, 0.7, 14), n, [x, 1.05, z], [0, 0, Math.PI / 2]);
  for (const x of [-1.6, 1.6]) { pose(g, boite(0.9, 0.5, 0.1), mat("#fff6d8", 0.3, { emissive: "#fff0c0", emissiveIntensity: 0.5 }), [x, 1.9, 5.03]); pose(g, boite(0.9, 0.5, 0.1), mat("#c02018"), [x, 1.9, -5.03]); }
  return g;
};
const moto = (c, couleur) => {
  const g = new THREE.Group(), n = mat("#17171a"), m = mat(couleur, 0.4);
  for (const z of [-1.7, 1.7]) pose(g, new THREE.TorusGeometry(0.82, 0.2, 7, 16), n, [0, 1, z], [0, Math.PI / 2, 0]);
  pose(g, boite(0.7, 0.8, 1.7), m, [0, 2, 0.4]); pose(g, boite(0.7, 0.3, 2.1), n, [0, 2.3, -1.1]); pose(g, boite(0.4, 0.8, 1.2), mat("#777c84", 0.4), [0, 1.2, 0]); pose(g, boite(2.1, 0.16, 0.16), n, [0, 3.1, 1.2]); pose(g, boite(0.2, 1.9, 0.2), n, [0, 2.1, 1.45], [-0.3, 0, 0]);
  return g;
};
const lampadaire = (h = 13, allume = false) => { const g = new THREE.Group(), n = mat("#3a3f47", 0.5); pose(g, new THREE.CylinderGeometry(0.16, 0.26, h, 8), n, [0, h / 2, 0]); pose(g, boite(3, 0.22, 0.3), n, [1.3, h, 0]); pose(g, boite(1.4, 0.2, 0.6), mat("#fff4d4", 0.4, { emissive: "#ffe2a0", emissiveIntensity: allume ? 3 : 0.15 }), [2.4, h - 0.16, 0]); return g; };
const etal = (c, a, b) => {
  const g = new THREE.Group(), bois = mat("#7a5230", 1), t = toile(256, 64, (q) => { for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? a : b; q.fillRect(i * 32, 0, 32, 64); } });
  for (const x of [-3.4, 3.4]) for (const z of [-2, 2]) pose(g, boite(0.26, z > 0 ? 6.6 : 7.6, 0.26), bois, [x, z > 0 ? 3.3 : 3.8, z]);
  pose(g, boite(8, 0.16, 5.4), matiere({ map: t, roughness: 0.95 }), [0, 7.15, 0], [0.22, 0, 0]);
  pose(g, boite(7.4, 0.3, 3), bois, [0, 2.4, 0.6]); pose(g, boite(7.4, 2.2, 0.2), mat("#94683e"), [0, 1.2, 2]);
  const fruits = ["#e0522a", "#f0b020", "#5c9a34", "#c22a3a", "#f07c1e", "#7a3a7e"];
  for (let k = 0; k < 4; k++) { const col = mat(choix(c, fruits), 0.6), x = -2.7 + k * 1.8; pose(g, new THREE.CylinderGeometry(0.82, 0.6, 0.6, 12), mat("#c89a58"), [x, 2.85, 0.8]); for (let i = 0; i < 9; i++) pose(g, new THREE.IcosahedronGeometry(0.27, 1), col, [x + Math.cos(i * 0.9) * 0.45 * (i < 8 ? 1 : 0), 3.25 + (i > 5 ? 0.3 : 0), 0.8 + Math.sin(i * 0.9) * 0.45 * (i < 8 ? 1 : 0)]); }
  return g;
};
const jarre = (couleur, k = 1) => { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(0.95 * k, 14, 10), mat(couleur), [0, 0.85 * k, 0], [0, 0, 0], [1, 0.95, 1]); pose(g, new THREE.CylinderGeometry(0.5 * k, 0.42 * k, 0.5 * k, 14), mat(couleur), [0, 1.9 * k, 0]); return g; };
const collines = (c, couleur, n = 9, z = -330, h = 34) => { for (let i = 0; i < n; i++) { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(1, 18, 10), mat(couleur, 1), [0, 0, 0], [0, 0, 0], [70 + c.r() * 60, h * (0.6 + c.r() * 0.8), 50]); g.position.set((i - n / 2) * 92 + c.r() * 40, -4, z - c.r() * 80); c.s.add(g); } };

// ---------------------------------------------------------------- les lieux


/** Afrique : village de cases rondes, sol de latérite, greniers, baobab */
const villageAfricain = (c) => {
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
const marcheAfricain = (c) => {
  sol(c, "#c79468", "#97613c", { cells: 7, repeat: 50 }); const coul = [["#d8402a", "#f6ead2"], ["#1f7a5a", "#f2c438"], ["#2a5aa8", "#f2efe6"], ["#f08a24", "#7a2a6a"]];
  rangees(c, { x: 11.5, z0: 0, z1: -90, pas: [10, 12], alea: 1 }, (cote, i) => { const [a, b] = coul[(i + (cote > 0 ? 2 : 0)) % 4], g = etal(c, a, b), o = new THREE.Group(); g.rotation.y = cote < 0 ? Math.PI / 2 : -Math.PI / 2; o.add(g); return o; });
  const murs = ["#e2b45c", "#4f9a9a", "#d8785a", "#e8dcc0", "#7aa05a"];
  rangees(c, { x: 27, z0: 2, z1: -130, pas: [17, 20], alea: 2 }, (cote, i) => { const w = entre(c, 13, 17), h = entre(c, 9, 12), g = new THREE.Group(), f = matiere({ roughness: 0.92, map: facade(c, { w, h, mur: murs[(i + (cote > 0 ? 2 : 0)) % 5], cadre: "#f4ecd8", vitre: "#3a4a4e", cols: 3, etages: 1, porte: "#5a3a24", taux: c.p.allume ?? 0.1 }) }), u = mat(murs[(i + (cote > 0 ? 2 : 0)) % 5]);
    pose(g, boite(12, h, w), cote < 0 ? [f, u, u, u, u, u] : [u, f, u, u, u, u], [0, h / 2, 0]); pose(g, boite(15, 0.3, w + 2.4), tole(c, choix(c, ["#9aa2a6", "#b0664a", "#7f9aa8"])), [-cote * 0.8, h + 0.7, 0], [0, 0, cote * 0.08]); return g; });
  semer(c, 16, [-8, 8], [-70, -6], 7.2, () => { const g = new THREE.Group(), k = choix(c, ["#c8a060", "#e8e0d0", "#b88a4a"]); pose(g, new THREE.SphereGeometry(1, 10, 8), mat(k), [0, 0.8, 0], [0, 0, 0], [1, 1.1, 0.8]); return g; });
  semer(c, 8, [-50, 50], [-130, -30], 38, () => palmier(c, entre(c, 15, 20)));
  const o = mailles(arbre(c, "#4f8238", "#6a4a30", 2)); o.position.set(-2, 0, -100); c.s.add(o);
  collines(c, "#9c9a6a", 8, -300, 18);
};

/** Afrique : grande rue d'une ville, immeubles colorés, motos, taxis jaunes */
const rueAfricaine = (c) => {
  sol(c, "#b98a64", "#8a5c3e", { cells: 8, repeat: 60 }); bande(c, 0, -150, 17, 420, matiere({ roughness: 0.95, map: enTexture(nuagee({ taille: 512, graine: c.seed + 9, sombre: "#4e4a4a", clair: "#6e6864", mailles: 10, grain: 0.2 }), [3, 60]) }));
  const murs = ["#e8c070", "#d87a5a", "#78b0a8", "#efe2c8", "#c8d08a", "#e09aa0", "#88a8d0"], toits = ["#9aa2a6", "#a8583c", "#6a8aa0"];
  rangees(c, { x: 22, z0: 4, z1: -220, pas: [17.5, 21], alea: 2 }, (cote, i) => {
    const n = 1 + Math.floor(c.r() * 3), w = entre(c, 14, 17.5), h = n * 8 + 2, mur = murs[(i * 2 + (cote > 0 ? 3 : 0)) % 7], g = new THREE.Group(), u = mat(mur);
    const f = matiere({ roughness: 0.92, map: facade(c, { w, h, mur, cadre: "#f7f0e0", vitre: "#2f4148", cols: 3, etages: n, porte: choix(c, ["#2a6a8a", "#7a3a20", "#2f6a3a"]), taux: c.p.allume ?? 0.1, balcon: n > 1 ? "#f2ead8" : undefined, bande: "#00000018" }) });
    pose(g, boite(14, h, w), cote < 0 ? [f, u, u, u, u, u] : [u, f, u, u, u, u], [0, h / 2, 0]);
    if (c.r() < 0.55) pose(g, boite(15.5, 0.35, w + 1.6), tole(c, choix(c, toits)), [0, h + 0.6, 0], [0, 0, cote * 0.07]); else { pose(g, boite(14.6, 1.1, w + 0.6), u, [0, h + 0.4, 0]); pose(g, new THREE.CylinderGeometry(1.3, 1.3, 2.6, 14), mat("#20242a"), [2, h + 2.2, 3]); }
    pose(g, boite(3.6, 0.2, w * 0.8), mat(choix(c, ["#d8402a", "#2a5aa8", "#1f7a5a", "#f0a020"])), [-cote * 8.4, 6.6, 0], [0, 0, cote * 0.16]); return g; });
  for (const [x, z, k, col] of [[-5, -34, 0, "#f2b81c"], [5.2, -58, Math.PI, "#f2b81c"], [-5, -92, 0, "#e8e6e0"]]) { const v = mailles(voiture(c, col)); v.position.set(x, 0, z); v.rotation.y = k; c.s.add(v); }
  semer(c, 7, [-12.5, 12.5], [-70, -8], 10.4, () => moto(c, choix(c, ["#c8281e", "#1e4aa8", "#e8b020", "#1a1a1c"])));
  rangees(c, { x: 11.5, z0: -20, z1: -200, pas: [34, 34], alea: 0 }, (cote) => { const g = lampadaire(14, c.p.nuit); g.rotation.y = cote < 0 ? 0 : Math.PI; const o = new THREE.Group(); o.add(g); return o; });
  semer(c, 9, [-46, 46], [-200, -10], 37, () => palmier(c, entre(c, 18, 24)));
};

/** Monde : grande ville moderne, tours de verre, taxis */
const villeModerne = (c) => {
  sol(c, "#a9a9ac", "#8c8c90", { cells: 12, repeat: 70, force: 0.6 }); const asph = matiere({ roughness: 0.9, map: toile(256, 512, (g) => { g.fillStyle = "#45464c"; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 2500; i++) { g.fillStyle = c.r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.09)"; g.fillRect(c.r() * 256, c.r() * 512, 3, 3); } g.fillStyle = "#e8e6de"; g.fillRect(125, 60, 7, 250); g.fillStyle = "#e8e6de"; g.fillRect(6, 0, 5, 512); g.fillRect(245, 0, 5, 512); }) });
  asph.map .repeat.set(1, 30); bande(c, 0, -190, 19, 520, asph);
  for (const x of [-13.5, 13.5]) { const k = pose(new THREE.Group(), boite(8, 0.5, 520), mat("#c4c4c6"), [x, 0.25, -190]); k.receiveShadow = true; c.s.add(k); }
  for (let i = 0; i < 7; i++) bande(c, -8 + i * 2.7, -16, 1.5, 7, mat("#eceae2"), 0.05);
  const tons = [["#7aa2c0", "#3a566c"], ["#c9b8a0", "#4a5a66"], ["#8f9aa8", "#2e4254"], ["#b86a50", "#35454e"], ["#dcdcd8", "#48626e"], ["#5f7f8f", "#24384a"]];
  rangees(c, { x: 27, z0: 6, z1: -330, pas: [20, 24], alea: 2 }, (cote, i) => { const [mur, v] = tons[(i + (cote > 0 ? 3 : 0)) % 6], h = entre(c, 34, 92), w = entre(c, 16, 20), n = Math.round(h / 6), g = new THREE.Group(), u = matiere({ roughness: 0.4, metalness: 0.1, map: facade(c, { w, h, mur, cadre: mur, vitre: v, allume: "#ffe0a0", taux: c.p.allume ?? 0.08, cols: 5, etages: Math.max(4, Math.round(n / 1.5)), plein: true }) }), t = mat(mur);
    if (c.p.nuit) { u.emissiveMap = u.map; u.emissive = new THREE.Color("#ffd89a"); u.emissiveIntensity = 0.35; }
    pose(g, boite(19, h, w), [u, u, t, t, u, u], [0, h / 2, 0]); pose(g, boite(19.6, 5.4, w + 0.6), mat("#2c333b", 0.4), [0, 2.7, 0]); pose(g, boite(2.6, 0.3, w * 0.8), mat(choix(c, ["#c8342c", "#2a6aa0", "#2f7a52", "#e0a028"])), [-cote * 10.6, 5.6, 0]); pose(g, boite(7, 3.5, 7), t, [0, h + 1.7, 0]); return g; });
  for (const [x, z, k, col] of [[-4.6, -36, 0, "#f4c020"], [4.6, -54, Math.PI, "#c02a24"], [-4.6, -78, 0, "#e8e8ea"], [4.6, -96, Math.PI, "#f4c020"], [-4.6, -120, 0, "#2a4a80"]]) { const v = mailles(voiture(c, col)); v.position.set(x, 0, z); v.rotation.y = k; c.s.add(v); }
  rangees(c, { x: 10.8, z0: -8, z1: -240, pas: [32, 32], alea: 0 }, (cote) => { const o = new THREE.Group(), g = lampadaire(14, c.p.nuit); g.position.y = 0.4; g.rotation.y = cote < 0 ? 0 : Math.PI; o.add(g); return o; });
  rangees(c, { x: 15.2, z0: -20, z1: -220, pas: [32, 32], alea: 0 }, () => arbre(c, "#5d8f45", "#5a4232", 0.85));
};

/** Monde : quartier résidentiel, maisons à pelouse */
const quartier = (c) => {
  sol(c, "#86b458", "#5f8f3e", { cells: 10, brins: "#a8cc72", repeat: 60 }); const asph = matiere({ roughness: 0.95, map: enTexture(nuagee({ taille: 256, graine: 8, sombre: "#55565a", clair: "#6c6d70", mailles: 12, grain: 0.2 }), [4, 80]) }); bande(c, 0, -150, 16, 460, asph);
  for (const x of [-10.4, 10.4]) bande(c, x, -150, 4, 460, mat("#cfcabf"), 0.05);
  const murs = ["#f0e6d2", "#b8d0dc", "#e8c8a0", "#d89a88", "#c4d4b0"], toits = ["#8a4636", "#4a5866", "#6a5040"];
  rangees(c, { x: 29, z0: 2, z1: -230, pas: [26, 30], alea: 3 }, (cote, i) => { const mur = murs[(i + (cote > 0 ? 2 : 0)) % 5], w = entre(c, 17, 20), h = 11, g = new THREE.Group(), u = mat(mur), f = matiere({ roughness: 0.9, map: facade(c, { w, h, mur, cadre: "#ffffff", vitre: "#4a6474", cols: 3, etages: 2, porte: choix(c, ["#a8342a", "#2a5a7a", "#3a6a3a"]), taux: c.p.allume ?? 0.1 }) });
    pose(g, boite(15, h, w), cote < 0 ? [f, u, u, u, u, u] : [u, f, u, u, u, u], [0, h / 2, 0]); pose(g, toitPrisme(), mat(choix(c, toits)), [0, h, 0], [0, 0, 0], [17.5, 7, w + 2]); pose(g, boite(1.8, 5, 1.8), mat("#9a5a48"), [2, h + 5, w * 0.25]); pose(g, boite(6, 0.15, 3.2), mat("#cfcabf"), [-cote * 10.4, 0.06, 0]); for (let k = -3; k <= 3; k++) if (k) pose(g, new THREE.IcosahedronGeometry(1.1, 1), mat("#4f8a3a", 1, { flatShading: true }), [-cote * 8.7, 0.8, k * 2.5]); return g; });
  semer(c, 16, [-80, 80], [-210, -8], 46, () => arbre(c, choix(c, ["#4f8f3c", "#6aa048", "#7aa83a"]), "#6a4a34", 1.2));
  rangees(c, { x: 14.5, z0: -14, z1: -200, pas: [28, 28], alea: 0 }, () => arbre(c, "#5f9a44", "#6a4a34", 0.75)); const v = mailles(voiture(c, "#2f6aa8")); v.position.set(-5, 0, -48); c.s.add(v); collines(c, "#8fae84", 8, -330, 24);
};

/** Monde : plage tropicale, mer animée, parasols, pirogues */
const plage = (c) => {
  sol(c, c.p.sol ?? "#f2dcae", "#d4b47e", { cells: 7, repeat: 40, force: 1 });
  ajouterEffet(c, { effet: "eau", pos: [0, 0.14, -232], surface: [1200, 400], echelle: 0.16, ...(c.p.mer ? { fond: c.p.mer } : {}), ...(c.p.eau ?? {}) });
  bande(c, 0, -29, 1200, 9, mat("#c9a877", 0.6), 0.04); const ec = new THREE.MeshBasicMaterial({ color: "#f6fcfc", transparent: true, opacity: 0.8 }); bande(c, 0, -32.6, 1200, 1.4, ec, 0.17);
  semer(c, 9, [-46, 46], [-22, 4], 13, () => palmier(c, entre(c, 14, 20)));
  const par = [["#e2402e", "#fff6e4"], ["#1f7aa8", "#fff6e4"], ["#f2b420", "#e2402e"]];
  for (const [x, z, k] of [[-10, -12, 0], [10.5, -17, 1], [-21, -19, 2], [22, -9, 0]]) { const g = new THREE.Group(), [a, b] = par[k], t = toile(256, 32, (q) => { for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? a : b; q.fillRect(i * 32, 0, 32, 32); } }); pose(g, new THREE.CylinderGeometry(0.12, 0.12, 8, 8), mat("#f2eee2"), [0, 4, 0]); pose(g, new THREE.ConeGeometry(4, 1.9, 16, 1, true), matiere({ map: t, side: THREE.DoubleSide, roughness: 0.9 }), [0, 7.9, 0]); pose(g, boite(2.4, 0.12, 5), mat(a), [2.6, 0.12, 1]); g.position.set(x, 0, z); g.rotation.z = 0.06; c.s.add(mailles(g)); }
  for (const [x, z, col] of [[-17, -40, "#2a6aa8"], [24, -52, "#c8402a"], [3, -78, "#e0a828"]]) { const g = new THREE.Group(); pose(g, boite(2.6, 1.3, 11), mat(col), [0, 0.7, 0]); for (const s of [-1, 1]) pose(g, new THREE.ConeGeometry(1.3, 4, 4), mat(col), [0, 0.9, s * 7], [(s * Math.PI) / 2, Math.PI / 4, 0], [1, 1, 0.5]); pose(g, boite(2.8, 0.3, 11.2), mat("#f4ead0"), [0, 1.4, 0]); g.position.set(x, 0, z); g.rotation.y = 1.1 + x * 0.02; c.s.add(mailles(g)); }
  semer(c, 10, [-60, 60], [-27, 6], 14, () => rocher(c, "#a89a84", 0.8 + c.r() * 1.2));
  for (const [x, h] of [[-150, 30], [130, 40], [190, 24]]) { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(1, 16, 9), mat("#5f8f6a", 1), [0, 0, 0], [0, 0, 0], [60, h, 30]); g.position.set(x, 0, -380); c.s.add(g); }
};

/** Monde : forêt, clairière et sentier */
const foret = (c) => {
  const magie = c.p.magique === true; sol(c, magie ? "#4a7a6a" : "#7da24e", magie ? "#2a4a4c" : "#4f7434", { cells: 9, brins: magie ? "#7ac0a0" : "#a6c468", repeat: 50 });
  bande(c, 0, -80, 8, 240, matiere({ roughness: 1, map: enTexture(nuagee({ taille: 256, graine: 4, sombre: "#7a5a3a", clair: "#a8845a", mailles: 8, grain: 0.2 }), [1, 24]) }));
  const fe = magie ? ["#3a8a8a", "#7a5ab0", "#3aa07a"] : ["#4a7f34", "#5f9440", "#3a6a30", "#7ea044"];
  semer(c, 74, [-72, 72], [-170, 2], 12, () => (c.r() < 0.3 && !magie ? sapin(c, "#35602e", false, 1.3 + c.r() * 0.7) : arbre(c, choix(c, fe), "#5a4030", 1.2 + c.r() * 1.1)));
  semer(c, 34, [-30, 30], [-70, 3], 7.5, () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) pose(g, new THREE.IcosahedronGeometry(0.8 + c.r() * 0.5, 1), mat(choix(c, fe), 1, { flatShading: true }), [i - 1, 0.6, c.r()]); return g; });
  semer(c, 18, [-18, 18], [-50, 1], 6.2, () => { const g = new THREE.Group(), k = magie ? "#6af0d8" : choix(c, ["#c8342a", "#d89a4a"]); pose(g, new THREE.CylinderGeometry(0.18, 0.24, 0.9, 8), mat("#f2e8d8"), [0, 0.45, 0]); pose(g, new THREE.SphereGeometry(0.62, 12, 6, 0, 6.29, 0, 1.6), mat(k, 0.6, magie ? { emissive: k, emissiveIntensity: 1.6 } : {}), [0, 0.8, 0]); return g; });
  semer(c, 9, [-24, 24], [-60, 0], 9, () => rocher(c, "#8a8a80", 1 + c.r() * 1.4));
};

/** Orient et désert : dunes, maisons d'adobe, coupoles, pyramides */
const desert = (c) => {
  sol(c, "#e8c282", "#c2904e", { cells: 5, repeat: 36, force: 1.5 }); const sable = enduit(c, "#e8c284", "#cc9a58");
  for (let i = 0; i < 11; i++) { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(1, 20, 10), sable, [0, 0, 0], [0, c.r(), 0], [50 + c.r() * 40, 7 + c.r() * 9, 26]); g.position.set((i - 5) * 46, -2, -130 - c.r() * 120); c.s.add(g); }
  if (c.p.pyramides !== false) for (const [x, z, k] of [[-64, -250, 70], [46, -300, 92], [130, -260, 48]]) { const m = pierres({ graine: 5, clair: "#e2bb7c", sombre: "#c09452", joint: "#8a6434", repete: [5, 4], rangs: 16, largeur: [1.5, 3], arrondi: 0.08 }), g = new THREE.Group(); pose(g, new THREE.ConeGeometry(k * 0.9, k, 4), m, [0, k / 2 - 1, 0], [0, 0.55, 0]); g.position.set(x, 0, z); c.s.add(mailles(g)); }
  const murs = [enduit(c, "#e0b880", "#c0925a", 1), enduit(c, "#f0e2c6", "#d4bc94", 2), enduit(c, "#cc9a66", "#a87444", 3)];
  if (c.p.maisons !== false) rangees(c, { x: 17, z0: 0, z1: -105, pas: [15, 19], alea: 3 }, (cote, i) => { const g = new THREE.Group(), h = entre(c, 8, 13), w = entre(c, 11, 14), m = murs[i % 3]; pose(g, boite(12, h, w), m, [0, h / 2, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) pose(g, boite(1.5, 1.5, 1.5), m, [a * 5.2, h + 0.7, b * (w / 2 - 0.8)]); if (i % 3 === 1) { pose(g, new THREE.SphereGeometry(4, 20, 10, 0, 6.29, 0, 1.571), mat(choix(c, ["#2f8a96", "#f0e6d0", "#c89a3a"]), 0.5), [0, h, 0]); pose(g, new THREE.ConeGeometry(0.25, 2, 8), mat("#d8a838", 0.3, { metalness: 0.5 }), [0, h + 4.8, 0]); }
    const x = -cote * 6.02; pose(g, boite(0.3, 5, 2.8), mat("#4a2c18"), [x, 2.5, 0]); pose(g, new THREE.CylinderGeometry(1.4, 1.4, 0.3, 18), mat("#4a2c18"), [x, 5, 0], [0, 0, Math.PI / 2]); for (const z of [-w * 0.32, w * 0.32]) pose(g, boite(0.3, 1.8, 1.3), mat("#2a1c14"), [x, h * 0.66, z]); pose(g, boite(3.4, 0.16, 5), mat(choix(c, ["#b8342a", "#2a6a8a", "#d8962a"])), [-cote * 7.6, 6.9, 0], [0, 0, cote * 0.2]); return g; });
  semer(c, 10, [-44, 44], [-120, 0], 11, () => palmier(c, entre(c, 12, 18), "#5f8f3a")); semer(c, 8, [-12, 12], [-40, -4], 8.8, () => jarre(choix(c, ["#b06a3a", "#d8b078", "#2f7a86"]), 1)); semer(c, 14, [-70, 70], [-100, 4], 12, () => rocher(c, "#b88a54", 0.7 + c.r() * 1.6));
};

/** Asie : rue de village, toits relevés, portique, cerisiers, lanternes */
const villageAsiatique = (c) => {
  sol(c, "#b8b09c", "#8f8874", { cells: 10, repeat: 55 }); const dalle = pierres({ graine: c.seed + 2, clair: "#b8b4aa", sombre: "#8e8a82", joint: "#5e5a52", repete: [2, 40], rangs: 8, largeur: [1, 2] }); bande(c, 0, -140, 13, 340, dalle);
  const tuile = tole(c, "#46525e", 0), rouge = mat("#b02a20", 0.6), bois = mat("#4a2e20");
  const toitA = (g, w, d, y) => { const geo = new THREE.CylinderGeometry(0.42, 1, 1, 4, 3, false); const q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const yy = q.getY(i) + 0.5, f = 1 + 0.16 * Math.pow(1 - yy, 3); q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); } geo.rotateY(Math.PI / 4); geo.computeVertexNormals(); pose(g, geo, tuile, [0, y + 1.5, 0], [0, 0, 0], [w * 0.8, 3, d * 0.8]); pose(g, boite(w * 0.5, 0.6, d * 0.5), tuile, [0, y + 3.1, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) pose(g, new THREE.ConeGeometry(0.35, 1.8, 5), tuile, [a * w * 0.64, y + 0.7, b * d * 0.64], [b * 0.7, 0, -a * 0.7]); };
  rangees(c, { x: 17, z0: 2, z1: -170, pas: [17, 20], alea: 1.5 }, (cote, i) => { const g = new THREE.Group(), w = 13, h = 8, f = matiere({ roughness: 0.9, map: toile(512, 320, (q) => { q.fillStyle = "#efe6d2"; q.fillRect(0, 0, 512, 320); q.fillStyle = "#4a2e20"; for (let x = 0; x <= 512; x += 102) q.fillRect(x - 7, 0, 14, 320); q.fillRect(0, 0, 512, 16); q.fillRect(0, 210, 512, 12); q.fillRect(0, 300, 512, 20); for (let a = 0; a < 5; a++) if (a % 2 === 0) { q.fillStyle = c.r() < (c.p.allume ?? 0.6) ? "#ffdf9a" : "#f8f2e2"; q.fillRect(a * 102 + 10, 40, 82, 165); q.fillStyle = "#6a4630"; for (let k = 1; k < 4; k++) { q.fillRect(a * 102 + 10 + k * 20, 40, 3, 165); q.fillRect(a * 102 + 10, 40 + k * 41, 82, 3); } } }) }), u = mat("#e8dec8");
    pose(g, boite(11, h, w), cote < 0 ? [f, u, u, u, u, u] : [u, f, u, u, u, u], [0, h / 2, 0]); toitA(g, 14, 16, h); if (i % 3 === 2) { pose(g, boite(7.5, 5, 8.5), u, [0, h + 5, 0]); toitA(g, 10, 11, h + 7.5); }
    for (const z of [-5, 0, 5]) { pose(g, new THREE.SphereGeometry(0.75, 12, 8), mat("#e0382a", 0.6, { emissive: "#ff5a28", emissiveIntensity: c.p.nuit ? 2.2 : 0.5 }), [-cote * 6.8, 6.4, z], [0, 0, 0], [1, 1.2, 1]); pose(g, boite(0.5, 0.14, 0.5), bois, [-cote * 6.8, 7.35, z]); } return g; });
  const t = new THREE.Group(); for (const x of [-7.4, 7.4]) pose(t, new THREE.CylinderGeometry(0.75, 0.9, 18, 14), rouge, [x, 9, 0]); pose(t, boite(21, 1.5, 1.8), rouge, [0, 18.4, 0]); pose(t, boite(23, 0.7, 2.3), mat("#26262c"), [0, 19.5, 0]); pose(t, boite(17, 1, 1.2), rouge, [0, 14.6, 0]); t.position.z = c.p.portiqueZ ?? -44; c.s.add(mailles(t));
  rangees(c, { x: 10, z0: -12, z1: -150, pas: [21, 25], alea: 1 }, () => arbre(c, choix(c, ["#f2a8c0", "#f6c4d4", "#e88aa8"]), "#4a3430", 0.95));
  collines(c, "#8aa4a8", 5, -420, 60); const m = new THREE.Group(); pose(m, new THREE.ConeGeometry(150, 120, 26), mat("#7f93b0", 1), [0, 58, 0]); pose(m, new THREE.ConeGeometry(51, 41, 26), mat("#f4f7fc", 1), [0, 99, 0]); m.position.set(20, 0, -520); c.s.add(m);
};

/** Nord : village sous la neige, chalets, sapins; la neige tombe avec "chute": true */
const villageNeige = (c) => {
  sol(c, "#f6f9ff", "#d6e2f2", { cells: 6, repeat: 40, force: 0.9, grain: 0.05 }); const bl = mat("#f6f9ff", 0.95), rondin = matiere({ roughness: 0.95, map: toile(64, 256, (g) => { for (let y = 0; y < 256; y += 32) { const d = g.createLinearGradient(0, y, 0, y + 32); d.addColorStop(0, "#5a3a24"); d.addColorStop(0.4, "#a8744a"); d.addColorStop(1, "#482c1a"); g.fillStyle = d; g.fillRect(0, y, 64, 32); } }) });
  rangees(c, { x: 19, z0: 0, z1: -160, pas: [21, 26], alea: 4 }, (cote, i) => { const g = new THREE.Group(), w = entre(c, 13, 16), h = 8; pose(g, boite(12, h, w), rondin, [0, h / 2, 0]); pose(g, toitPrisme(), mat("#6a4630"), [0, h, 0], [0, 0, 0], [15.4, 7, w + 2.2]); pose(g, toitPrisme(), bl, [0, h + 0.75, 0], [0, 0, 0], [15.6, 7, w + 2.6]); pose(g, boite(1.9, 6, 1.9), mat("#7a7470"), [1.5, h + 5, 2]); pose(g, boite(2.3, 0.6, 2.3), bl, [1.5, h + 8.2, 2]); const x = -cote * 6.1; pose(g, boite(0.3, 5, 2.8), mat("#8a2f24"), [x, 2.5, 0]); for (const z of [-4.4, 4.4]) { pose(g, boite(0.3, 2.6, 2.6), mat("#f4ecdc"), [x, 4.5, z]); pose(g, boite(0.34, 2.1, 2.1), mat("#ffd080", 0.5, { emissive: "#ffb040", emissiveIntensity: c.p.nuit ? 2 : 0.8 }), [x * 1.005, 4.5, z]); } if (i < 3) { ajouterEffet(c, { effet: "fumee", pos: [cote * 20.5, h + 9, -i * 23] }, i); } return g; });
  semer(c, 46, [-90, 90], [-190, 0], 33, () => sapin(c, "#2f5f4c", true, 1.1 + c.r() * 0.9)); rangees(c, { x: 10.6, z0: -10, z1: -130, pas: [30, 36], alea: 1 }, () => sapin(c, "#2f5f4c", true, 0.75));
  semer(c, 12, [-24, 24], [-60, 2], 8.5, () => { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(1, 14, 8), bl, [0, 0, 0], [0, 0, 0], [2 + c.r() * 2, 0.8, 1.6]); return g; });
  const h = new THREE.Group(); pose(h, new THREE.SphereGeometry(1.5, 18, 12), bl, [0, 1.3, 0]); pose(h, new THREE.SphereGeometry(1.1, 18, 12), bl, [0, 3.4, 0]); pose(h, new THREE.SphereGeometry(0.8, 18, 12), bl, [0, 5, 0]); pose(h, new THREE.ConeGeometry(0.16, 1, 8), mat("#f08020"), [0, 5, 1.1], [Math.PI / 2, 0, 0]); for (const x of [-0.28, 0.28]) pose(h, new THREE.SphereGeometry(0.1, 8, 6), mat("#16161a"), [x, 5.25, 0.72]); pose(h, new THREE.CylinderGeometry(0.6, 0.6, 1, 14), mat("#22222a"), [0, 6, 0]); pose(h, new THREE.CylinderGeometry(1, 1, 0.14, 14), mat("#22222a"), [0, 5.55, 0]); h.position.set(8.5, 0, -15); h.rotation.y = -0.4; c.s.add(mailles(h));
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(), k = 70 + c.r() * 60; pose(g, new THREE.ConeGeometry(k, k, 7), mat("#8fa4c0", 1, { flatShading: true }), [0, k / 2, 0], [0, i, 0]); pose(g, new THREE.ConeGeometry(k * 0.5, k * 0.5, 7), mat("#f4f8ff", 1, { flatShading: true }), [0, k * 0.755, 0], [0, i, 0]); g.position.set((i - 3) * 105, -5, -420 - c.r() * 60); c.s.add(g); }
};

/** Espace : base sur une lune, cratères, dôme, fusée, planète dans le ciel */
const espace = (c) => {
  sol(c, c.p.sol ?? "#a8a4b4", c.p.solSombre ?? "#6e6a7c", { cells: 5, repeat: 34, force: 2.2 }); const roche = c.p.roche ?? "#8a8698";
  semer(c, 15, [-70, 70], [-150, 0], 13, () => { const g = new THREE.Group(), k = 2.5 + c.r() * 5; pose(g, new THREE.TorusGeometry(k, k * 0.2, 7, 22), mat(roche, 1, { flatShading: true }), [0, 0.1, 0], [Math.PI / 2, 0, 0]); pose(g, new THREE.CircleGeometry(k * 0.9, 22), mat("#4e4a5c", 1), [0, 0.05, 0], [-Math.PI / 2, 0, 0]); return g; });
  semer(c, 34, [-60, 60], [-130, 3], 9, () => rocher(c, roche, 0.5 + c.r() * 2)); const blanc = mat("#eceef4", 0.45), or = mat("#e8902a", 0.5), verre = mat("#7ad0f0", 0.15, { emissive: "#3aa0d8", emissiveIntensity: 0.9 });
  for (const [x, z, k] of [[-25, -32, 9], [26, -50, 11], [-40, -78, 8]]) { const g = new THREE.Group(); pose(g, new THREE.SphereGeometry(k, 24, 12, 0, 6.29, 0, 1.571), blanc, [0, 0, 0]); pose(g, new THREE.CylinderGeometry(k * 1.03, k * 1.05, 1.4, 24), or, [0, 0.7, 0]); pose(g, boite(4.2, 5.6, k * 0.8), blanc, [0, 2.8, k * 0.85]); pose(g, boite(2.8, 4.4, 0.3), verre, [0, 2.4, k * 1.26]); for (let i = 0; i < 5; i++) pose(g, new THREE.SphereGeometry(0.8, 10, 8), verre, [Math.cos(0.3 + i * 0.63) * k * 0.85, k * 0.5, Math.sin(0.3 + i * 0.63) * k * 0.85]); g.position.set(x, 0, z); g.rotation.y = x < 0 ? 0.6 : -0.6; c.s.add(mailles(g)); }
  const f = new THREE.Group(); pose(f, new THREE.CylinderGeometry(3.4, 4, 24, 20), blanc, [0, 15, 0]); pose(f, new THREE.ConeGeometry(3.4, 9, 20), or, [0, 31.5, 0]); pose(f, new THREE.CylinderGeometry(3.6, 3.7, 1.8, 20), or, [0, 20, 0]); pose(f, new THREE.SphereGeometry(1.2, 14, 10), verre, [0, 24, 3]); for (let i = 0; i < 3; i++) { const b = new THREE.Group(); pose(b, boite(0.6, 9, 5), or, [0, 5, 5.2], [-0.35, 0, 0]); b.rotation.y = i * 2.094 + 0.5; f.add(b); } f.position.set(c.p.fuseeX ?? 6, 0, -84); c.s.add(mailles(f));
  const pl = new THREE.Group(), t = enTexture(nuagee({ taille: 512, graine: 12, sombre: c.p.planete ?? "#2a6ac0", clair: "#e4f0e4", mailles: 4, couches: 6, contraste: 1.7 })); pose(pl, new THREE.SphereGeometry(95, 40, 24), new THREE.MeshBasicMaterial({ map: t, fog: false }), [0, 0, 0]); pl.position.set(-190, 250, -760); c.s.add(pl);
  const pts = new Float32Array(2400); for (let i = 0; i < 800; i++) { const a = c.r() * 6.28, e = Math.acos(c.r()), R = 4200; pts[i * 3] = Math.cos(a) * Math.sin(e) * R; pts[i * 3 + 1] = Math.cos(e) * R + 120; pts[i * 3 + 2] = -Math.abs(Math.sin(a) * Math.sin(e) * R); } const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pts, 3)); c.s.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: "#ffffff", taille: 3, sizeAttenuation: false, fog: false })));
};

/** École : cour devant un long bâtiment, mât et drapeau, arbre (couleurs au choix) */
const courEcole = (c) => {
  sol(c, c.p.sol ?? "#cba27a", c.p.solSombre ?? "#a27650", { cells: 7, repeat: 45 }); const mur = c.p.mur ?? "#f0d896", bas = c.p.bas ?? "#a8482e", toit = tole(c, c.p.toit ?? "#a4523a", 0.1);
  const bat = (w, ry, x, z) => { const g = new THREE.Group(), n = Math.round(w / 11), t = toile(1024, 256, (q) => { q.fillStyle = mur; q.fillRect(0, 0, 1024, 256); q.fillStyle = bas; q.fillRect(0, 190, 1024, 66); const W = 1024 / n; for (let i = 0; i < n; i++) { q.fillStyle = "#6a3a24"; q.fillRect(i * W + W * 0.08, 82, W * 0.22, 174); for (const k of [0.4, 0.7]) { q.fillStyle = "#f8f2e2"; q.fillRect(i * W + W * k - 5, 77, W * 0.22 + 10, 88); q.fillStyle = "#3a5560"; q.fillRect(i * W + W * k, 82, W * 0.22, 78); q.fillStyle = "#f8f2e2"; for (let a = 1; a < 4; a++) q.fillRect(i * W + W * k, 82 + a * 19, W * 0.22, 4); } } }), f = matiere({ map: t, roughness: 0.92 }), u = mat(mur); pose(g, boite(w, 10, 11), [u, u, u, u, f, u], [0, 5, 0]); pose(g, boite(w + 3, 0.4, 19), toit, [0, 11.5, 1.6], [0.1, 0, 0]); for (let i = 0; i <= n; i++) pose(g, boite(0.5, 10.4, 0.5), mat("#f8f2e2"), [-w / 2 + (i * w) / n, 5.2, 9.6]); pose(g, boite(w, 0.5, 5), mat("#c8bca8"), [0, 0.25, 7.8]); g.position.set(x, 0, z); g.rotation.y = ry; c.s.add(mailles(g)); };
  bat(76, 0, 0, -44); bat(44, Math.PI / 2, -42, -14); bat(44, -Math.PI / 2, 42, -14);
  const d = new THREE.Group(); pose(d, new THREE.CylinderGeometry(0.15, 0.22, 20, 8), mat("#e8e8ea", 0.4), [0, 10, 0]); const cols = c.p.drapeau ?? ["#3a9ad8", "#ffffff", "#f2a83a"]; cols.forEach((k, i) => pose(d, boite(1.9, 3.8, 0.1), mat(k), [1.1 + i * 1.9, 17.6, 0])); pose(d, new THREE.CylinderGeometry(2, 2.3, 0.8, 16), mat("#d8d0c0"), [0, 0.4, 0]); d.position.set(c.p.matX ?? 9, 0, -20); c.s.add(mailles(d));
  for (const [x, z, k] of [[-21, -22, 1.7], [24, -27, 1.5]]) { const a = mailles(arbre(c, "#5a8a3a", "#6a4a30", k)); a.position.set(x, 0, z); c.s.add(a); }
  semer(c, 6, [-28, 28], [-32, -6], 12, () => { const g = new THREE.Group(), b = mat("#8a5a34"); pose(g, boite(5, 0.25, 1.2), b, [0, 1.5, 0]); for (const x of [-2, 2]) pose(g, boite(0.3, 1.5, 1), b, [x, 0.75, 0]); return g; });
};

/** École : intérieur d'une classe, tableau, tables; la pièce est ouverte côté caméra */
const salleClasse = (c) => {
  const mur = c.p.mur ?? "#efe0b8", bas = c.p.bas ?? "#6a9a8a"; sol(c, "#b8a48c", "#988470", { cells: 14, repeat: 60, force: 0.5 });
  const t = toile(512, 256, (g) => { g.fillStyle = mur; g.fillRect(0, 0, 512, 256); g.fillStyle = bas; g.fillRect(0, 170, 512, 86); g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(0, 166, 512, 5); }), m = matiere({ map: t, roughness: 0.95 });
  const g = new THREE.Group(); pose(g, boite(34, 13, 0.6), m, [0, 6.5, -13]); pose(g, boite(0.6, 13, 34), m, [-17, 6.5, 4]); pose(g, boite(0.6, 13, 34), m, [17, 6.5, 4]); pose(g, boite(34, 0.4, 34), mat("#f2ece0"), [0, 13.2, 4]);
  const tb = matiere({ roughness: 0.9, map: toile(1024, 448, (q) => { q.fillStyle = "#2c5a46"; q.fillRect(0, 0, 1024, 448); for (let i = 0; i < 40; i++) { q.fillStyle = "rgba(255,255,255,0.025)"; q.fillRect(c.r() * 1000, c.r() * 430, 160, 26); } q.fillStyle = "#f2f4ec"; q.font = "bold 92px Poppins, sans-serif"; q.textAlign = "center"; String(c.p.tableau ?? "Bonjour !").split("\n").forEach((l, i, a) => q.fillText(l, 512, 250 + (i - (a.length - 1) / 2) * 108)); }) });
  pose(g, boite(17, 7.2, 0.25), mat("#8a5c34"), [0, 7, -12.6]); pose(g, boite(16.2, 6.4, 0.3), tb, [0, 7, -12.55]); pose(g, boite(6, 2.8, 2.6), mat("#8a5c34"), [-10, 1.4, -8.4]);
  for (const z of [-5, 5]) { pose(g, boite(0.3, 5, 6), mat("#f8f2e4"), [-16.6, 7.4, z]); pose(g, boite(0.34, 4.4, 5.4), mat("#cfe8f8", 0.4, { emissive: "#d8f0ff", emissiveIntensity: 0.75 }), [-16.55, 7.4, z]); }
  const affiche = (x, k) => { pose(g, boite(0.1, 3.4, 2.8), mat(k), [16.6, 7.6, x]); pose(g, boite(0.12, 2, 2), mat("#fff8e8"), [16.55, 7.7, x]); }; affiche(-6, "#e0782a"); affiche(-1.5, "#2a7ab0"); affiche(3, "#c8302a"); c.s.add(mailles(g)); g.traverse((o) => { if ((o).isMesh) o.castShadow = false; }); // murs et plafond laissent entrer la lumiere
  if (c.p.tables !== false) for (const x of [-10.5, 10.5]) for (const z of [-2.5, 3.5, 9.5]) { const a = new THREE.Group(), b = mat("#a87444"); pose(a, boite(5.6, 0.25, 2.2), b, [0, 2.7, 0]); pose(a, boite(5.6, 0.22, 1.2), b, [0, 1.6, 2.1]); for (const k of [-2.4, 2.4]) { pose(a, boite(0.25, 2.6, 2), mat("#5a5f66"), [k, 1.3, 0]); pose(a, boite(0.25, 1.5, 1), mat("#5a5f66"), [k, 0.75, 2.1]); } pose(a, boite(1.2, 0.2, 1.5), mat(choix(c, ["#d8402a", "#2a6aa8", "#f0b020"])), [-1, 2.95, 0]); a.position.set(x, 0, z); c.s.add(mailles(a)); }
};


const dallage = (c, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), pierres({ graine: c.seed, ...o })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; c.s.add(m); };
const brille = (c, k) => mat(c, 0, { emissive: c, emissiveIntensity: k });

/** Europe : rue ancienne, maisons à colombages, enseignes, lanternes, fontaine, clocher */
const rueEurope = (c) => {
  dallage(c, { clair: "#cdb898", sombre: "#93806a", joint: "#544639", repete: [110, 110], rangs: 10, largeur: [0.9, 1.5], arrondi: 0.34, force: 1.6 });
  const murs = c.p.murs ?? ["#f2e2c0", "#e8c088", "#d88a70", "#a8c0b0", "#f0d078", "#c8a8c0"], bois = "#4c2e1c", tuiles = [["#b04c30", "#6c2a1c"], ["#8a3c2c", "#522018"], ["#66707c", "#3a424c"]].map(([a, b], i) => { const m = pierres({ graine: i + 20, clair: a, sombre: b, joint: "#2a1612", rangs: 10, largeur: [1, 1.2], arrondi: 0.4 }); for (const t of [m.map, m.normalMap]) t.repeat.set(1.4, 1.2); return m; });
  const colombage = (mur, n) => toile(512, 512, (g) => {
    g.fillStyle = mur; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 160; i++) { g.fillStyle = c.r() < 0.5 ? "#00000009" : "#ffffff12"; g.fillRect(c.r() * 512, c.r() * 512, 30 + c.r() * 90, 10 + c.r() * 40); }
    const H = 512 / n; g.lineWidth = 15;
    for (let e = 0; e < n; e++) {
      const y = e * H, rdc = e === n - 1; if (rdc) { g.fillStyle = "#8a7c70"; g.fillRect(0, 512 - H * 0.26, 512, H * 0.26); } g.fillStyle = g.strokeStyle = bois; g.fillRect(0, y, 512, 17); for (let k = 0; k <= 4; k++) g.fillRect(Math.min(497, k * 124.3), y, 15, H);
      for (let k = 0; k < 4; k++) {
        const x = k * 124.3 + 15; g.fillStyle = bois;
        if (rdc && k === 1) { g.fillRect(x + 12, y + H * 0.2, 88, H * 0.8); g.fillStyle = choix(c, ["#2f6a5a", "#8a2f28", "#2f4f80"]); g.beginPath(); g.roundRect(x + 19, y + H * 0.24, 74, H * 0.76, [36, 36, 0, 0]); g.fill(); g.fillStyle = "#f0c040"; g.beginPath(); g.arc(x + 80, y + H * 0.64, 5, 0, 7); g.fill(); }
        else if ((k + e) % 2 === 0 || rdc) {
          const w = 74, h = H * 0.44, X = x + 18, Y = y + H * 0.24; g.fillRect(X - 7, Y - 7, w + 14, h + 14); g.fillStyle = c.r() < (c.p.allume ?? 0.3) ? "#ffdc8a" : "#42586a"; g.fillRect(X, Y, w, h); g.fillStyle = "#f4ead2"; g.fillRect(X + w / 2 - 3, Y, 6, h); g.fillRect(X, Y + h / 2 - 3, w, 6);
          if (!rdc) { g.fillStyle = ["#2f6a5a", "#8a2f28"][e % 2]; g.fillRect(X - 25, Y - 4, 18, h + 8); g.fillRect(X + w + 7, Y - 4, 18, h + 8); } g.fillStyle = "#4c8a3a"; g.fillRect(X - 6, Y + h + 8, w + 12, 12); for (let q = 0; q < 8; q++) { g.fillStyle = choix(c, ["#f04a5a", "#f8d040", "#ffffff", "#f080b0"]); g.beginPath(); g.arc(X + q * 11, Y + h + 8 + (q % 2) * 5, 6, 0, 7); g.fill(); }
        } else { g.beginPath(); g.moveTo(x, y + H); g.lineTo(x + 109, y + 14); g.stroke(); }
      }
    }
  });
  rangees(c, { x: 18, z0: 5, z1: -190, pas: [15.4, 17.6], alea: 1.6 }, (cote, i) => {
    const n = 2 + Math.floor(c.r() * 2), w = entre(c, 13.5, 15.4), h = n * 6.2, mur = murs[(i + (cote > 0 ? 3 : 0)) % murs.length], g = new THREE.Group(), f = matiere({ map: colombage(mur, n) }), u = mat(mur);
    pose(g, boite(12, h, w), cote < 0 ? [f, u, u, u, f, f] : [u, f, u, u, f, f], [0, h / 2, 0]); const pignon = i % 3 !== 1; pose(g, toitPrisme(), [u, tuiles[i % 3]], [0, h, 0], pignon ? [0, Math.PI / 2, 0] : [0, 0, 0], pignon ? [w + 1.6, 8.5, 13.6] : [13.8, 7.5, w + 1.4]); pose(g, boite(1.7, 5, 1.7), mat("#8a5848"), [cote * 2.5, h + 5.4, w * 0.22]);
    if (i % 2) { pose(g, boite(2.6, 0.16, 0.16), mat("#26262c"), [-cote * 7.2, 6.4, w * 0.3]); pose(g, boite(1.7, 1.5, 0.2), mat(choix(c, ["#c8402a", "#2a6a5a", "#d8a030"])), [-cote * 7.6, 5.4, w * 0.3]); } return g;
  });
  rangees(c, { x: 10.4, z0: -10, z1: -150, pas: [26, 26], alea: 0 }, () => { const g = new THREE.Group(), n = mat("#2a2c32"); pose(g, new THREE.CylinderGeometry(0.16, 0.3, 8, 10), n, [0, 4, 0]); pose(g, new THREE.CylinderGeometry(0.55, 0.36, 1.2, 6), brille("#ffd070", c.p.nuit ? 3 : 0.3), [0, 8.6, 0]); pose(g, new THREE.ConeGeometry(0.8, 0.8, 6), n, [0, 9.6, 0]); return g; });
  const f = new THREE.Group(), p = mat("#c4bcae"); for (const [a, b, h, y, k] of [[4.2, 4.6, 1.7, 0.85], [3.7, 3.7, 0.2, 1.66, "#58b4d0"], [0.6, 0.9, 4.4, 3], [1.9, 1, 0.6, 5]]) pose(f, new THREE.CylinderGeometry(a, b, h, 26), k ? mat(k) : p, [0, y, 0]); pose(f, new THREE.SphereGeometry(0.7, 16, 10), p, [0, 5.9, 0]); f.position.set(c.p.fontaineX ?? 3, 0, -52); c.s.add(mailles(f));
  const k = new THREE.Group(), m = pierres({ graine: 9, clair: "#d8ccb4", sombre: "#a89880", joint: "#6a5e50", repete: [1, 4], rangs: 12 }); pose(k, boite(16, 54, 16), m, [0, 27, 0]); pose(k, new THREE.ConeGeometry(13, 30, 4), mat("#4a6a78"), [0, 69, 0], [0, Math.PI / 4, 0]); pose(k, new THREE.CylinderGeometry(4, 4, 0.5, 28), mat("#fbf6e6"), [0, 44, 8.2], [Math.PI / 2, 0, 0]); for (const [a, l] of [[0.5, 3.2], [-1.1, 2.2]]) pose(k, boite(0.4, l, 0.2), mat("#1c1c22"), [(Math.sin(a) * l) / 2, 44 + (Math.cos(a) * l) / 2, 8.6], [0, 0, -a]); k.position.set(-6, 0, -215); c.s.add(mailles(k));
};

/** Europe : cour d'un château fort, remparts, donjon, herse, bannières, torches */
const courChateau = (c) => {
  const p = c.p, M = (a, b, g = 1) => pierres({ graine: c.seed + g, clair: p.pierre ?? "#b8ac9c", sombre: p.pierreSombre ?? "#7e7266", joint: "#463c36", repete: [a, b], rangs: 12, largeur: [1.4, 2.8], arrondi: 0.16 }), tis = p.banniere ?? "#b0242e", emb = p.embleme ?? "#f4c838", toit = mat(p.toit ?? "#3f5c88"), noir = mat("#1a1210"), fer = mat("#3a3a42"), z = -34, g = new THREE.Group(), mur = M(5, 1.4);
  dallage(c, { clair: "#a89a88", sombre: "#80725f", joint: "#544a40", repete: [64, 64], rangs: 6, largeur: [1, 1.9], arrondi: 0.1 });
  const creneaux = (x0, x1, y, e = 3.4) => { for (let x = x0; x <= x1; x += 4.4) pose(g, boite(2.3, 2.2, e), mur, [x, y + 1.1, z]); };
  for (const x of [-1, 1]) { pose(g, boite(40, 20, 4), mur, [x * 26, 10, z]); creneaux(x > 0 ? 8 : -45, x > 0 ? 45 : -8, 20); pose(g, boite(4, 18, 70), M(4, 1.2, 2), [x * 46, 9, z + 35]); for (let k = 0; k < 15; k++) pose(g, boite(4.2, 2, 2.3), mur, [x * 46, 19, z + 4 + k * 4.5]); }
  pose(g, boite(13, 8, 4.4), mur, [0, 18, z]); creneaux(-6, 6, 22, 4.6); pose(g, boite(12, 14, 0.4), noir, [0, 7, z - 2]); for (let k = -4; k <= 4; k++) pose(g, boite(0.3, 14, 0.3), fer, [k * 1.3, 7.6, z + 1]); for (let k = 0; k < 5; k++) pose(g, boite(12, 0.3, 0.3), fer, [0, 2 + k * 2.8, z + 1]);
  for (const [x, r, h] of [[-10, 4.4, 28], [10, 4.4, 28], [-46, 7, 34], [46, 7, 34]]) { pose(g, new THREE.CylinderGeometry(r, r * 1.1, h, 24), M(4, h / 12, 3), [x, h / 2, z]); pose(g, new THREE.CylinderGeometry(r * 1.18, r * 1.05, 2.6, 24), mur, [x, h + 0.8, z]); pose(g, new THREE.ConeGeometry(r * 1.35, r * 2.5, 24), toit, [x, h + 2 + r * 1.25, z]); pose(g, new THREE.CylinderGeometry(0.12, 0.12, 4, 6), fer, [x, h + 4 + r * 2.5, z]); pose(g, boite(3, 1.6, 0.1), mat(tis), [x + 1.5, h + 5 + r * 2.5, z]); for (const a of [0.45, 0.75]) pose(g, boite(1, 2.4, 0.5), noir, [x, h * a, z + r * 1.06]); }
  const D = new THREE.Group(); pose(D, boite(34, 52, 26), M(3, 4, 6), [0, 26, 0]); for (const x of [-17, 17]) { pose(D, new THREE.CylinderGeometry(6, 6.4, 64, 22), M(3, 5, 7), [x, 32, 12]); pose(D, new THREE.ConeGeometry(8, 20, 22), toit, [x, 74, 12]); } for (let y = 0; y < 3; y++) for (const x of [-8, 0, 8]) pose(D, boite(2.4, 5, 0.6), brille("#ffc468", p.nuit ? 2.2 : 0.3), [x, 26 + y * 9, 13.2]); D.position.z = -96; c.s.add(mailles(D));
  const blason = (q, x, y, R) => { q.fillStyle = emb; q.beginPath(); for (const [a, b] of [[-1, 0.7], [-1, -0.5], [-0.5, 0.1], [0, -0.9], [0.5, 0.1], [1, -0.5], [1, 0.7]]) q.lineTo(x + a * R, y + b * R); q.fill(); for (const a of [-1, 0, 1]) { q.beginPath(); q.arc(x + a * R, y + (a ? -0.6 : -1) * R, R * 0.16, 0, 7); q.fill(); } };
  const mb = matiere({ transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, map: toile(128, 320, (q) => { q.fillStyle = tis; q.strokeStyle = emb; q.lineWidth = 8; q.beginPath(); q.moveTo(0, 0); q.lineTo(128, 0); q.lineTo(128, 264); q.lineTo(64, 318); q.lineTo(0, 264); q.closePath(); q.fill(); q.stroke(); blason(q, 64, 136, 38); }) }); for (const x of [-36, -26, -17.5, 17.5, 26, 36]) pose(g, new THREE.PlaneGeometry(4, 10), mb, [x, 11.6, z + 2.15]);
  if (p.tapis !== false) { const t = toile(128, 256, (q) => { q.fillStyle = emb; q.fillRect(0, 0, 128, 256); q.fillStyle = tis; q.fillRect(10, 0, 108, 256); q.strokeStyle = emb; q.lineWidth = 5; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(64, i * 64 + 4); q.lineTo(96, i * 64 + 32); q.lineTo(64, i * 64 + 60); q.lineTo(32, i * 64 + 32); q.closePath(); q.stroke(); } }); t.repeat.set(1, 6); bande(c, 0, -2, 7, 60, matiere({ map: t })); }
  for (const [x, zz] of [[-20, -12], [22, -16], [-30, -4]]) { const e = etal(c, tis, "#f4ead0"); e.position.set(x, 0, zz); e.rotation.y = x < 0 ? 0.9 : -0.9; c.s.add(mailles(e)); }
  semer(c, 9, [-34, 34], [-28, 0], 13, () => { const b = new THREE.Group(); pose(b, new THREE.CylinderGeometry(1, 1, 2.2, 16), mat("#8a5c34"), [0, 1.1, 0]); for (const y of [0.4, 1.8]) pose(b, new THREE.CylinderGeometry(1.06, 1.06, 0.2, 16), fer, [0, y, 0]); return b; }); c.s.add(mailles(g));
  if (p.torches !== false) [-7.6, 7.6, -22, 22].forEach((x, i) => ajouterEffet(c, { effet: "flamme", pos: [x, 8.6, z + (i < 2 ? 5 : 3)], taille: 1.15, lumiere: i < 2 ? 34 : 0 }, i));
};

/** Campagne : champs, moulin qui tourne, clôtures, meules, moutons */
const campagne = (c) => {
  sol(c, "#94c052", "#679a38", { cells: 9, brins: "#b8dc78", repeat: 60 }); bande(c, 0, -130, 7, 380, matiere({ map: enTexture(nuagee({ taille: 256, graine: 3, sombre: "#a07c50", clair: "#cdab78", mailles: 7, grain: 0.15 }), [1, 40]) })); const b = mat("#6a4426");
  for (const [x, z, w, l, k] of [[-58, -70, 50, 70, "#e8c34c"], [58, -84, 52, 80, "#7aa83c"], [-64, -170, 60, 80, "#b0823f"], [66, -186, 60, 90, "#e8c34c"]]) { const t = toile(64, 64, (q) => { q.fillStyle = k; q.fillRect(0, 0, 64, 64); q.fillStyle = "#00000022"; q.fillRect(0, 0, 22, 64); q.fillStyle = "#ffffff22"; q.fillRect(34, 0, 12, 64); }); t.repeat.set(w / 3, 1); bande(c, x, z, w, l, matiere({ map: t }), 0.05); }
  const m = new THREE.Group(), ailes = new THREE.Group(); pose(m, new THREE.CylinderGeometry(4.6, 6.6, 22, 12), mat("#f4ecda"), [0, 11, 0]); pose(m, new THREE.ConeGeometry(6, 7, 12), mat("#a8472e"), [0, 25.4, 0]); pose(m, boite(3, 5, 0.5), b, [0, 2.5, 6.4]); pose(m, new THREE.CylinderGeometry(0.6, 0.6, 3.4, 10), b, [0, 21, 6], [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) { const a = new THREE.Group(); pose(a, boite(0.5, 15, 0.4), b, [0, 7.5, 0]); pose(a, boite(3.2, 11, 0.16), mat("#fbf3de"), [1.7, 9, 0]); a.rotation.z = (i * Math.PI) / 2; ailes.add(a); }
  ailes.position.set(0, 21, 7.8); ailes.userData.libre = true; m.add(ailes); m.position.set(c.p.moulinX ?? -20, 0, -78); m.rotation.y = 0.3; c.s.add(mailles(m)); c.fx.push({ maj: (f) => (ailes.rotation.z = f * 0.018) });
  rangees(c, { x: 10, z0: 4, z1: -120, pas: [6, 6], alea: 0 }, () => { const g = new THREE.Group(); pose(g, boite(0.4, 2.8, 0.4), b, [0, 1.4, 0]); for (const y of [1, 2.1]) pose(g, boite(0.2, 0.35, 6), b, [0, y, 3]); return g; });
  semer(c, 9, [-46, 46], [-80, -10], 15, () => { const g = new THREE.Group(); pose(g, new THREE.CylinderGeometry(2.3, 2.3, 3.4, 22), mat("#dcb44a"), [0, 2.3, 0], [Math.PI / 2, 0, 0]); return g; });
  semer(c, 13, [-40, 40], [-66, -6], 13, () => { const g = new THREE.Group(), n = mat("#2a2420"); pose(g, new THREE.IcosahedronGeometry(1.2, 2), mat("#faf6ea"), [0, 1.9, 0], [0, 0, 0], [0.95, 0.85, 1.3]); pose(g, new THREE.SphereGeometry(0.5, 12, 8), n, [0, 2.4, 1.7], [0, 0, 0], [0.85, 1, 1.1]); for (const x of [-0.5, 0.5]) for (const z of [-0.8, 0.8]) pose(g, boite(0.28, 1.2, 0.28), n, [x, 0.6, z]); return g; });
  semer(c, 18, [-90, 90], [-230, -20], 30, () => arbre(c, choix(c, ["#5c9a3c", "#78ac44", "#4c8a3a"]), "#6a4a30", 1.4)); collines(c, "#86b060", 9, -330, 30);
};

/** Maison : salon ouvert côté caméra, couleurs au choix ; "nuit": true allume la lampe */
const maison = (c) => {
  const { mur = "#f2d8b0", bas = "#d08a5c", rideaux = "#d8483a", canape = "#2f7a8a", fenetreX = -7, nuit, table } = c.p, g = new THREE.Group(), b = mat("#8a5a34"), cl = mat("#fbf4e4"), can = mat(canape);
  const pq = toile(512, 512, (q) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { q.fillStyle = choix(c, ["#b07a48", "#a26c3c", "#bd8854", "#976236"]); q.fillRect(x * 171 - (y % 2) * 85, y * 64, 169, 62); } }); pq.repeat.set(3, 3); bande(c, 0, 60, 500, 148, mat("#8a6440"), -0.02); bande(c, 0, 3, 36, 34, matiere({ map: pq }), 0);
  const m = matiere({ map: toile(512, 256, (q) => { q.fillStyle = mur; q.fillRect(0, 0, 512, 256); q.fillStyle = "#ffffff20"; for (let x = 0; x < 512; x += 64) q.fillRect(x, 0, 30, 256); q.fillStyle = bas; q.fillRect(0, 178, 512, 78); q.fillStyle = "#fbf4e4"; q.fillRect(0, 172, 512, 9); q.fillRect(0, 244, 512, 12); }) }), murs = new THREE.Group(); pose(murs, boite(36, 14, 0.6), m, [0, 7, -13]); for (const x of [-18, 18]) pose(murs, boite(0.6, 14, 34), m, [x, 7, 4]); pose(murs, boite(36, 0.4, 34), cl, [0, 14.2, 4]); murs.traverse((o) => { o.receiveShadow = true; }); c.s.add(murs);
  pose(g, boite(6.4, 6.4, 0.4), cl, [fenetreX, 8, -12.7]); pose(g, boite(5.6, 5.6, 0.44), brille(nuit ? "#1c2c5c" : "#a8dcf8", nuit ? 0.5 : 0.7), [fenetreX, 8, -12.66]); pose(g, boite(0.3, 5.6, 0.5), cl, [fenetreX, 8, -12.6]); pose(g, boite(5.6, 0.3, 0.5), cl, [fenetreX, 8, -12.6]); for (const s of [-1, 1]) pose(g, boite(1.7, 7.6, 0.5), mat(rideaux), [fenetreX + s * 3.5, 7.8, -12.3]); pose(g, boite(9, 0.3, 0.4), b, [fenetreX, 11.8, -12.2]);
  pose(g, boite(10, 1.8, 4), can, [8.6, 1.5, -9.4]); pose(g, boite(10, 3.4, 1.3), can, [8.6, 3.2, -11.2]); for (const s of [-1, 1]) { pose(g, boite(1.3, 2.8, 4.2), can, [8.6 + s * 5.3, 2, -9.4]); pose(g, boite(1.9, 1.7, 0.7), mat("#f4b838"), [8.6 + s * 2.6, 3.1, -10.2], [0.2, 0, 0.1]); }
  const tap = new THREE.Mesh(new THREE.CircleGeometry(6.6, 44).rotateX(-Math.PI / 2), matiere({ map: toile(256, 256, (q) => { ["#c8402e", "#f4d8a0", "#2a6a7a", "#f4d8a0", "#c8402e"].forEach((k, i) => { q.fillStyle = k; q.beginPath(); q.arc(128, 128, 128 - i * 24, 0, 7); q.fill(); }); }) })); tap.position.set(0, 0.06, -2); tap.userData.libre = true; tap.receiveShadow = true; c.s.add(tap);
  pose(g, boite(7.6, 8, 1.8), b, [-14, 4, -11.8]); for (let y = 0; y < 3; y++) for (let k = 0; k < 11; k++) pose(g, boite(0.42, 1.4 + c.r() * 0.5, 1.2), mat(choix(c, ["#c8402e", "#2a6a9a", "#e8b030", "#3a8a5a", "#7a3a7a"])), [-17 + k * 0.56, 1.9 + y * 2.5, -10.7]);
  for (const [x, y, k] of [[2.4, 9, "#2a6a9a"], [12, 9.6, "#3a8a5a"]]) { pose(g, boite(3.6, 2.8, 0.3), b, [x, y, -12.6]); pose(g, boite(3, 2.2, 0.36), mat("#f8e8c8"), [x, y, -12.56]); pose(g, new THREE.ConeGeometry(0.8, 1.4, 4), mat(k), [x - 0.4, y - 0.3, -12.4], [0, 0.78, 0], [1, 1, 0.1]); pose(g, new THREE.SphereGeometry(0.3, 12, 8), mat("#f4b838"), [x + 0.9, y + 0.5, -12.4], [0, 0, 0], [1, 1, 0.2]); }
  pose(g, new THREE.CylinderGeometry(1, 1.2, 0.3, 18), b, [15.6, 0.15, -10.6]); pose(g, new THREE.CylinderGeometry(0.12, 0.12, 7.6, 8), b, [15.6, 4, -10.6]); pose(g, new THREE.CylinderGeometry(0.9, 1.6, 1.8, 22), brille("#ffd890", nuit ? 2 : 0.4), [15.6, 8.4, -10.6]);
  pose(g, new THREE.CylinderGeometry(1, 0.8, 1.7, 16), mat("#c8663a"), [2.2, 0.85, -11.4]); for (let i = 0; i < 9; i++) pose(g, new THREE.SphereGeometry(1, 10, 8), mat("#4c9a4a"), [2.2 + Math.cos(i * 0.7), 3 + (i % 3) * 0.7, -11.4 + Math.sin(i * 0.7) * 0.6], [0, i, 0.6], [0.34, 1.3, 0.16]);
  if (table) { pose(g, boite(8, 0.3, 4), b, [table[0], 2.8, table[1]]); for (const x of [-3.6, 3.6]) for (const z of [-1.6, 1.6]) pose(g, boite(0.35, 2.7, 0.35), b, [table[0] + x, 1.35, table[1] + z]); }
  if (nuit) { const l = new THREE.PointLight("#ffb860", 130, 44, 1.6); l.position.set(13, 8, -7); c.s.add(l); } c.s.add(mailles(g));
};

/** Volcan : montagne de lave, roches noires, village au pied ; "eruption": true déclenche la catastrophe */
const volcan = (c) => {
  const E = c.p.eruption, H = 150, X = c.p.volcanX ?? 0; sol(c, "#8a6a58", "#54403a", { cells: 6, repeat: 42, strength: 1.8 });
  const geo = new THREE.CylinderGeometry(20, 128, H, 84, 36, true), q = geo.attributes.position, K = new THREE.Color(), coul = [], b = champ(64, 5, 6, 4), lave = new THREE.Color(E ? "#ff5a18" : "#d84a1a").multiplyScalar(E ? 2.6 : 1.7), roc = new THREE.Color("#6a5048"), noir = new THREE.Color("#3a2c2e");
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(z, x), h = (q.getY(i) + H / 2) / H, n = b[Math.floor(h * 60) * 64 + Math.floor((a / 6.2832 + 0.5) * 63)], k = 1 + (n - 0.5) * 0.34 + Math.sin(a * 9) * 0.05 * (1 - h); q.setX(i, x * k); q.setZ(i, z * k); K.copy(noir).lerp(roc, n); if (Math.abs(Math.sin(a * 3.5 + Math.sin(h * 9) * 0.5 + 0.9)) < 0.1 * (0.35 + h) || h > 0.975) K.copy(lave); coul.push(K.r, K.g, K.b); }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(coul, 3)); geo.computeVertexNormals(); const v = new THREE.Mesh(geo, matiere({ vertexColors: true, flatShading: true })); v.position.set(X, H / 2 - 3, -300); c.s.add(v);
  for (let i = 0; i < 4; i++) ajouterEffet(c, { effet: "fumee", pos: [X + (i - 1.5) * 8, H - 8, -300], nombre: 9, haut: 110, taille: 46, large: 20, couleur: E ? "#3a2c30" : "#8a8088", force: 0.6, vitesse: 0.004 }, i);
  if (E) { ajouterEffet(c, { effet: "flamme", pos: [X, H - 10, -300], taille: 30, lumiere: 0 }); ajouterEffet(c, { effet: "meteores", nombre: 6, de: [X - 50, H + 20, -230], vitesse: [0.7, -0.9, 1.2], taille: 3.4, ecart: 22 }); ajouterEffet(c, { effet: "braises" }); }
  semer(c, 40, [-80, 80], [-150, 2], 10, () => rocher(c, choix(c, ["#4a3c3a", "#5c4a44", "#3c3234"]), 0.8 + c.r() * 2.6));
  if (c.p.maisons !== false) rangees(c, { x: 19, z0: -6, z1: -110, pas: [19, 24], alea: 7 }, (cote, i) => { const g = new THREE.Group(), x = -cote * 5.05; pose(g, boite(10, 7, 12), mat(["#e8d0a8", "#d8a880", "#f0e2c8"][i % 3]), [0, 3.5, 0]); pose(g, toitPrisme(), mat("#8a4a34"), [0, 7, 0], [0, 0, 0], [12.4, 5.5, 14]); pose(g, boite(0.4, 4.6, 2.6), mat("#4a2c1c"), [x, 2.3, 0]); for (const z of [-3.8, 3.8]) pose(g, boite(0.4, 2, 2), brille("#ffc060", c.p.nuit ? 1.8 : 0.3), [x, 4.2, z]); return g; });
};

/** Fond de la mer : coraux, algues qui ondulent, épave, poissons, bulles. Ambiance SOUS_MARIN */
const fondMarin = (c) => {
  sol(c, "#e4d4a4", "#a8a080", { cells: 7, repeat: 40, strength: 1.6 }); const C = ["#ff6a5a", "#ff9ac0", "#ffb840", "#b070e0", "#50d0b0"];
  semer(c, 34, [-50, 50], [-90, 2], 8.6, (i) => { const g = new THREE.Group(), m = mat(choix(c, C)), k = 0.8 + c.r() * 1.2, n = [9, 5, 4][i % 3]; for (let b = 0; b < n; b++) { const a = b * 1.3, X = Math.cos(a) * k * 0.8, Z = Math.sin(a) * k * 0.8, h = (2 + c.r() * 2.6) * k; if (n === 9) pose(g, new THREE.CapsuleGeometry(0.3 * k, h, 4, 8), m, [X, h / 2, Z], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]); else if (n === 5) pose(g, new THREE.SphereGeometry(k, 14, 10), m, [X * 1.2, 0.5 * k, Z * 1.2]); else pose(g, new THREE.CylinderGeometry(1.5 * k, 0.4 * k, 0.4 * k, 18), m, [X, (0.8 + b * 0.9) * k, Z]); } return g; });
  const al = []; for (let i = 0; i < 46; i++) { const g = new THREE.Group(), m = mat(choix(c, ["#2f9a5a", "#4cb85a", "#1f7a60"])), n = 5 + Math.floor(c.r() * 5); let x = entre(c, -46, 46), p = g; if (Math.abs(x) < 9) x += x < 0 ? -9 : 9; for (let k = 0; k < n; k++) { const j = new THREE.Group(); j.position.y = k ? 1.5 : 0; pose(j, boite(0.9 - (0.7 * k) / n, 1.6, 0.12), m, [0, 0.8, 0]); p.add(j); p = j; al.push([j, i + k * 0.5]); } g.position.set(x, 0, entre(c, -80, 0)); g.userData.libre = true; c.s.add(mailles(g)); }
  const e = new THREE.Group(), b1 = mat("#6a4a34"), b2 = mat("#4c3426"), P = []; for (let k = -5; k <= 5; k++) { const w = Math.cos(k * 0.24); pose(e, boite(4.2, 9 * w + 2, 13 * w), k % 2 ? b1 : b2, [k * 4, 4.6, 0]); } pose(e, boite(1.2, 26, 1.2), b2, [4, 17, 0]); pose(e, boite(0.8, 0.8, 16), b2, [4, 24, 0]); pose(e, boite(0.2, 9, 12), mat("#d8ccb0"), [4.6, 19, 0]); e.position.set(16, -1, -66); e.rotation.set(0.1, 0.5, 0.28); c.s.add(mailles(e)); semer(c, 14, [-44, 44], [-70, 2], 9, () => rocher(c, "#7a8a8c", 1 + c.r() * 2.4));
  for (let i = 0; i < 26; i++) { const g = new THREE.Group(), k = 0.5 + c.r() * 0.7, m = mat(choix(c, ["#ff9030", "#ffd040", "#40b0ff", "#ff6a8a"])); pose(g, new THREE.SphereGeometry(0.8 * k, 14, 10), m, [0, 0, 0], [0, 0, 0], [1.5, 1, 0.45]); pose(g, new THREE.ConeGeometry(0.6 * k, 0.9 * k, 4), m, [-1.5 * k, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.3]); for (const z of [-1, 1]) { pose(g, new THREE.SphereGeometry(0.17 * k, 8, 6), mat("#fff"), [0.75 * k, 0.18 * k, z * 0.3 * k]); pose(g, new THREE.SphereGeometry(0.09 * k, 8, 6), mat("#111"), [0.84 * k, 0.18 * k, z * 0.4 * k]); } g.userData.libre = true; c.s.add(g); P.push([g, entre(c, 0, 90), entre(c, 6, 20), entre(c, -50, -12), (0.06 + c.r() * 0.08) * (c.r() < 0.5 ? 1 : -1), c.r() * 6]); }
  c.fx.push({ maj: (f) => { al.forEach(([j, d]) => (j.rotation.z = Math.sin(f * 0.045 + d) * 0.13)); P.forEach(([g, x, y, z, v, d]) => { g.position.set(((((x + f * v) % 90) + 90) % 90) - 45, y + Math.sin(f * 0.05 + d) * 0.8, z); g.rotation.y = (v > 0 ? 0 : Math.PI) + Math.sin(f * 0.3 + d) * 0.16; }); } }); ajouterEffet(c, { effet: "bulles" });
};

/** Antiquité : temple à colonnes, braseros, oliviers */
const temple = (c) => {
  dallage(c, { clair: "#ecdfc4", sombre: "#cdbb98", joint: "#9a8868", repete: [54, 54], rangs: 5, largeur: [1, 1], arrondi: 0.04, ecart: 0.03 }); const bl = mat("#f6eedc"), om = mat("#d8caac"), or = mat("#e8b440");
  const col = (h, r = 1.5) => { const g = new THREE.Group(); pose(g, boite(r * 2.7, 0.8, r * 2.7), om, [0, 0.4, 0]); pose(g, new THREE.CylinderGeometry(r * 0.86, r, h, 20), bl, [0, 0.8 + h / 2, 0]); for (let i = 0; i < 12; i++) pose(g, boite(0.16, h, 0.16), om, [Math.cos(i * 0.5236) * r * 0.93, 0.8 + h / 2, Math.sin(i * 0.5236) * r * 0.93]); pose(g, new THREE.CylinderGeometry(r * 1.3, r * 0.9, 0.9, 20), bl, [0, h + 1.2, 0]); pose(g, boite(r * 2.8, 0.7, r * 2.8), bl, [0, h + 2, 0]); return g; };
  rangees(c, { x: 13, z0: -4, z1: -50, pas: [11, 11], alea: 0 }, () => col(15)); const t = new THREE.Group(); for (let i = 0; i < 5; i++) pose(t, boite(56 - i * 3, 1.2, 40 - i * 3), i % 2 ? bl : om, [0, 0.6 + i * 1.2, 0]); for (let i = 0; i < 6; i++) { const k = col(20, 1.7); k.position.set(-19 + i * 7.6, 6, 12); t.add(k); }
  pose(t, boite(38, 22, 20), mat("#e2d2b0"), [0, 17, -2]); pose(t, boite(8, 15, 0.6), mat("#3a2418"), [0, 13.5, 8.2]); pose(t, boite(48, 3.4, 34), bl, [0, 30.6, 0]); pose(t, toitPrisme(), [bl, mat("#c8683c")], [0, 32.3, 0], [0, 0, 0], [50, 10, 36]); pose(t, new THREE.CylinderGeometry(3, 3, 0.6, 28), or, [0, 36.4, 18.2], [Math.PI / 2, 0, 0]); t.position.z = -88; c.s.add(mailles(t));
  for (const x of [-9.4, 9.4]) { const g = new THREE.Group(); pose(g, new THREE.CylinderGeometry(0.5, 0.9, 3.4, 12), om, [0, 1.7, 0]); pose(g, new THREE.CylinderGeometry(1.6, 0.8, 1.1, 18), or, [0, 3.9, 0]); g.position.set(x, 0, -16); c.s.add(mailles(g)); ajouterEffet(c, { effet: "flamme", pos: [x, 4.4, -16], taille: 1.2, lumiere: c.p.nuit ? 40 : 14 }, x + 10); }
  semer(c, 16, [-70, 70], [-150, 0], 26, () => arbre(c, choix(c, ["#8aa060", "#748e50"]), "#7a624a", 1.1)); collines(c, "#b0a878", 7, -330, 34);
};

export const LIEUX = { villageAfricain, marcheAfricain, rueAfricaine, rueEurope, courChateau, campagne, villeModerne, quartier, maison, courEcole, salleClasse, villageAsiatique, desert, temple, villageNeige, plage, foret, volcan, fondMarin, espace };

/** Regroupe les centaines de pièces fixes d'un lieu en quelques dessins : même image, calcul bien plus rapide. */
const fusionner = (racine) => {
  racine.updateMatrixWorld(true); const lots = new Map(), vide = [], fixe = (o) => { for (; o; o = o.parent) if (o.userData.libre) return false; return true; };
  racine.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !fixe(o) || o.geometry.type === "PlaneGeometry" || o.matrixWorld.determinant() < 0) return; const ms = [].concat(o.material); if (ms.some((m) => !m.isMeshLambertMaterial || m.transparent || m.vertexColors)) return;
    const g0 = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, N = g0.attributes.position.count;
    for (const p of ms.length > 1 ? g0.groups : [{ start: 0, count: N, materialIndex: 0 }]) {
      const m = ms[p.materialIndex ?? 0], g = new THREE.BufferGeometry(); if (!m) continue; for (const k of ["position", "normal", "uv"]) { const a = g0.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(a.array.slice(p.start * a.itemSize, Math.min(N, p.start + p.count) * a.itemSize), a.itemSize)); } g.applyMatrix4(o.matrixWorld);
      const cle = [m.map?.uuid, m.normalMap?.uuid, m.color.getHex(), m.emissive.getHex(), m.emissiveIntensity, m.flatShading, m.side, o.castShadow].join(); if (!lots.has(cle)) lots.set(cle, { m, ombre: o.castShadow, l: [] }); lots.get(cle).l.push(g);
    }
    vide.push(o);
  });
  vide.forEach((o) => o.removeFromParent()); for (const { m, ombre, l } of lots.values()) { const x = new THREE.Mesh(mergeGeometries(l), m); x.castShadow = ombre; x.receiveShadow = true; racine.add(x); }
};
const faits = new Map();
export const lieu = (nom, reglages = {}) => {
  const cle = nom + JSON.stringify(reglages), deja = faits.get(cle); if (deja) return deja; if (!LIEUX[nom]) throw new Error(`décor inconnu « ${nom} ». Choix : ${Object.keys(LIEUX).join(", ")}`);
  const s = reglages.graine ?? 41 + nom.length * 13, g = new THREE.Group(), c = { s: g, r: alea(s), p: reglages, seed: s, fx: [] }; LIEUX[nom](c); if (reglages.neige) ajouterEffet(c, { effet: "flocons", ...(typeof reglages.neige === "object" ? reglages.neige : {}) });
  fusionner(g); if (faits.size > 5) faits.delete(faits.keys().next().value); const x = { objet: g, maj: (f, cam) => c.fx.forEach((e) => e.maj(f, cam)) }; faits.set(cle, x); return x;
};
