// Version francaise : un nombre, un mot ou un symbole qui flotte au-dessus de la tete (le "compteur" du monde de l'histoire).
import * as THREE from "three";
const cache = new Map<string, THREE.CanvasTexture>();
const etiquette = (texte: string, couleur: string) => {
  const cle = texte + couleur; let t = cache.get(cle);
  if (!t) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!;
    let k = 190; g.textAlign = "center"; g.textBaseline = "middle"; do { g.font = `700 ${k}px CaptionFont, Arial, sans-serif, "Noto Color Emoji"`; k -= 8; } while (g.measureText(texte).width > 470 && k > 40);
    g.lineJoin = "round"; g.lineWidth = 30; g.strokeStyle = "#10131c"; g.strokeText(texte, 256, 138); g.fillStyle = couleur; g.fillText(texte, 256, 138);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; cache.set(cle, t);
  }
  return t;
};
export const creerBadge = (etapes: { f: number; v: string }[], couleur = "#ffe14a") => {
  const m = new THREE.SpriteMaterial({ map: etiquette(etapes[0].v, couleur), transparent: true, depthWrite: false, fog: false, toneMapped: false }), s = new THREE.Sprite(m); s.renderOrder = 5;
  const maj = (f: number) => {
    let e = etapes[0]; for (const x of etapes) if (x.f <= f) e = x;
    const t = etiquette(e.v, couleur); if (m.map !== t) { m.map = t; m.needsUpdate = true; }
    const d = e === etapes[0] && e.f <= 0 ? 99 : f - e.f, saut = d < 10 ? 1 + 0.55 * Math.exp(-d * 0.35) : 1; // petit rebond quand la valeur change
    s.scale.set(3.4 * saut, 1.7 * saut, 1); s.position.y = 6.75 + Math.sin(f * 0.07) * 0.07;
  };
  maj(0); return { objet: s, maj };
};
