// Textures et matières, toutes dessinées par le code. Gardées en mémoire : le même lieu revient sans être recalculé.
import * as THREE from "three";

export const alea = (graine) => { let e = (graine * 2654435761) >>> 0; return () => { e = (e + 0x9e3779b9) >>> 0; let x = e; x = Math.imul(x ^ (x >>> 16), 0x21f0aaad); x = Math.imul(x ^ (x >>> 15), 0x735a2d97); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; }; };
export const tirage = (n, graine = 0) => alea(n * 7349 + graine * 104729 + 11)();
export const toile = (l, h = l) => { const c = document.createElement("canvas"); c.width = l; c.height = h; return [c, c.getContext("2d")]; };
export const teinte = (a, b, k) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
export const ombrer = (c, k) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();

/** Matière mate de base. Beaucoup plus rapide à calculer qu'une matière physique, et fidèle au style jouet. */
export const matiere = ({ roughness, metalness, ...o }) => new THREE.MeshLambertMaterial(o);

export const enTexture = (c, repete = [1, 1], couleur = true) => {
  const t = new THREE.CanvasTexture(c); if (couleur) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repete); t.anisotropy = 8; return t;
};

/** Champ de bruit qui se répète sans couture, valeurs de 0 à 1. */
export const champ = (n, graine, mailles, couches = 4) => {
  const s = new Float32Array(n * n); let somme = 0;
  for (let c = 0, force = 1, m = mailles; c < couches && m <= n; c++, force *= 0.5, m *= 2) {
    const r = alea(graine * 31 + c), g = Float32Array.from({ length: m * m }, r), ix = new Int32Array(n), jx = new Int32Array(n), fx = new Float32Array(n);
    for (let x = 0; x < n; x++) { const u = (x * m) / n, i = u | 0, f = u - i; ix[x] = i; jx[x] = (i + 1) % m; fx[x] = f * f * (3 - 2 * f); }
    for (let y = 0, p = 0; y < n; y++) { const a = ix[y] * m, b = jx[y] * m, v = fx[y]; for (let x = 0; x < n; x++, p++) { const i = ix[x], j = jx[x], u = fx[x], h = g[a + i] + (g[a + j] - g[a + i]) * u, l = g[b + i] + (g[b + j] - g[b + i]) * u; s[p] += (h + (l - h) * v) * force; } }
    somme += force;
  }
  for (let p = 0; p < s.length; p++) s[p] /= somme; return s;
};
const rvb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Toile nuagée entre deux couleurs. */
export const nuagee = ({ taille = 512, graine = 1, sombre, clair, mailles = 5, couches = 5, contraste = 1, grain = 0 }) => {
  const [c, g] = toile(taille), b = champ(taille, graine, mailles, couches), A = rvb(sombre), B = rvb(clair), im = g.createImageData(taille, taille), r = alea(graine + 77);
  for (let p = 0, q = 0; p < b.length; p++, q += 4) { const k = Math.min(1, Math.max(0, 0.5 + (b[p] - 0.5) * 2.2 * contraste + (r() - 0.5) * grain)); for (let z = 0; z < 3; z++) im.data[q + z] = A[z] + (B[z] - A[z]) * k; im.data[q + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
};
/** Relief (carte de normales) tiré de la clarté d'une toile. */
export const relief = (source, force) => {
  const n = source.width, m = source.height, d = source.getContext("2d").getImageData(0, 0, n, m).data, h = new Float32Array(n * m), [c, g] = toile(n, m), im = g.createImageData(n, m);
  for (let p = 0; p < h.length; p++) h[p] = (d[p * 4] + d[p * 4 + 1] + d[p * 4 + 2]) / 765;
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
    const dx = (h[y * n + ((x + n - 1) % n)] - h[y * n + ((x + 1) % n)]) * force * 4, dy = (h[((y + 1) % m) * n + x] - h[((y + m - 1) % m) * n + x]) * force * 4, l = 127.5 / Math.hypot(dx, dy, 1), q = (y * n + x) * 4;
    im.data[q] = 127.5 + dx * l; im.data[q + 1] = 127.5 + dy * l; im.data[q + 2] = 127.5 + l; im.data[q + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
};
export const enRelief = (couleur, hauteur, repete, force = 1, plus = {}) => matiere({ map: enTexture(couleur, repete), normalMap: enTexture(relief(hauteur ?? couleur, force), repete, false), ...plus });

/** Mur ou sol de pierres posées en rangs : couleur et relief. */
export const pierres = ({ graine = 1, taille = 512, clair, sombre, joint, rangs = 8, largeur = [1.2, 2.6], arrondi = 0.2, ecart = 0.09, repete = [1, 1], force = 1.3 }) => {
  const [c, g] = toile(taille), [b, q] = toile(taille), r = alea(graine), H = taille / rangs; g.fillStyle = joint; g.fillRect(0, 0, taille, taille); q.fillStyle = "#000"; q.fillRect(0, 0, taille, taille);
  for (let y = 0; y < rangs; y++) {
    const L = []; let t = 0; while (t < taille) { const l = H * (largeur[0] + r() * (largeur[1] - largeur[0])); L.push(l); t += l; }
    const k = taille / t; let x = r() * H; // le rang est ajusté pour se répéter sans couture
    for (const l0 of L) {
      const l = l0 * k, e = H * ecart, teint = teinte(sombre, clair, r()), R = H * arrondi;
      for (const d of [0, -taille]) if (x + d < taille && x + d + l > 0) {
        const X = x + d + e, Y = y * H + e, W = l - 2 * e, Z = H - 2 * e, dg = g.createLinearGradient(0, Y, 0, Y + Z); dg.addColorStop(0, ombrer(teint, 1.16)); dg.addColorStop(0.75, teint); dg.addColorStop(1, ombrer(teint, 0.72));
        g.fillStyle = dg; g.beginPath(); g.roundRect(X, Y, W, Z, R); g.fill();
        for (let z = 0; z < 4; z++) { const m = z * H * 0.045; q.fillStyle = `rgb(${[110, 165, 205, 232][z]},${[110, 165, 205, 232][z]},${[110, 165, 205, 232][z]})`; q.beginPath(); q.roundRect(X + m, Y + m, Math.max(1, W - 2 * m), Math.max(1, Z - 2 * m), R); q.fill(); }
      }
      x += l;
    }
  }
  const n = nuagee({ taille: 256, graine: graine + 5, sombre: "#a8a8a8", clair: "#ffffff", mailles: 12, grain: 0.35 }); for (const z of [g, q]) { z.globalCompositeOperation = "multiply"; z.drawImage(n, 0, 0, taille, taille); z.globalCompositeOperation = "source-over"; }
  return enRelief(c, b, repete, force);
};
let halo; /** disque doux : fumée, lueurs, ombres de contact */
export const disque = () => { if (!halo) { const [c, g] = toile(128), d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, "#fff"); d.addColorStop(0.45, "rgba(255,255,255,.55)"); d.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = d; g.fillRect(0, 0, 128, 128); halo = new THREE.CanvasTexture(c); } return halo; };
