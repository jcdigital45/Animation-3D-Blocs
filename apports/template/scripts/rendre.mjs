// Rendu du studio. Choisit seul les réglages de l'ordinateur, travaille par morceaux et reprend là où il s'est arrêté.
//   node scripts/rendre.mjs projects/<nom> personnages | visages | planche | video
//   options : --qualite rapide|normale|haute   --temps-max 540 (secondes ; code de sortie 3 = relancer la même commande)   --plans 3,7-9 (planche partielle)   --instant 0.15 (planche : moment du plan, 0 à 1)
import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf("--" + k); return i < 0 ? d : argv.splice(i, 2)[1]; };
const qualite0 = opt("qualite"), tempsMax = +opt("temps-max", 0), choixPlans = opt("plans"), instant = opt("instant"), jobs0 = opt("jobs"), gl0 = opt("gl"), [projet, quoi = "video"] = argv, debut = Date.now();
if (!projet) { console.error("usage : node scripts/rendre.mjs projects/<nom> personnages|visages|planche|video"); process.exit(1); }
const nom = path.basename(path.normalize(projet)), win = process.platform === "win32", lire = (f) => JSON.parse(fs.readFileSync(f, "utf8")), dans = (f) => path.join(projet, f);
const py = [path.join(".venv", win ? "Scripts/python.exe" : "bin/python")].find(fs.existsSync) ?? (win ? "python" : "python3");
const cli = path.join("node_modules", "@remotion", "cli", "remotion-cli.js");

// --- ordinateur : carte graphique ou calcul logiciel ?
const boites = ["/opt/pw-browsers/headless_shell_as_downloaded/chrome-headless-shell", ...(() => { try { return fs.readdirSync("/opt/pw-browsers").filter((d) => d.startsWith("chromium_headless_shell")).flatMap((d) => ["chrome-linux/headless_shell", "chrome-headless-shell-linux64/chrome-headless-shell"].map((x) => path.join("/opt/pw-browsers", d, x))); } catch { return []; } })()];
const nav = process.env.NAVIGATEUR ?? boites.find(fs.existsSync), logiciel = gl0 ? gl0 === "swangle" : process.platform === "linux" && !fs.existsSync("/dev/dri");
const gl = gl0 ?? (logiciel ? "swangle" : "angle"), qualite = qualite0 ?? (logiciel ? "rapide" : "haute"), jobs = +(jobs0 ?? (logiciel ? 1 : 2));
const commun = [`--gl=${gl}`, "--timeout=240000", "--log=error", ...(nav ? [`--browser-executable=${nav}`] : [])];
const remotion = (a, t) => spawnSync(process.execPath, [cli, ...a], { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8", timeout: t, maxBuffer: 1 << 28 });
const echec = (r, quoi) => { if (r.status !== 0) { console.error(`${quoi} : échec\n` + (r.stdout + r.stderr).split("\n").filter((l) => l.trim() && !/memory|Memory/.test(l)).slice(-14).join("\n")); process.exit(1); } };
const ff = (a) => { for (const c of [["ffmpeg"], [process.execPath, cli, "ffmpeg"]]) { const r = spawnSync(c[0], [...c.slice(1), ...a], { encoding: "utf8" }); if (r.status === 0) return; if (c[0] !== "ffmpeg") { console.error(r.stderr); process.exit(1); } } };
fs.mkdirSync("out", { recursive: true }); fs.mkdirSync(".cache", { recursive: true });

// --- moteur compilé une seule fois
const dates = (d) => fs.readdirSync(d, { withFileTypes: true }).map((e) => e.isDirectory() ? dates(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).mtimeMs).reduce((a, b) => Math.max(a, b), 0);
const bundle = path.resolve(".cache/bundle"), temoin = ".cache/bundle.date";
if (!fs.existsSync(path.join(bundle, "index.html")) || !fs.existsSync(temoin) || fs.statSync(temoin).mtimeMs < dates("src")) { console.log("préparation du moteur…"); echec(remotion(["bundle", "src/index.ts", `--out-dir=${bundle}`]), "préparation"); fs.writeFileSync(temoin, "ok"); }

if (quoi === "personnages" || quoi === "visages") {
  const cast = lire(dans("cast.json")), ids = Object.keys(cast), lots = quoi === "visages" ? [ids.slice(0, 1)] : ids.reduce((a, x, i) => (i % 5 ? a[a.length - 1].push(x) : a.push([x]), a), []);
  lots.forEach((l, i) => { const f = path.resolve(`.cache/${nom}_fiche.json`), s = `out/${nom}_${quoi}${lots.length > 1 ? "_" + (i + 1) : ""}.png`; fs.writeFileSync(f, JSON.stringify({ program: quoi === "visages" ? "sheet.faces" : "sheet.cast", props: { cast: Object.fromEntries(l.map((k) => [k, cast[k]])) } })); echec(remotion(["still", bundle, quoi === "visages" ? "FaceSheet" : "CastSheet", s, `--props=${f}`, ...commun]), quoi); console.log(`${s} : ${l.join(", ")}`); });
  process.exit(0);
}

// --- story.json -> final.json
const tsx = path.join("node_modules", "tsx", "dist", "cli.mjs"); console.log(execFileSync(process.execPath, [tsx, "scripts/build-video.ts", projet, qualite], { encoding: "utf8" }).trim().split(";")[0]);
const fin = lire(dans("final.json")); delete fin.audio;
const brouillon = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(d)); return path.resolve(f); };

if (quoi === "planche") {
  console.log(execFileSync(process.execPath, [tsx, "scripts/storyboard.ts", projet], { encoding: "utf8" }).trim());
  const b = lire(dans("storyboard.json")), N = b.shots.shots.length, voulu = choixPlans ? choixPlans.split(",").flatMap((x) => { const [a, z] = x.split("-").map(Number); return Array.from({ length: (z ?? a) - a + 1 }, (_, i) => a + i - 1); }) : Array.from({ length: N }, (_, i) => i);
  b.shots.qualite = "rapide"; if (instant !== undefined) b.shots.shots.forEach((s, i) => (s.startAt = Math.round(+instant * (fin.shots.shots[i].frames - 1))));
  const dos = path.join(".cache", nom, "planche"); if (!choixPlans && instant === undefined) fs.rmSync(dos, { recursive: true, force: true }); const ici = choixPlans || instant !== undefined ? path.join(".cache", nom, "essai") : dos; if (ici !== dos) fs.rmSync(ici, { recursive: true, force: true }); fs.mkdirSync(ici, { recursive: true });
  for (let i = 0; i < voulu.length; i += 14) {
    const lot = voulu.slice(i, i + 14), f = brouillon(`.cache/${nom}_planche.json`, { shots: { ...b.shots, shots: lot.map((k) => b.shots.shots[k]) }, captions: lot.map((k, j) => ({ ...b.captions[k], f: j })) }), t = path.join(".cache", nom, "lot"); fs.rmSync(t, { recursive: true, force: true });
    for (let e = 0; ; e++) { const r = remotion(["render", bundle, "Final", t, `--props=${f}`, "--sequence", "--image-format=jpeg", "--concurrency=1", ...commun]); if (r.status === 0) break; if (e === 2) echec(r, "planche"); }
    fs.readdirSync(t).filter((x) => /jpe?g$/.test(x)).sort((a, c) => +a.match(/\d+/)[0] - +c.match(/\d+/)[0]).forEach((x, j) => fs.copyFileSync(path.join(t, x), path.join(ici, `p${String(lot[j] + 1).padStart(3, "0")}.jpeg`)));
    console.log(`  ${Math.min(i + 14, voulu.length)}/${voulu.length} images`);
  }
  const s = `out/${nom}_${ici === dos ? "planche" : "essai"}.jpg`; let pj = projet;
  if (ici !== dos) { pj = path.join(".cache", nom, "etiq"); fs.mkdirSync(pj, { recursive: true }); const L = lire(dans("board_labels.json")); fs.writeFileSync(path.join(pj, "board_labels.json"), JSON.stringify(voulu.map((k) => L[k]))); }
  console.log(execFileSync(py, ["scripts/planche.py", pj, ici, s], { encoding: "utf8" }).trim()); process.exit(0);
}

// --- vidéo : morceaux coupés entre deux plans, gardés d'une fois sur l'autre tant que leurs plans ne changent pas
const son = path.join("public", "audio", `${nom}.wav`); if (!fs.existsSync(son)) { console.error(`Son absent : lance d'abord  python scripts/mixer.py ${projet}`); process.exit(1); }
const P = fin.shots.shots, seuil = logiciel ? 75 : 450, morceaux = []; let x = 0, cur = null;
P.forEach((s) => { cur ??= { d: x, plans: [] }; cur.plans.push(s); x += s.frames; if (x - cur.d >= seuil) { morceaux.push({ ...cur, f: x }); cur = null; } }); if (cur) morceaux.push({ ...cur, f: x });
const dos = path.join(".cache", nom, "video"); fs.mkdirSync(dos, { recursive: true }); console.log(`${x} images, ${morceaux.length} morceaux, qualité ${qualite}, ${gl}`); const faits = []; let neufs = 0, tn = 0;
for (const [i, m] of morceaux.entries()) {
  // les graines dépendent du rang du plan : on garde la liste complète, les plans hors du morceau sont vidés
  const props = { shots: { ...fin.shots, shots: P }, captions: fin.captions }, cle = crypto.createHash("sha1").update(JSON.stringify([m.d, m.plans, fin.shots.cast, fin.shots.width, fin.shots.height, qualite, fin.captions.filter((c) => c.f < m.f && c.f >= m.d - 90), fs.statSync(temoin).mtimeMs])).digest("hex").slice(0, 14), s = path.join(dos, `${cle}.mp4`); faits.push(s);
  if (fs.existsSync(s)) continue;
  if (tempsMax && neufs && (Date.now() - debut) / 1000 + tn / neufs * 1.15 > tempsMax) { console.log(`pause à ${i}/${morceaux.length} : relance la même commande pour continuer`); process.exit(3); }
  const f = brouillon(`.cache/${nom}_video.json`, props), t = Date.now(), tmp = s.replace(".mp4", ".tmp.mp4");
  for (let e = 0; ; e++) { const r = remotion(["render", bundle, "Final", tmp, `--props=${f}`, `--frames=${m.d}-${m.f - 1}`, "--muted", "--crf=17", "--image-format=jpeg", "--jpeg-quality=95", `--concurrency=${jobs}`, ...commun]); if (r.status === 0) break; if (e === 2) echec(r, `morceau ${i + 1}`); console.log(`  morceau ${i + 1} : nouvel essai`); }
  fs.renameSync(tmp, s); neufs++; tn += (Date.now() - t) / 1000; console.log(`  morceau ${i + 1}/${morceaux.length} en ${((Date.now() - t) / 1000).toFixed(0)} s (${((Date.now() - t) / 1000 / (m.f - m.d)).toFixed(2)} s par image)`);
}
const liste = path.join(dos, "liste.txt"), sortie = `out/${nom}.mp4`; fs.writeFileSync(liste, faits.map((f) => `file '${path.resolve(f).replace(/\\/g, "/")}'`).join("\n"));
ff(["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", liste, "-i", son, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", sortie]);
console.log("vidéo finie :", sortie);
