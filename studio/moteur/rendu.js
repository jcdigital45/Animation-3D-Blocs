// Chaîne d'image : scène (HDR, bords lissés) -> contact (occlusion ambiante) -> lueur -> étalonnage.
import * as THREE from "three";

const PLEIN = `varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const passe = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: PLEIN, fragmentShader, uniforms, depthTest: false, depthWrite: false });
const U = (v) => ({ value: v });

export class Image {
  constructor(gl, l, h, { echantillons = 4, contact = 10 }) {
    this.gl = gl; this.contact = contact; const T = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(a)), Math.max(1, Math.round(b)), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.scene = T(l, h, { samples: echantillons, depthBuffer: true, depthTexture: new THREE.DepthTexture(l, h, THREE.UnsignedIntType) });
    this.ao = [T(l / 2, h / 2, { type: THREE.UnsignedByteType }), T(l / 2, h / 2, { type: THREE.UnsignedByteType })]; this.b = [4, 8, 16].map((k) => [T(l / k, h / k), T(l / k, h / k)]);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const px = new THREE.Vector2(1 / l, 1 / h);
    // occlusion : compare la profondeur autour de chaque point, plus fort dans les creux et sous les objets
    this.mAO = passe(`varying vec2 u; uniform sampler2D prof; uniform vec2 px; uniform float pres, loin, foc; uniform int n;
      float z(vec2 p){ float d = texture2D(prof, p).r; return pres * loin / (loin - d * (loin - pres)); }
      void main(){ float c = z(u); if (c > 160.) { gl_FragColor = vec4(1.); return; } float r = clamp(1.5 * foc / c, 2. * px.y, .07), o = 0., a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283;
        vec2 gr = vec2(z(u + vec2(px.x * 2., 0.)) - z(u - vec2(px.x * 2., 0.)), z(u + vec2(0., px.y * 2.)) - z(u - vec2(0., px.y * 2.))) / 4.; gr = clamp(gr, -c * .02, c * .02);
        for (int i = 0; i < 16; i++) { if (i >= n) break; float k = (float(i) + .5) / float(n), t = a + float(i) * 2.39996; vec2 d = vec2(cos(t) * px.x / px.y, sin(t)) * r * sqrt(k); float attendu = c + dot(gr, d / px), e = attendu - z(u + d); o += smoothstep(.05, .5, e) * smoothstep(3.2, .7, e); }
        gl_FragColor = vec4(vec3(1. - o / float(n)), 1.); }`, { prof: U(this.scene.depthTexture), px: U(px), pres: U(0.3), loin: U(1), foc: U(1), n: U(contact) });
    this.mFlou = passe(`varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ vec4 s = texture2D(t, u) * .227; s += (texture2D(t, u + d * 1.385) + texture2D(t, u - d * 1.385)) * .3162; s += (texture2D(t, u + d * 3.231) + texture2D(t, u - d * 3.231)) * .0703; gl_FragColor = s; }`, { t: U(null), d: U(new THREE.Vector2()) });
    this.mClair = passe(`varying vec2 u; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(t, u + px * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb, vec3(6.)); c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.82, 1.5, l), 1.); }`, { t: U(this.scene.texture), px: U(px) });
    this.mFin = passe(`varying vec2 u; uniform sampler2D t, ao, b0, b1, b2; uniform float lueur, sature, expose; uniform vec2 px;
      float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
      void main(){ vec3 c = texture2D(t, u).rgb; float o = texture2D(ao, u).r; c *= mix(vec3(.30, .24, .30), vec3(1.), smoothstep(.05, .9, o));
        c += (texture2D(b0, u).rgb * .5 + texture2D(b1, u).rgb * .7 + texture2D(b2, u).rgb * .8) * lueur; c *= expose;
        c = mix(c, 1. - exp(-(c - .62) * 1.9) * .38, step(.62, c)) ; // épaule douce : les blancs ne brûlent pas
        c = clamp(c, 0., 1.); c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
        c = mix(vec3(lum(c)), c, sature); c = mix(c, c * c * (3. - 2. * c), .16); vec2 v = u - .5; c *= 1. - dot(v, v) * .16; gl_FragColor = vec4(c, 1.); }`,
      { t: U(this.scene.texture), ao: U(this.ao[0].texture), b0: U(this.b[0][0].texture), b1: U(this.b[1][0].texture), b2: U(this.b[2][0].texture), lueur: U(0.3), sature: U(1.1), expose: U(1), px: U(px) });
  }
  vers(m, cible) { this.quad.material = m; this.gl.setRenderTarget(cible); this.gl.render(this.quad, this.cam); }
  flou([a, b], k = 1) { const d = this.mFlou.uniforms; d.t.value = a.texture; d.d.value.set(k / a.width, 0); this.vers(this.mFlou, b); d.t.value = b.texture; d.d.value.set(0, k / a.height); this.vers(this.mFlou, a); }
  rendre(scene, cam, amb) {
    const gl = this.gl; gl.setRenderTarget(this.scene); gl.clear(); gl.render(scene, cam); gl.shadowMap.autoUpdate = false;
    const o = this.mAO.uniforms; o.pres.value = cam.near; o.loin.value = cam.far; o.foc.value = 0.5 / Math.tan((cam.fov * Math.PI) / 360); this.vers(this.mAO, this.ao[0]); this.flou(this.ao);
    this.vers(this.mClair, this.b[0][0]); this.flou(this.b[0]); for (let i = 1; i < 3; i++) { this.mFlou.uniforms.t.value = this.b[i - 1][0].texture; this.mFlou.uniforms.d.value.set(1 / this.b[i - 1][0].width, 0); this.vers(this.mFlou, this.b[i][0]); this.flou(this.b[i], 1.2); }
    const f = this.mFin.uniforms; f.lueur.value = amb.lueur; f.sature.value = amb.sature; f.expose.value = amb.expose ?? 1; this.vers(this.mFin, null); gl.shadowMap.autoUpdate = true;
  }
}
