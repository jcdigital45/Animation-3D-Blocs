// Ambiances : ciel, brume, soleil et étalonnage. Une ambiance par plan.
import * as THREE from "three";

// ciel : [zénith, milieu, horizon] · nuages [couverture 0-1, clair, sombre] · brume [couleur, densité] · ambiante [haut, bas, force] · soleil [couleur, force, direction]
export const AMBIANCES = {
  GRAND_JOUR: { ciel: ["#2f7fd6", "#7dbdf0", "#d6ecf8"], nuages: [0.5, "#ffffff", "#b9cfe6"], brume: ["#c9e0f0", 0.0036], ambiante: ["#e2eeff", "#bca890", 1.85], soleil: ["#fff0d0", 2.9, [-0.5, 0.8, 0.62]], halo: 0.35, lueur: 0.28, sature: 1.12 },
  MATIN_ROSE: { ciel: ["#6f9ad8", "#f3b8c4", "#ffe2c4"], nuages: [0.45, "#fff0ec", "#d99ab0"], brume: ["#f6cfc4", 0.0048], ambiante: ["#ffe2ea", "#b09490", 1.8], soleil: ["#ffdcb8", 2.4, [0.7, 0.5, 0.6]], halo: 0.6, lueur: 0.34, sature: 1.08 },
  SOIR_DORE: { ciel: ["#4b5fa8", "#f0926a", "#ffd08a"], nuages: [0.52, "#ffd9a0", "#b0607a"], brume: ["#f5b27c", 0.0052], ambiante: ["#ffd2bc", "#9c7060", 1.65], soleil: ["#ffb35c", 3.0, [-0.82, 0.42, 0.62]], halo: 0.9, lueur: 0.42, sature: 1.1 },
  NUIT_BLEUE: { ciel: ["#0b1640", "#23418c", "#4c6cb4"], nuages: [0.32, "#5878bc", "#1a2a5c"], brume: ["#2f4a86", 0.0062], ambiante: ["#9db8ff", "#4c4c78", 1.75], soleil: ["#d4e2ff", 2.2, [0.5, 0.78, 0.66]], etoiles: 1, lune: 1, halo: 0.25, lueur: 0.6, sature: 1.08 },
  NUIT_FEU: { ciel: ["#160c1c", "#4a2034", "#c8602e"], nuages: [0.5, "#b8502e", "#2a1220"], brume: ["#8a4030", 0.0034], ambiante: ["#ffb498", "#5c3a48", 1.75], soleil: ["#ffd0a8", 2.4, [-0.5, 0.6, 0.75]], etoiles: 0.35, halo: 0.5, lueur: 0.6, sature: 1.06 },
  PLUIE: { ciel: ["#5c6b80", "#8a9aac", "#b4bfca"], nuages: [0.95, "#a4b0be", "#566274"], brume: ["#98a6b4", 0.0105], ambiante: ["#d4e0ee", "#7c7a80", 1.85], soleil: ["#e4ecf6", 1.0, [-0.3, 0.9, 0.5]], halo: 0, lueur: 0.2, sature: 0.94 },
  MAGIE: { ciel: ["#2a1668", "#8a4ac0", "#f29ad0"], nuages: [0.5, "#f8b8e8", "#6a3aa8"], brume: ["#a86ac4", 0.0065], ambiante: ["#f0ccff", "#6a5aa0", 1.7], soleil: ["#ffe2fa", 2.1, [-0.5, 0.7, 0.7]], etoiles: 0.8, halo: 0.5, lueur: 0.7, sature: 1.14 },
  SOUS_MARIN: { ciel: ["#0c5a94", "#1c88b4", "#4cc0cc"], nuages: [0, "#ffffff", "#ffffff"], brume: ["#2a94b0", 0.0165], ambiante: ["#a4f0ff", "#2c6c88", 1.75], soleil: ["#d4fff6", 1.9, [-0.2, 1, 0.5]], halo: 0, lueur: 0.5, sature: 1.1 },
  ESPACE: { ciel: ["#02030a", "#070a1c", "#101532"], nuages: [0, "#000000", "#000000"], brume: ["#12162c", 0.0012], ambiante: ["#a0b0ee", "#68607c", 1.15], soleil: ["#fff6e8", 3.1, [-0.6, 0.7, 0.72]], etoiles: 1.6, halo: 0.2, lueur: 0.5, sature: 1.06 },
  INTERIEUR: { ciel: ["#bcd8f0", "#d8e8f4", "#eef4f8"], nuages: [0.3, "#ffffff", "#d0e0ee"], brume: ["#eae4da", 0.0006], ambiante: ["#fff4e6", "#c4ab92", 2.35], soleil: ["#ffeccc", 1.9, [0.45, 0.85, 0.75]], halo: 0, lueur: 0.16, sature: 1.08 },
  INTERIEUR_NUIT: { ciel: ["#0b1640", "#23418c", "#4c6cb4"], nuages: [0, "#000000", "#000000"], brume: ["#2a2430", 0.001], ambiante: ["#ffd0a0", "#5a4866", 1.5], soleil: ["#ffb870", 1.9, [-0.5, 0.7, 0.75]], etoiles: 1, lune: 1, halo: 0, lueur: 0.45, sature: 1.08 },
};

const CIEL = {
  vertexShader: `varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: `varying vec3 d; uniform vec3 haut, milieu, bas, nClair, nSombre, sol; uniform vec3 dirSoleil, cSoleil; uniform float couvre, etoiles, lune, halo, temps;
  float h1(vec2 p){ p = fract(p * vec2(127.34, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
  float br(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
  float am(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 5; i++){ s += a * br(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
  void main(){
    vec3 v = normalize(d); float y = max(v.y, 0.);
    vec3 c = mix(bas, milieu, smoothstep(0., .2, y)); c = mix(c, haut, smoothstep(.14, .75, y));
    float s = max(dot(v, normalize(vec3(dirSoleil.x, dirSoleil.y * .55, -abs(dirSoleil.z)))), 0.); c += cSoleil * (pow(s, 6.) * .28 + pow(s, 60.) * .5) * halo;
    if (etoiles > 0.) { vec3 q = v * 120.; vec3 i = floor(q); float e = h1(i.xy + i.z * 17.1); vec3 o = fract(q) - .5; c += step(.988, e) * smoothstep(.32, .0, length(o)) * etoiles * (.5 + .5 * h1(i.yz)) * smoothstep(.03, .3, y) * 1.6; }
    if (lune > 0.) { vec3 m = normalize(vec3(-.34, .46, -.82)); float k = dot(v, m); c = mix(c, vec3(1.05, 1.04, .94) * (.86 + .2 * br(v.xy * 34.)), smoothstep(.99775, .99805, k)); c += vec3(.5, .62, .95) * pow(max(k, 0.), 240.) * .4; }
    if (couvre > 0.) { vec2 p = v.xz / (v.y + .16) * 1.15 + vec2(temps * .0004, 3.7); float n = am(p), l = am(p + vec2(dirSoleil.x, -.5) * .13), seuil = mix(.74, .26, couvre), m = smoothstep(seuil, seuil + .14, n) * smoothstep(.015, .13, v.y); c = mix(c, mix(nSombre, nClair, clamp(.62 + (n - l) * 3.4 + (seuil + .16 - n) * .9, 0., 1.)), m * .95); }
    if (v.y < 0.) c = mix(bas, sol, smoothstep(0., -.06, v.y));
    gl_FragColor = vec4(c, 1.); }`,
};
/** Pose ciel, brume et lumières dans une scène. Renvoie le soleil et une mise à jour. */
export const eclairer = (scene, nom, retouche = {}, ombre = {}, carte = 2048) => {
  const A = AMBIANCES[nom]; if (!A) throw new Error(`ambiance inconnue « ${nom} ». Choix : ${Object.keys(AMBIANCES).join(", ")}`);
  const a = { ...A, ...retouche }, C = (x) => ({ value: new THREE.Color(x) }), S = new THREE.Vector3(...a.soleil[2]).normalize();
  const m = new THREE.ShaderMaterial({ ...CIEL, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { haut: C(a.ciel[0]), milieu: C(a.ciel[1]), bas: C(a.ciel[2]), sol: C(a.brume[0]), nClair: C(a.nuages[1]), nSombre: C(a.nuages[2]), couvre: { value: a.nuages[0] }, etoiles: { value: a.etoiles ?? 0 }, lune: { value: a.lune ?? 0 }, halo: { value: a.halo }, dirSoleil: { value: S }, cSoleil: C(a.soleil[0]), temps: { value: 0 } } });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  scene.fog = new THREE.FogExp2(a.brume[0], a.brume[1]); scene.add(new THREE.HemisphereLight(a.ambiante[0], a.ambiante[1], a.ambiante[2]));
  const l = new THREE.DirectionalLight(a.soleil[0], a.soleil[1]), c = new THREE.Vector3(...(ombre.centre ?? [0, 0, -8])), e = ombre.etendue ?? 30;
  l.target.position.copy(c); l.position.copy(c).addScaledVector(S, e * 2.6); l.castShadow = true; l.shadow.mapSize.set(carte, carte); Object.assign(l.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: e * 5.5 }); l.shadow.bias = -0.0006; l.shadow.normalBias = e * 0.0022; l.shadow.radius = 2.2;
  scene.add(l, l.target); return { ambiance: a, maj: (f) => (m.uniforms.temps.value = f) };
};
