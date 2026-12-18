// Rendu du studio : planche de personnages, storyboard, vidéo. Trouve seul le navigateur et la carte graphique, reprend où il s'est arrêté.
//   node scripts/rendre.mjs projets/<nom> personnages | visages | planche | video
//   --qualite rapide|normale|haute   --temps-max 540 (secondes ; code de sortie 3 = relancer)   --plans 3,7-9   --instant 0.1   --sans-gpu
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright-core";

const A = process.argv.slice(2), opt = (k) => { const i = A.indexOf("--" + k); return i < 0 ? undefined : A.splice(i, 2)[1]; }, oui = (k) => { const i = A.indexOf("--" + k); return i >= 0 && !!A.splice(i, 1); };
const sansGpu = oui("sans-gpu"), qualite = opt("qualite"), tempsMax = +(opt("temps-max") ?? 0), choix = opt("plans"), instant = opt("instant"), [projet, quoi = "video"] = A, T0 = Date.now(), win = process.platform === "win32";
const stop = (m) => { console.error(m); process.exit(1); }; if (!projet) stop("usage : node scripts/rendre.mjs projets/<nom> personnages|visages|planche|video");
const nom = path.basename(path.normalize(projet)), lire = (f) => JSON.parse(fs.readFileSync(f, "utf8")), cache = path.join(".cache", nom); fs.mkdirSync(cache, { recursive: true }); fs.mkdirSync("sortie", { recursive: true });
const py = [path.join(".venv", win ? "Scripts/python.exe" : "bin/python")].find(fs.existsSync) ?? (win ? "python" : "python3"), ff = spawnSync("ffmpeg", ["-version"]).status === 0 ? "ffmpeg" : spawnSync(py, ["-c", "import sys;sys.path.insert(0,'scripts');from outils import ffmpeg;print(ffmpeg())"], { encoding: "utf8" }).stdout?.trim();

const TYPES = { ".js": "text/javascript", ".html": "text/html", ".ttf": "font/ttf" }, racine = process.cwd();
const serveur = http.createServer((q, r) => { const f = path.join(racine, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(racine) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok)); const port = serveur.address().port;

const locaux = () => { const d = "/opt/pw-browsers"; return fs.existsSync(d) ? fs.readdirSync(d).filter((x) => /headless_shell/.test(x)).flatMap((x) => ["chrome-headless-shell", "chrome-linux/headless_shell", "chrome-headless-shell-linux64/chrome-headless-shell"].map((y) => path.join(d, x, y))).filter(fs.existsSync) : []; };
const ouvrir = async () => {
  const args = ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--force-color-profile=srgb", ...(sansGpu || (process.platform === "linux" && !fs.existsSync("/dev/dri")) ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--enable-gpu", "--enable-unsafe-swiftshader"])], E = [];
  for (const o of [...[process.env.NAVIGATEUR, ...locaux()].filter(Boolean).map((executablePath) => ({ executablePath })), { channel: "chrome" }, { channel: "msedge" }, {}]) { try { return await chromium.launch({ headless: true, args, ...o }); } catch (e) { E.push(String(e.message).split("\n")[0]); } }
  stop("Aucun navigateur trouvé. Installe Chrome, ou lance : npx playwright-core install chromium-headless-shell\n" + E.join("\n"));
};
const film = quoi === "personnages" || quoi === "visages" ? { largeur: 1080, hauteur: 1920, personnages: lire(path.join(projet, "personnages.json")), plans: [], mots: [] } : lire(path.join(projet, "film.json"));
let nav, page, info; const demarrer = async (taille, q = qualite) => {
  nav = await ouvrir(); page = await nav.newPage(); const err = []; page.on("pageerror", (e) => err.push(e.message)); page.on("console", (m) => m.type() === "error" && !/favicon|404/.test(m.text()) && err.push(m.text())); await page.goto(`http://127.0.0.1:${port}/moteur/index.html`); try { await page.waitForFunction("window.pret", null, { timeout: 60000 }); } catch { stop("Le moteur ne démarre pas : " + err.join(" | ")); }
  info = await page.evaluate(([f, q, t]) => window.studio.ouvrir(f, q, t), [film, q ?? null, taille ?? null]); return info;
};
const image = async (...a) => Buffer.from((await page.evaluate((a) => window.studio.image(...a), a)).split(",")[1], "base64"), propre = (e) => String(e.message ?? e).replace(/^page\.evaluate: /, "").split("\n")[0]; const fin = async (c = 0) => { await nav?.close().catch(() => {}); serveur.close(); process.exit(c); };

if (quoi === "personnages" || quoi === "visages") {
  try { const ids = Object.keys(film.personnages), lots = quoi === "visages" ? [ids.slice(0, 1)] : ids.reduce((a, x, i) => (i % 5 ? a.at(-1).push(x) : a.push([x]), a), []); for (const [i, l] of lots.entries()) { await demarrer(quoi === "visages" ? [1600, 860] : [1600, 800], "normale"); const s = `sortie/${nom}_${quoi}${lots.length > 1 ? "_" + (i + 1) : ""}.jpg`; fs.writeFileSync(s, Buffer.from((await page.evaluate(([g, l]) => window.studio.fiche(g, l), [quoi, l])).split(",")[1], "base64")); console.log(`${s} : ${l.join(", ")}`); await nav.close(); } } catch (e) { console.error(propre(e)); await fin(1); } await fin();
}
if (quoi === "planche") {
  const N = film.plans.length, L = choix ? choix.split(",").flatMap((x) => { const [a, z = a] = x.split("-").map(Number); return Array.from({ length: z - a + 1 }, (_, i) => a + i - 1); }).filter((i) => i >= 0 && i < N) : [...Array(N).keys()], d = path.join(cache, "planche"); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d); await demarrer([540, Math.round((540 * film.hauteur) / film.largeur)], "normale");
  for (const i of L) { try { fs.writeFileSync(path.join(d, `p${String(i + 1).padStart(3, "0")}.jpg`), await image(0, { plan: i, f: Math.round((film.plans[i].images - 1) * +(instant ?? 0.6)) })); } catch (e) { console.error(`plan ${i + 1} : ${propre(e)}`); await fin(1); } }
  const r = spawnSync(py, ["scripts/planche.py", projet, d, `sortie/${nom}_${choix || instant ? "essai" : "planche"}.jpg`], { encoding: "utf8" }); console.log((r.stdout + r.stderr).trim()); await fin(r.status);
}
const son = path.join(projet, "son.wav"); if (!fs.existsSync(son)) { console.error(`Son absent : lance d'abord  python scripts/mixer.py ${projet}`); await fin(1); } if (!ff) { console.error("ffmpeg absent : pip install imageio-ffmpeg"); await fin(1); }
await demarrer(); const total = info.images, pas = info.lent ? 60 : 300, version = fs.readdirSync("moteur").map((f) => fs.statSync(path.join("moteur", f)).mtimeMs + f).join(), dos = path.join(cache, "video"), lots = []; fs.mkdirSync(dos, { recursive: true });
let x = 0, m = { d: 0, p: [] }; film.plans.forEach((p, i) => { m.p.push([i, p]); x += p.images; if (x - m.d >= pas) { lots.push({ ...m, f: x }); m = { d: x, p: [] }; } }); if (m.p.length) lots.push({ ...m, f: x });
console.log(`${total} images (${(total / 30).toFixed(1)} s), qualité ${info.qualite}, ${info.lent ? "sans carte graphique" : info.carte}`); const faits = []; let vues = 0, dur = 0;
for (const [i, l] of lots.entries()) {
  const s = path.join(dos, crypto.createHash("sha1").update(JSON.stringify([l, film.personnages, film.mots.filter((w) => w.f < l.f && w.f > l.d - 150), film.largeur, film.hauteur, info.qualite, version])).digest("hex").slice(0, 14) + ".mp4"); faits.push(s); if (fs.existsSync(s)) continue;
  if (tempsMax && vues && (Date.now() - T0) / 1000 + (dur / vues) * (l.f - l.d) * 1.15 > tempsMax) { console.log(`pause à ${Math.round((100 * l.d) / total)} % : relance la même commande pour continuer`); await fin(3); }
  for (let essai = 0; ; essai++) { const t = Date.now(), tmp = s + ".tmp.mp4"; try {
    const e = spawn(ff, ["-v", "error", "-y", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-g", "60", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", tmp]), clos = new Promise((ok) => e.on("close", ok)); let log = ""; e.stderr.on("data", (b) => (log += b)); e.stdin.on("error", () => {});
    for (let n = l.d; n < l.f; n++) if (!e.stdin.write(await image(n))) await new Promise((ok) => e.stdin.once("drain", ok)); e.stdin.end(); if (await clos) throw new Error(log); fs.renameSync(tmp, s); vues += l.f - l.d; dur += (Date.now() - t) / 1000; const v = dur / vues; console.log(`  ${Math.round((100 * l.f) / total)} %  (${v.toFixed(2)} s par image, reste environ ${Math.ceil(((total - l.f) * v) / 60)} min)`); break;
  } catch (e) { if (essai === 2) { console.error(`images ${l.d}-${l.f} : ${propre(e)}`); await fin(1); } console.log(`  nouvel essai (${propre(e)})`); await nav.close().catch(() => {}); await demarrer(); } }
}
const liste = path.join(dos, "liste.txt"), sortie = `sortie/${nom}.mp4`; fs.writeFileSync(liste, faits.map((f) => `file '${path.resolve(f).replace(/\\/g, "/")}'`).join("\n")); const r = spawnSync(ff, ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", liste, "-i", son, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", sortie], { encoding: "utf8" }); if (r.status) { console.error(r.stderr); await fin(1); } console.log("vidéo finie :", sortie); await fin();
