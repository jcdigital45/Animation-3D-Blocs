// Le film : lit film.json et dessine n'importe quelle image, dans n'importe quel ordre.
import * as THREE from "three";
import { AMBIANCES, eclairer } from "./lumieres.js";
import { Image as Chaine } from "./rendu.js";
import { lieu } from "./decors.js";
import { effet } from "./effets.js";
import { foule } from "./foule.js";
import { Perso, jouer } from "./personnages.js";
import { VISAGES } from "./visages.js";
import { tirage, toile } from "./textures.js";

const QUALITES = { rapide: { echelle: 0.75, ombre: 1536, flou: 3, lisse: 4, contact: 6 }, normale: { echelle: 1, ombre: 2048, flou: 5, lisse: 4, contact: 9 }, haute: { echelle: 1.5, ombre: 4096, flou: 8, lisse: 4, contact: 14 } };
const ALLURES = { droite: (k) => k, freine: (k) => 1 - (1 - k) ** 3, lance: (k) => k ** 3, douce: (k) => k * k * (3 - 2 * k) };
const melange = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
let F, gl, chaine, Q, sortie, g2, plan;

const viser = (cam, C, f, graine) => {
  const K = C.cles; let i = 0; while (i < K.length - 1 && f >= K[i + 1].f) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], k = b === a || f <= a.f ? 0 : ALLURES[b.allure ?? "droite"](Math.min(1, (f - a.f) / (b.f - a.f)));
  const p = melange(a.pos, b.pos, k), v = melange(a.vise, b.vise, k); p[0] += Math.sin(f * 0.031 + graine) * 0.035; p[1] += Math.sin(f * 0.043 + graine * 2) * 0.03; cam.position.set(...p); cam.up.set(0, 1, 0); cam.lookAt(...v);
  const s = C.secousse; if (s && f >= s.debut) { const t = f - s.debut, n = Math.floor(f * 1.0001), x = s.force * (s.genre === "choc" ? Math.exp(-t * 0.2) : s.genre === "gronde" ? 0.55 + 0.45 * Math.sin(t * 0.23) : 1) * (Math.PI / 180); cam.rotateX((tirage(n, graine) - 0.5) * 2 * x); cam.rotateY((tirage(n + 500, graine) - 0.5) * 2 * x); cam.rotateZ((tirage(n + 900, graine) - 0.5) * x); } if (C.penche) cam.rotateZ((C.penche * Math.PI) / 180); cam.updateMatrixWorld();
};
const monter = (p, i) => {
  const scene = new THREE.Scene(), r = F.largeur / F.hauteur, ch = p.camera.champ ?? 47, v = r < 0.66 ? (Math.atan((Math.tan((ch * Math.PI) / 360) * 0.66) / r) * 360) / Math.PI : ch, cam = new THREE.PerspectiveCamera(v, r, 0.3, 2600), graine = (p.graine ?? i * 37 + 11);
  const L = eclairer(scene, p.lumiere, p.retouche, p.ombre, Q.ombre), D = lieu(p.decor, p.reglages); scene.add(D.objet);
  const A = p.acteurs.map((a, k) => { const j = jouer(a, F.personnages[a.qui], k, graine); scene.add(j.P.racine); if (a.badge) { j.badge = badge(a.badge, a.badgeCouleur); j.P.racine.add(j.badge.objet); } return j; }), N = (p.foules ?? []).map((x, k) => foule(x, x.graine ?? graine + k)), E = (p.effets ?? []).map((x, k) => ({ ...effet(x, graine + k * 17), suit: x.suit })); [...N, ...E].forEach((x) => scene.add(x.objet));
  return { i, p, scene, cam, L, D, A, N, E, graine, maj(f) { const t = f + p.depart; L.maj(t); A.forEach((a) => { a.maj(f); a.badge?.maj(f); }); viser(cam, p.camera, f, graine); D.maj(t, cam); N.forEach((x) => x.maj(f)); E.forEach((x) => { if (x.suit != null) { const [ax, az] = A[x.suit].ou(f - 5); x.objet.position.set(ax, 0, az); } x.maj(f, cam); }); }, fermer() { scene.remove(D.objet); scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); o.shadow?.dispose?.(); }); } };
};
const badges = new Map();
const badge = (etapes, couleur = "#ffe14a") => {
  const tex = (t) => { const c = t + couleur; if (!badges.has(c)) { const [k, g] = toile(512, 256); let s = 190; g.textAlign = "center"; g.textBaseline = "middle"; do { g.font = `700 ${s}px Poppins, sans-serif`; s -= 8; } while (g.measureText(t).width > 470 && s > 40); g.lineJoin = "round"; g.lineWidth = 30; g.strokeStyle = "#10131c"; g.strokeText(t, 256, 138); g.fillStyle = couleur; g.fillText(t, 256, 138); const x = new THREE.CanvasTexture(k); x.colorSpace = THREE.SRGBColorSpace; badges.set(c, x); } return badges.get(c); };
  const m = new THREE.SpriteMaterial({ map: tex(etapes[0].v), transparent: true, depthWrite: false, fog: false }), s = new THREE.Sprite(m); s.renderOrder = 5; return { objet: s, maj: (f) => { let e = etapes[0]; for (const x of etapes) if (x.f <= f) e = x; m.map = tex(e.v); const d = f - e.f, k = e.f > 0 && d < 12 ? 1 + 0.6 * Math.exp(-d * 0.35) : 1; s.scale.set(3.5 * k, 1.75 * k, 1); s.position.y = 6.95 + Math.sin(f * 0.07) * 0.08; } };
};
const vitesse = (p, f) => { const C = p.camera, a = new THREE.PerspectiveCamera(), b = a.clone(), c = { ...C, secousse: null }; viser(a, c, f - 1, 0); viser(b, c, f, 0); return a.quaternion.angleTo(b.quaternion) * 57.3 + a.position.distanceTo(b.position) * 0.9; };
const sousTitre = (n) => {
  let m = null; for (const x of F.mots) { if (x.f > n) break; m = x; } if (!m?.t) return; const W = sortie.width, H = sortie.height, base = Math.min(W, H * 0.75), d = n - m.f; let s = base * 0.094; g2.font = `700 ${s}px Poppins`; const l = g2.measureText(m.t).width; if (l > W * 0.88) s *= (W * 0.88) / l; const k = d < 4 ? 1 + 0.13 * (1 - d / 4) : 1, y = Math.max(0, (H - (W * 4) / 3) / 2) + Math.min(H, (W * 4) / 3) * 0.712;
  g2.save(); g2.translate(W / 2, y); g2.scale(k, k); g2.font = `700 ${s}px Poppins`; g2.textAlign = "center"; g2.lineJoin = "round"; g2.lineWidth = s * 0.22; g2.strokeStyle = g2.fillStyle = "#0c0c12"; g2.strokeText(m.t, s * 0.04, s * 0.07); g2.strokeText(m.t, 0, 0); g2.fillStyle = m.fort ? F.couleurForte ?? "#ffe14a" : "#ffffff"; g2.fillText(m.t, 0, 0); g2.restore();
};
/** dessine l'image n ; force : moment choisi dans un plan (planche) */
const dessiner = (n, force) => {
  let i = F.plans.length - 1; while (i > 0 && F.plans[i].depart > n) i--; if (force) i = force.plan; const p = F.plans[i]; if (plan?.i !== i) { plan?.fermer(); plan = monter(p, i); } const f = force ? force.f : n - p.depart, flou = !force && f > 0 && vitesse(p, f) > 1.1 ? Q.flou : 1;
  for (let k = 0; k < flou; k++) { const t = flou === 1 ? f : f - 0.6 + (0.6 * (k + 1)) / flou; plan.maj(t); chaine.rendre(plan.scene, plan.cam, plan.L.ambiance); g2.globalAlpha = 1 / (k + 1); g2.drawImage(gl.domElement, 0, 0, sortie.width, sortie.height); } g2.globalAlpha = 1; if (F.sousTitres !== false) sousTitre(force ? p.depart + f : n);
};
const fiche = (genre, ids) => { // planches de personnages et de visages
  const scene = new THREE.Scene(), L = eclairer(scene, "INTERIEUR", {}, { centre: [0, 0, 0], etendue: 16 }, 2048), s = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: "#8fa8c8" })); s.rotation.x = -Math.PI / 2; s.receiveShadow = true; scene.add(s); const cam = new THREE.PerspectiveCamera(30, sortie.width / sortie.height, 0.3, 500), R = { bd: [0, 8], bg: [0, 8], tete: [0, 0, 0] };
  if (genre === "personnages") { const n = ids.length; ids.forEach((id, i) => { const P = new Perso(F.personnages[id]); P.racine.position.set((i - (n - 1) / 2) * 5, 0, 0); P.racine.rotation.y = -0.22 * Math.sign(i - (n - 1) / 2 || 1) ; P.poser(R); P.montrer(["joie", "parle", "malin", "doux", "emerveille"][i % 5]); scene.add(P.racine); }); cam.position.set(0, 4.4, Math.max(13, n * 5.1)); cam.lookAt(0, 2.9, 0); }
  else { const V = Object.keys(VISAGES); V.forEach((v, i) => { const P = new Perso(F.personnages[ids[0]]); P.racine.position.set(((i % 8) - 3.5) * 2.1, -Math.floor(i / 8) * 2.5, 0); P.poser(R); P.montrer(v); P.racine.traverse((o) => { if (o.isMesh && !P.tete.getObjectById(o.id)) o.visible = false; o.castShadow = false; }); scene.add(P.racine); }); s.visible = false; scene.fog = null; cam.position.set(0, 2.3, 21); cam.lookAt(0, 2.2, 0); }
  chaine.rendre(scene, cam, L.ambiance); g2.drawImage(gl.domElement, 0, 0, sortie.width, sortie.height); if (genre === "visages") { g2.font = "700 22px Poppins"; g2.textAlign = "center"; g2.fillStyle = "#ffffff"; g2.strokeStyle = "#17202e"; g2.lineWidth = 7; g2.lineJoin = "round"; const v = new THREE.Vector3(); Object.keys(VISAGES).forEach((k, i) => { v.set(((i % 8) - 3.5) * 2.1, 2.95 - Math.floor(i / 8) * 2.5, 0).project(cam); g2.strokeText(k, ((v.x + 1) / 2) * sortie.width, ((1 - v.y) / 2) * sortie.height); g2.fillText(k, ((v.x + 1) / 2) * sortie.width, ((1 - v.y) / 2) * sortie.height); }); }
};
window.studio = {
  async ouvrir(film, qualite, taille) {
    F = film; const P = new FontFace("Poppins", "url(/polices/Poppins-Bold.ttf)", { weight: "700" }); document.fonts.add(await P.load()); let t = 0; F.plans.forEach((p) => { p.depart = t; t += p.images; });
    const [l, h] = taille ?? [F.largeur, F.hauteur]; sortie = document.createElement("canvas"); sortie.width = l; sortie.height = h; g2 = sortie.getContext("2d"); g2.imageSmoothingQuality = "high"; gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: true }); const x = gl.getContext(), e = x.getExtension("WEBGL_debug_renderer_info"), nom = e ? x.getParameter(e.UNMASKED_RENDERER_WEBGL) : "inconnu", lent = /swiftshader|llvmpipe|software|basic render/i.test(nom);
    qualite = qualite ?? (lent ? "rapide" : "haute"); Q = QUALITES[qualite]; if (!Q) throw new Error("qualité inconnue : rapide, normale ou haute"); const a = Math.round((l * Q.echelle) / 2) * 2, b = Math.round((h * Q.echelle) / 2) * 2; gl.setPixelRatio(1); gl.setSize(a, b, false); gl.autoClear = true; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping; chaine = new Chaine(gl, a, b, { echantillons: Q.lisse, contact: Q.contact }); return { images: t, qualite, carte: nom, lent };
  },
  image(n, force, jpg = 0.94) { dessiner(n, force); return sortie.toDataURL("image/jpeg", jpg); },
  fiche(genre, ids) { fiche(genre, ids); return sortie.toDataURL("image/jpeg", 0.94); },
  listes: () => ({ ambiances: Object.keys(AMBIANCES), visages: Object.keys(VISAGES) }),
};
window.pret = true;
