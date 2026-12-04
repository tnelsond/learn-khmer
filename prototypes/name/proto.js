// Prototype 1: naming the world.
// Start by making yourself, like any RPG or Mii maker: tabs for body, skin, face, hair, eyebrows, eyes, nose,
// mouth and ears, each named in Khmer and spoken; tap a part of yourself to hear its name too.
// Then third person, on rolling hills you can climb, ringed by stone cliffs. Everything starts grey.
// Tap a thing: it jiggles, its name appears where you tapped, and it is spoken, every time;
// every thing with that name gets its colour back. Run, jump, and in the air jump again to open your kite.
const LIB = new URL(document.querySelector('meta[name=lib]').content, location.href).href;
const THREE = await import(LIB + 'three.module.min.js');
const LP = await import(LIB + 'lowpoly.js');
const { LANGS } = await import(LIB + 'i18n.js');
const { WORDS, BODY } = await import('./words.js');

let LANG = 'km'; // Khmer first; Lao later (i18n and clips-lo.js are ready for it)
if (!LANGS[LANG]) LANG = 'km';
const LG = LANGS[LANG];
document.documentElement.lang = LANG; document.documentElement.style.setProperty('--kh', LG.font);
const { ROM } = await import(LIB + (LANG === 'lo' ? 'audio-lo.js' : 'audio.js'));
const { CLIPS } = await import(`./clips-${LANG}.js`);
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = k => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
const word = k => WORDS[k][LANG === 'lo' ? 1 : 0];

// ---------------- speech
// Words are spoken by the device's own text-to-speech, asked for Khmer (or Lao) by language even when the
// browser doesn't list a matching voice (phones often don't list every installed voice to web pages).
// tnefar recordings from PeakSlab (bundled as small clips, clips-km.js / clips-lo.js) play only if speech
// reports an error, or if you choose them: tap the status line to switch (system voice · tnefar).
const AU = new Audio(); AU.preload = 'auto'; AU.setAttribute('playsinline', ''); AU.setAttribute('webkit-playsinline', '');
const SILENT = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAgD4AAAB9AAACABAAZGF0YQQAAAAAAAAA';
const TTS_LANG = LANG === 'lo' ? 'lo-LA' : 'km-KH', hasTTS = 'speechSynthesis' in window;
let unlocked = false, voice = null, lastErr = '';
let mode = 'tts'; try { mode = localStorage.getItem('proto-voice2') || 'tts'; } catch (e) { }
function unlock() {
  if (unlocked) return; unlocked = true;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
  try { AU.src = SILENT; AU.play().catch(() => { }); } catch (e) { }
}
addEventListener('pointerdown', unlock, true); addEventListener('touchend', unlock, true); addEventListener('keydown', unlock, true);
function findVoice() { try { voice = speechSynthesis.getVoices().find(v => LG.tts.test(v.lang.replace('_', '-'))) || null; } catch (e) { voice = null; } voiceStatus(); }
function voiceStatus() {
  const el = $('#voice'); if (!el) return;
  el.textContent = (mode === 'tts' && hasTTS ? `🔊 system voice · ${voice ? voice.name : TTS_LANG}` : '🔊 tnefar recordings') + (lastErr ? ' · ' + lastErr : '');
}
if (hasTTS) { findVoice(); try { speechSynthesis.addEventListener('voiceschanged', findVoice); } catch (e) { } }
function playClip(w) {
  const c = CLIPS[w]; if (!c) return false;
  try { AU.pause(); AU.src = 'data:audio/mpeg;base64,' + c; AU.currentTime = 0; const p = AU.play(); if (p) p.catch(e => { lastErr = e.name; voiceStatus(); }); return true; }
  catch (e) { lastErr = e.name; voiceStatus(); return false; }
}
function speak(w) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(w); u.lang = TTS_LANG; if (voice) u.voice = voice; u.rate = .85;
    u.onstart = () => { if (lastErr) { lastErr = ''; voiceStatus(); } };
    u.onerror = e => { if (e.error === 'interrupted' || e.error === 'canceled') return; lastErr = 'speech: ' + (e.error || 'error'); voiceStatus(); playClip(w); };
    speechSynthesis.speak(u);
  } catch (e) { lastErr = 'speech: ' + e.name; voiceStatus(); playClip(w); }
}
function say(w) { unlock(); if (mode === 'tts' && hasTTS) speak(w); else playClip(w); }
function cycleVoice() { mode = mode === 'tts' ? 'tnefar' : 'tts'; try { localStorage.setItem('proto-voice2', mode); } catch (e) { } lastErr = ''; voiceStatus(); say(word('me')); }

// ---------------- scene: the Bible game's N64 look
const renderer = new THREE.WebGLRenderer({ antialias: false });
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, .05, 260);
function resize() { renderer.setPixelRatio(Math.min(1, 270 / Math.min(innerWidth, innerHeight))); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
resize(); addEventListener('resize', resize);
scene.fog = new THREE.Fog(0xb8d0d8, 50, 185);
scene.add(new THREE.HemisphereLight(0xdcecff, 0x6a7a4a, 1.6));
const sunL = new THREE.DirectionalLight(0xfff0d0, 1.5); sunL.position.set(30, 50, 20); scene.add(sunL);
let SKY;
{ const g = new THREE.SphereGeometry(230, 10, 8), c = [], top = new THREE.Color(0x5a90c8), hor = new THREE.Color(0xc8dce0), tmp = new THREE.Color();
  for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 230; tmp.copy(hor).lerp(top, Math.max(0, Math.min(1, y * 1.8))); c.push(tmp.r, tmp.g, tmp.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); SKY = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })); scene.add(SKY); }
const stoneTex = LP.texture((c, n) => { c.fillStyle = '#9a968c'; c.fillRect(0, 0, n, n); for (let i = 0; i < 70; i++) { const v = 110 + Math.random() * 80 | 0; c.fillStyle = `rgb(${v},${v - 3},${v - 10})`; c.fillRect(Math.random() * n | 0, Math.random() * n | 0, 3 + Math.random() * 6 | 0, 2 + Math.random() * 3 | 0); } });

// ---------------- the world: valleys joined by passes, walled by mountains; built in chunks as you go
// Bee Village is the old valley at (0,0). Each pass is gated by the item from the village before it.
const HILL = [-14, -40, 16, 9]; // a big round hill: x, z, height, spread
const rawH = (x, z) => 2.6 * Math.sin(x * .045 + 1) * Math.cos(z * .05) + 1.5 * Math.sin(x * .11 + z * .07) + .6 * Math.sin(x * .23 - z * .19)
  + HILL[2] * Math.exp(-((x - HILL[0]) ** 2 + (z - HILL[1]) ** 2) / (2 * HILL[3] ** 2));
const MAZE = { x: 46, z: 0 }; // the bee maze, east of the stream
const POND = [7, -13], FLAT = [[POND[0], POND[1], 4.5, rawH(...POND) - .9], [0, 4, 3, rawH(0, 4)], [-9, -14, 3.5, rawH(-9, -14)], [-8, 16, 3.2, rawH(-8, 16)], [MAZE.x + 26, MAZE.z, 30, .6], [-26, -10, 4, rawH(-26, -10)]];
const sx = z => 28 + 6 * Math.sin(z * .05);           // the stream, north to south
function beeH(x, z) { let h = rawH(x, z); for (const [px, pz, r, lvl] of FLAT) { const k = smooth(clamp((Math.hypot(x - px, z - pz) - r) / 7, 0, 1)); h = lvl + (h - lvl) * k; }
  const d = Math.abs(x - sx(z)); if (d < 5) h -= 2.2 * smooth(1 - d / 5); return h; }
const riverX = z => -40 + 8 * Math.sin(z * .02);       // the big river through River Village
const SEA = -1;
const BASINS = [
  { id: 'beeV', c: [0, 0], R: 112, f: beeH },
  { id: 'riverV', c: [30, 370], R: 125, water: SEA, f: (x, z) => { let h = 1.2 + .7 * Math.sin(x * .07) * Math.cos(z * .06) + .4 * Math.sin(x * .19 + z * .13); const d = Math.abs(x - riverX(z)); if (d < 30) h -= 6.5 * smooth(clamp((30 - d) / 12, 0, 1)); return h; } },
  { id: 'mountainV', c: [-430, 330], R: 115, f: (x, z) => 40 + 2.6 * Math.sin(x * .05) * Math.cos(z * .045) + 1.2 * Math.sin(x * .13 - z * .1) + Math.max(0, 330 - z - 40) * .12 },
  { id: 'desertV', c: [-420, -150], R: 130, f: (x, z) => 12 + 2.4 * Math.sin(x * .06 + Math.sin(z * .035) * 2) + 1.3 * Math.sin(z * .11 + x * .03) },
  { id: 'templeV', c: [-20, -370], R: 125, water: 23, f: (x, z) => { let h = 26 + 1.6 * Math.sin(x * .08) * Math.cos(z * .07) + .6 * Math.sin(x * .2 + z * .17); const d = Math.hypot(x - 30, z + 400); if (d < 48) h -= 9 * smooth(clamp((48 - d) / 16, 0, 1)); return h; } },
];
const BASIN = Object.fromEntries(BASINS.map(b => [b.id, b]));
// passes: a path between two valleys; floor heights blend from one end to the other
const PASSES = [
  { id: 'toRiver', pts: [[22, 90], [28, 150], [34, 212], [36, 262]], w: 10, gorge: { s: 82, half: 14, rim: 9, depth: -30 } },
  { id: 'toMountain', pts: [[-80, 360], [-200, 342], [-330, 334]], w: 10 },
  { id: 'toDesert', pts: [[-430, 222], [-432, 100], [-428, -16]], w: 9, thorns: 110 },
  { id: 'toTemple', pts: [[-298, -188], [-212, -262], [-138, -332]], w: 9, dune: .5 },
];
for (const P of PASSES) { P.len = []; let L = 0; for (let i = 1; i < P.pts.length; i++) { const d = Math.hypot(P.pts[i][0] - P.pts[i - 1][0], P.pts[i][1] - P.pts[i - 1][1]); P.len.push(d); L += d; } P.L = L; P.f0 = null; }
function passNear(P, x, z) { // distance to the path, and how far along it
  let best = 1e9, s = 0, acc = 0;
  for (let i = 1; i < P.pts.length; i++) { const [ax, az] = P.pts[i - 1], [bx, bz] = P.pts[i], dx = bx - ax, dz = bz - az, L = P.len[i - 1], t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; s = acc + t * L; } acc += L; }
  return [best, s];
}
const Q0 = { sandDug: false }; // world state that changes the land (Q is made later)
function passFloor(P, x, z, s) {
  if (P.f0 == null) { P.f0 = baseFloor(...P.pts[0]); P.f1 = baseFloor(...P.pts.at(-1)); }
  let h = lerp(P.f0, P.f1, s / P.L) + .5 * Math.sin(x * .09) * Math.cos(z * .08);
  if (P.gorge) { const G = P.gorge; if (s < G.s - G.half) h = lerp(P.f0, P.f0 + G.rim, smooth(clamp(s / (G.s - G.half), 0, 1))); else if (s < G.s + G.half) h = G.depth; else h = lerp(P.f0, P.f1, (s - G.s - G.half) / (P.L - G.s - G.half)); }
  if (P.dune != null && !Q0.sandDug) { const k = Math.abs(s / P.L - P.dune) * P.L; if (k < 12) h += 9 * smooth(1 - k / 12); }
  return h;
}
function baseFloor(x, z) { let best = null, bd = 1e9; for (const B of BASINS) { const d = Math.hypot(x - B.c[0], z - B.c[1]) - B.R; if (d < bd) { bd = d; best = B; } } return best.f(x, z); }
const ridgeH = (x, z) => { let h = 62 + 22 * Math.abs(Math.sin(x * .013 + Math.cos(z * .011) * 2)) + 12 * Math.sin(x * .031) * Math.cos(z * .027) + 5 * Math.sin(x * .09 + z * .07);
  const dm = Math.hypot(x - BASIN.mountainV.c[0], z - BASIN.mountainV.c[1]); if (dm < 330) h += 45 * smooth(1 - dm / 330);
  const dd = Math.hypot(x - BASIN.desertV.c[0], z - BASIN.desertV.c[1]); if (dd < 300) h = lerp(h, 46 + 3 * Math.sin(x * .05), smooth(1 - dd / 300)); // flat-topped mesas
  return h; };
const EDGE = 20; // how quickly a valley floor turns into a cliff
function shape(x, z) { // 0 out in the mountains .. 1 on a valley floor or pass
  let S = 0, ws = 0, fs = 0, w0 = 0, wsum = 0;
  for (const B of BASINS) { const dx = x - B.c[0], dz = z - B.c[1], a = Math.atan2(dz, dx), d = Math.hypot(dx, dz) - B.R * (1 + .07 * Math.sin(a * 5 + B.R) + .03 * Math.sin(a * 13)); if (d > EDGE) continue;
    const s = d <= 0 ? 1 : 1 - smooth(d / EDGE); const f = B.f(x, z); ws += s; fs += s * f; S = Math.max(S, s); }
  for (const P of PASSES) { const [d, s0] = passNear(P, x, z); if (d > P.w + 16) continue; const s = d <= P.w ? 1 : 1 - smooth((d - P.w) / 16); const f = passFloor(P, x, z, s0); ws += s * 2; fs += s * 2 * f; S = Math.max(S, s); }
  return [S, ws ? fs / ws : 0];
}
function H(x, z) { const [S, f] = shape(x, z); return S >= 1 ? f : lerp(ridgeH(x, z), f, S); }
function waterAt(x, z) { for (const B of BASINS) if (B.water != null && Math.hypot(x - B.c[0], z - B.c[1]) < B.R + EDGE + 10) return B.water; return null; }
function basinAt(x, z) { let best = null, bd = 1e9; for (const B of BASINS) { const d = Math.hypot(x - B.c[0], z - B.c[1]) - B.R; if (d < bd) { bd = d; best = B; } } return bd < EDGE ? best : null; }
const slopeAt = (x, z) => Math.hypot(H(x + .5, z) - H(x - .5, z), H(x, z + .5) - H(x, z - .5));
const gorgeAt = (x, z) => { const P = PASSES[0], [d, s] = passNear(P, x, z); return d < P.w + 18 && Math.abs(s - P.gorge.s) < P.gorge.half + 6; };
const WATER_Y = FLAT[0][3] + .55;
const CRAG = { x: -38, z: -38, top: 0 }, cragR = a => 7 + 1.2 * Math.sin(a * 3 + 1) + .7 * Math.sin(a * 7);
CRAG.top = H(CRAG.x, CRAG.z) + 13;

// ---------------- things: everything you can name. Grey until named.
const known = new Set();
const things = [], byWord = {}, circles = [];
const GREY = new THREE.Color();
const PROXY = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
function thing(key, obj, o = {}) {
  const root = new THREE.Group(); root.add(obj); (o.parent || scene).add(root);
  if (o.at) { const [x, y, z] = o.at.length === 2 ? [o.at[0], null, o.at[1]] : o.at; root.position.set(x, y ?? H(x, z), z); }
  const mats = [];
  if (!o.shared) root.traverse(m => { if (m.isMesh && m.material && !m.userData.proxy) { const one = x => { x = x.clone(); if (x.color) mats.push([x, x.color.clone()]); return x; }; m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); } });
  if (o.hit) { const p = new THREE.Mesh(new THREE.SphereGeometry(o.hit, 8, 6), PROXY); p.userData.proxy = true; p.position.y = o.hitY ?? o.hit * .6; root.add(p); }
  const t = { key, root, obj, mats, base: root.scale.clone(), jig: 0, top: o.top ?? 2, r: o.r || 0, stand: o.stand, still: o.still };
  root.userData.thing = t; things.push(t); (byWord[key] ||= []).push(t);
  if (t.r) circles.push(t);
  paint(t, known.has(key) ? 1 : 0); return t;
}
function paint(t, k) { if (t.satU) t.satU.value = k; for (const [m, c] of t.mats) { const l = c.r * .3 + c.g * .59 + c.b * .11; GREY.setRGB(l * .9 + .08, l * .9 + .08, l * .9 + .1); m.color.copy(GREY).lerp(c, k); } }

{
  // the crag: sheer sides, a grassy top with two trees
  const c = new THREE.CylinderGeometry(1, 1, 1, 14, 3, false), q = c.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), y = q.getY(i); if (Math.hypot(x, z) < .01) continue; const a = Math.atan2(z, x), r = cragR(a) * (1 + (Math.random() - .5) * .06); q.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); }
  c.computeVertexNormals(); const h = CRAG.top - (H(CRAG.x, CRAG.z) - 3);
  const crag = new THREE.Mesh(c, new THREE.MeshLambertMaterial({ color: 0x9a948a, map: stoneTex, flatShading: true })); crag.scale.y = h; crag.position.y = -h / 2;
  const grp = new THREE.Group(); grp.add(crag); thing('cliff', grp, { at: [CRAG.x, CRAG.top, CRAG.z], still: true, top: .4 });
  const cap = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x7aa84a })); cap.scale.setScalar(6.4); cap.position.set(CRAG.x, CRAG.top + .02, CRAG.z); thing('grass', cap, { still: true });
  for (const [dx, dz, s] of [[-2, 1, 1.2], [2.5, -1.5, 1]]) { const t2 = new THREE.Group(); LP.cyl(.25 * s, .35 * s, 3 * s, 0x6a4a2a, 0, 1.5 * s, 0, t2, 6); const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 * s, 0), new THREE.MeshLambertMaterial({ color: 0x4a8a3a, flatShading: true })); cr.position.y = 3.6 * s; t2.add(cr); thing('tree', t2, { at: [CRAG.x + dx, CRAG.top, CRAG.z + dz], r: .5 * s, top: 5 * s }); }
}
// ---------------- chunks: the land is built around you as you go, and forgotten behind you (like Minecraft)
const CH = 48, CN = 20, CR = 4; // chunk size (m), grid cells per chunk, how many chunks out to build
const chunks = new Map();
// materials that stay grey until you've named what they are
function satMat(mat) { const u = { value: 0 }; mat.onBeforeCompile = sh => { sh.uniforms.uSat = u; sh.fragmentShader = 'uniform float uSat;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', 'float l_ = dot(gl_FragColor.rgb, vec3(.3,.59,.11)); gl_FragColor.rgb = mix(vec3(l_*.9+.08), gl_FragColor.rgb, uSat);\n#include <dithering_fragment>'); }; mat.satU = u; return mat; }
const groundTex = LP.noiseTex.clone(); groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(1, 1); groundTex.needsUpdate = true;
const groundMat = satMat(new THREE.MeshLambertMaterial({ vertexColors: true, map: groundTex, flatShading: true }));
const chunkWaterMat = satMat(new THREE.MeshLambertMaterial({ color: 0x3a8aa8, map: Object.assign(LP.waterTex.clone(), { needsUpdate: true }), transparent: true, opacity: .9 }));
chunkWaterMat.map.wrapS = chunkWaterMat.map.wrapT = THREE.RepeatWrapping; chunkWaterMat.map.repeat.set(6, 6);
// stand-ins in the word lists, so naming one colours them all
function kind(key, mat) { const t = { key, root: new THREE.Group(), obj: null, mats: [], base: new THREE.Vector3(1, 1, 1), jig: 0, top: 2, satU: mat.satU, pseudo: true }; t.root.userData.thing = t; things.push(t); (byWord[key] ||= []).push(t); return t; }
const KG = {}; // instanced scenery: geometry, material, stand-in, size
function mergeParts(parts) { // [[geometry, colour, matrix]] -> one geometry with vertex colours
  const pos = [], col = [], c = new THREE.Color();
  for (const [g0, hex, m] of parts) { const g = (g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(m); const p = g.attributes.position; c.set(hex); for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
const MX = (x, y, z, sx2 = 1, sy = sx2, sz = sx2) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx2, sy, sz));
function defKind(id, key, parts, r, top) { const mat = satMat(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); KG[id] = { g: mergeParts(parts), mat, t: kind(key, mat), r, top }; }
defKind('tree', 'tree', [[new THREE.CylinderGeometry(.25, .35, 3, 6), 0x6a4a2a, MX(0, 1.5, 0)], [new THREE.DodecahedronGeometry(1.6, 0), 0x4a8a3a, MX(0, 3.6, 0)], [new THREE.DodecahedronGeometry(1.2, 0), 0x5a9a44, MX(.5, 4.4, .3)]], .4, 5);
defKind('pine', 'tree', [[new THREE.CylinderGeometry(.2, .28, 1.6, 5), 0x5a3a24, MX(0, .8, 0)], [new THREE.ConeGeometry(1.7, 2.2, 7), 0x2a5a3a, MX(0, 1.9, 0)], [new THREE.ConeGeometry(1.3, 2.2, 7), 0x2a5a3a, MX(0, 3.2, 0)], [new THREE.ConeGeometry(.9, 2, 7), 0x2a5a3a, MX(0, 4.4, 0)]], .35, 5.5);
defKind('jungle', 'tree', [[new THREE.CylinderGeometry(.3, .45, 5, 6), 0x5a4028, MX(0, 2.5, 0)], [new THREE.DodecahedronGeometry(2.4, 0), 0x2e6a2a, MX(0, 5.6, 0, 1, .7, 1)], [new THREE.DodecahedronGeometry(1.6, 0), 0x3a7a30, MX(1, 6.4, -.5)]], .5, 7);
defKind('cactus', 'cactus', [[new THREE.CylinderGeometry(.32, .36, 3, 7), 0x4a8a4a, MX(0, 1.5, 0)], [new THREE.CylinderGeometry(.2, .22, 1.2, 6), 0x4a8a4a, MX(.6, 1.6, 0)], [new THREE.CylinderGeometry(.2, .2, .9, 6), 0x4a8a4a, MX(.85, 2.2, 0)], [new THREE.CylinderGeometry(.18, .2, 1, 6), 0x4a8a4a, MX(-.55, 2.1, 0)]], .4, 3);
defKind('rock', 'stone', [[new THREE.DodecahedronGeometry(1, 0), 0x8a8a84, MX(0, .35, 0, 1, .7, 1)]], .9, 1);
defKind('flower', 'flower', [[new THREE.CylinderGeometry(.03, .03, .5, 4), 0x3a7a2a, MX(0, .25, 0)], [new THREE.DodecahedronGeometry(.16, 0), 0xe84a6a, MX(0, .54, 0)]], 0, .8);
defKind('snowrock', 'stone', [[new THREE.DodecahedronGeometry(1, 0), 0xb8b8c0, MX(0, .3, 0, 1.3, .7, 1)]], 1, 1);
// colours of the ground
const GC = { bee: new THREE.Color(0x7aa84a), riverV: new THREE.Color(0x6a9a44), mountainV: new THREE.Color(0x6a8a4a), desertV: new THREE.Color(0xd8c088), templeV: new THREE.Color(0x4a7a34), rock: new THREE.Color(0x8a8680), redrock: new THREE.Color(0xb07a58), snow: new THREE.Color(0xf0f2f6), sand: new THREE.Color(0xd8c898), pass: new THREE.Color(0x8a9a5a) };
function groundColour(x, z, h, slope, c) {
  const B = basinAt(x, z), dd = Math.hypot(x - BASIN.desertV.c[0], z - BASIN.desertV.c[1]);
  if (slope > 1.1) return c.copy(dd < 300 ? GC.redrock : GC.rock);
  if (h > 92) return c.copy(GC.snow);
  if (!B) return c.copy(dd < 300 ? GC.desertV : h > 40 ? GC.rock : GC.pass);
  if (B.water != null && h < B.water + 1.2) return c.copy(GC.sand);
  return c.copy(B.id === 'beeV' ? GC.bee : GC[B.id]);
}
function groundWord(x, z, y) { const [S] = shape(x, z); if (S < .4) return 'mountain'; if (y > 92) return 'snow'; const B = basinAt(x, z); if (Math.hypot(x - BASIN.desertV.c[0], z - BASIN.desertV.c[1]) < 300) return 'sand'; if (B && B.id === 'riverV') return 'ground'; return 'grass'; }
// a seeded random, so scenery is the same each visit
const seeded = (i, j) => { let s = (i * 73856093 ^ j * 19349663) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
function clearOf(x, z) { // no scenery here: the old valley, village middles, paths, water
  if (Math.hypot(x, z) < 72) return false;
  if (Math.hypot(x - MAZE.x - 26, z - MAZE.z) < 34) return false;
  for (const B of BASINS) if (B.id !== 'beeV' && Math.hypot(x - B.c[0], z - B.c[1]) < 42) return false;
  for (const P of PASSES) if (passNear(P, x, z)[0] < 5) return false;
  if (Math.abs(x - sx(z)) < 7 && Math.abs(z) < 130) return false;
  const w = waterAt(x, z); if (w != null && H(x, z) < w + .8) return false;
  return true;
}
function buildChunk(i, j) {
  const x0 = i * CH, z0 = j * CH, g = new THREE.PlaneGeometry(CH, CH, CN, CN).rotateX(-Math.PI / 2), p = g.attributes.position, col = [], c = new THREE.Color();
  let minH = 1e9;
  for (let k = 0; k < p.count; k++) { const x = p.getX(k) + x0 + CH / 2, z = p.getZ(k) + z0 + CH / 2, h = H(x, z); p.setXYZ(k, x, h, z); minH = Math.min(minH, h); }
  const uv = g.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / 6, p.getZ(k) / 6);
  g.computeVertexNormals(); const nrm = g.attributes.normal;
  for (let k = 0; k < p.count; k++) { const ny = nrm.getY(k), slope = Math.sqrt(Math.max(0, 1 - ny * ny)) / Math.max(.05, ny); groundColour(p.getX(k), p.getZ(k), p.getY(k), slope, c); const v = .93 + ((k * 7919) % 13) / 100; col.push(c.r * v, c.g * v, c.b * v); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, groundMat);
  const t = thing('grass', mesh, { at: [0, 0, 0], still: true, shared: true }); t.terrain = true; t.satU = groundMat.satU;
  const C = { i, j, t, extra: [], circles: [] };
  // water where the land dips below a lake or the sea
  const w = waterAt(x0 + CH / 2, z0 + CH / 2) ?? waterAt(x0, z0) ?? waterAt(x0 + CH, z0 + CH);
  if (w != null && minH < w) { const wm = new THREE.Mesh(new THREE.PlaneGeometry(CH, CH).rotateX(-Math.PI / 2), chunkWaterMat); wm.position.set(x0 + CH / 2, w, z0 + CH / 2); const wt = thing('water', wm, { at: [0, 0, 0], still: true, shared: true }); wt.satU = chunkWaterMat.satU; wt.root.position.y = 0; C.extra.push(wt); }
  // scenery
  const rnd2 = seeded(i, j), lists = {};
  for (let n = 0; n < 70; n++) { const x = x0 + rnd2() * CH, z = z0 + rnd2() * CH, pick = rnd2(), sc = .8 + rnd2() * .6;
    if (!clearOf(x, z)) continue; const h = H(x, z), sl = slopeAt(x, z), [S] = shape(x, z); if (sl > .8) continue;
    const dd = Math.hypot(x - BASIN.desertV.c[0], z - BASIN.desertV.c[1]), dt2 = Math.hypot(x - BASIN.templeV.c[0], z - BASIN.templeV.c[1]);
    let id = null;
    if (dd < 300) id = S > .9 ? (pick < .08 ? 'cactus' : pick < .12 ? 'rock' : null) : null;
    else if (h > 70) id = pick < .05 ? 'snowrock' : pick < .09 ? 'pine' : null;
    else if (dt2 < 200 && S > .9) id = pick < .32 ? 'jungle' : pick < .42 ? 'tree' : pick < .45 ? 'rock' : null;
    else if (Math.hypot(x - BASIN.mountainV.c[0], z - BASIN.mountainV.c[1]) < 260) id = pick < .2 ? 'pine' : pick < .26 ? 'rock' : null;
    else if (S > .9) id = pick < .1 ? 'tree' : pick < .15 ? 'flower' : pick < .19 ? 'rock' : null;
    else id = pick < .05 ? 'pine' : null;
    if (!id) continue; (lists[id] ||= []).push([x, h, z, sc, rnd2() * 6.28]); }
  for (const [id, L2] of Object.entries(lists)) {
    const K = KG[id], im = new THREE.InstancedMesh(K.g, K.mat, L2.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    L2.forEach(([x, h, z, s, r], n) => { m.compose(new THREE.Vector3(x, h, z), q.setFromEuler(e.set(0, r, 0)), new THREE.Vector3(s, s, s)); im.setMatrixAt(n, m); if (K.r) C.circles.push({ root: { position: new THREE.Vector3(x, h, z) }, r: K.r * s, h: K.top * s, top: K.top * s, stand: id.includes('rock') ? .55 * s : undefined }); });
    im.computeBoundingSphere(); im.userData.inst = K.t; im.userData.items = L2; t.root.add(im); }
  chunks.set(i + ',' + j, C); return C;
}
function dropChunk(C) {
  for (const t of [C.t, ...C.extra]) { removeThing(t); t.root.traverse(o => { if (o.isMesh && o.geometry && !o.isInstancedMesh) o.geometry.dispose(); }); }
  chunks.delete(C.i + ',' + C.j);
}
function streamTick(all) {
  const ci = Math.floor(player.x / CH), cj = Math.floor(player.z / CH); let built = 0;
  const want = []; for (let a = -CR; a <= CR; a++) for (let b = -CR; b <= CR; b++) if (a * a + b * b <= CR * CR + 1 && !chunks.has((ci + a) + ',' + (cj + b))) want.push([a * a + b * b, ci + a, cj + b]);
  want.sort((p, q) => p[0] - q[0]);
  for (const [, i, j] of want) { buildChunk(i, j); if (!all && ++built >= 1) break; }
  for (const C of [...chunks.values()]) if ((C.i - ci) ** 2 + (C.j - cj) ** 2 > (CR + 1.5) ** 2) dropChunk(C);
}
const nearChunkCircles = (x, z) => { const ci = Math.floor(x / CH), cj = Math.floor(z / CH), out = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const C = chunks.get((ci + a) + ',' + (cj + b)); if (C) out.push(...C.circles); } return out; };
// one thing of many jiggles: squash its instance for a moment
const instJig = [];
function jiggleInstance(mesh, id) { const m = new THREE.Matrix4(); mesh.getMatrixAt(id, m); instJig.push({ mesh, id, m, t: 1 }); }
function instTick(dt) { const s = new THREE.Matrix4(); for (let n = instJig.length - 1; n >= 0; n--) { const J = instJig[n]; J.t -= dt * 2.2; const w = Math.max(0, J.t) * Math.sin(J.t * 18); s.makeScale(1 - w * .05, 1 + w * .09, 1 - w * .05); const pos = new THREE.Vector3().setFromMatrixPosition(J.m); const m = new THREE.Matrix4().copy(J.m).setPosition(0, 0, 0).premultiply(s).setPosition(pos); J.mesh.setMatrixAt(J.id, J.t > 0 ? m : J.m); J.mesh.instanceMatrix.needsUpdate = true; if (J.t <= 0) instJig.splice(n, 1); } }

thing('sun', LP.glowOrb(0xfff0b0, 9), { at: [70, 95, -200], top: 12 });
for (const [x, y, z] of [[-30, 44, -80], [25, 50, -100], [60, 42, -60], [-70, 48, -40]]) thing('cloud', LP.cloud(), { at: [x, y, z], top: 6 });
// the pond in its hollow, and a boat on it
const pond = thing('water', new THREE.Mesh(new THREE.CircleGeometry(6.5, 20).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3a8aa8, map: Object.assign(LP.waterTex.clone(), { needsUpdate: true }) })), { at: [POND[0], WATER_Y, POND[1]], still: true, top: .5 });
pond.obj.material.map.repeat.set(4, 4); circles.push({ root: { position: new THREE.Vector3(POND[0], WATER_Y, POND[1]) }, r: 4.6, h: .4 });
const boat = (() => { const b = new THREE.Group(); LP.box(.9, .3, 2.6, 0x7a4a24, 0, .15, 0, b); for (const s of [-1, 1]) LP.box(.1, .3, 2.6, 0x6a3a1a, s * .45, .35, 0, b); return thing('boat', b, { at: [8, WATER_Y - .05, -12], top: .8, hit: 1.3 }); })();
// a stilt house
{ const h = new THREE.Group(); for (const [x, z] of [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]]) LP.box(.22, 2.4, .22, 0x6a4a2a, x, 1.2, z, h);
  LP.box(4.6, .2, 3.8, 0x8a6a3a, 0, 2.4, 0, h); LP.box(4.4, 2.2, 3.6, 0xc8a878, 0, 3.5, 0, h);
  const r = LP.cone(3.8, 2.2, 0x9a5a2a, 0, 5.7, 0, h, 4); r.rotation.y = Math.PI / 4; r.scale.z = .8;
  for (let i = 0; i < 5; i++) LP.box(1, .1, .3, 0x6a4a2a, 2.6, .4 + i * .45, 0, h);
  thing('house', h, { at: [-9, -14], r: 3, top: 7 }); }
// trees; a great honey tree with its bear and honey pot
const tree = (x, z, s = 1) => { const t = new THREE.Group(); LP.cyl(.25 * s, .35 * s, 3 * s, 0x6a4a2a, 0, 1.5 * s, 0, t, 6); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 * s - i * .2, 0), new THREE.MeshLambertMaterial({ color: 0x4a8a3a, flatShading: true })); c.position.set(rnd(-.5, .5) * s, (3.4 + i * .9) * s, rnd(-.5, .5) * s); t.add(c); } return thing('tree', t, { at: [x, z], r: .5 * s, top: 6 * s }); };
for (const [x, z, s] of [[-16, -6, 1.2], [14, -22, 1], [-3, -26, 1.4], [18, 6, 1.1], [-22, 12, 1.3], [26, -8, .9], [-28, -20, 1.2], [8, 26, 1], [30, 18, 1.3], [-34, -2, 1.1], [12, 38, 1.2], [-14, 34, 1], [36, -28, 1.4], [-40, 24, 1.2], [24, 34, .9], [-6, 44, 1.3], [-20, -46, 1.1], [-8, -36, .9], [-48, 8, 1]]) if (Math.abs(x - (28 + 6 * Math.sin(z * .05))) > 5.5 && !(Math.abs(x + 6) < 1 && Math.abs(z - 44) < 1)) tree(x, z, s);
{ const big = tree(-15, 6, 2); LP.box(.9, 1.1, .3, 0x1a1008, 0, 2.6, .66, big.obj); }
{ const p = new THREE.Group(); LP.cyl(.32, .26, .55, 0xc89a5a, 0, .28, 0, p, 9); LP.cyl(.22, .3, .1, 0xd8aa6a, 0, .6, 0, p, 9); thing('honey', p, { at: [-11.3, 9.4], top: .9, hit: .5 }); }
// flowers and bees
for (const [x, z] of [[-4, -5], [-5.5, -3.5], [-3, -3], [-6, -6], [-2.4, -6.2], [3, 4], [4.2, 5.2], [16, -12], [17, -13.5], [-20, -12], [10, 14], [11, 15.5], [-14, -40], [-13, -41.5]]) { const f = new THREE.Group(); LP.cyl(.03, .03, .5, 0x3a7a2a, 0, .25, 0, f, 4); const c = [0xe84a6a, 0xf0c030, 0xb060d0][Math.floor(rnd(0, 3))]; for (let i = 0; i < 5; i++) LP.ball(.09, c, Math.cos(i * 1.26) * .12, .52, Math.sin(i * 1.26) * .12, f, 5, 4); LP.ball(.07, 0xffe080, 0, .53, 0, f, 5, 4); thing('flower', f, { at: [x, z], top: .8, hit: .4 }); }
const bees = [];
for (let i = 0; i < 4; i++) { const b = new THREE.Group(); LP.ball(.08, 0xf0c020, 0, 0, 0, b, 6, 4).scale.z = 1.4; LP.box(.17, .03, .06, 0x1a1a1a, 0, 0, 0, b); for (const s of [-1, 1]) LP.box(.12, .01, .06, 0xffffff, s * .1, .06, 0, b); const t = thing('bee', b, { at: [-4, 1, -4], top: .3, hit: .5, hitY: 0 }); t.home = i < 2 ? [-4.5, -4.5] : [3.6, 4.6]; t.ph = rnd(0, 6); bees.push(t); }
// animals
const walkers = [];
for (let i = 0; i < 3; i++) { const c = new THREE.Group(), bd = LP.bird(i % 2 ? 0xe8e0d0 : 0x9a4a2a); bd.g.position.y = .26; LP.box(.05, .12, .14, 0xc23b3b, 0, .26, .3, bd.g); c.add(bd.g); const t = thing('chicken', c, { at: [rnd(-6, 2), rnd(2, 8)], top: .8, hit: .5 }); t.walk = { sp: .9, a: rnd(0, 6), t: 0, area: [[-8, 4], [0, 10]] }; walkers.push(t); }
{ const d = LP.animal('dog'); const t = thing('dog', d.g, { at: [2, -3], r: .5, top: 1 }); t.walk = { sp: 1.6, a: 0, t: 0, area: [[-6, 8], [-8, 6]], lp: d }; walkers.push(t); }
for (const [x, z] of [[15, 12], [19, 15]]) { const c = LP.animal('cow'); const t = thing('cow', c.g, { at: [x, z], r: 1, top: 1.8 }); t.walk = { sp: .5, a: rnd(0, 6), t: 0, area: [[10, 26], [6, 22]], lp: c }; walkers.push(t); }
// stones to hop on, mushrooms, a giant's chair, a stump with a very small door, a big leaf, a kite in the sky
for (const [x, z, s] of [[5, -6, .8], [-7, 3, .6], [11, -5, 1.1], [-12, -22, 1.4], [20, -15, .7], [-2, 12, .9], [-4, 13.5, 1.2], [-6.2, 15, 1.6], [22, -2, 1.2], [-26, 4, 1]]) thing('stone', LP.rock(s, 0x8a8a84), { at: [x, H(x, z) + s * .25, z], r: s * .85, top: s * 1.1, stand: s * .55 });
for (const [x, z, s] of [[9, -2, 1], [9.6, -1.4, .7], [8.6, -1, .5]]) { const m = new THREE.Group(); LP.cyl(.08 * s, .1 * s, .35 * s, 0xf0e8d8, 0, .17 * s, 0, m, 6); const cap = LP.ball(.28 * s, 0xc83a2a, 0, .38 * s, 0, m, 8, 5); cap.scale.y = .6; for (let i = 0; i < 4; i++) LP.ball(.04 * s, 0xffffff, Math.cos(i * 1.6) * .16 * s, .48 * s, Math.sin(i * 1.6) * .16 * s, m, 4, 3); thing('mushroom', m, { at: [x, z], top: .6 * s, hit: .4 * s }); }
{ const c = new THREE.Group(), W = 0x8a5a2a; LP.box(4, .5, 4, W, 0, 2.6, 0, c); for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) LP.box(.5, 2.6, .5, W, x, 1.3, z, c); LP.box(4, 4.6, .5, W, 0, 5.1, -1.75, c); thing('chair', c, { at: [-9, 18], r: 2.4, top: 7.8, stand: 2.85 }); }
{ const s = new THREE.Group(); LP.cyl(1.3, 1.5, 1.4, 0x7a5a3a, 0, .7, 0, s, 9); LP.cyl(1.25, 1.25, .06, 0xc8a878, 0, 1.42, 0, s, 9); thing('tree', s, { at: [4, 10], r: 1.4, top: 1.6, stand: 1.45 });
  const d = new THREE.Group(); LP.box(.3, .44, .04, 0x3a2a6a, 0, .22, 0, d); LP.ball(.025, 0xe8c040, .09, .22, .03, d, 4, 3); thing('door', d, { at: [4, H(4, 10), 11.48], top: .5, hit: .3, hitY: .22 }); }
{ const l = new THREE.Mesh(new THREE.CircleGeometry(.5, 6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4a9a3a, side: THREE.DoubleSide })); l.scale.z = 1.8; thing('leaf', l, { at: [2.4, H(2.4, 2) + .05, 2], top: .3, hit: .6, hitY: 0 }); }
const kiteShape = c => { const k = new THREE.Group(); const m = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), new THREE.MeshLambertMaterial({ color: c, flatShading: true })); m.scale.set(1, 1.3, .12); k.add(m); return k; };
const skyKite = (() => { const k = kiteShape(0xd84a3a); LP.box(.06, 3, .06, 0xe8d8a0, 0, -2.4, 0, k); return thing('kite', k, { at: [22, 26, -30], top: 2.4, hit: 3, hitY: 0 }); })();

// a horse to ride
const horseLP = LP.animal('horse');
const horse = thing('horse', horseLP.g, { at: [7, 3], r: .9, top: 2.4 }); horse.root.rotation.y = -2.2;
const horseAnim = {};
const SADDLE = 1.72;

// ---------------- the stream and its bridge (for poohsticks)
const wy = z => H(sx(z), z) + .5;                      // its water level
const FLOW = 1.7;                                      // m/s, towards +z
{ const pos = [], idx = [], uv = []; let n = 0;
  for (let z = -66; z <= 66; z += 2) { const c = sx(z), y = wy(z); pos.push(c - 3, y, z, c + 3, y, z); uv.push(0, z / 6, 1, z / 6); if (n) idx.push(n * 2 - 2, n * 2, n * 2 - 1, n * 2 - 1, n * 2, n * 2 + 1); n++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const t = LP.waterTex.clone(); t.needsUpdate = true;
  var stream = thing('water', new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x3a8aa8, map: t, transparent: true, opacity: .9, side: THREE.DoubleSide })), { at: [0, 0, 0], still: true }); }
const BR = { x0: sx(0) - 5.2, x1: sx(0) + 5.2, z0: -1.3, z1: 1.3 };
const deckY = x => { const t = clamp((x - BR.x0) / (BR.x1 - BR.x0), 0, 1); return lerp(H(BR.x0, 0), H(BR.x1, 0), t) + .25 + 1.1 * Math.sin(Math.PI * t); };
const bridge = (() => { const g = new THREE.Group(), W = 0x8a5a2a;
  for (let i = 0; i <= 13; i++) { const x = BR.x0 + (BR.x1 - BR.x0) * i / 13, y = deckY(x); const p = LP.box(.78, .14, 2.6, W, x, y - .07, 0, g); p.rotation.z = Math.atan2(deckY(x + .4) - deckY(x - .4), .8); }
  for (const z of [-1.25, 1.25]) for (let i = 0; i <= 6; i++) { const x = BR.x0 + .3 + (BR.x1 - BR.x0 - .6) * i / 6; LP.box(.1, .9, .1, 0x6a4020, x, deckY(x) + .45, z, g); if (i) { const xa = BR.x0 + .3 + (BR.x1 - BR.x0 - .6) * (i - 1) / 6, ya = deckY(xa) + .85, yb = deckY(x) + .85, r = LP.box(Math.hypot(x - xa, yb - ya) + .1, .08, .08, 0x6a4020, (x + xa) / 2, (ya + yb) / 2, z, g); r.rotation.z = Math.atan2(yb - ya, x - xa); } }
  return thing('bridge', g, { at: [0, 0, 0], still: true, top: 2 }); })();
const onBridge = (x, z) => x > BR.x0 && x < BR.x1 && z > BR.z0 && z < BR.z1;
// a mango tree
const mangoTree = (() => { const t = new THREE.Group(); LP.cyl(.3, .42, 3.2, 0x6a4a2a, 0, 1.6, 0, t, 6); for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9 - i * .25, 0), new THREE.MeshLambertMaterial({ color: 0x2f6a2a, flatShading: true })); c.position.set(Math.cos(i * 2) * .7, 3.8 + i * .5, Math.sin(i * 2) * .7); t.add(c); } return thing('tree', t, { at: [-2, -15], r: .6, top: 6 }); })();

// ---------------- foraging: take what grows; it grows back
const bag = {};
const forage = [];
function forageable(t, kind, regrow = 45) { t.forage = { kind, regrow, gone: 0 }; forage.push(t); }
byWord.flower.forEach(t => forageable(t, 'flower', 40));
byWord.mushroom.forEach(t => forageable(t, 'mushroom', 60));
for (const [x, z] of [[sx(-5) - 4.5, -5], [sx(-8) - 5.5, -9], [sx(-4) + 4.5, -3.5], [sx(-11) + 5, -11], [sx(4) - 5, 6], [sx(-14) - 4, -14], [-4, -18], [-6, -19]]) {
  const s = new THREE.Group(), m = LP.box(.9, .07, .07, 0x7a5a3a, 0, .05, 0, s); m.rotation.y = rnd(0, 3); LP.box(.25, .05, .05, 0x7a5a3a, .2, .05, .1, s).rotation.y = m.rotation.y + .7;
  forageable(thing('stick', s, { at: [x, z], top: .3, hit: .5, hitY: .1 }), 'stick', 25);
}
for (const [dx, dy, dz] of [[1.2, 3.2, .8], [-1, 3.6, .9], [.4, 4.4, -1.2], [-1.3, 3.1, -.6], [.9, 4.8, .2]]) {
  const m = new THREE.Group(); const f = LP.ball(.17, 0xe8c040, 0, 0, 0, m, 6, 5); f.scale.y = 1.3;
  const t = thing('mango', m, { at: [mangoTree.root.position.x + dx, mangoTree.root.position.y + dy, mangoTree.root.position.z + dz], top: .3, hit: .35, hitY: 0 }); forageable(t, 'mango', 70); t.reach = 4.6;
}
const PIC = { flower: '🌸', mushroom: '🍄', stick: '🪵', mango: '🥭', honey: '🍯' };
const countWord = n => word(['one', 'two', 'three', 'four', 'five'][n - 1] || 'five');
const num = n => String(n).replace(/\d/g, d => LG.digits[d]);
function nearForage() { let best = null, bd = 1e9; for (const t of forage) { if (t.forage.gone > 0) continue; const p = t.root.position, d = Math.hypot(p.x - player.x, p.z - player.z); if (d < (t.reach || 2.2) && d < bd) { bd = d; best = t; } } return best; }
function take() { const t = nearForage(); if (t) takeThing(t); }
function takeThing(t) {
  learnAct('take');
  if (t.forage.kind === 'stick') learnAct('hit');
  const k = t.forage.kind; bag[k] = (bag[k] || 0) + 1; t.forage.gone = t.forage.regrow; t.root.visible = false;
  if (!known.has(k)) { known.add(k); for (const o of byWord[k]) o.fade = .001; updateCount(); }
  const w = word(k) + ' ' + (bag[k] <= 5 ? countWord(bag[k]) : '');
  showName(`${word(k)} ${num(bag[k])}`, heroRoot, new THREE.Vector3(0, 2.3, 0), false); say(w.trim());
  bagUI(); questUI();
}
addEventListener('keydown', e => { if (e.code === 'KeyF' && !making) take(); });
function forageTick(dt) {
  for (const t of forage) if (t.forage.gone > 0) { t.forage.gone -= dt; if (t.forage.gone <= 0) { t.root.visible = true; t.jig = 1; } }
  const show = !making && !player.ride && !!nearForage() && !(Q.bear === 1 && dist2(bear) < 3.6); const b = $('#take');
  if (show !== b.classList.contains('show')) { b.classList.toggle('show', show); b.textContent = word('take'); }
}
$('#take').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); take(); });
// ---------------- people: they speak only Khmer. Pictures, pointing and jiggling things carry the meaning.
const npcs = {};
function npc(id, opts, at, face, key = id) {
  const m = LP.person(opts); const t = thing(key, m.g, { at, r: .5, top: opts.small ? 1.5 : 2.1 }); t.root.rotation.y = face; t.npc = { id, m, anim: {}, home: face, point: null };
  npcs[id] = t; return t;
}
npc('grandma', { female: true, top: 0x8a3a5a, bottom: 0x3a2a4a, robe: true, hair: 0xd8d8d0, skin: 0xa8734a, face: 2 }, [-6, -10], .8);
npc('chris', { small: true, top: 0x3a7ac8, bottom: 0x2a2a3a, hair: 0x14100c, skin: 0xb08058, face: 4 }, [sx(0) - 1.2, 0], Math.PI / 2);
npcs.chris.root.position.y = deckY(sx(0) - 1.2);
// lines: words by language, pictures, what to point at
const L = (km, lo, o = {}) => ({ km, lo, ...o });
const LINES = {
  gm_hello: [L('សួស្ដី !', 'ສະບາຍດີ !', { wave: 1 }), L('ខ្ញុំ ចង់ ផ្កា ។', 'ຂ້ອຍ ຢາກ ໄດ້ ດອກໄມ້ .', { pics: '🌸', point: 'flower' }), L('ផ្កា បី ។', 'ດອກໄມ້ ສາມ .', { pics: '🌸🌸🌸', big: '៣' })],
  gm_wait: [L('ខ្ញុំ ចង់ ផ្កា បី ។', 'ຂ້ອຍ ຢາກ ໄດ້ ດອກໄມ້ ສາມ .', { pics: '🌸🌸🌸', point: 'flower' })],
  gm_thanks: [L('ផ្កា ! អរគុណ !', 'ດອກໄມ້ ! ຂອບໃຈ !', { pics: '🌸🌸🌸', happy: 1 }), L('យក ស្វាយ ។', 'ເອົາ ໝາກມ່ວງ .', { pics: '🥭', give: 'mango' })],
  gm_after: [L('ល្អ ណាស់ !', 'ດີ ຫຼາຍ !', { happy: 1 }), L('ស្វាយ !', 'ໝາກມ່ວງ !', { pics: '🥭', point: 'mango' })],
  ch_hello: [L('សួស្ដី !', 'ສະບາຍດີ !', { wave: 1 }), L('មក លេង !', 'ມາ ຫຼິ້ນ !', { point: 'water', pics: '🌉' }), L('យក ឈើ ។', 'ເອົາ ໄມ້ .', { pics: '🪵', point: 'stick' })],
  ch_ready: [L('ទម្លាក់ !', 'ຖິ້ມ !', { pics: '🪵⬇️', point: 'water' })],
  ch_need: [L('យក ឈើ ។', 'ເອົາ ໄມ້ .', { pics: '🪵', point: 'stick' })],
  ch_red: [L('ក្រហម ឈ្នះ !', 'ແດງ ຊະນະ !', { pics: '🟥🏆', sad: 1 }), L('ម្ដងទៀត !', 'ອີກ !', { pics: '🔁' })],
  ch_blue: [L('ខៀវ ឈ្នះ !', 'ຟ້າ ຊະນະ !', { pics: '🟦🏆', happy: 1 }), L('ម្ដងទៀត !', 'ອີກ !', { pics: '🔁' })],
};
const Q = { flowers: 0, game: 0, wins: 0, losses: 0, bear: 0, guess: null, pr: 0, gp: 0 };
let talking = null;
function talk(id, key, after) {
  talking = { id, lines: Array.isArray(key) ? key : LINES[key], i: 0, after }; showLine();
}
function lineText(l) { return LANG === 'lo' ? l.lo : l.km; }
function sayLine(text) {
  const words = text.split(' ').filter(w => !/^[!?.។]+$/.test(w));
  if (mode === 'tts' && hasTTS) return speak(words.join(' '));
  let i = 0; const next = () => { if (i < words.length) { const w = words[i++]; if (!playClip(w)) next(); } else AU.onended = null; }; AU.onended = next; next();
}
function showLine() {
  hint('', true);
  const T2 = talking, l = T2.lines[T2.i], who = npcs[T2.id], el = $('#talk');
  el.classList.add('open');
  const nm = word(npcs[T2.id].key); el.querySelector('.who').textContent = nm; el.querySelector('.who').onpointerdown = e => { e.stopPropagation(); say(nm); };
  el.querySelector('.pics').textContent = (l.pics || '') + (l.big ? ' ' + l.big : '');
  const box = el.querySelector('.line'); box.innerHTML = '';
  for (const w of lineText(l).split(' ')) { const b = document.createElement('button'); b.className = 'tok' + (/^[!?.។]+$/.test(w) ? ' p' : ''); b.lang = LANG; b.textContent = w; const key = Object.keys(WORDS).find(k => word(k) === w); if (key && known.has(key)) b.classList.add('known');
    b.onpointerdown = e => { e.stopPropagation(); say(w); if (key && !known.has(key)) { known.add(key); b.classList.add('known'); } }; box.appendChild(b); }
  if (l.choose) { const row = document.createElement('div'); row.className = 'choices'; T2.chose = 0;
    for (const [k, ic] of l.choose) { const b = document.createElement('button'); b.className = 'choice'; b.innerHTML = `<span>${ic}</span><b lang="${LANG}">${word(k)}</b>`;
      b.onpointerdown = e => { e.stopPropagation(); if (l.onChoose) l.onChoose(k); else Q.guess = k; say(word(k)); T2.chose = 1; questUI(); setTimeout(nextLine, 500); }; row.appendChild(b); }
    box.appendChild(row); }
  for (const w of lineText(l).split(' ')) { const k = Object.keys(ACTS).find(a => word(a) === w); if (k) learnAct(k); }
  sayLine(lineText(l));
  who.npc.point = l.point ? nearestOf(l.point, who) : null; who.npc.wave = l.wave ? 1.6 : 0; who.npc.happy = l.happy ? 1.4 : 0; who.npc.sad = l.sad ? 1.4 : 0;
  if (who.npc.point) { const tgt = who.npc.point; tgt.jig = 1; setTimeout(() => { tgt.jig = 1; }, 700); }
  if (l.give) { bag[l.give] = (bag[l.give] || 0) + (l.n || 1); bagUI(); questUI(); setTimeout(() => gainXP(3), 600); if (!known.has(l.give)) { known.add(l.give); updateCount(); } }
}
function nextLine() { if (!talking) return; if (talking.lines[talking.i].choose && !talking.chose) return; talking.i++; if (talking.i >= talking.lines.length) { const a = talking.after; closeTalk(); a && a(); } else showLine(); }
function closeTalk() { if (talking) { const w = npcs[talking.id]; w.npc.point = null; } talking = null; $('#talk').classList.remove('open'); }
$('#talk').addEventListener('pointerdown', e => { e.stopPropagation(); nextLine(); });
function nearestOf(key, from) { let b = null, bd = 1e9; for (const t of byWord[key] || []) { if (!t.root.visible) continue; const p = t.root.getWorldPosition(new THREE.Vector3()), d = p.distanceTo(from.root.position); if (d < bd) { bd = d; b = t; } } return b; }
function talkTo(id) {
  if (talkMore[id]) return talk(id, talkMore[id]);
  if (id === 'grandma') {
    if (Q.flowers === 0) return talk('grandma', 'gm_hello', () => { Q.flowers = 1; questUI(); });
    if (Q.flowers === 1) { if ((bag.flower || 0) >= 3) { bag.flower -= 3; bagUI(); return talk('grandma', 'gm_thanks', () => { Q.flowers = 2; questUI(); }); } return talk('grandma', 'gm_wait'); }
    return talk('grandma', 'gm_after');
  }
  if (vLines[id]) { const v = typeof vLines[id] === 'function' ? vLines[id]() : vLines[id]; return Array.isArray(v) ? talk(id, v[0], v[1]) : talk(id, v); }
  if (id === 'bear') { if (!Q.bear) return talk('bear', 'br_help', () => { Q.bear = 1; questUI(); }); if (Q.bear === 1) return talk('bear', 'br_pull'); if (Q.bear === 2) return talk('bear', 'br_wear'); return talk('bear', 'br_after'); }
  if (id === 'chris') {
    if (!Q.game) return talk('chris', 'ch_hello', () => { Q.game = 1; questUI(); });
    if (race) return;
    if (!((bag.stick || 0) > 0)) return talk('chris', 'ch_need');
    return talk('chris', Q.guess ? 'ch_ready' : 'ch_guess');
  }
}
function npcTick(dt, t) {
  for (const n of Object.values(npcs)) {
    if (n.npc.custom) continue;
    const N = n.npc, m = N.m, near = Math.hypot(n.root.position.x - player.x, n.root.position.z - player.z) < 7;
    // face you when you're near, or what they point at
    const tgt = N.point ? N.point.root.getWorldPosition(new THREE.Vector3()) : near ? new THREE.Vector3(player.x, 0, player.z) : null;
    const want = tgt ? Math.atan2(tgt.x - n.root.position.x, tgt.z - n.root.position.z) : N.home;
    let d = want - n.root.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; n.root.rotation.y += d * Math.min(1, dt * 5);
    LP.animLimbs(m, 0, dt, N.anim);
    if (N.point) m.arms[1].rotation.x = -1.5;
    if (N.wave > 0) { N.wave -= dt; m.arms[1].rotation.x = -2.6; m.arms[1].rotation.z = Math.sin(t * 12) * .4; } else m.arms[1].rotation.z = 0;
    if (N.happy > 0) { N.happy -= dt; m.g.position.y = Math.abs(Math.sin(t * 10)) * .25; m.arms.forEach(a => a.rotation.x = -2.8); } else if (N.sad > 0) { N.sad -= dt; m.head.rotation.x = .4; } else { m.g.position.y = 0; m.head.rotation.x = 0; }
  }
  if (talking && Math.hypot(npcs[talking.id].root.position.x - player.x, npcs[talking.id].root.position.z - player.z) > 9) { const w = npcs[talking.id]; closeTalk(); if (!w.npc.custom) { showName(word('goodbye'), w.root, new THREE.Vector3(0, 2.3, 0), !known.has('goodbye')); say(word('goodbye')); known.add('goodbye'); } }
}
// what you're doing for people
function questUI() {
  const q = []; if (Q.flowers === 1) q.push(`<span class="q">🌸 <b lang="${LANG}">${num(Math.min(3, bag.flower || 0))}/${num(3)}</b></span>`); if (Q.flowers === 2) q.push('<span class="q done">🌸 ✓</span>');
  if (Q.game) q.push(`<span class="q">🟥🟦 ${Q.guess ? (Q.guess === 'red' ? '🟥?' : '🟦?') : ''} ✓<b lang="${LANG}">${num(Q.wins)}</b> ✗<b lang="${LANG}">${num(Q.losses)}</b></span>`);
  if (bag.key && !MZ.open) q.push('<span class="q">🔑 → 🚪</span>');
  if (Q.rb && !bag.boat) q.push('<span class="q">🛶 → 👴</span>'); if (TP.on) q.push('<span class="q">🗿🔥</span>');
  if (Q.bear === 1) q.push('<span class="q">🐻 ✋</span>'); if (Q.bear === 2) q.push('<span class="q">👖 ?</span>'); if (Q.bear === 3) q.push('<span class="q done">🐻 ✓</span>');
  if (Q.pr === 1) q.push('<span class="q">👸 🌸</span>');
  $('#quests').innerHTML = q.join(''); $('#quests').style.display = q.length ? '' : 'none';
}

// ---------------- poohsticks: drop a stick on the upstream side, see whose comes out first
let race = null;
function stickMesh(c) { const g = new THREE.Group(); LP.box(.7, .07, .07, 0x7a5a3a, 0, 0, 0, g); LP.box(.12, .1, .1, c, .3, .04, 0, g); scene.add(g); return g; }
function canDrop() { return Q.game && Q.guess && !race && (bag.stick || 0) > 0 && onBridge(player.x, player.z) && !player.ride; }
function dropSticks() {
  if (!canDrop()) return;
  bag.stick--; bagUI(); say(word('drop')); learnAct('drop');
  const mk = (c, x, who) => ({ g: stickMesh(c), x, z: -1.6, y: deckY(x) - .2, vy: 0, sp: rnd(.8, 1.25), who, c });
  race = { sticks: [mk(0xd8302a, sx(0) + .6, 'me'), mk(0x2a5ad8, sx(0) - .6, 'child')], t: 0, done: false };
  npcs.chris.npc.wave = .6;
  setTimeout(() => { if (race) { showName(word('red'), race.sticks[0].g, new THREE.Vector3(0, .5, 0), !known.has('red')); say(word('red')); known.add('red'); } }, 700);
  setTimeout(() => { if (race) { showName(word('blue'), race.sticks[1].g, new THREE.Vector3(0, .5, 0), !known.has('blue')); say(word('blue')); known.add('blue'); } }, 1800);
  updateCount();
}
$('#drop').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); dropSticks(); });
function raceTick(dt, T) {
  const b = $('#drop'), show = canDrop(); if (show !== b.classList.contains('show')) { b.classList.toggle('show', show); b.textContent = word('drop'); }
  if (!race) return;
  race.t += dt; if (race.done && !talking && race.t - race.doneT > 1.2) { race = null; return; }
  for (const s of race.sticks) {
    const water = wy(s.z);
    if (s.y > water) { s.vy -= 14 * dt; s.y = Math.max(water, s.y + s.vy * dt); }
    else { s.y = water + Math.sin(T * 3 + s.x) * .03; s.sp += rnd(-.4, .4) * dt; s.sp = clamp(s.sp, .6, 1.4); s.z += FLOW * s.sp * dt; s.x += (sx(s.z) + (s.who === 'me' ? .6 : -.6) - s.x) * dt * .5; }
    s.g.position.set(s.x, s.y, s.z); s.g.rotation.y = Math.sin(T + s.x) * .3;
  }
  const first = race.sticks.find(s => s.z > 2.6);
  if (first && !race.seen) { race.seen = 1; talk('chris', first.who === 'me' ? 'ch_look' : 'ch_lookb'); }
  const win = race.sticks.find(s => s.z > 9);
  if (win && !race.done) {
    race.done = true;
    const g = race.sticks.map(s => s.g); setTimeout(() => g.forEach(x => scene.remove(x)), 6000);
    raceResult(win.who === 'me' ? 'red' : 'blue');
    race.doneT = race.t;
  }
}

try { await document.fonts.load('44px Battambang', 'ក'); } catch (e) { }
// ---------------- more people
npc('farmer', { top: 0x6a8a3a, bottom: 0x4a3a2a, hair: 0x2a2018, skin: 0x9a6a40, face: 1 }, [14, 9], 2.4);
LP.cone(.6, .28, 0xd8c080, 0, .34, 0, npcs.farmer.npc.m.head, 10);
npc('fisher', { top: 0x3a5a7a, bottom: 0x2a2a3a, hair: 0x14100c, skin: 0xb08058, face: 5 }, [2.2, -10.6], 2.3);
{ const rod = LP.box(.04, .04, 3, 0x6a4a2a, 0, -.6, 1.3, npcs.fisher.npc.m.arms[1]); rod.rotation.x = .5; }
npc('traveller', { top: 0x8a5a3a, bottom: 0x4a4a3a, hair: 0x6a6a60, skin: 0xa8734a, face: 6, staff: true }, [4.6, -.6], 0);
const fishT = (() => { const f = LP.fish(0xe8a040); f.g.scale.setScalar(.5); const t = thing('fish', f.g, { at: [7, WATER_Y, -13], top: .4, hit: .5, hitY: 0 }); t.root.visible = false; t.hop = 0; return t; })();
Object.assign(LINES, {
  fm_hello: [L('សួស្ដី !', '', { wave: 1 }), L('គោ របស់ខ្ញុំ ។', '', { pics: '🐄', point: 'cow' }), L('គោ ពីរ ។', '', { pics: '🐄🐄', big: '២', point: 'cow' }), L('រុញ ថ្ម !', '', { pics: '👐🪨', point: 'stone' })],
  fi_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ត្រី !', '', { pics: '🐟', point: 'water' }), L('ត្រី ល្អ ណាស់ !', '', { pics: '🐟👍', happy: 1 }), L('ក្ដាម ! ទាត់ !', '', { pics: '🦀🦵🔄' })],
  tr_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ផ្លូវ ទៅ ភូមិទន្លេ ។', '', { pics: '⛵', point: 'riverV' }), L('ផ្លូវ ឆ្ងាយ ។', '', { pics: '🛤️' }), L('ផ្លូវ ឆ្ងាយ ។ រត់ !', '', { pics: '🏃💨' })],
  ch_look: [L('ក្រហម !', '', { pics: '🟥' })], ch_lookb: [L('ខៀវ !', '', { pics: '🟦' })],
  ch_guess: [L('ក្រហម ឬ ខៀវ ?', '', { pics: '🟥❓🟦', choose: [['red', '🟥'], ['blue', '🟦']] }), L('ទម្លាក់ !', '', { pics: '🪵⬇️', point: 'water' })],
  // the bear stuck in a hole
  br_help: [L('ជួយ ! ជួយ !', '', { pics: '🐻🕳️', sad: 1 }), L('ខ្ញុំ ជាប់ ។', '', { pics: '🐻🕳️', point: 'hole' }), L('ទាញ !', '', { pics: '✋🐻' })],
  br_pull: [L('ទាញ !', '', { pics: '✋🐻' })],
  br_thanks: [L('អរគុណ !', '', { happy: 1, pics: '🐻' }), L('យក ខោ ។', '', { pics: '👖', give: 'pants' }), L('ពាក់ ខោ !', '', { pics: '👖' })],
  br_wear: [L('ពាក់ ខោ !', '', { pics: '👖' })],
  br_good: [L('ល្អ ណាស់ !', '', { happy: 1, pics: '👖👍' })],
  br_after: [L('ទឹកឃ្មុំ !', '', { pics: '🍯', point: 'honey', happy: 1 })],
});
const talkMore = { farmer: 'fm_hello', fisher: 'fi_hello', traveller: 'tr_hello' };

// ---------------- the bear, stuck fast in a hole by the honey tree (like Pooh in Rabbit's door)
const HOLE = [-12.6, 10.8];
{ const h = new THREE.Group(); const d = new THREE.Mesh(new THREE.CircleGeometry(.95, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x140c06 })); d.position.y = .06; h.add(d);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .22, 4, 10).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6a4a2a, flatShading: true })); rim.position.y = .08; h.add(rim);
  thing('hole', h, { at: HOLE, top: .5, still: true }); }
const bearLP = LP.animal('bear');
const bear = thing('bear', bearLP.g, { at: HOLE, top: 1.4, hit: .9, hitY: .4 });
bear.npc = { id: 'bear', custom: true, anim: {}, point: null }; npcs.bear = bear; bear.key = 'bear';
const B = { pull: 0, y0: bear.root.position.y };
function bearStuckPose(t) { bearLP.g.rotation.x = -1.05; bearLP.g.position.set(0, -.62 + B.pull * .35, .2); bearLP.legs.forEach((l, i) => l.rotation.x = i < 2 ? -1.6 + Math.sin(t * 9 + i * 2) * .7 : 0); }

// ---------------- your clothes: the bear gives you trousers; hats and shirts are for buying
const wear = { pants: false, hat: false, shirt: false };
try { Object.assign(wear, JSON.parse(localStorage.getItem('proto-wear')) || {}); } catch (e) { }
const CLOTHES = { pants: 0x2a4a8a, shirt: 0x3a8a5a, hat: 0xd8b060 };
function dressHero() {
  if (wear.pants) for (const k of hero.knees) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.1, .075, .32, 5), lam(CLOTHES.pants)); m.position.y = -.15; k.add(m); }
  if (wear.hat) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.46, .48, .03, 10), lam(CLOTHES.hat))); const c = new THREE.Mesh(new THREE.CylinderGeometry(.2, .27, .2, 8), lam(CLOTHES.hat)); c.position.y = .1; g.add(c); g.position.y = .22; g.rotation.x = -.12; hero.head.add(g); }
}
function setWear(k, on) {
  learnAct(on ? 'wear' : 'takeoff');
  wear[k] = on; try { localStorage.setItem('proto-wear', JSON.stringify(wear)); } catch (e) { }
  buildHero(); const w = `${word(on ? 'wear' : 'takeoff')} ${word(k)}`; showName(w, heroRoot, new THREE.Vector3(0, 2.3, 0), false); say(w);
  if (!known.has('wear')) { known.add('wear'); updateCount(); }
}

// ---------------- hearts, money, and what you carry
const S = { hp: 5, max: 5, inv: 0 }; // max grows with the heart stat
function heartsUI() { $('#hearts').innerHTML = Array.from({ length: S.max }, (_, i) => `<span class="${i < S.hp ? 'on' : ''}">♥</span>`).join(''); $('#money').innerHTML = `🪙 <b lang="${LANG}">${num(bag.money || 0)}</b>`; }
$('#money').addEventListener('pointerdown', e => { e.stopPropagation(); say(word('money')); });
Object.assign(PIC, { money: '🪙', tooth: '🦷', claw: '🦞', feather: '🪶', egg: '🥚', key: '🔑', pants: '👖', hat: '👒', shirt: '👕', heart: '❤️' });
const FOOD = { mango: 2, mushroom: 1, honey: 2, egg: 1 };
function eatIt(k) {
  S.hp = Math.min(S.max, S.hp + FOOD[k]); heartsUI(); const w = `${word('eat')} ${word(k)}`; say(w);
  showName(w + ' ♥', heroRoot, new THREE.Vector3(0, 2.3, 0), false);
  if (!known.has('eat')) { known.add('eat'); updateCount(); }
}
let bagSel = null;
$('#bagbtn').textContent = word('bag');
$('#bagbtn').addEventListener('pointerdown', e => { e.stopPropagation(); say(word('bag')); $('#bag').classList.toggle('open'); bagSel = null; bagUI(); });
function bagUI() {
  const el = $('#bagitems'); const ks = Object.keys(bag).filter(k => bag[k] > 0 && k !== 'money');
  el.innerHTML = ks.length ? ks.map(k => `<button class="item${k === bagSel ? ' sel' : ''}" data-k="${k}"><span class="pic">${PIC[k] || '•'}</span><b lang="${LANG}">${word(k)}</b><i lang="${LANG}">${wear[k] ? '✓' : num(bag[k])}</i></button>`).join('') : '<span class="empty">…</span>';
  el.querySelectorAll('.item').forEach(b => b.onpointerdown = e => { e.stopPropagation(); const k = b.dataset.k; say(word(k) + (bag[k] > 1 && bag[k] <= 5 ? ' ' + countWord(bag[k]) : '')); bagSel = k; bagUI(); });
  const act = $('#bagact'), acts = [];
  if (bagSel && bag[bagSel] > 0) { if (FOOD[bagSel]) acts.push(['eat', '🍽️']); if (CLOTHES[bagSel]) acts.push(wear[bagSel] ? ['takeoff', '↩'] : ['wear', '👕']); }
  act.innerHTML = acts.map(([k, ic]) => `<button class="bact" data-a="${k}"><i>${ic}</i><b lang="${LANG}">${word(k)}</b></button>`).join('');
  act.querySelectorAll('.bact').forEach(b => b.onpointerdown = e => { e.stopPropagation(); const a = b.dataset.a, k = bagSel;
    if (a === 'eat') { learnAct('eat'); bag[k]--; eatIt(k); if (!bag[k]) bagSel = null; }
    if (a === 'wear' || a === 'takeoff') setWear(k, a === 'wear');
    bagUI(); });
  $('#bagbtn').dataset.n = ks.reduce((a, k) => a + bag[k], 0) || ''; heartsUI();
}

// ---------------- a pointing hand for showing you how (the bear shows you how to put on the trousers)
function tutTick() {
  const el = $('#tut'); let tgt = null;
  if (Q.bear === 2 && !talking) {
    if (wear.pants) { Q.bear = 3; questUI(); $('#bag').classList.remove('open'); talk('bear', 'br_good'); }
    else if (!$('#bag').classList.contains('open')) tgt = $('#bagbtn');
    else if (bagSel !== 'pants') tgt = $('#bagitems .item[data-k=pants]');
    else tgt = $('#bagact .bact[data-a=wear]');
  }
  el.style.display = tgt ? 'block' : 'none';
  if (tgt) { const r = tgt.getBoundingClientRect(); el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = (r.bottom + 2) + 'px'; }
}

// ---------------- pulling the bear out: tap ទាញ fast
$('#pull').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); pullBear(); });
addEventListener('keydown', e => { if (e.code === 'KeyF' && Q.bear === 1 && dist2(bear) < 3.6) pullBear(); });
function pullBear() {
  if (Q.bear !== 1 || dist2(bear) > 3.6 || talking) return;
  B.pull = Math.min(1, B.pull + .12 + ST.str * .03); bear.jig = .6; B.pose = .3; player.face = Math.atan2(bear.root.position.x - player.x, bear.root.position.z - player.z);
  if (B.pull < 1) { if (Math.random() < .3) say(word('pull')); return; }
  Q.bear = 1.5; say(word('pull')); learnAct('pull'); freeBear(); gainXP(4, bear.root.position.clone().setY(bear.root.position.y + 2));
}
async function freeBear() {
  const p = bear.root.position, x0 = p.x, z0 = p.z, a = Math.atan2(player.x - x0, player.z - z0);
  for (let i = 0; i < 20; i++) sparkle(p);
  knock.x = Math.sin(a) * 7; knock.z = Math.cos(a) * 7;
  await tween(800, k => { bearLP.g.rotation.x = lerp(-1.05, 0, k); bearLP.g.position.set(0, lerp(-.27, 0, k) + Math.sin(Math.PI * k) * 1.2, 0); p.x = x0 + Math.sin(a) * 1.6 * k; p.z = z0 + Math.cos(a) * 1.6 * k; p.y = H(p.x, p.z); bear.root.rotation.y = a; });
  bearLP.legs.forEach(l => l.rotation.x = 0); bear.r = .7; circles.push(bear);
  talk('bear', 'br_thanks', () => { Q.bear = 2; questUI(); });
}
function bearTick(dt, t) {
  const N = bear.npc;
  if (Q.bear < 1.5) { bearStuckPose(t); B.pull = Math.max(0, B.pull - dt * .22); const show = Q.bear === 1 && dist2(bear) < 3.6 && !talking && !making;
    const b = $('#pull'); if (show !== b.classList.contains('show')) { b.classList.toggle('show', show); b.textContent = word('pull'); } }
  else { $('#pull').classList.remove('show');
    if (Q.bear >= 2) { const near = dist2(bear) < 7, p = bear.root.position; const tgt = N.point ? N.point.root.position : near ? new THREE.Vector3(player.x, 0, player.z) : null;
      if (tgt) { let d = Math.atan2(tgt.x - p.x, tgt.z - p.z) - bear.root.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; bear.root.rotation.y += d * Math.min(1, dt * 4); }
      bearLP.g.position.y = N.happy > 0 ? Math.abs(Math.sin(t * 9)) * .35 : 0; if (N.happy > 0) N.happy -= dt; LP.animLimbs(bearLP, 0, dt, N.anim); } }
  if (B.pose > 0) B.pose -= dt;
}

// ---------------- Chris's poohsticks: guess which colour wins; guess right and he gives you a key
function raceResult(winner) {
  const right = Q.guess === winner, L2 = [L(`${word(winner)} ${word('win')} !`, '', { pics: (winner === 'red' ? '🟥' : '🟦') + '🏆' })];
  if (right) { Q.wins++; L2.push(L('ត្រូវ !', '', { happy: 1, pics: '👍' })); L2.push(bag.key || MZ.open ? L('យក លុយ ។', '', { pics: '🪙🪙', give: 'money', n: 2 }) : L('យក កូនសោ ។', '', { pics: '🔑', give: 'key' })); }
  else { Q.losses++; L2.push(L('ខុស !', '', { sad: 1, pics: '👎' })); L2.push(L('ម្ដងទៀត !', '', { pics: '🔁' })); }
  Q.guess = null; questUI(); talk('chris', L2);
}

// ---------------- the shop in River Village: buy clothes with money; sell what enemies dropped
const PRICE = { hat: 4, shirt: 6 }, SELL = { tooth: 2, claw: 2, feather: 1, egg: 1 };
function openShop() { $('#shop').classList.add('open'); shopUI(); }
function shopUI() {
  const el = $('#shop');
  el.querySelector('.buyh').innerHTML = `<b lang="${LANG}">${word('buy')}</b>`; el.querySelector('.sellh').innerHTML = `<b lang="${LANG}">${word('sell')}</b> <span>🪙 ${num(bag.money || 0)}</span>`;
  el.querySelector('.buy').innerHTML = Object.entries(PRICE).map(([k, p]) => `<button class="item${bag[k] ? ' sel' : ''}" data-k="${k}"><span class="pic">${PIC[k]}</span><b lang="${LANG}">${word(k)}</b><i lang="${LANG}">${bag[k] ? '✓' : '🪙' + num(p)}</i></button>`).join('');
  const sk = Object.keys(SELL).filter(k => bag[k] > 0);
  el.querySelector('.sell').innerHTML = sk.length ? sk.map(k => `<button class="item" data-s="${k}"><span class="pic">${PIC[k]}</span><b lang="${LANG}">${word(k)}</b><i lang="${LANG}">${num(bag[k])} → 🪙${num(SELL[k])}</i></button>`).join('') : '<span class="empty">…</span>';
  el.querySelectorAll('[data-k]').forEach(b => b.onpointerdown = e => { e.stopPropagation(); const k = b.dataset.k; if (bag[k]) return say(word(k)); learnAct('buy');
    if ((bag.money || 0) < PRICE[k]) { say(`${word('money')}`); b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 500); return; }
    bag.money -= PRICE[k]; bag[k] = 1; say(`${word('buy')} ${word(k)}`); known.add('buy'); known.add(k); bagUI(); shopUI(); npcs.seller.npc.happy = 1.2; });
  el.querySelectorAll('[data-s]').forEach(b => b.onpointerdown = e => { e.stopPropagation(); const k = b.dataset.s; learnAct('sell'); bag[k]--; bag.money = (bag.money || 0) + SELL[k]; say(`${word('sell')} ${word(k)}`); known.add('sell'); bagUI(); shopUI(); });
}
$('#shop').addEventListener('pointerdown', e => e.stopPropagation());
$('#shop .x').addEventListener('pointerdown', e => { e.stopPropagation(); $('#shop').classList.remove('open'); });

// ---------------- enemies, fought in real time: watch for the "!", dodge, strike back
const foes = [];
const FK = {
  snake: { hp: 3, sp: 2.4, reach: 2.6, wind: .6, strike: .22, ssp: 11, rest: .8, hitR: 1, low: true, drops: ['tooth'] },
  crab: { hp: 4, sp: 2.2, reach: 1.9, wind: .5, strike: .18, ssp: 6, rest: 1.4, hitR: 1.1, shell: true, drops: ['claw'] },
  crow: { hp: 2, sp: 4, reach: 99, wind: .7, strike: .5, rest: 1.6, hitR: 1.1, fly: true, drops: ['feather'] },
  goose: { hp: 4, sp: 1.8, reach: 6.5, wind: .8, strike: 1, ssp: 8, rest: 1.7, hitR: 1.1, drops: ['egg', 'feather'] },
  wolf: { hp: 5, sp: 3.2, reach: 7, wind: .7, strike: .8, ssp: 11, rest: 1.4, hitR: 1.2, drops: ['tooth'] },
  spider: { hp: 2, sp: 3, reach: 2.4, wind: .45, strike: .2, ssp: 10, rest: .7, hitR: 1, low: true, drops: ['money'] },
};
const crabModel = () => { const g = new THREE.Group(); const b = LP.ball(.38, 0xd8502a, 0, .32, 0, g, 7, 4); b.scale.set(1.3, .55, 1);
  for (const s of [-1, 1]) { LP.ball(.13, 0xe0602a, s * .55, .36, .32, g, 5, 4); LP.ball(.1, 0xe0602a, s * .7, .4, .46, g, 5, 4).scale.set(1, .6, 1.4); LP.box(.03, .2, .03, 0xd8502a, s * .12, .55, .2, g); LP.ball(.045, 0x111111, s * .12, .66, .2, g, 4, 3); for (let i = 0; i < 3; i++) { const l = LP.box(.35, .04, .04, 0xc0401a, s * .5, .2, -.2 + i * .18, g); l.rotation.z = s * -.5; } } return { g }; };
const gooseModel = () => { const b = LP.bird(0xf2f2f2); b.g.scale.setScalar(1.7); LP.box(.08, .32, .08, 0xf2f2f2, 0, .26, .3, b.g); LP.ball(.1, 0xf2f2f2, 0, .44, .34, b.g, 5, 4); LP.cone(.04, .14, 0xe88a20, 0, .44, .48, b.g, 3).rotation.x = Math.PI / 2; b.g.position.y = .5; const g = new THREE.Group(); g.add(b.g); return { g, wings: b.wings }; };
const wolfModel = () => { const a = LP.animal('dog'); a.g.scale.setScalar(1.25); a.g.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); const c = o.material.color, l = c.r * .3 + c.g * .59 + c.b * .11; c.setRGB(l * .7 + .15, l * .7 + .15, l * .7 + .18); } }); return a; };
const spiderModel = () => { const g = new THREE.Group(); LP.ball(.3, 0x2a2228, 0, .35, -.15, g, 6, 4); LP.ball(.18, 0x3a2a30, 0, .3, .25, g, 5, 4); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const l = LP.box(.6, .04, .04, 0x1a1418, s * .4, .3, -.25 + i * .17, g); l.rotation.z = s * -.6; } return { g }; };
const crowModel = () => { const b = LP.bird(0x1c1c24); b.g.scale.setScalar(1.3); return b; };
function foe(kind, home) {
  const m = kind === 'snake' ? LP.snake() : kind === 'crab' ? crabModel() : kind === 'crow' ? crowModel() : kind === 'wolf' ? wolfModel() : kind === 'spider' ? spiderModel() : gooseModel();
  const t = thing(kind, m.g, { at: home, top: kind === 'crow' ? .6 : .9, hit: .8, hitY: .3 });
  t.foe = { kind, K: FK[kind], home: [...home], hp: FK[kind].hp, gone: 0, a: rnd(0, 6), t: 0, lp: m, state: 'idle', st: 0, orbit: rnd(0, 6) }; foes.push(t); return t;
}
for (const [k, x, z] of [['snake', -30, -27], ['snake', -20, -32], ['crab', sx(-22) - 3.5, -22], ['crab', sx(16) + 3.5, 16], ['crow', -5, -19], ['goose', 12, -8], ['goose', 30, 200], ['crab', 10, 330], ['crab', 20, 410], ['crow', -250, 340], ['crow', -410, 300], ['snake', -440, 360], ['wolf', -400, -120], ['wolf', -450, -180], ['spider', -380, -200], ['spider', -430, -100], ['crow', -431, 60]]) foe(k, [x, z]);
const knock = { x: 0, z: 0 };
const swing = { t: 0, cd: 0 };
const stick = (() => { const s = LP.box(.07, .07, .95, 0x7a5a3a, 0, -.62, .42, null); s.visible = false; return s; })();
const swordM = (() => { const s = new THREE.Group(); LP.box(.06, .03, 1.1, 0xd8dce4, 0, 0, .6, s); LP.box(.3, .06, .06, 0x8a6a2a, 0, 0, .05, s); s.position.set(0, -.62, 0); s.visible = false; return s; })();
function attachStick() { for (const o of [stick, swordM]) { if (o.parent) o.parent.remove(o); hero.arms[1].add(o); } }
const marks = [];
function pop(text, at, cls = '') { const el = document.createElement('div'); el.className = 'pop ' + cls; el.lang = LANG; el.textContent = text; document.body.appendChild(el); const p = at.clone().project(camera); el.style.left = ((p.x * .5 + .5) * innerWidth) + 'px'; el.style.top = ((-p.y * .5 + .5) * innerHeight) + 'px'; setTimeout(() => el.remove(), 1300); }
const sparks = [];
function sparkle(p, c = 0xfff0a0) { const m = LP.ball(.07, LP.MB(c), p.x + rnd(-.6, .6), p.y + rnd(.2, 1.4), p.z + rnd(-.6, .6), scene, 4, 3); sparks.push({ m, v: rnd(1, 3), life: .8 }); }
const alive = f => f.foe.gone <= 0 && f.foe.state !== 'dead';
const hasStick = () => (bag.stick || 0) > 0;
const MOVES = {
  punch: { t: .22, cd: .3, delay: .08, reach: 1.5, dmg: 1, kb: 7 },
  hit: { t: .28, cd: .4, delay: .11, reach: 2.2, dmg: 2, kb: 7 },
  kick: { t: .4, cd: .6, delay: .2, reach: 1.8, dmg: 1, kb: 14, flip: true },
  push: { t: .3, cd: .45, delay: .12, reach: 2, dmg: 0, kb: 11, push: true },
};
function attack(kind = 'punch') {
  if (making || race || fading || talking || player.ride || swing.cd > 0) return;
  if (kind === 'hit' && !hasStick() && !bag.sword) kind = 'punch';
  if (player.crawl) setCrawl(false);
  const M = MOVES[kind]; learnAct(kind); swing.t = M.t; swing.T = M.t; swing.cd = M.cd; swing.kind = kind;
  let best = null, bd = 3.6; for (const f of foes) { if (!alive(f)) continue; const d = dist2(f); if (d < bd) { bd = d; best = f; } }
  if (best) player.face = Math.atan2(best.root.position.x - player.x, best.root.position.z - player.z);
  setTimeout(() => strike(kind), M.delay * 1000);
}
function strike(kind) {
  if (kind === 'hit' && bag.sword && THORN.root.visible && dist2(THORN) < 5) cutThorns();
  const M = MOVES[kind], reach = M.reach + (kind === 'hit' && bag.sword ? .3 : 0), dmg = M.dmg ? M.dmg + (kind === 'hit' && bag.sword ? 1 : 0) + Math.floor((ST.str + 1) / 2) : 0, fx = Math.sin(player.face), fz = Math.cos(player.face);
  let any = false;
  for (const f of foes) {
    if (!alive(f)) continue; const p = f.root.position, dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz);
    if (d > reach + .5 || Math.abs(p.y - (player.y + .6)) > 1.7) continue;
    if (d > .7 && (dx * fx + dz * fz) / d < .3) continue;
    const F = f.foe; any = true;
    if (M.push) { F.state = 'hurt'; F.st = .5; F.kx = dx / d * M.kb; F.kz = dz / d * M.kb; f.jig = 1; clearMark(F); continue; }
    if (F.K.shell && M.flip && !F.flipped) { F.flipped = 3; F.state = 'rest'; F.st = 3; clearMark(F); f.jig = 1; pop('🔄', p.clone().setY(p.y + 1), 'no'); hurtFoe(f, dmg, dx / d, dz / d, true); continue; }
    if (F.K.shell && !F.flipped && !['rest', 'hurt'].includes(F.state)) { const r = f.root.rotation.y; if ((-dx * Math.sin(r) - dz * Math.cos(r)) / d > .35) { // its shell, from the front
      for (let k = 0; k < 6; k++) sparkle(p, 0xffffff); pop('✗', p.clone().setY(p.y + 1), 'no'); knock.x = -dx / d * 6; knock.z = -dz / d * 6; f.jig = .5; continue; } }
    hurtFoe(f, dmg, dx / d * M.kb / 7, dz / d * M.kb / 7);
  }
  if (M.push && !any) { // push a stone, an animal, a dropped thing
    let best = null, bd = 2.4; for (const t of things) { if (!t.root.visible || t.root.parent !== scene || t.npc || t.still || t.foe || t === horse) continue; if (!(t.walk || t.drop || t.key === 'stone')) continue; const dx = t.root.position.x - player.x, dz = t.root.position.z - player.z, d = Math.hypot(dx, dz); if (d < bd && (dx * fx + dz * fz) / (d || 1) > .3) { bd = d; best = t; } }
    if (best) { const q = best.root.position, x0 = q.x, z0 = q.z, n = best.key === 'stone' ? 1.6 : 1.2; best.jig = 1; say(`${word('push')} ${word(best.key)}`);
      tween(400, k => { q.x = x0 + fx * n * k; q.z = z0 + fz * n * k; q.y = H(q.x, q.z) + (best.mr ? .3 : 0); }); if (best.onPush) setTimeout(() => best.onPush(best), 420); }
  }
}
// roll: a quick tumble; nothing can hurt you while you roll
function roll() {
  if (making || race || fading || talking || player.ride || !player.ground || player.roll > 0) return;
  if (player.crawl) setCrawl(false); learnAct('roll');
  const l = Math.hypot(input.jx, input.jy) > .2 ? Math.atan2(input.jx * Math.cos(player.yaw) + input.jy * Math.sin(player.yaw), -input.jx * Math.sin(player.yaw) + input.jy * Math.cos(player.yaw)) : player.face;
  player.face = l; player.roll = .38;
}
function setRun(on) { if (on && player.crawl) setCrawl(false); player.run = on; learnAct('run'); say(word('run')); slotsUI(); }
function hurtFoe(f, n, nx, nz, keep) {
  const F = f.foe; F.hp -= n; f.jig = 1; F.flash = .12; for (const [m] of f.mats) m.color.setRGB(1, 1, 1);
  pop(num(n), f.root.position.clone().setY(f.root.position.y + 1.2), 'dmg');
  if (!known.has(F.kind)) { known.add(F.kind); for (const o of byWord[F.kind]) o.fade = .001; updateCount(); }
  if (F.hp <= 0) { F.state = 'dead'; F.st = .45; clearMark(F); return; }
  if (keep) return; F.state = 'hurt'; F.st = .3; F.kx = nx * 7; F.kz = nz * 7; clearMark(F);
}
function hurtMe(n, fromX, fromZ) {
  if (S.inv > 0 || fading || player.roll > 0) return;
  S.hp = Math.max(0, S.hp - n); S.inv = 1.3; heartsUI();
  const dx = player.x - fromX, dz = player.z - fromZ, d = Math.hypot(dx, dz) || 1; knock.x = dx / d * 9; knock.z = dz / d * 9; player.vy = Math.max(player.vy, 4); player.ground = false;
  pop('♥-' + num(n), heroRoot.position.clone().setY(player.y + 2.2), 'me'); say(word('ouch'));
  $('#hurt').classList.add('on'); setTimeout(() => $('#hurt').classList.remove('on'), 250);
  if (S.hp <= 0) faint();
}
async function faint() {
  pop(word('lose'), heroRoot.position.clone().setY(player.y + 2.4), 'big'); say(word('lose')); if (player.ride) mount();
  await wait(900); await travel(-5, -7.5, Math.PI, 0); S.hp = S.max; S.inv = 0; heartsUI();
}
function resetFoe(f) { const F = f.foe; clearMark(F); if (F.state === 'dead' || F.gone > 0) return; F.state = 'idle'; F.hp = F.K.hp; f.root.position.set(F.home[0], H(...F.home), F.home[1]); }
function clearMark(F) { if (F.mark) { F.mark.remove(); F.mark = null; } }
function foeTick(dt, t) {
  const frozen = talking || making || fading;
  for (const f of foes) {
    const F = f.foe, K = F.K, p = f.root.position;
    if (F.gone > 0) { F.gone -= dt; if (F.gone <= 0) { f.root.visible = true; F.state = 'idle'; F.hp = K.hp; p.set(F.home[0], H(...F.home), F.home[1]); f.root.scale.setScalar(1); } continue; }
    if (F.flash > 0) { F.flash -= dt; if (F.flash <= 0) paint(f, known.has(F.kind) ? 1 : 0); }
    if (F.lp.segs) F.lp.segs.forEach((s, i) => s.position.x = Math.sin(t * (F.state === 'chase' ? 12 : 7) - i * .9) * .1);
    if (F.lp.legs && F.state !== 'dead') LP.animLimbs(F.lp, F.state === 'chase' || F.state === 'strike' ? 1.5 : F.state === 'idle' ? .5 : 0, dt, F.anim ||= {});
    if (F.lp.wings) F.lp.wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(t * (F.kind === 'crow' ? 14 : F.state === 'wind' ? 18 : 3)) * .6);
    if (frozen) continue;
    const dx = player.x - p.x, dz = player.z - p.z, dPl = Math.hypot(dx, dz), ground = H(p.x, p.z), dHome = Math.hypot(p.x - F.home[0], p.z - F.home[1]);
    const face = a => { let d = a - f.root.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; f.root.rotation.y += d * Math.min(1, dt * 8); };
    if (F.calm > 0) F.calm -= dt; if (dPl > 120) continue;
    const toPl = Math.atan2(dx, dz), canSee = !(F.calm > 0) && dPl < sight() && !player.ride && S.hp > 0 && Math.abs(player.y - ground) < 4;
    let hover = 0; F.st -= dt;
    if (F.state === 'idle') {
      F.t -= dt; if (F.t <= 0) { F.t = rnd(1.2, 3); F.a += rnd(-1.6, 1.6); }
      if (dHome > 4.5) F.a = Math.atan2(F.home[0] - p.x, F.home[1] - p.z);
      p.x += Math.sin(F.a) * K.sp * .4 * dt; p.z += Math.cos(F.a) * K.sp * .4 * dt; face(F.a); hover = K.fly ? 2.4 : 0;
      F.sus = canSee ? (F.sus || 0) + dt : 0; // crawling, they take a moment to notice you
      if (canSee && (!player.crawl || F.sus > .8)) { F.state = 'chase'; F.atk = rnd(1.5, 2.5); pop('!', p.clone().setY(ground + (K.fly ? 3.5 : 1.3)), 'warn'); }
    } else if (F.state === 'chase') {
      if (dPl > 13 || dHome > 15 || !canSee && dPl > 9 || player.crawl && dPl > sight() + 2.5) { F.state = 'idle'; }
      else if (K.fly) { F.orbit += dt * 1.1; const tx = player.x + Math.cos(F.orbit) * 3, tz = player.z + Math.sin(F.orbit) * 3; p.x += (tx - p.x) * Math.min(1, dt * 2); p.z += (tz - p.z) * Math.min(1, dt * 2); hover = 3.2; face(toPl); F.atk -= dt; if (F.atk <= 0) { F.state = 'wind'; F.st = K.wind; } }
      else { face(toPl); if (dPl > K.reach * .8) { p.x += dx / dPl * K.sp * dt; p.z += dz / dPl * K.sp * dt; } if (dPl < K.reach) { F.state = 'wind'; F.st = K.wind; } }
      if (F.state === 'wind') { F.mark = document.createElement('div'); F.mark.className = 'bang'; F.mark.textContent = '!'; document.body.appendChild(F.mark); }
    } else if (F.state === 'wind') {
      if (F.st > .15) face(toPl); hover = K.fly ? 3.2 + Math.sin(t * 20) * .1 : 0; f.root.rotation.z = Math.sin(t * 40) * .06;
      if (F.kind === 'snake') f.root.scale.y = 1.25;
      if (F.st <= 0) { clearMark(F); f.root.rotation.z = 0; f.root.scale.y = 1; F.state = 'strike'; F.st = K.strike; F.from = [p.x, p.y, p.z]; F.to = [player.x, player.z]; F.dir = f.root.rotation.y; F.hitDone = false; }
    } else if (F.state === 'strike') {
      if (K.fly) { const k = 1 - Math.max(0, F.st) / K.strike; p.x = lerp(F.from[0], F.to[0], k); p.z = lerp(F.from[2], F.to[1], k); hover = lerp(3.2, .4, Math.sin(k * Math.PI / 2)); }
      else { const nx = p.x + Math.sin(F.dir) * K.ssp * dt, nz = p.z + Math.cos(F.dir) * K.ssp * dt; if (slopeAt(nx, nz) < 1.2) { p.x = nx; p.z = nz; } else F.st = 0; }
      const pd = Math.hypot(player.x - p.x, player.z - p.z), feetUp = player.y - floorAt(player.x, player.z, player.y);
      if (!F.hitDone && pd < K.hitR && !(K.low && feetUp > .45)) { F.hitDone = true; hurtMe(1, p.x, p.z); }
      if (F.st <= 0) { F.state = 'rest'; F.st = K.rest; }
    } else if (F.state === 'rest') {
      if (F.flipped > 0) { F.flipped -= dt; f.root.rotation.z = Math.PI + Math.sin(t * 14) * .2; if (F.flipped <= 0 || F.st <= 0) { F.flipped = 0; f.root.rotation.z = 0; } }
      hover = K.fly ? .4 : 0; if (!F.flipped && (F.kind === 'goose' || F.kind === 'crab')) f.root.rotation.z = Math.sin(t * 6) * .15; if (F.kind === 'crow') f.root.rotation.x = Math.sin(t * 9) * .3;
      if (F.st <= 0) { f.root.rotation.z = f.root.rotation.x = 0; F.flipped = 0; F.state = 'chase'; F.atk = rnd(1.8, 3); }
    } else if (F.state === 'hurt') {
      p.x += F.kx * dt; p.z += F.kz * dt; F.kx *= .85; F.kz *= .85; hover = K.fly ? Math.max(.4, p.y - ground) : 0;
      if (F.st <= 0) { F.state = 'chase'; F.atk = rnd(1, 2); }
    } else if (F.state === 'dead') {
      f.root.scale.setScalar(Math.max(.01, F.st / .45)); f.root.rotation.y += dt * 12;
      if (F.st <= 0) { f.root.visible = false; F.gone = 60; for (let k = 0; k < 16; k++) sparkle(p); spawnDrops(F, p); gainXP(FOE_XP[F.kind], p.clone().setY(p.y + 1.6)); }
    }
    if (F.state !== 'dead') p.y = ground + (K.fly ? (F.state === 'idle' ? hover + Math.sin(t * 2) * .4 : hover) : 0);
    if (F.mark) { const s = p.clone().setY(p.y + (K.fly ? 1 : 1.3)).project(camera); F.mark.style.left = ((s.x * .5 + .5) * innerWidth) + 'px'; F.mark.style.top = ((-s.y * .5 + .5) * innerHeight) + 'px'; }
  }
}
// what they leave behind: money and parts of themselves, each with its name
const drops = [];
function dropMesh(k, src) {
  const g = new THREE.Group();
  if (k === 'money') { const c = LP.cyl(.17, .17, .05, 0xf0c030, 0, .2, 0, g, 8); c.rotation.x = Math.PI / 2; LP.cyl(.1, .1, .06, 0xd8a020, 0, .2, 0, g, 6).rotation.x = Math.PI / 2; }
  if (k === 'tooth') { const c = LP.cone(.07, .26, 0xf4f0e0, 0, .2, 0, g, 5); c.rotation.x = Math.PI; }
  if (k === 'claw') for (const s of [-1, 1]) { const c = LP.cone(.07, .3, 0xe0502a, s * .05, .2, 0, g, 4); c.rotation.z = s * .4; }
  if (k === 'feather') { const f = LP.ball(.3, src === 'goose' ? 0xf4f4f0 : 0x22222c, 0, .2, 0, g, 5, 4); f.scale.set(.12, .08, 1); LP.box(.02, .02, .7, 0xd8d0c0, 0, .2, 0, g); }
  if (k === 'egg') LP.ball(.14, 0xf4ecd8, 0, .2, 0, g, 6, 5).scale.y = 1.3;
  if (k === 'heart') { for (const s of [-1, 1]) LP.ball(.1, 0xe0303a, s * .08, .28, 0, g, 5, 4); LP.cone(.17, .2, 0xe0303a, 0, .14, 0, g, 4).rotation.x = Math.PI; }
  return g;
}
function spawnDrop(k, p, src) {
  const t = thing(k, dropMesh(k, src), { at: [p.x, p.y + .5, p.z], top: .55, hit: .4, hitY: .2 });
  const a = rnd(0, 6.28), s = rnd(1, 2.4); t.drop = { k, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: rnd(4, 6), age: 0 }; drops.push(t);
}
function spawnDrops(F, p) { for (let k = 0, n = 1 + Math.floor(rnd(0, 3)); k < n; k++) spawnDrop('money', p); if (Math.random() < .75) spawnDrop(F.K.drops[Math.floor(rnd(0, F.K.drops.length))], p, F.kind); if (S.hp < S.max && Math.random() < .4) spawnDrop('heart', p); }
function removeThing(t) { scene.remove(t.root); things.splice(things.indexOf(t), 1); const l = byWord[t.key]; l.splice(l.indexOf(t), 1); const c = circles.indexOf(t); if (c >= 0) circles.splice(c, 1); }
function dropsTick(dt) {
  for (let i = drops.length - 1; i >= 0; i--) {
    const t = drops[i], D = t.drop, p = t.root.position; D.age += dt;
    if (D.vy || p.y > H(p.x, p.z) + .01) { D.vy -= 18 * dt; p.x += D.vx * dt; p.z += D.vz * dt; p.y += D.vy * dt; const g = floorAt(p.x, p.z, p.y); if (p.y < g) { p.y = g; D.vy = Math.abs(D.vy) > 2 ? -D.vy * .4 : 0; D.vx *= .5; D.vz *= .5; } }
    t.obj.rotation.y += dt * 3;
    if (D.age > 45) { removeThing(t); drops.splice(i, 1); continue; }
    if (D.age > .5 && Math.hypot(p.x - player.x, p.z - player.z) < 1.15 && Math.abs(p.y - player.y - .5) < 1.8) {
      removeThing(t); drops.splice(i, 1); const k = D.k, first = !known.has(k); known.add(k); updateCount();
      if (k === 'heart') { S.hp = Math.min(S.max, S.hp + 1); heartsUI(); showName(word('heart') + ' ♥', heroRoot, new THREE.Vector3(0, 2.3, 0), first); say(word('heart')); continue; }
      bag[k] = (bag[k] || 0) + 1; bagUI();
      showName(`${word(k)} ${num(bag[k])}`, heroRoot, new THREE.Vector3(0, 2.3, 0), first); say(word(k));
    }
  }
}
function heroCombat(dt) {
  if (swing.cd > 0) swing.cd -= dt;
  if (swing.t > 0) { swing.t -= dt; const k = Math.min(1, (1 - swing.t / swing.T) * 1.5);
    if (swing.kind === 'hit') hero.arms[1].rotation.x = -2.7 + 3.8 * k;
    if (swing.kind === 'punch') hero.arms[1].rotation.x = -1.6 * Math.sin(Math.PI * k);
    if (swing.kind === 'kick') { hero.legs[1].rotation.x = -1.7 * Math.sin(Math.PI * k); hero.knees[1].rotation.x = .2; }
    if (swing.kind === 'push') hero.arms.forEach(a => a.rotation.x = -1.5 * Math.sin(Math.PI * k)); }
  else if (B.pose > 0) hero.arms.forEach(a => a.rotation.x = -1.4 + Math.sin(B.pose * 30) * .15);
  swordM.visible = !!bag.sword && !player.ride && !making; stick.visible = !bag.sword && hasStick() && !player.ride && !making; if (hasStick() !== slotsUI.stick) { slotsUI.stick = hasStick(); slotsUI(); }
  if (S.inv > 0) { S.inv -= dt; hero.g.visible = S.inv <= 0 || Math.floor(S.inv * 14) % 2 === 0; } else hero.g.visible = true;
  if (player.roll > 0) { const k = 1 - player.roll / .38; hero.g.rotation.x = k * Math.PI * 2; hero.g.position.y = .45 * Math.sin(Math.PI * k); hero.legs.forEach(l => l.rotation.x = -1.6); hero.knees.forEach(n => n.rotation.x = 2); hero.arms.forEach(a => a.rotation.x = -1); }
}

// ---------------- the camera sees through whatever is between it and you
const occRay = new THREE.Raycaster(), occFaded = new Set(), OCC_SKIP = new Set(['grass', 'path', 'water', 'sun', 'cloud', 'mountain', 'hole']);
const occFrom = new THREE.Vector3(), occDir = new THREE.Vector3(), occBox = new THREE.Box3(), occS = new THREE.Sphere();
function occlude(dt) {
  occFrom.set(player.x, player.y + 1.3, player.z); occDir.subVectors(camera.position, occFrom); const L2 = occDir.length(); occDir.normalize();
  occRay.set(occFrom, occDir); occRay.far = L2;
  const cand = [];
  for (const t of things) { if (!t.root.visible || t.root.parent !== scene || OCC_SKIP.has(t.key) || t.drop || t.foe || t === player.ride) continue;
    if (t.bs == null) { occBox.setFromObject(t.root); occBox.getBoundingSphere(occS); t.bs = [occS.center.clone().sub(t.root.position), occS.radius]; }
    const c = t.root.position, dx = c.x + t.bs[0].x - occFrom.x, dz = c.z + t.bs[0].z - occFrom.z; if (Math.hypot(dx, dz) < t.bs[1] + L2 + 1) cand.push(t.root); }
  const hit = new Set();
  for (const h of occRay.intersectObjects(cand, true)) { if (h.object.userData.proxy) continue; let o = h.object; while (o && !o.userData.thing) o = o.parent; if (o) hit.add(o.userData.thing); }
  for (const t of hit) occFaded.add(t);
  for (const t of occFaded) {
    const want = hit.has(t) ? .12 : 1; t.op = t.op ?? 1; t.op += (want - t.op) * Math.min(1, dt * 10); if (Math.abs(t.op - want) < .02) t.op = want;
    for (const [m] of t.mats) { m.transparent = t.op < 1; m.opacity = t.op; m.depthWrite = t.op >= 1; }
    if (t.op >= 1) occFaded.delete(t);
  }
}

// ---------------- growing stronger: XP for naming things, beating enemies and helping people; each level, a point to spend
const ST = { str: 0, spd: 0, int: 0, sneak: 0, hp: 0 }, XP = { lvl: 1, xp: 0, pts: 0 };
const STATS = [['str', 'strength', '💪'], ['spd', 'speed', '👟'], ['int', 'intellect', '🧠'], ['sneak', 'crawl', '🐛'], ['hp', 'heart', '❤️']];
const needXP = () => 6 + XP.lvl * 6;
const FOE_XP = { snake: 3, crab: 4, crow: 3, goose: 5, wolf: 6, spider: 3 };
function gainXP(n, at) {
  n = Math.max(1, Math.round(n * (1 + ST.int * .25)));
  XP.xp += n; pop('+' + num(n) + ' ✨', at || heroRoot.position.clone().setY(player.y + 2.7), 'xp');
  while (XP.xp >= needXP()) { XP.xp -= needXP(); XP.lvl++; XP.pts++; levelUp(); }
  xpUI();
}
function levelUp() {
  setTimeout(() => { pop(`${word('level')} ${num(XP.lvl)} !`, heroRoot.position.clone().setY(player.y + 3.2), 'big'); say(word('level')); }, 400);
  for (let k = 0; k < 24; k++) sparkle(heroRoot.position, 0xa8f0ff);
  S.hp = S.max; heartsUI(); $('#statsbtn').classList.add('pulse');
}
function xpUI() {
  $('#xp').style.width = (XP.xp / needXP() * 100) + '%';
  $('#statsbtn').innerHTML = `<b lang="${LANG}">${word('level')} ${num(XP.lvl)}</b>${XP.pts ? `<i lang="${LANG}">+${num(XP.pts)}</i>` : ''}`;
  $('#statsbtn').classList.toggle('pulse', XP.pts > 0);
  if ($('#stats').classList.contains('open')) statsUI();
}
$('#statsbtn').addEventListener('pointerdown', e => { e.stopPropagation(); say(word('level')); $('#stats').classList.toggle('open'); statsUI(); });
$('#stats').addEventListener('pointerdown', e => e.stopPropagation());
function statsUI() {
  const el = $('#stats');
  el.innerHTML = `<div class="sh"><b lang="${LANG}">${word('level')} ${num(XP.lvl)}</b> <span>✨ ${num(XP.xp)}/${num(needXP())}</span>${XP.pts ? ` <i lang="${LANG}">+${num(XP.pts)}</i>` : ''}</div>` +
    STATS.map(([k, w, ic]) => `<div class="srow"><button class="sname" data-w="${w}"><span>${ic}</span><b lang="${LANG}">${word(w)}</b></button><span class="pips">${Array.from({ length: Math.max(5, ST[k]) }, (_, i) => `<i class="${i < ST[k] ? 'on' : ''}"></i>`).join('')}</span><button class="plus" data-k="${k}" ${XP.pts ? '' : 'disabled'}>+</button></div>`).join('');
  el.querySelectorAll('.sname').forEach(b => b.onpointerdown = e => { e.stopPropagation(); say(word(b.dataset.w)); });
  el.querySelectorAll('.plus').forEach(b => b.onpointerdown = e => { e.stopPropagation(); if (!XP.pts) return; const k = b.dataset.k, w = STATS.find(s => s[0] === k)[1];
    ST[k]++; XP.pts--; say(word(w)); if (!known.has(w)) { known.add(w); }
    if (k === 'hp') { S.max = 5 + ST.hp; S.hp = S.max; heartsUI(); }
    for (let q = 0; q < 10; q++) sparkle(heroRoot.position, 0xa8f0ff); xpUI(); });
}
// crawling: low and slow, but enemies only notice you when you're very close
const CRAWL = 3.2;
const sight = () => player.crawl ? Math.max(1.2, 2.4 - ST.sneak * .3) : player.run ? 11 : 8;
function setCrawl(on) {
  if (on && (player.ride || !player.ground || making)) return;
  learnAct('crawl');
  player.crawl = on; if (on) player.run = false; say(word('crawl')); slotsUI();
  if (on && !known.has('crawl')) { known.add('crawl'); updateCount(); hint('Crawling: enemies only notice you up close'); }
}
addEventListener('keydown', e => { if ((e.code === 'KeyC' || e.code === 'ShiftLeft') && !making && !e.repeat) setCrawl(!player.crawl); });
function crawlPose(T) {
  if (player.roll > 0) return;
  if (player.crawl && !player.ride) {
    hero.g.rotation.x = 1.35; hero.g.position.set(0, .34, 0);
    const m = Math.min(1, player.lastMove || 0); hero.arms.forEach((a, i) => a.rotation.x = -2.9 + Math.sin(T * 9 + i * Math.PI) * .5 * m);
    hero.legs.forEach((l, i) => l.rotation.x = .2 + Math.sin(T * 9 + i * Math.PI) * .4 * m); hero.knees.forEach(k => k.rotation.x = .6);
  } else if (!player.ride && hero.g.rotation.x) { hero.g.rotation.x = 0; hero.g.position.set(0, 0, 0); }
}

// ---------------- actions you've learned: one button opens them all; type to narrow them down
// You learn an action by hearing its word from someone, or by doing it with a button.
const near3 = (t, r) => Math.hypot(t.root.position.x - player.x, t.root.position.z - player.z) < r;
const ACTS = {
  // (moves come first in the list)
  take: { ic: '✋', reach: 3.2, tgt: t => (t.forage && t.forage.gone <= 0) || t.drop, do: t => { if (t.drop) { Object.assign(player, { x: t.root.position.x, z: t.root.position.z }); } else takeThing(t); } },
  eat: { ic: '🍽️', reach: 3.2, tgt: t => t.forage && FOOD[t.forage.kind] && t.forage.gone <= 0, do: t => { t.forage.gone = t.forage.regrow; t.root.visible = false; eatIt(t.forage.kind); },
    self: () => { const k = Object.keys(FOOD).find(k => bag[k] > 0); if (!k) return false; bag[k]--; eatIt(k); bagUI(); return true; } },
  talk: { ic: '💬', reach: 8, tgt: t => t.npc, do: t => talkTo(t.npc.id) },
  give: { ic: '🎁', reach: 6, tgt: t => t.npc, do: t => talkTo(t.npc.id) },
  help: { ic: '🤝', reach: 4, tgt: t => t === bear && Q.bear < 1.5, do: () => Q.bear === 1 ? pullBear() : talkTo('bear') },
  pull: { ic: '🪢', reach: 3.6, tgt: t => t === bear && Q.bear === 1, do: () => { for (let k = 0; k < 3; k++) pullBear(); } },
  play: { ic: '🎲', reach: 6, tgt: t => t.npc && t.npc.id === 'chris', do: () => talkTo('chris') },
  ride: { ic: '🐎', reach: 3.2, tgt: t => t === horse && !player.ride, do: () => mount() },
  getoff: { ic: '⬇️', self: () => { if (!player.ride) return false; mount(); return true; } },
  open: { ic: '🚪', reach: 5, tgt: t => t.key === 'door', do: t => { if (t.onOpen) return t.onOpen(t); t.jig = 1; showName(word('closed'), t.root, new THREE.Vector3(0, t.top, 0), false); say(word('closed')); } },
  drop: { ic: '🪵', self: () => { if (!canDrop()) return false; dropSticks(); return true; } },
  buy: { ic: '🪙', reach: 6, tgt: t => t.npc && t.npc.id === 'seller', do: () => openShop() },
  sell: { ic: '💰', reach: 6, tgt: t => t.npc && t.npc.id === 'seller', do: () => openShop() },
  wear: { ic: '👕', self: () => { const k = Object.keys(CLOTHES).find(k => bag[k] && !wear[k]); if (!k) return false; setWear(k, true); bagUI(); return true; } },
  takeoff: { ic: '↩', self: () => { const k = Object.keys(CLOTHES).find(k => wear[k]); if (!k) return false; setWear(k, false); bagUI(); return true; } },
  hit: { ic: '🪵', self: () => { attack('hit'); return true; } },
  punch: { ic: '👊', self: () => { attack('punch'); return true; } },
  kick: { ic: '🦵', self: () => { attack('kick'); return true; } },
  push: { ic: '👐', self: () => { attack('push'); return true; } },
  roll: { ic: '🌀', self: () => { roll(); return true; } },
  dig: { ic: '⛏️', self: () => digHere() },
  music: { ic: '🪈', self: () => playMusic() },
  run: { ic: '🏃', self: () => { setRun(!player.run); return true; } },
  jump: { ic: '⤴️', self: () => { jump(); return true; } },
  crawl: { ic: '🐛', self: () => { setCrawl(!player.crawl); return true; } },
};
const learned = () => Object.keys(ACTS).filter(k => known.has(k));
function learnAct(k) {
  if (!ACTS[k] || known.has(k)) return; known.add(k); updateCount();
  const el = $('#slotedit'); el.classList.remove('new'); void el.offsetWidth; el.classList.add('new');
  pop(`✨ ${word(k)}`, heroRoot.position.clone().setY(player.y + 3), 'xp');
  if (!SLOTS.includes(k) && ['run', 'kick', 'roll', 'push', 'hit', 'dig', 'music'].includes(k)) hint('New move! Tap ⚙ to put it on a button');
}
const fold = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zក-៿]/g, '');
function actMatch(k, q) { if (!q) return true; const w = word(k), r = fold(ROM[w]); return w.includes(q) || (fold(q) && r.includes(fold(q))); }
let aiming = null;
// your three buttons
let SLOTS = ['jump', 'punch', 'crawl'], slotSel = 0;
try { const j = JSON.parse(localStorage.getItem('proto-slots')); if (Array.isArray(j) && j.length === 3) SLOTS = j; } catch (e) { }
const SLOT_ON = { crawl: () => player.crawl, run: () => player.run };
function slotsUI() {
  SLOTS.forEach((k, i) => { const b = $('#s' + i); if (!ACTS[k]) return; b.innerHTML = `<i>${k === 'hit' && !hasStick() ? '👊' : ACTS[k].ic}</i><b lang="${LANG}">${word(k)}</b><kbd>${'JKL'[i]}</kbd>`; b.classList.toggle('on', !!(SLOT_ON[k] && SLOT_ON[k]())); });
  if ($('#acts').classList.contains('open')) actsUI();
}
function useSlot(i) { if (making || $('#acts').classList.contains('open')) return; const k = SLOTS[i]; if (!ACTS[k]) return; const b = $('#s' + i); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); chooseAct(k, true); }
[0, 1, 2].forEach(i => { const b = $('#s' + i); let lp = null;
  b.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); lp = setTimeout(() => { lp = 'long'; openSlots(i); }, 550); });
  b.addEventListener('pointerup', e => { e.stopPropagation(); if (lp === 'long') { lp = null; return; } clearTimeout(lp); lp = null; useSlot(i); });
  b.addEventListener('pointercancel', () => { clearTimeout(lp); lp = null; }); });
addEventListener('keydown', e => { if (making || document.activeElement === $('#actq') || e.repeat) return; const i = 'JKL'.indexOf(e.key.toUpperCase()); if (i >= 0 && e.key.length === 1) useSlot(i);
  if (e.key === '/' || e.code === 'KeyQ') { e.preventDefault(); openSlots(slotSel); } if (e.code === 'Escape') { closeActs(); aimAt(null); } });
$('#slotedit').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); $('#acts').classList.contains('open') ? closeActs() : openSlots(slotSel); });
function openSlots(i) { slotSel = i; aimAt(null); $('#acts').classList.add('open'); $('#actq').value = ''; actsUI(); if (matchMedia('(pointer:fine)').matches) setTimeout(() => $('#actq').focus(), 30); }
function closeActs() { $('#acts').classList.remove('open'); $('#actq').blur(); }
$('#acts').addEventListener('pointerdown', e => e.stopPropagation());
$('#actq').addEventListener('input', () => actsUI());
$('#actq').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') closeActs();
  if (e.key === 'Enter') { const q = $('#actq').value.trim(), ks = learned().filter(k => actMatch(k, q)); const k = ks.find(k => word(k) === q) || ks[0]; if (k) { if (word(k) === q) for (let i = 0; i < 12; i++) sparkle(heroRoot.position, 0xc8a0ff); assign(k); } } });
function assign(k) { SLOTS[slotSel] = k; try { localStorage.setItem('proto-slots', JSON.stringify(SLOTS)); } catch (e) { } say(word(k)); slotSel = (slotSel + 1) % 3; $('#actq').value = ''; slotsUI(); }
function actsUI() {
  const q = $('#actq').value.trim(), L2 = learned(), ks = L2.filter(k => actMatch(k, q)), all = Object.keys(ACTS).length;
  $('#actslots').innerHTML = SLOTS.map((k, i) => `<button class="aslot${i === slotSel ? ' sel' : ''}" data-i="${i}"><kbd>${'JKL'[i]}</kbd><i>${ACTS[k] ? ACTS[k].ic : '?'}</i><b lang="${LANG}">${word(k)}</b></button>`).join('') + '<button class="adone">✓</button>';
  $('#actslots').querySelectorAll('.aslot').forEach(b => b.onpointerdown = e => { e.stopPropagation(); slotSel = +b.dataset.i; say(word(SLOTS[slotSel])); actsUI(); });
  $('#actslots .adone').onpointerdown = e => { e.stopPropagation(); closeActs(); };
  $('#actlist').innerHTML = ks.map(k => `<button class="actb${SLOTS.includes(k) ? ' used' : ''}" data-k="${k}"><i>${ACTS[k].ic}</i><b lang="${LANG}">${word(k)}</b><small>${ROM[word(k)] || ''}</small></button>`).join('')
    + (L2.length ? '' : '<span class="empty">…</span>') + `<span class="more">${L2.length} / ${all}</span>`;
  $('#actlist').querySelectorAll('.actb').forEach(b => b.onpointerdown = e => { e.stopPropagation(); assign(b.dataset.k); });
}
// do it: to yourself, to the nearest thing it fits, or tap what to do it to
function chooseAct(k, quiet) {
  const A = ACTS[k]; if (!quiet || A.tgt) say(word(k));
  if (A.self && !A.tgt) { if (A.self() === false) nopeSelf(k); return; }
  let best = null, bd = 1e9; for (const t of things) { if (!t.root.visible || t.root.parent !== scene) continue; try { if (!A.tgt(t)) continue; } catch (e) { continue; } const d = dist2(t); if (d < (A.reach || 3) && d < bd) { bd = d; best = t; } }
  if (best) return doAct(k, best);
  if (A.self && A.self() !== false) return;
  aimAt(k);
}
function nopeSelf(k) { showName(`${word(k)} ✗`, heroRoot, new THREE.Vector3(0, 2.3, 0), false); }
function aimAt(k) { aiming = k; document.body.classList.toggle('aiming', !!k); if (k) $('#aim').innerHTML = `<i>${ACTS[k].ic}</i><b lang="${LANG}">${word(k)}</b> → 👆 <button>✕</button>`; }
$('#aim').addEventListener('pointerdown', e => { e.stopPropagation(); aimAt(null); });
function doAct(k, t) {
  const A = ACTS[k], ok = (() => { try { return A.tgt && A.tgt(t); } catch (e) { return false; } })();
  aimAt(null); learnAct(k);
  if (!ok) { t.jig = .6; const ph = `${word(k)} ${word(t.key)}`; showName(ph + ' ✗', t.root, new THREE.Vector3(0, t.top, 0), false); say(ph); return; }
  if (!near3(t, A.reach || 3)) { showName(word('far'), t.root, new THREE.Vector3(0, t.top, 0), false); say(word('far')); return; }
  A.do(t);
}

// ---------------- shared helpers
const M2 = c => new THREE.MeshLambertMaterial({ color: c });
function board(text, pic, w = 2.4) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = '#c8a060'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#6a4a2a'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 90);
  x.fillStyle = '#2a1a10'; x.font = `44px ${LG.canvasFont}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 150, 52); x.font = '40px sans-serif'; x.fillText(pic, 38, 50);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.BoxGeometry(w, w * .375, .08), [M2(0xc8a060), M2(0xc8a060), M2(0xc8a060), M2(0xc8a060), new THREE.MeshLambertMaterial({ color: 0xffffff, map: tex }), new THREE.MeshLambertMaterial({ color: 0xffffff, map: tex })]);
}
function signpost(x, z, list) { // list: [[villageId, pic, facing angle]]
  const post = new THREE.Group(); LP.box(.18, 3.2, .18, 0x6a4a2a, 0, 1.6, 0, post); thing('path', post, { at: [x, z], still: true, r: .3, top: 3 });
  list.forEach(([id, pic, a], i) => { const b = board(word(id), pic), grp = new THREE.Group(); b.position.x = 1.2; grp.add(b); grp.rotation.y = a; thing(id, grp, { at: [x, H(x, z) + 2.7 - i * .38, z], top: .6 }); });
}
const solid = (x, z, r, h = 99) => circles.push({ root: { position: new THREE.Vector3(x, H(x, z), z) }, r, h });
function flowerAt(x, z, c) { const f = new THREE.Group(); LP.cyl(.03, .03, .5, 0x3a7a2a, 0, .25, 0, f, 4); c ??= [0xe84a6a, 0xf0c030, 0xb060d0][Math.floor(rnd(0, 3))]; for (let i = 0; i < 5; i++) LP.ball(.09, c, Math.cos(i * 1.26) * .12, .52, Math.sin(i * 1.26) * .12, f, 5, 4); LP.ball(.07, 0xffe080, 0, .53, 0, f, 5, 4); const t = thing('flower', f, { at: [x, z], top: .8, hit: .4 }); forageable(t, 'flower', 40); return t; }
function hut(wall, roof, s = 1) { const h = new THREE.Group(); LP.cyl(1.9 * s, 2 * s, 2.2 * s, wall, 0, 1.1 * s, 0, h, 9); LP.cone(2.6 * s, 2.2 * s, roof, 0, 3.3 * s, 0, h, 9); LP.box(.9 * s, 1.5 * s, .1, 0x5a3a1a, 0, .75 * s, 1.95 * s, h); return h; }
function openHouse(wall, roof) { // walls with a wide doorway, so you can see and go inside
  const h = new THREE.Group(); LP.box(5, 3, .3, wall, 0, 1.5, -2.5, h); for (const s of [-1, 1]) LP.box(.3, 3, 5, wall, s * 2.5, 1.5, 0, h); for (const s of [-1, 1]) LP.box(1.4, 3, .3, wall, s * 1.8, 1.5, 2.5, h); LP.box(5.4, .3, 5.4, 0x8a6a3a, 0, 3.1, 0, h);
  const r = LP.cone(4.2, 2, roof, 0, 4.2, 0, h, 4); r.rotation.y = Math.PI / 4; return h; }
function houseSolid(x, z, rot) { for (const [lx, lz] of [[-2.5, -2.5], [0, -2.5], [2.5, -2.5], [-2.5, 0], [2.5, 0], [-2.5, 2.5], [2.5, 2.5], [-1.8, 2.5], [1.8, 2.5]]) { const c = Math.cos(rot), s = Math.sin(rot); solid(x + lx * c + lz * s, z - lx * s + lz * c, .5, 3.2); } }
const wait = ms => new Promise(r => setTimeout(r, ms));
async function tween(ms, fn) { const t0 = performance.now(); return new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); fn(k); if (k < 1) requestAnimationFrame(step); else res(); }; step(); }); }
let fading = false;
async function travel(x, z, face, yaw, title) {
  fading = true; closeTalk(); $('#fade').classList.add('on'); await wait(420);
  glide(false); player.x = x; player.z = z; player.y = H(x, z) + .1; player.vy = 0; player.face = face; player.yaw = yaw; player.pitch = -.25; knock.x = knock.z = 0;
  for (const f of foes) resetFoe(f); streamTick(true);
  await wait(200); $('#fade').classList.remove('on'); fading = false;
  if (title) showTitle(...title);
}
function showTitle(key, pic) { const el = $('#title'); el.innerHTML = `<span>${pic}</span><b lang="${LANG}">${word(key)}</b>`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); say(word(key));
  if (!known.has(key)) { known.add(key); for (const o of byWord[key] || []) o.fade = .001; updateCount(); } }
const vLines = {};
const near = (t, r) => Math.hypot(t.root.position.x - player.x, t.root.position.z - player.z) < r;
// entering a village: its name comes up
let inVillage = null;
function villageTick() { const B = basinAt(player.x, player.z), id = B && Math.hypot(player.x - B.c[0], player.z - B.c[1]) < B.R - 10 ? B.id : null; if (id && id !== inVillage && !making) showTitle(id, { beeV: '🐝', riverV: '⛵', mountainV: '🏰', desertV: '🌵', templeV: '🛕' }[id]); if (id) inVillage = id; }

// ---------------- special items: one per village, each won by a puzzle; each unlocks an ability
const ITEMS = { kite: ['🪁', 'Jump, then jump again in the air to glide.'], boat: ['🛶', 'Walk into deep water to row across it.'], sword: ['🗡️', 'Your hit (វាយ) is a sword now. It cuts through thorns.'], spade: ['⛏️', 'Dig (ជីក) is in your actions (⚙). Dig away sand.'], lamp: ['🪔', 'The great fire at the temple is lit. Glide into its hot air to rise.'], flute: ['🪈', 'Music (តន្ត្រី) is in your actions (⚙). It calms enemies.'] };
function gotItem(k) {
  bag[k] = 1; bagUI(); questUI(); showTitle(k, ITEMS[k][0]); setTimeout(() => hint(ITEMS[k][1], true), 1600); for (let i = 0; i < 30; i++) sparkle(heroRoot.position, 0xffe080);
  if (k === 'spade') learnAct('dig'); if (k === 'flute') learnAct('music'); if (k === 'sword') { learnAct('hit'); slotsUI(); }
  gainXP(10);
}
Object.assign(PIC, { kite: '🪁', boat: '🛶', sword: '🗡️', spade: '⛏️', lamp: '🪔', flute: '🪈', gold: '🥇', silver: '🥈', water: '🫙' });

// ================= 1. BEE VILLAGE (the start): the chief's directions through the hedge maze to the queen bee
// Chris's family
{ const h = thing('house', hut(0xe8d0a0, 0x9a6a3a, 1.1), { at: [-26, -10], r: 2.3, top: 5.5 }); h.root.rotation.y = 1.2; }
npc('mom', { female: true, top: 0xd86a8a, bottom: 0x4a3a5a, robe: true, hair: 0x1a1008, skin: 0xc08a60, face: 1 }, [-23, -7.5], 1.6);
npc('dad', { top: 0x5a7aa8, bottom: 0x3a3a3a, hair: 0x1a1008, skin: 0xa8734a, face: 2 }, [-22.5, -11.5], 1.4);
npc('chief', { top: 0x8a5a2a, bottom: 0x3a2a1a, hair: 0xd8d8d0, skin: 0x9a6a40, face: 3, beard: 0xd8d8d0, staff: true }, [MAZE.x - 3, MAZE.z + 3.2], -Math.PI / 2);
Object.assign(LINES, {
  mom_hello: [L('សួស្ដី !', '', { wave: 1 }), L('គ្រីស … កូន ខ្ញុំ ។', '', { pics: '👩👦', point: 'chris' }), L('ទឹក ! អាហារ !', '', { pics: '💧🍚', point: 'water' })],
  dad_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ខ្ញុំ ឪពុក គ្រីស ។', '', { pics: '👨👦', point: 'chris' }), L('ផ្ទះ ខ្ញុំ ។', '', { pics: '🏠', point: 'house' }), L('លាហើយ !', '', { wave: 1 })],
  chief_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ខ្ញុំ មេភូមិ ។', '', { pics: '👴' }), L('ឃ្មុំ ធំ … ផ្លូវ !', '', { pics: '🐝👑', point: 'door' }), L('ផ្លូវ បិទ ។', '', { pics: '🚪🔒', point: 'door' }), L('កូនសោ … គ្រីស !', '', { pics: '🔑', point: 'chris' })],
  chief_key: [L('កូនសោ ! ល្អ !', '', { happy: 1, pics: '🔑👍' }), L('ទៅ ! ឆ្វេង … ស្ដាំ …', '', { pics: '⬅️➡️', point: 'door' }), L('ឃ្មុំ … និយាយ ។', '', { pics: '🐝💬', point: 'bee' })],
  chief_after: [L('ឃ្មុំ ធំ … ទៅ !', '', { pics: '🐝👑' })],
});
talkMore.mom = 'mom_hello'; talkMore.dad = 'dad_hello';
// the maze: rooms of hedge, each with two ways on; a bee in each room says which way
const MZ = { rooms: [], sides: [-1, 1, -1, 1], at: 0 };
const MZCLUE = [['ឆ្វេង !', '⬅️'], ['ផ្លូវ ក្រហម !', '🟥'], ['ថ្ម ពីរ !', '🪨🪨'], ['ស្ដាំ ! ផ្លូវ ខៀវ !', '➡️🟦']];
const MZPOST = [[['blue', 1], ['red', 2]], [['blue', 2], ['red', 1]], [['red', 2], ['blue', 1]], [['red', 2], ['blue', 1]]]; // [left, right]: post colour, rocks
{ const R = 4.6, hedge = new THREE.Group(), HM = 0x3a7a34, seg = (x, z, a, len = 1.9) => { const b = LP.box(len, 2.7, 1, HM, x, 1.35 + H(x, z) - .6, z, hedge); b.rotation.y = a; solid(x, z, .75, 2.7); };
  const wallLine = (ax, az, bx, bz) => { const L2 = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L2 / 1.5)), a = -Math.atan2(bz - az, bx - ax); for (let i = 0; i <= n; i++) seg(lerp(ax, bx, i / n), lerp(az, bz, i / n), a, 1.6); };
  let c = [MAZE.x + 8, MAZE.z];
  for (let i = 0; i <= 4; i++) { MZ.rooms.push({ c: [...c] }); if (i < 4) c = [c[0] + 10, c[1] + 7 * MZ.sides[i]]; }
  MZ.rooms.forEach((rm, i) => {
    const [cx, cz] = rm.c, prev = i ? MZ.rooms[i - 1].c : [MAZE.x - 2, MAZE.z], aIn = Math.atan2(prev[1] - cz, prev[0] - cx);
    const outs = i < 4 ? [-1, 1].map(s => Math.atan2(7 * s, 10)) : [];
    rm.outs = outs; const gaps = [aIn, ...outs];
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) { if (gaps.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < .42)) continue; seg(cx + Math.cos(a) * R, cz + Math.sin(a) * R, -a + Math.PI / 2); }
    if (i === 0) { wallLine(MAZE.x - 1, MAZE.z - 1.8, cx + Math.cos(aIn) * R, cz + Math.sin(aIn) * R - 1.8); wallLine(MAZE.x - 1, MAZE.z + 1.8, cx + Math.cos(aIn) * R, cz + Math.sin(aIn) * R + 1.8); }
    if (i === 4) return;
    outs.forEach((a, k) => { const s = k ? 1 : -1, ok = s === MZ.sides[i], dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx, x0 = cx + dx * R, z0 = cz + dz * R;
      const L2 = ok ? Math.hypot(10, 7) - 2 * R : 4;
      for (const side of [-1, 1]) wallLine(x0 + px * 1.8 * side, z0 + pz * 1.8 * side, x0 + dx * L2 + px * 1.8 * side, z0 + dz * L2 + pz * 1.8 * side);
      if (!ok) { wallLine(x0 + dx * (L2 + .6) - px * 1.8, z0 + dz * (L2 + .6) - pz * 1.8, x0 + dx * (L2 + .6) + px * 1.8, z0 + dz * (L2 + .6) + pz * 1.8); rm.dead = [x0 + dx * (L2 - .8), z0 + dz * (L2 - .8)]; }
      // a coloured post and one or two rocks at each way out
      const [colr, rocks] = MZPOST[i][k], qx = cx + dx * (R - .6) + px * 1.4 * -s, qz = cz + dz * (R - .6) + pz * 1.4 * -s, post = new THREE.Group();
      LP.cyl(.1, .1, 1.8, 0x6a4a2a, 0, .9, 0, post, 5); LP.box(.5, .4, .06, colr === 'red' ? 0xd83a2a : 0x2a5ad8, .25, 1.6, 0, post);
      thing(colr, post, { at: [qx, qz], top: 2, hit: .5, hitY: 1.4 });
      for (let n = 0; n < rocks; n++) { const rx = cx + dx * (R - 1.6) + px * (.8 + n * .7) * s, rz = cz + dz * (R - 1.6) + pz * (.8 + n * .7) * s; thing('stone', LP.rock(.32, 0x8a8a84), { at: [rx, H(rx, rz) + .08, rz], top: .5 }); }
    });
    // the bee who tells you the way
    const b = new THREE.Group(); LP.ball(.13, 0xf0c020, 0, 0, 0, b, 6, 4).scale.z = 1.4; LP.box(.27, .05, .1, 0x1a1a1a, 0, 0, 0, b); for (const s2 of [-1, 1]) LP.box(.2, .01, .1, 0xffffff, s2 * .16, .1, 0, b);
    rm.bee = thing('bee', b, { at: [cx, H(cx, cz) + 1.8, cz], top: .4, hit: .5, hitY: 0 }); rm.bee.clue = MZCLUE[i];
  });
  thing('tree', hedge, { at: [0, 0, 0], still: true, top: 3 });
  // the gate (opened with Chris's key) and the queen's hive at the end
  const d = new THREE.Group(); for (let k = -1; k <= 1; k++) LP.box(.14, 2.4, 1.2, 0x8a5a2a, 0, 1.2, k * 1.2, d);
  MZ.door = thing('door', d, { at: [MAZE.x - .4, MAZE.z], r: 1.6, top: 2.6, hit: 1.2, hitY: 1.2 }); MZ.door.onOpen = () => openMaze();
  const [qx, qz] = MZ.rooms[4].c, hive = new THREE.Group(); for (let k = 0; k < 4; k++) LP.ball(.9 - k * .16, k % 2 ? 0xe0b040 : 0xd09a30, 0, .7 + k * .55, 0, hive, 9, 5).scale.y = .6; LP.box(.3, .2, .1, 0x2a1a08, 0, .9, .85, hive);
  thing('hive', hive, { at: [qx + 1.8, qz], r: 1, top: 3 });
  const qb = new THREE.Group(); LP.ball(.13, 0xf0b020, 0, 0, 0, qb, 6, 4).scale.z = 1.6; LP.box(.27, .05, .1, 0x1a1a1a, 0, 0, 0, qb); for (const s2 of [-1, 1]) LP.box(.22, .01, .12, 0xffffff, s2 * .17, .1, 0, qb); LP.cone(.07, .1, 0xf0d020, 0, .14, 0, qb, 5); qb.scale.setScalar(2.6);
  const queenBee = thing('bee', qb, { at: [qx, H(qx, qz) + 2, qz], top: 1, hit: .7, hitY: 0 }); queenBee.npc = { id: 'queenBee', custom: true, anim: {}, point: null }; npcs.queenBee = queenBee; queenBee.key = 'bee'; MZ.queen = queenBee;
  for (let k = 0; k < 5; k++) { const [fx, fz] = [qx + rnd(-3, 3), qz + rnd(-3, 3)]; flowerAt(fx, fz); }
}
Object.assign(LINES, { qb_hello: [L('សួស្ដី !', '', { happy: 1 }), L('ល្អ ណាស់ !', '', { pics: '🐝👍' }), L('យក ខ្លែង ។', '', { pics: '🪁', give: 'kite' })], qb_after: [L('ខ្លែង ! លោត !', '', { pics: '🪁⤴️' })] });
vLines.chief = () => MZ.open ? 'chief_after' : bag.key ? ['chief_key', () => openMaze()] : 'chief_hello';
vLines.queenBee = () => bag.kite ? 'qb_after' : ['qb_hello', () => gotItem('kite')];
function openMaze() { if (MZ.open) return; if (!bag.key) { MZ.door.jig = 1; showName(`${word('closed')} 🔑`, MZ.door.root, new THREE.Vector3(0, 2.8, 0), false); say(word('closed')); return; }
  MZ.open = true; say(word('open')); learnAct('open'); const d = MZ.door.root.position, y0 = d.y; tween(900, k => d.y = y0 - 2.6 * k).then(() => MZ.door.root.visible = false); questUI(); }
function mazeTick() {
  if (!MZ.open) { if (bag.key && dist2(MZ.door) < 3) openMaze(); return; }
  MZ.rooms.forEach((rm, i) => { const d = Math.hypot(player.x - rm.c[0], player.z - rm.c[1]);
    if (rm.bee) { const p = rm.bee.root.position; p.y = H(...rm.c) + 1.8 + Math.sin(T * 3 + i) * .2; rm.bee.obj.rotation.y = T * 2; }
    if (d < 3.6 && !rm.inside) { rm.inside = true; if (i < 4) setTimeout(() => clue(rm), 300); else if (!bag.kite && !talking) talkTo('queenBee'); }
    if (d > 5.2) rm.inside = false;
    if (rm.dead && Math.hypot(player.x - rm.dead[0], player.z - rm.dead[1]) < 1.4 && !rm.inDead) { rm.inDead = true; pop(word('wrong') + ' !', heroRoot.position.clone().setY(player.y + 2.4), 'no'); say(word('wrong')); rm.bee.jig = 1; }
    if (rm.dead && Math.hypot(player.x - rm.dead[0], player.z - rm.dead[1]) > 3) rm.inDead = false; });
  if (MZ.queen) { const p = MZ.queen.root.position, c = MZ.rooms[4].c; p.y = H(...c) + 2 + Math.sin(T * 2) * .25; MZ.queen.obj.rotation.y = Math.sin(T) * .5; }
}
function clue(rm) { const [txt, pics] = rm.bee.clue; rm.bee.jig = 1; showName(txt, rm.bee.root, new THREE.Vector3(0, .5, 0), false); sayLine(txt); pop(pics, rm.bee.root.position.clone().setY(rm.bee.root.position.y + 1.4), 'xp'); }
// signs at the way south
signpost(17, 84, [['riverV', '⛵', -Math.PI / 2]]);

// ================= 2. RIVER VILLAGE: where is grandpa's boat? (black, the fourth house, east, inside)
let riverWater = null; const riverBoats = [], RIVER_Y = SEA, DOCKS = [];
const RV = BASIN.riverV.c;
{ // docks on the east bank, reaching into the river
  for (const dz of [-14, 10]) { const z = RV[1] + dz, xE = riverX(z) + 26, d = new THREE.Group(); LP.box(12, .2, 2.4, 0x8a6a3a, 0, 0, 0, d); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) LP.box(.2, 2.6, .2, 0x5a3a1a, -5 + k * 2.5, -1.3, s * 1.1, d);
    thing('bridge', d, { at: [xE - 6, SEA + 1.3, z], still: true, top: .4 }); DOCKS.push([xE - 12, xE, z - 1.2, z + 1.2]); }
  for (const [x, z] of [[riverX(RV[1] - 30) + 2, RV[1] - 30], [riverX(RV[1] + 30) - 6, RV[1] + 30]]) { const b = new THREE.Group(); LP.box(1.3, .45, 3.6, 0x7a4a24, 0, .2, 0, b); for (const s of [-1, 1]) LP.box(.12, .45, 3.6, 0x6a3a1a, s * .62, .45, 0, b); LP.cyl(.05, .05, 3, 0x6a4a2a, 0, 1.6, 0, b, 4); LP.box(.04, 2, 1.4, 0xf0e8d8, 0, 2, .3, b);
    const t = thing('boat', b, { at: [x, SEA, z], top: 3.4, hit: 1.6 }); t.root.rotation.y = rnd(0, 3); riverBoats.push(t); }
}
// two rows of four houses: the west row near the river, the east row further from it. Boats in some.
const RH = [];
const boatModel = c => { const b = new THREE.Group(); LP.box(1, .35, 2.8, c, 0, .18, 0, b); for (const s of [-1, 1]) LP.box(.1, .35, 2.8, c, s * .48, .4, 0, b); return b; };
for (const [row, x] of [['west', RV[0] - 10], ['east', RV[0] + 24]]) for (let n = 1; n <= 4; n++) {
  const z = RV[1] - 30 + (n - 1) * 14, h = thing('house', openHouse(row === 'east' ? 0xd8c8a0 : 0xc8b890, 0x9a5a2a), { at: [x, z], top: 5 }); h.root.rotation.y = -Math.PI / 2; houseSolid(x, z, -Math.PI / 2);
  const num2 = board(LG.digits ? String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]) : String(n), '🏠', 1.4); num2.position.set(-2.7, 3.4, 0); num2.rotation.y = -Math.PI / 2; h.obj.add(num2);
  RH.push({ row, n, x, z, h });
}
const RB = [];
function riverBoat(colour, x, z, ok, why) { const t = thing('boat', boatModel(colour === 'black' ? 0x222226 : 0xe0c030), { at: [x, z], top: .8, hit: 1.2 }); t.rb = { colour, ok, why }; t.onTap = takeRiverBoat; RB.push(t); return t; }
{ const at = (row, n, dx = 0) => { const r = RH.find(q => q.row === row && q.n === n); return [r.x + dx, r.z]; };
  riverBoat('black', ...at('east', 4), true);
  riverBoat('black', ...at('east', 4, -5), false, 'ខាងក្នុង !');
  riverBoat('black', ...at('west', 4), false, 'ខាងកើត !');
  riverBoat('yellow', ...at('east', 3), false, 'ខ្មៅ !');
  riverBoat('black', ...at('east', 2), false, 'ផ្ទះ ទី បួន !');
  riverBoat('yellow', ...at('west', 1), false, 'ខ្មៅ !'); }
npc('grandpaR', { top: 0x6a7a8a, bottom: 0x3a3a3a, hair: 0xe0e0d8, skin: 0x946640, face: 3, beard: 0xe0e0d8, staff: true }, [RV[0] - 16, RV[1] - 18], -Math.PI / 2, 'grandpa');
Object.assign(LINES, {
  gr_hello: [L('សួស្ដី ! ខ្ញុំ ចាស់ ។', '', { wave: 1, pics: '👴' }), L('ទូក ខ្ញុំ … នៅឯណា ?', '', { pics: '🛶❓', sad: 1 }), L('ទូក ខ្មៅ ។', '', { pics: '⬛🛶' }), L('ផ្ទះ ទី បួន ។', '', { pics: '🏠 ៤' }), L('ខាងកើត ។', '', { pics: '➡️🌅' }), L('ខាងក្នុង ។', '', { pics: '🏠⬇️' })],
  gr_thanks: [L('ទូក ខ្ញុំ ! អរគុណ !', '', { happy: 1, pics: '🛶' }), L('យក ទូក ។', '', { pics: '🛶', give: 'boat' }), L('ទន្លេ … ទៅ !', '', { pics: '🌊👉', point: 'water' })],
  gr_after: [L('ទន្លេ … ទូក … ទៅ !', '', { pics: '🌊🛶' })],
});
vLines.grandpaR = () => bag.boat ? 'gr_after' : Q.rb ? ['gr_thanks', () => gotItem('boat')] : 'gr_hello';
function takeRiverBoat(t) {
  if (bag.boat || Q.rb) return;
  if (!near(t, 3.5)) return;
  if (t.rb.ok) { Q.rb = 1; t.root.visible = false; say(`${word('take')} ${word('boat')}`); showName(`${word('take')} ${word('boat')} ✓`, heroRoot, new THREE.Vector3(0, 2.3, 0), false); questUI(); setTimeout(() => hint('Bring it to grandpa (តា)', true), 1200); }
  else { t.jig = 1; showName(`${word('wrong')} … ${t.rb.why}`, t.root, new THREE.Vector3(0, 1.4, 0), false); sayLine(`${word('wrong')} ${t.rb.why}`); }
}
// the market stall and its seller
{ const x = RV[0] + 8, z = RV[1] + 30, s = new THREE.Group(); for (const [px, pz] of [[-1.5, -.8], [1.5, -.8], [-1.5, .8], [1.5, .8]]) LP.box(.12, 2.4, .12, 0x6a4a2a, px, 1.2, pz, s); LP.box(3.2, .15, 1.8, 0x8a6a3a, 0, .9, 0, s);
  for (let k = 0; k < 6; k++) LP.box(.54, .06, 2, k % 2 ? 0xf0e8d8 : 0xc83a2a, -1.35 + k * .54, 2.45, 0, s);
  thing('house', s, { at: [x, z], r: 1.6, top: 2.6 });
  for (let k = 0; k < 3; k++) { const f = LP.fish(0xa8b0b8); f.g.scale.setScalar(.35); thing('fish', f.g, { at: [x - .8 + k * .8, H(x, z) + 1.02, z], top: .4, hit: .3, hitY: 0 }); }
  npc('seller', { female: true, top: 0xc83a6a, bottom: 0x3a2a4a, robe: true, hair: 0x1a1008, skin: 0xb08058, face: 1 }, [x, z + 1.6], Math.PI); }
Object.assign(LINES, { se_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ទិញ ! លក់ !', '', { pics: '👒👕🪙' })] });
vLines.seller = () => ['se_hello', openShop];
for (let k = 0; k < 8; k++) { const [x, z] = [RV[0] + rnd(-2, 40), RV[1] + rnd(-40, 40)]; if (!RH.some(r => Math.hypot(x - r.x, z - r.z) < 5)) flowerAt(x, z); }
signpost(RV[0] - 4, RV[1] - 4, [['mountainV', '🏰', 0]]);

// ================= 3. MOUNTAIN VILLAGE: the king says where the sword is: under the white rock, to the north. Push it.
const MV = BASIN.mountainV.c;
{ const cx = MV[0], cz = MV[1] - 52, y0 = H(cx, cz), C = new THREE.Group(), SM = 0xb8b4a8;
  LP.box(16, 6, 1.6, SM, 0, 3, 3, C); for (let k = -7; k <= 7; k += 2) LP.box(.9, .8, 1.8, SM, k, 6.4, 3, C);
  for (const s of [-1, 1]) { LP.cyl(2, 2.2, 9, SM, s * 8.5, 4.5, 3, C, 8); LP.cone(2.5, 3, 0x3a5aa8, s * 8.5, 10.5, 3, C, 8); }
  LP.cyl(3, 3.2, 13, SM, 0, 6.5, -2, C, 8); LP.cone(3.6, 4, 0x3a5aa8, 0, 15, -2, C, 8); LP.box(1.4, 1.8, .1, 0x1a1a2a, 0, 10.3, 1, C); LP.box(3, 4, .2, 0x6a3a1a, 0, 2, 3.9, C);
  thing('castle', C, { at: [cx, y0 - .3, cz], top: 16 });
  for (let k = -8; k <= 8; k += 2) solid(cx + k, cz + 3, 1.3); solid(cx, cz - 2, 3.4); for (const s of [-1, 1]) solid(cx + s * 8.5, cz + 3, 2.3); }
npc('king', { top: 0x8a2a5a, bottom: 0x3a2a4a, robe: true, hair: 0x6a5a4a, skin: 0xc89868, face: 3, beard: 0x6a5a4a }, [MV[0] + 3, MV[1] - 40], 0);
LP.cyl(.17, .2, .16, 0xf0c030, 0, .36, 0, npcs.king.npc.m.head, 6);
npc('soldier', { top: 0x8a2a2a, bottom: 0x3a3a3a, hair: 0x2a1a10, skin: 0xc89868, face: 5 }, [MV[0] - 3.5, MV[1] - 44], 0);
LP.cone(.32, .4, 0x9a9aa8, 0, .42, 0, npcs.soldier.npc.m.head, 6);
const MR = []; // the rocks: white, green, pink; a row to the north and a row to the south
for (const [side, dz] of [['north', -26], ['south', 18]]) ['white', 'green', 'pink'].forEach((colour, k) => {
  const x = MV[0] - 10 + k * 10, z = MV[1] + dz, c = { white: 0xf0f0ea, green: 0x5aa85a, pink: 0xe8a0c0 }[colour];
  const r = thing('stone', LP.rock(1.1, c), { at: [x, H(x, z) + .3, z], r: 1, top: 1.4, stand: .7 }); r.mr = { side, colour }; MR.push(r);
  r.onTap = t => { if (near(t, 3.5) && !bag.sword) { showName(`${word('push')} ?`, t.root, new THREE.Vector3(0, 1.8, 0), false); say(word('push')); } };
  r.onPush = t => { if (bag.sword) return; if (t.mr.side === 'north' && t.mr.colour === 'white') { Q.swordFound = 1; const s = new THREE.Group(); LP.box(.12, 1.4, .05, 0xd0d4dc, 0, .9, 0, s); LP.box(.5, .08, .1, 0x8a6a2a, 0, .25, 0, s); LP.box(.08, .3, .08, 0x6a4a2a, 0, .05, 0, s);
      const sw = thing('sword', s, { at: [x, z], top: 1.6, hit: .6 }); sw.onTap = () => { if (near(sw, 3)) { sw.root.visible = false; gotItem('sword'); } }; setTimeout(() => { sw.jig = 1; say(word('sword')); showName(word('sword') + ' !', sw.root, new THREE.Vector3(0, 1.7, 0), !known.has('sword')); known.add('sword'); }, 500); }
    else { pop(`${word('wrong')} !`, t.root.position.clone().setY(t.root.position.y + 2), 'no'); say(word('wrong')); } };
});
Object.assign(LINES, {
  ki_hello: [L('សួស្ដី ! ខ្ញុំ ស្ដេច ។', '', { wave: 1, pics: '👑' }), L('ដាវ …', '', { pics: '🗡️' }), L('ដាវ នៅ ក្រោម ថ្ម ស ។', '', { pics: '🗡️⬇️⚪🪨' }), L('ខាងជើង !', '', { pics: '⬆️🧭' }), L('រុញ !', '', { pics: '👐🪨' })],
  ki_after: [L('ដាវ ! ល្អ ណាស់ !', '', { happy: 1, pics: '🗡️👍' })],
  so_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ស្ដេច …', '', { pics: '👑', point: 'king' }), L('រមៀល !', '', { pics: '🌀', happy: 1 })],
});
vLines.king = () => bag.sword ? 'ki_after' : 'ki_hello'; vLines.soldier = 'so_hello';
for (let k = 0; k < 6; k++) { const x = MV[0] + rnd(-30, 30), z = MV[1] + rnd(-10, 40); if (!MR.some(r => Math.hypot(r.root.position.x - x, r.root.position.z - z) < 4)) { const h = thing('house', hut(0xd8d0c0, 0x6a6a7a), { at: [x, z], r: 2.1, top: 5.5 }); h.root.rotation.y = rnd(0, 6); } }
signpost(MV[0] - 2, MV[1] - 95, [['desertV', '🌵', Math.PI / 2]]);
// thorns across the pass to the desert: only a sword cuts them
const THORN = (() => { const P = PASSES[2]; let acc = 0, p = null; for (let i = 1; i < P.pts.length; i++) { if (acc + P.len[i - 1] >= P.thorns) { const t = (P.thorns - acc) / P.len[i - 1]; p = [lerp(P.pts[i - 1][0], P.pts[i][0], t), lerp(P.pts[i - 1][1], P.pts[i][1], t)]; break; } acc += P.len[i - 1]; }
  const g = new THREE.Group(), cs = []; for (let k = -6; k <= 6; k++) { for (let m = 0; m < 3; m++) { const b = LP.ball(1 + Math.random() * .4, 0x4a5a2a, k * 1.6 + rnd(-.4, .4), .8 + m * .7, rnd(-.6, .6), g, 5, 4); b.scale.y = .8; for (let n = 0; n < 3; n++) { const sp = LP.cone(.08, .5, 0x8a6a4a, b.position.x + rnd(-.8, .8), b.position.y + rnd(-.2, .6), b.position.z + rnd(-.8, .8), g, 3); sp.rotation.set(rnd(0, 3), 0, rnd(0, 3)); } }
    cs.push({ root: { position: new THREE.Vector3(p[0] + k * 1.6, H(p[0] + k * 1.6, p[1]), p[1]) }, r: 1.2, h: 3 }); }
  const t = thing('thorns', g, { at: p, top: 3 }); circles.push(...cs); t.cs = cs; return t; })();
function cutThorns() { if (Q.thornsCut) return; Q.thornsCut = 1; for (let k = 0; k < 30; k++) sparkle(THORN.root.position, 0x8aca5a); say(word('thorns')); for (const c of THORN.cs) circles.splice(circles.indexOf(c), 1); tween(500, k => THORN.root.scale.set(1, 1 - k, 1)).then(() => THORN.root.visible = false); }

// ================= 4. DESERT VILLAGE: great-grandpa needs exactly the litres he asks for. He gives you a spade.
const DV = BASIN.desertV.c;
{ const res = new THREE.Group(); LP.box(10, 1.4, .6, 0xc8a878, 0, .7, -5, res); LP.box(10, 1.4, .6, 0xc8a878, 0, .7, 5, res); LP.box(.6, 1.4, 10, 0xc8a878, -5, .7, 0, res); LP.box(.6, 1.4, 10, 0xc8a878, 5, .7, 0, res);
  const wat = LP.box(9.4, .1, 9.4, 0x3a8aa8, 0, .2, 0, res); wat.name = 'resWater'; thing('reservoir', res, { at: [DV[0] + 12, DV[1] - 8], top: 2 }); for (let k = -5; k <= 5; k += 2.5) { solid(DV[0] + 12 + k, DV[1] - 13, .6, 1.4); solid(DV[0] + 12 + k, DV[1] - 3, .6, 1.4); solid(DV[0] + 7, DV[1] - 8 + k, .6, 1.4); solid(DV[0] + 17, DV[1] - 8 + k, .6, 1.4); } }
{ const w = new THREE.Group(); LP.cyl(1.2, 1.3, 1, 0xa89878, 0, .5, 0, w, 10); LP.cyl(1, 1, .05, 0x1a3a4a, 0, .95, 0, w, 10); for (const s of [-1, 1]) LP.box(.12, 2.2, .12, 0x6a4a2a, s * 1.1, 1.1, 0, w); LP.box(2.4, .12, .12, 0x6a4a2a, 0, 2.2, 0, w); thing('water', w, { at: [DV[0] - 12, DV[1] + 6], r: 1.3, top: 1.2 }); }
for (let k = 0; k < 5; k++) { const j = new THREE.Group(); LP.cyl(.22, .16, .5, 0xb8784a, 0, .25, 0, j, 7); LP.cyl(.1, .14, .14, 0xb8784a, 0, .55, 0, j, 6); const t = thing('water', j, { at: [DV[0] - 9.5 + k * .7, DV[1] + 8.4], top: .8, hit: .4 }); forageable(t, 'water', 4); }
{ const c = new THREE.Group(); LP.box(1.4, .6, 2.2, 0x8a5a2a, 0, .9, 0, c); for (const s of [-1, 1]) { const w = LP.cyl(.5, .5, .1, 0x5a3a1a, s * .75, .5, 0, c, 8); w.rotation.z = Math.PI / 2; } LP.box(.08, .08, 1.4, 0x6a4a2a, 0, .9, 1.6, c); thing('cart', c, { at: [DV[0] + 4, DV[1] + 10], r: 1.2, top: 1.4 }); }
for (let k = 0; k < 5; k++) { const x = DV[0] + rnd(-36, 36), z = DV[1] + rnd(10, 40); const h = new THREE.Group(); LP.box(4, 2.6, 4, 0xd8b888, 0, 1.3, 0, h); LP.box(4.3, .3, 4.3, 0xb8966a, 0, 2.7, 0, h); LP.box(1, 1.6, .1, 0x4a3020, 0, .8, 2.02, h); thing('house', h, { at: [x, z], r: 2.6, top: 3 }); }
npc('ggpa', { top: 0xe8e0c8, bottom: 0x8a7a5a, robe: true, hair: 0xf0f0f0, skin: 0x8a5a38, face: 3, beard: 0xf0f0f0, staff: true }, [DV[0] + 4, DV[1] - 6], 0);
const LIT = ['eight', 'nine', 'ten'];
Q.litres = 8 + Math.floor(Math.random() * 3);
vLines.ggpa = () => {
  if (bag.spade) return 'gg_after';
  const want = word(LIT[Q.litres - 8]), have = bag.water || 0;
  if (have === Q.litres) { bag.water = 0; bagUI(); return [[L(`ទឹក ${want} លីត្រ ! ល្អ !`, '', { happy: 1, pics: '🫙✓' }), L('អាងទឹកភ្លៀង … ពេញ !', '', { pics: '💧', point: 'reservoir' }), L('យក ចប ។', '', { pics: '⛏️', give: 'spade' }), L('ជីក !', '', { pics: '⛏️🏜️' })], () => { gotItem('spade'); fillReservoir(); }]; }
  if (have) return [[L(`ទឹក ${num(have)} លីត្រ … ${word('wrong')} !`, '', { sad: 1, pics: '🫙❌' }), L(`${want} លីត្រ !`, '', { pics: '🫙' })], () => {}];
  return [[L('សួស្ដី ! ខ្ញុំ តាទួត ។', '', { wave: 1, pics: '👴👴' }), L('ក្ដៅ ណាស់ !', '', { pics: '☀️🥵' }), L('អាងទឹកភ្លៀង …', '', { pics: '💧🧱', point: 'reservoir' }), L(`ទឹក ${want} លីត្រ ។`, '', { pics: '🫙' }), L('យក ទឹក !', '', { pics: '✋🫙', point: 'water' })], () => {}];
};
Object.assign(LINES, { gg_after: [L('ជីក ! មាស … ប្រាក់ …', '', { pics: '⛏️🥇🥈' })] });
function fillReservoir() { const r = byWord.reservoir?.[0]; const w = r && r.obj.getObjectByName('resWater'); if (w) tween(1500, k => w.position.y = .2 + k); }
signpost(DV[0] + 40, DV[1] - 20, [['templeV', '🛕', Math.PI * .8]]);
const DIG = { Lh: 0 };
function digHere() {
  if (!bag.spade) return false;
  const P = PASSES[3], [d, s] = passNear(P, player.x, player.z);
  if (!Q0.sandDug && d < P.w + 4 && Math.abs(s - P.dune * P.L) < 20) { Q0.sandDug = true; for (let k = 0; k < 40; k++) sparkle(heroRoot.position, 0xe8d098); say(word('dig'));
    for (const C of [...chunks.values()]) { const cx = (C.i + .5) * CH, cz = (C.j + .5) * CH; if (Math.hypot(cx - player.x, cz - player.z) < 110) dropChunk(C); } streamTick(true); return true; }
  for (let k = 0; k < 10; k++) sparkle(heroRoot.position, 0xc8a878); say(word('dig'));
  const r = Math.random(), inDesert = Math.hypot(player.x - DV[0], player.z - DV[1]) < 300; const p = heroRoot.position.clone().add(new THREE.Vector3(Math.sin(player.face), 0, Math.cos(player.face)));
  if (inDesert && r < .25) spawnDrop(r < .1 ? 'gold' : 'silver', p); else if (r < .3) spawnDrop('money', p);
  return true;
}

// ================= 5. TEMPLE RUINS: great-great-grandma calls out numbers; light those statues in order. She gives you the lamp.
const TV = BASIN.templeV.c, FIRE = { x: TV[0] + 4, z: TV[1] + 14 };
{ const g = new THREE.Group(), S = 0x9a9078; // lotus towers like Angkor's
  for (const [x, z, s] of [[0, 0, 1.4], [-9, 4, 1], [9, 4, 1], [-9, -6, .9], [9, -6, .9]]) { for (let k = 0; k < 5; k++) LP.box((4 - k * .7) * s, 1.2 * s, (4 - k * .7) * s, S, x, (k * 1.2 + .6) * s, z, g); LP.cone(.6 * s, 2 * s, S, x, 7 * s, z, g, 6); }
  for (let k = 0; k < 8; k++) { const b = LP.box(1.4, .7, .9, S, rnd(-14, 14), .35, rnd(-12, 12), g); b.rotation.set(rnd(0, .4), rnd(0, 3), rnd(0, .4)); }
  thing('ruins', g, { at: [TV[0] - 10, TV[1] - 24], top: 11 }); for (const [x, z, r] of [[0, 0, 3], [-9, 4, 2], [9, 4, 2], [-9, -6, 2], [9, -6, 2]]) solid(TV[0] - 10 + x, TV[1] - 24 + z, r); }
// the great fire, and the numbered statues around it
{ const f = new THREE.Group(); LP.cyl(1.4, 1.8, 1.2, 0x7a7268, 0, .6, 0, f, 10); LP.cyl(1.2, 1.2, .1, 0x1a1210, 0, 1.22, 0, f, 10); FIRE.t = thing('fire', f, { at: [FIRE.x, FIRE.z], r: 1.8, top: 1.4 }); FIRE.flame = LP.fire(); FIRE.flame.scale.setScalar(2.2); FIRE.flame.position.y = 1.3; f.add(FIRE.flame); FIRE.flame.visible = false; }
const STAT = [];
for (let k = 0; k < 8; k++) { const n = 11 + k, a = k / 8 * Math.PI * 2, x = FIRE.x + Math.cos(a) * 9, z = FIRE.z + Math.sin(a) * 9, g = new THREE.Group();
  LP.box(1, 2, 1, 0x8a8270, 0, 1, 0, g); LP.ball(.45, 0x8a8270, 0, 2.4, 0, g, 6, 4); const pl = board(String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]), '🗿', 1.3); pl.position.set(0, 1.1, .53); g.add(pl);
  const fl = LP.fire(); fl.position.y = 2.9; fl.scale.setScalar(.7); fl.visible = false; g.add(fl);
  const t = thing('statue', g, { at: [x, z], r: .8, top: 3.4 }); t.root.rotation.y = -a - Math.PI / 2; t.n = n; t.flame = fl; t.onTap = tapStatue; STAT.push(t); }
const NUMW = { 11: 'n11', 12: 'n12', 13: 'n13', 14: 'n14', 15: 'n15', 16: 'n16', 17: 'n17', 18: 'n18' };
npc('gggma', { female: true, top: 0xe8e0d0, bottom: 0x6a5a6a, robe: true, hair: 0xf4f4f4, skin: 0x9a6a48, face: 3, staff: true }, [FIRE.x - 3, FIRE.z - 13], 0);
const TP = { seq: [], at: 0, on: false };
function newSeq() { const pool = [11, 12, 13, 14, 15, 16, 17, 18].sort(() => Math.random() - .5); TP.seq = pool.slice(0, 4); TP.at = 0; }
vLines.gggma = () => {
  if (bag.lamp) return 'gm3_after';
  newSeq(); TP.on = true; for (const s of STAT) s.flame.visible = false;
  return [[L('សួស្ដី ! ខ្ញុំ យាយលួត ។', '', { wave: 1, pics: '👵' }), L('ងងឹត ណាស់ !', '', { pics: '🌑' }), L('ភ្លើង !', '', { pics: '🔥', point: 'statue' }), L(word(NUMW[TP.seq[0]]) + ' !', '', { pics: '🗿🔥' })], () => {}];
};
Object.assign(LINES, { gm3_after: [L('ពន្លឺ ! ល្អ ណាស់ !', '', { happy: 1, pics: '🪔' }), L('ភ្លើង … មេឃ !', '', { pics: '🔥⬆️☁️', point: 'fire' })] });
function tapStatue(t) {
  if (!TP.on || bag.lamp || !near(t, 4)) return;
  const want = TP.seq[TP.at];
  if (t.n === want) { t.flame.visible = true; for (let k = 0; k < 8; k++) sparkle(t.root.position.clone().setY(t.root.position.y + 2.5), 0xffa040); TP.at++;
    if (TP.at < TP.seq.length) { setTimeout(() => { const w = word(NUMW[TP.seq[TP.at]]); showName(w + ' !', npcs.gggma.root, new THREE.Vector3(0, 2.4, 0), false); sayLine(w); }, 700); }
    else { TP.on = false; setTimeout(() => talk('gggma', [L('ពន្លឺ !', '', { happy: 1, pics: '✨' }), L('យក ចង្កៀង ។', '', { pics: '🪔', give: 'lamp' })], () => { gotItem('lamp'); lightFire(); }), 700); } }
  else { for (const s of STAT) s.flame.visible = false; showName(`${word('dark')} !`, npcs.gggma.root, new THREE.Vector3(0, 2.4, 0), false); sayLine(word('dark')); newSeq();
    setTimeout(() => { const w = word(NUMW[TP.seq[0]]); showName(w + ' !', npcs.gggma.root, new THREE.Vector3(0, 2.4, 0), false); sayLine(w); }, 1400); }
}
function lightFire() { Q.fireLit = 1; FIRE.flame.visible = true; for (let k = 0; k < 30; k++) sparkle(FIRE.t.root.position, 0xff8030); }
const embers = []; for (let k = 0; k < 14; k++) { const m = LP.ball(.12, LP.MB(0xffa040), FIRE.x, 0, FIRE.z, scene, 4, 3); m.visible = false; embers.push({ m, y: rnd(0, 150), a: rnd(0, 6) }); }
function fireTick(dt) { if (!Q.fireLit) return; const y0 = H(FIRE.x, FIRE.z);
  for (const e of embers) { e.y += dt * 14; if (e.y > 160) e.y = 0; e.m.visible = true; e.m.position.set(FIRE.x + Math.cos(e.a + e.y * .05) * 2, y0 + 2 + e.y, FIRE.z + Math.sin(e.a + e.y * .05) * 2); }
  const d = Math.hypot(player.x - FIRE.x, player.z - FIRE.z);
  if (player.glide && d < 14 && player.y < y0 + 160) { player.vy = 10; const k = Math.min(1, dt * 2.5); player.x += (FIRE.x - player.x) * k; player.z += (FIRE.z - player.z) * k; } }
for (let k = 0; k < 4; k++) foe('snake', [TV[0] + rnd(-30, 30), TV[1] + rnd(-30, 30)]);

// ================= 6. SKY VILLAGE: islands above the temple. The queen sings; sing it back.
const SKYY = H(FIRE.x, FIRE.z) + 150, ISL = [];
function island(x, z, r, y = SKYY) { const g = new THREE.Group(); const top = LP.cyl(r, r * .9, 1.2, 0x7ab04a, 0, -.6, 0, g, 12); const under = LP.cone(r * .9, r * 1.6, 0x8a7a6a, 0, -1.2 - r * .8, 0, g, 9); under.rotation.x = Math.PI;
  const t = thing('cloud', g, { at: [x, y, z], r, top: .1, stand: 0 }); t.float = true; ISL.push(t); return t; }
island(FIRE.x + 6, FIRE.z + 2, 16); island(FIRE.x + 30, FIRE.z - 18, 8, SKYY + 4); island(FIRE.x - 22, FIRE.z - 14, 7, SKYY - 2);
for (let k = 0; k < 6; k++) { const c = thing('cloud', LP.cloud(), { at: [FIRE.x + rnd(-50, 50), SKYY + rnd(-8, 12), FIRE.z + rnd(-50, 50)], top: 6 }); }
{ const pal = new THREE.Group(), W = 0xf4f0f8; for (const s of [-1, 1]) { LP.cyl(.6, .6, 6, W, s * 3, 3, 0, pal, 8); LP.cone(.9, 1.6, 0xd8b040, s * 3, 6.8, 0, pal, 8); } LP.box(6, 1.2, 1.2, W, 0, 5.6, 0, pal); thing('heaven', pal, { at: [FIRE.x + 6, SKYY, FIRE.z - 8], top: 7 }); }
const dirt = []; for (let k = 0; k < 5; k++) { const m = LP.ball(.5, 0x6a5038, 0, .2, 0, null, 6, 4); m.scale.y = .4; const x = FIRE.x + 6 + rnd(-9, 9), z = FIRE.z + 2 + rnd(-6, 9); const t = thing('dirty', m, { at: [x, SKYY + .05, z], top: .6, hit: .6 }); t.onTap = cleanIt; dirt.push(t); }
function cleanIt(t) { if (!near(t, 3) || !t.root.visible) return; t.root.visible = false; for (let k = 0; k < 10; k++) sparkle(t.root.position, 0xffffff); say(word('clean')); showName(word('clean') + ' !', heroRoot, new THREE.Vector3(0, 2.3, 0), !known.has('clean')); known.add('clean'); updateCount(); }
npc('queen', { female: true, top: 0xf0f0ff, bottom: 0xc8c0f0, robe: true, hair: 0xe8d070, skin: 0xf0c8a0, face: 4 }, [FIRE.x + 4, SKYY, FIRE.z - 4], 0);
LP.cyl(.16, .18, .16, 0xf0c030, 0, .36, 0, npcs.queen.npc.m.head, 6);
npc('prince', { top: 0x5a7ad8, bottom: 0xe8e0d0, hair: 0xe8d070, skin: 0xf0c8a0, face: 2 }, [FIRE.x + 9, SKYY, FIRE.z + 2], 0);
const SONGW = ['good', 'clean', 'sky', 'heart', 'sing', 'love'];
vLines.prince = () => dirt.some(d => d.root.visible) ? [[L('សួស្ដី !', '', { wave: 1 }), L('កខ្វក់ !', '', { sad: 1, pics: '🟤😞', point: 'dirty' }), L('ហេតុអ្វី ?', '', { pics: '❓' })], () => {}] : [[L('ស្អាត ! ល្អ !', '', { happy: 1, pics: '✨' })], () => {}];
vLines.queen = () => {
  if (bag.flute) return [[L('តន្ត្រី ! ល្អ ណាស់ !', '', { happy: 1, pics: '🪈🎶' })], () => {}];
  if (dirt.some(d => d.root.visible)) return [[L('សួស្ដី ! ខ្ញុំ មហាក្សត្រី ។', '', { wave: 1, pics: '👸' }), L('កខ្វក់ … ', '', { sad: 1, pics: '🟤', point: 'dirty' })], () => {}];
  const song = [...SONGW].sort(() => Math.random() - .5).slice(0, 3); let fail = false; window.__proto && (window.__proto.lastSong = song.map(w => word(w)));
  const asks = song.map((w, i) => { const opts = [w, ...SONGW.filter(x => x !== w).sort(() => Math.random() - .5).slice(0, 2)].sort(() => Math.random() - .5);
    return L(`♪ ${i + 1} ?`, '', { choose: opts.map(o => [o, '🎵']), onChoose: k => { if (k !== w) fail = true; } }); });
  return [[L('ស្អាត ! អរគុណ !', '', { happy: 1, pics: '✨' }), L('ច្រៀង !', '', { pics: '🎶' }), L(`♪ ${song.map(w => word(w)).join(' … ')} ♪`, '', { pics: '🎶' }), ...asks],
    () => setTimeout(() => talk('queen', fail ? [L(`${word('wrong')} ! ${word('again')} !`, '', { sad: 1 })] : [L('ល្អ ណាស់ !', '', { happy: 1, pics: '🎶' }), L('យក ខ្លុយ ។', '', { pics: '🪈', give: 'flute' })], fail ? null : () => gotItem('flute')), 300)];
};
function playMusic() { if (!bag.flute) return false; say(word('music')); for (let k = 0; k < 6; k++) setTimeout(() => pop('♪', heroRoot.position.clone().add(new THREE.Vector3(rnd(-1, 1), 2.4, rnd(-1, 1))), 'xp'), k * 150);
  for (const f of foes) if (alive(f) && dist2(f) < 18) { const F = f.foe; F.state = 'idle'; F.calm = 20; clearMark(F); f.jig = 1; } return true; }

// ---------------- you: made in the creator, seen from behind. Plain clothes: better ones are for buying later.
const SKINS = [0xf8dcc0, 0xf0c8a0, 0xe0b088, 0xc89868, 0xb08050, 0x946640, 0x74502e, 0x553820];
const HAIRC = [0x14100c, 0x3a2414, 0x6a4424, 0x9a6a30, 0xd0a860, 0xb8b4ac, 0x9a3020, 0x2a3060];
const HEADS = [[1, 1, 1], [1.1, .9, 1], [.9, 1.14, .95], [1.04, 1.12, 1.04], [.94, .94, .94], [1.12, 1, 1.06], [.96, 1.06, 1.08]]; // LP.person's head shapes
const ME0 = { body: 0, height: .5, build: .5, skin: 3, face: 0, hair: 0, hairC: 0, eye: 0, eyeSize: .5, eyeGap: .5, eyeY: .5, brow: 1, browY: .5, nose: 0, noseSize: .5, noseY: .5, mouth: 1, mouthSize: .5, mouthY: .5, ear: 0, earSize: .5 };
let me = { ...ME0 };
try { const j = JSON.parse(localStorage.getItem('proto-me2')); if (j) me = Object.assign(me, j); } catch (e) { }
const player = { x: 0, z: 4, y: H(0, 4), vy: 0, ground: true, glide: false, ride: null, yaw: 0, pitch: -.25, face: Math.PI, moving: 0 };
let hero = null, proxies = [];
const heroAnim = {}, heroRoot = new THREE.Group(); scene.add(heroRoot);
const heroBoat = boatModel(0x222226); heroBoat.position.y = -.25; heroBoat.visible = false; heroRoot.add(heroBoat);
const glider = (() => { const k = kiteShape(0xc83a2a); const rim = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), new THREE.MeshLambertMaterial({ color: 0xe8c040, flatShading: true })); rim.scale.set(1, 1.3, .08); rim.position.z = -.03; k.add(rim);
  k.rotation.x = -Math.PI / 2 + .25; for (const s of [-1, 1]) { const st = LP.box(.02, 2.2, .02, 0xe8e0c0, s * .5, -1.1, 0, k); st.rotation.z = s * .25; }
  k.scale.setScalar(.8); const t = thing('kite', k, { at: [0, 2.9, 0], top: .4, parent: heroRoot }); t.root.visible = false; return t; })();
// the front of LP.person's head (a six-sided double pyramid): how far forward its face is at a height y
function surf(y) { const r = y >= 0 ? lerp(.29, .02, y / .305) : y >= -.16 ? lerp(.29, .24, -y / .16) : lerp(.24, .06, (-y - .16) / .14); return r * .866; }
const DARK = 0x1a1010, LIPS = 0x7a3028;
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
const bas = c => new THREE.MeshBasicMaterial({ color: c });
function face(head, sk) {
  const F = new THREE.Group(); head.add(F);
  const add = (geo, mat, x, y, z, p = F) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  // eyes
  const es = lerp(.7, 1.4, me.eyeSize), eg = lerp(.065, .115, me.eyeGap), ey = lerp(-.03, .09, me.eyeY), ez = surf(ey) + .006;
  for (const s of [-1, 1]) {
    const E = new THREE.Group(); E.position.set(s * eg, ey, ez); E.scale.setScalar(es); F.add(E);
    if (me.eye === 0) add(new THREE.OctahedronGeometry(.042, 0), lam(DARK), 0, 0, 0, E);
    if (me.eye === 1) add(new THREE.OctahedronGeometry(.045, 0), lam(DARK), 0, 0, 0, E).scale.set(1.7, .65, .5);
    if (me.eye === 2) { add(new THREE.CircleGeometry(.05, 8), bas(0xf4f0e8), 0, 0, 0, E); add(new THREE.CircleGeometry(.026, 6), bas(DARK), 0, 0, .003, E); }
    if (me.eye === 3) add(new THREE.BoxGeometry(.085, .014, .01), bas(DARK), 0, 0, 0, E).rotation.z = s * .08;
    if (me.eye === 4) { add(new THREE.CircleGeometry(.06, 8), bas(0xf4f0e8), 0, 0, 0, E); add(new THREE.CircleGeometry(.038, 8), bas(0x2a1a14), 0, -.004, .003, E); add(new THREE.CircleGeometry(.012, 5), bas(0xffffff), .012, .012, .006, E); }
    // eyebrows
    const by = ey + lerp(.05, .11, me.browY), bz = surf(by) + .008, bc = me.hair === 2 ? 0x2a1a10 : HAIRC[me.hairC];
    if (me.brow === 1) add(new THREE.BoxGeometry(.08, .012, .012), bas(bc), s * eg, by, bz);
    if (me.brow === 2) add(new THREE.BoxGeometry(.09, .028, .014), bas(bc), s * eg, by, bz);
    if (me.brow === 3) add(new THREE.BoxGeometry(.09, .026, .014), bas(bc), s * eg, by, bz).rotation.z = -s * .32;
    if (me.brow === 4) { const a = add(new THREE.TorusGeometry(.045, .008, 3, 6, Math.PI * .8), bas(bc), s * eg, by - .03, bz); a.rotation.z = Math.PI * .1; }
  }
  // nose
  const ns = lerp(.7, 1.45, me.noseSize), ny = lerp(-.12, 0, me.noseY), nz = surf(ny), nc = new THREE.Color(sk).multiplyScalar(.86).getHex();
  let n;
  if (me.nose === 0) { n = add(new THREE.ConeGeometry(.045, .11, 3), lam(nc), 0, ny, nz); n.rotation.x = -.3; }
  if (me.nose === 1) { n = add(new THREE.ConeGeometry(.065, .15, 3), lam(nc), 0, ny, nz); n.rotation.x = -.3; }
  if (me.nose === 2) n = add(new THREE.SphereGeometry(.036, 6, 4), lam(nc), 0, ny, nz + .005);
  if (me.nose === 3) { n = add(new THREE.ConeGeometry(.04, .2, 4), lam(nc), 0, ny + .02, nz); n.rotation.x = -.25; }
  n.scale.setScalar(ns);
  // mouth
  const ms = lerp(.7, 1.4, me.mouthSize), my = lerp(-.2, -.09, me.mouthY), mz = surf(my) + .006;
  const M = new THREE.Group(); M.position.set(0, my, mz); M.scale.setScalar(ms); F.add(M);
  if (me.mouth === 0) add(new THREE.BoxGeometry(.1, .02, .012), bas(LIPS), 0, 0, 0, M);
  if (me.mouth === 1) add(new THREE.TorusGeometry(.045, .011, 3, 7, Math.PI), bas(LIPS), 0, .02, 0, M).rotation.z = Math.PI;
  if (me.mouth === 2) { add(new THREE.CircleGeometry(.042, 7), bas(0x3a1010), 0, 0, 0, M).scale.y = .7; add(new THREE.CircleGeometry(.022, 6), bas(0xc05050), 0, -.01, .002, M).scale.y = .6; }
  if (me.mouth === 3) add(new THREE.BoxGeometry(.05, .018, .012), bas(LIPS), 0, 0, 0, M);
  if (me.mouth === 4) add(new THREE.TorusGeometry(.045, .011, 3, 7, Math.PI), bas(LIPS), 0, -.025, 0, M);
  // ears: three flat triangles each
  const er = lerp(.7, 1.5, me.earSize), eg2 = new THREE.BufferGeometry();
  const P = me.ear === 0 ? [0, 0, 0, 0, .07, -.01, .05, .05, -.03, 0, 0, 0, .05, .05, -.03, .055, -.02, -.03, 0, 0, 0, .055, -.02, -.03, .015, -.07, -.01]
    : [0, 0, 0, 0, .06, -.01, .07, .13, -.05, 0, 0, 0, .07, .13, -.05, .05, -.02, -.03, 0, 0, 0, .05, -.02, -.03, .01, -.065, -.01];
  eg2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); eg2.computeVertexNormals();
  const em = lam(new THREE.Color(sk).multiplyScalar(.95).getHex(), { side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const e = add(eg2, em, s * .262, -.01, -.02); e.scale.set(s * er, er, er); }
  return { eg, ey, ez, ny, nz, my, mz, by: ey + lerp(.05, .11, me.browY) };
}
function hairOn(head) {
  if (me.hair === 2) return;
  const m = lam(HAIRC[me.hairC]), add = (geo, x, y, z) => { const h = new THREE.Mesh(geo, m); h.position.set(x, y, z); head.add(h); return h; };
  const cap = add(new THREE.SphereGeometry(.31, 6, 2, 0, Math.PI * 2, 0, Math.PI * .5), 0, .03, -.04); cap.rotation.x = -.6;
  if (me.hair === 1) add(new THREE.CapsuleGeometry(.2, .4, 2, 6), 0, -.22, -.15);
  if (me.hair === 3) add(new THREE.SphereGeometry(.13, 6, 4), 0, .25, -.2);
  if (me.hair === 4) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = add(new THREE.ConeGeometry(.07, .2, 4), Math.sin(a) * .16, .28, Math.cos(a) * .13 - .06); c.rotation.set(Math.cos(a) * .6, 0, -Math.sin(a) * .6); }
  if (me.hair === 5) add(new THREE.CylinderGeometry(.31, .34, .32, 7, 1, true, Math.PI * .32, Math.PI * 1.36), 0, -.08, -.02).material = lam(HAIRC[me.hairC], { side: THREE.DoubleSide });
  if (me.hair === 6) { const p = add(new THREE.CapsuleGeometry(.07, .3, 2, 5), 0, .02, -.33); p.rotation.x = .5; }
}
let faceInfo = null;
function buildHero() {
  if (hero) heroRoot.remove(hero.g);
  const sk0 = SKINS[me.skin];
  hero = LP.person({ female: me.body === 1, scale: lerp(.88, 1.12, me.height), top: wear.shirt ? CLOTHES.shirt : 0xe8e0d0, bottom: wear.pants ? CLOTHES.pants : 0xd8ccb0, skin: sk0, face: me.face });
  hero.b.scale.x *= lerp(.84, 1.2, me.build); hero.b.scale.z *= lerp(.9, 1.15, me.build);
  for (const c of [...hero.head.children]) { const t = c.geometry && c.geometry.type; if (t === 'BoxGeometry' || t === 'OctahedronGeometry' || t === 'ConeGeometry') hero.head.remove(c); }
  heroRoot.add(hero.g);
  const sk = new THREE.Color(sk0).lerp(new THREE.Color(0xffe2c4), .2).getHex();
  faceInfo = face(hero.head, sk); hairOn(hero.head);
  // tap targets on each part of the body
  proxies = []; const d = me.body === 1 ? .12 : 0, f = faceInfo;
  const add = (part, parent, x, y, z, r, sy = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), PROXY); m.position.set(x, y, z); m.scale.y = sy; m.userData.part = part; parent.add(m); proxies.push(m); };
  add('head', hero.head, 0, -.02, -.12, .25); add('face', hero.head, 0, -.06, .04, .19);
  for (const s of [-1, 1]) { add('eye', hero.head, s * f.eg, f.ey, f.ez + .02, .055 * lerp(.8, 1.3, me.eyeSize)); add('ear', hero.head, s * .3, -.01, -.03, .085 * lerp(.8, 1.4, me.earSize)); if (me.brow) add('brow', hero.head, s * f.eg, f.by, surf(f.by) + .02, .04); }
  add('nose', hero.head, 0, f.ny, f.nz + .03, .04 * lerp(.8, 1.3, me.noseSize)); add('mouth', hero.head, 0, f.my, f.mz + .02, .055);
  if (me.hair !== 2) add('hair', hero.head, 0, .25, -.02, .23);
  for (const a of hero.arms) { add('arm', a, 0, -.24, 0, .12, 1.8); add('hand', a, 0, -.58, 0, .09); }
  for (const l of hero.legs) add('leg', l, 0, -.2, 0, .14, 1.6);
  for (const k of hero.knees) { add('leg', k, 0, -.14, 0, .11, 1.4); add('foot', k, 0, -.37, .06, .1); }
  add('body', hero.b, 0, 1.15 + d, 0, .3, 1.5);
  attachStick(); dressHero();
}
buildHero();
const SPEED = 10, JUMP = 9, GRAV = 22, GALLOP = 18, HORSE_JUMP = 10;

// ---------------- tapping: jiggle, name, say
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(px, py, heroOnly) {
  ndc.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const roots = heroOnly ? [hero.g] : [heroRoot, ...things.map(t => t.root)];
  for (const h of ray.intersectObjects(roots, true)) {
    if (h.object.userData.part) return { part: h.object.userData.part, obj: h.object, point: h.point };
    if (heroOnly) continue;
    if (h.object.userData.inst) return { thing: h.object.userData.inst, point: h.point, inst: [h.object, h.instanceId] };
    let o = h.object, vis = true; while (o && !o.userData.thing) { if (!o.visible) vis = false; o = o.parent; }
    if (o && o.visible && vis) return { thing: o.userData.thing, point: h.point };
  }
  return null;
}
function tap(hit) {
  if (!hit) return;
  if (hit.part) return tapPart(hit);
  if (aiming) return doAct(aiming, hit.thing);
  let t = hit.thing; if (t.terrain) { const k = groundWord(hit.point.x, hit.point.z, hit.point.y); t = byWord[k]?.find(o => o.root.parent) || { key: k, root: scene, top: 0, still: true }; if (k !== 'grass' && !byWord[k]) byWord[k] = []; }
  if (hit.inst) jiggleInstance(...hit.inst);
  const w = word(t.key), first = !known.has(t.key);
  if (!t.still && !hit.inst) jiggle(t);
  showName(w, hit.inst || t.terrain || t.root === scene || hit.thing.terrain ? scene : t.root, hit.inst || hit.thing.terrain ? hit.point.clone().setY(hit.point.y + .3) : t.root.worldToLocal(hit.point ? hit.point.clone() : t.root.position.clone().setY(t.root.position.y + t.top)), first);
  say(w);
  if (first) { known.add(t.key); for (const o of byWord[t.key] || []) o.fade = .001; if (['grass', 'sand', 'snow', 'ground', 'mountain'].includes(t.key)) for (const o of byWord.grass) o.fade = .001; updateCount(); }
  if (t.onTap) setTimeout(() => t.onTap(t), 450);
  hint('');
  if (t.npc && !race && Math.hypot(t.root.position.x - player.x, t.root.position.z - player.z) < 8 && !talking) setTimeout(() => talkTo(t.npc.id), 700);
}
function tapPart(hit) {
  if (aiming) { const A = ACTS[aiming], k = aiming; aimAt(null); if (A.self && A.self() !== false) return; return nopeSelf(k); }
  if (!making) { const w = word('me'); showName(w, hero.head, new THREE.Vector3(0, .4, 0), !known.has('me')); say(w); if (!known.has('me')) { known.add('me'); updateCount(); } return; }
  const k = hit.part, w = word(k), first = !known.has(k);
  showName(w, hit.obj, new THREE.Vector3(), first); say(w);
  if (first) { known.add(k); updateCount(); }
  if (making) selectTab(PART_TAB[k], false);
}
function jiggle(t) { t.jig = 1; }
let heroJig = 0;

// the name card, right where you tapped, kept on screen
const cards = [];
function showName(w, anchor, local, first) {
  for (const c of cards) c.life = Math.min(c.life, 0);
  const el = document.createElement('div'); el.className = 'name' + (first ? ' new' : '');
  const rom = w.split(' ').map(x => ROM[x]).filter(Boolean).join(' ');
  el.innerHTML = `<b lang="${LANG}"></b>${rom ? '<i></i>' : ''}`; el.querySelector('b').textContent = w; if (rom) el.querySelector('i').textContent = rom;
  el.onpointerdown = e => { e.stopPropagation(); say(w); };
  document.body.appendChild(el); cards.push({ el, anchor, local, life: 3.2 });
}
const v3 = new THREE.Vector3();
function cardsTick(dt) {
  for (const c of cards) {
    c.life -= dt;
    v3.copy(c.local); c.anchor.localToWorld(v3); v3.project(camera);
    const vis = v3.z < 1 && c.life > 0, W = c.el.offsetWidth || 80, Hh = c.el.offsetHeight || 60;
    const x = clamp((v3.x * .5 + .5) * innerWidth, W / 2 + 8, innerWidth - W / 2 - 8), y = clamp((-v3.y * .5 + .5) * innerHeight - 18, Hh + 8, innerHeight - 8);
    c.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    c.el.style.opacity = vis ? Math.min(1, c.life * 2) : 0;
    if (c.life < -1) { c.el.remove(); c.dead = true; }
  }
  for (let i = cards.length - 1; i >= 0; i--) if (cards[i].dead) cards.splice(i, 1);
}
let lastK = -1;
function updateCount() {
  if (lastK >= 0 && known.size > lastK && typeof gainXP === 'function') gainXP(known.size - lastK); lastK = known.size;
  const all = Object.keys(WORDS).filter(k => byWord[k]).length;
  $('#count').innerHTML = `<b>${[...known].filter(k => byWord[k]).length}</b> / ${all} named`;
  const bw = new Set(BODY.map(word)), kb = new Set(BODY.filter(k => known.has(k)).map(word));
  $('#mcount').textContent = `${kb.size} / ${bw.size}`;
}
let hintT = 0;
function hint(s, force) { const h = $('#hint'); if (s) { h.textContent = s; h.style.opacity = 1; hintT = 6; } else if (hintT <= 0 || force) { h.style.opacity = 0; hintT = 0; } }

// ---------------- the character creator, like any RPG or Mii maker
// Tabs: each a word for a part of you, spoken when you tap it. Pictures of the choices, sliders for size
// and place, a dice for a surprise. Tap a part of yourself to jump to its tab and hear its name.
let making = false, makeYaw = 0, tab = 'body';
const svg = (inner, vb = '0 0 48 32') => `<svg viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
const PICS = {
  body: i => svg(i ? '<circle cx="24" cy="6" r="4"/><path d="M18 12h12l-3 8 4 10H17l4-10z"/>' : '<circle cx="24" cy="6" r="4"/><path d="M16 12h16l-2 18H18z"/>'),
  face: i => { const [sx, sy] = HEADS[i]; const p = [[0, -1], [.87, -.5], [.87, .5], [0, 1], [-.87, .5], [-.87, -.5]].map(([x, y]) => `${24 + x * 11 * sx},${16 + y * 13 * sy}`).join(' '); return svg(`<polygon points="${p}" fill="none" stroke-width="2.5"/>`); },
  hair: i => svg('<circle cx="24" cy="18" r="9" fill="none" stroke-width="2"/>' + ['<path d="M15 16a9 9 0 0 1 18 0z"/>', '<path d="M15 16a9 9 0 0 1 18 0v12h-3V18H18v10h-3z"/>', '', '<path d="M15 16a9 9 0 0 1 18 0z"/><circle cx="24" cy="5" r="4"/>', '<path d="M15 16l2-8 3 5 4-8 4 8 3-5 2 8z"/>', '<path d="M15 16a9 9 0 0 1 18 0v8h-3v-6H18v6h-3z"/>', '<path d="M15 16a9 9 0 0 1 18 0z"/><path d="M31 12q8 4 6 14l-3-1q1-7-4-10z"/>'][i]),
  brow: i => svg(['<path d="M8 16h12M28 16h12" stroke-width="1" stroke-dasharray="2 3"/>', '<path d="M8 16h12M28 16h12" stroke-width="2"/>', '<path d="M8 16h12M28 16h12" stroke-width="5"/>', '<path d="M8 13l12 5M28 18l12-5" stroke-width="4"/>', '<path d="M8 19q6-7 12 0M28 19q6-7 12 0" fill="none" stroke-width="2.5"/>'][i]),
  eye: i => svg([0, 1].map(k => { const x = 14 + k * 20; return ['<circle cx="X" cy="16" r="2.5"/>', '<ellipse cx="X" cy="16" rx="6" ry="2.2"/>', '<circle cx="X" cy="16" r="5" fill="none" stroke-width="1.6"/><circle cx="X" cy="16" r="2.4"/>', '<path d="MA 16h10" stroke-width="2"/>', '<circle cx="X" cy="16" r="6.5" fill="none" stroke-width="1.6"/><circle cx="X" cy="17" r="4"/><circle cx="B" cy="14.5" r="1.3" fill="#1a2a26"/>'][i].replace(/X/g, x).replace('A', x - 5).replace('B', x + 1.5); }).join('')),
  nose: i => svg(['<path d="M24 9l-5 13h10z"/>', '<path d="M24 5l-8 19h16z"/>', '<circle cx="24" cy="17" r="5"/>', '<path d="M24 3l-4 22h8z"/>'][i]),
  mouth: i => svg(['<path d="M14 16h20" stroke-width="3"/>', '<path d="M14 12q10 12 20 0" fill="none" stroke-width="3"/>', '<ellipse cx="24" cy="16" rx="8" ry="5"/>', '<path d="M19 16h10" stroke-width="3"/>', '<path d="M14 20q10-12 20 0" fill="none" stroke-width="3"/>'][i]),
  ear: i => svg(i ? '<path d="M20 26q-4-6 0-12l10-10-2 12q4 8-4 12z"/>' : '<path d="M20 26q-6-10 0-18q10-2 10 8q0 8-6 10z"/>'),
};
const SL = { up: '<path d="M24 4v24M17 11l7-7 7 7M17 21l7 7 7-7" fill="none" stroke-width="3"/>', size: '<path d="M10 22l12-12M10 12v10h10M38 10L26 22M38 20V10H28" fill="none" stroke-width="3"/>', wide: '<path d="M6 16h36M13 9l-7 7 7 7M35 9l7 7-7 7" fill="none" stroke-width="3"/>', tall: '<path d="M24 3v26M17 10l7-7 7 7M17 22l7 7 7-7" fill="none" stroke-width="3"/>', build: '<path d="M8 16h32M14 10l-6 6 6 6M34 10l6 6-6 6" fill="none" stroke-width="3"/>' };
const TABS = {
  body: [['styles', 'body', 2], ['slider', 'height', 'tall'], ['slider', 'build', 'build']],
  skin: [['swatch', 'skin', SKINS]],
  face: [['styles', 'face', 7]],
  hair: [['styles', 'hair', 7], ['swatch', 'hairC', HAIRC]],
  brow: [['styles', 'brow', 5], ['slider', 'browY', 'up']],
  eye: [['styles', 'eye', 5], ['slider', 'eyeSize', 'size'], ['slider', 'eyeGap', 'wide'], ['slider', 'eyeY', 'up']],
  nose: [['styles', 'nose', 4], ['slider', 'noseSize', 'size'], ['slider', 'noseY', 'up']],
  mouth: [['styles', 'mouth', 5], ['slider', 'mouthSize', 'size'], ['slider', 'mouthY', 'up']],
  ear: [['styles', 'ear', 2], ['slider', 'earSize', 'size']],
};
const PART_TAB = { head: 'face', face: 'face', eye: 'eye', brow: 'brow', ear: 'ear', nose: 'nose', mouth: 'mouth', hair: 'hair', arm: 'skin', hand: 'skin', leg: 'body', foot: 'body', body: 'body' };
const HEADISH = new Set(['face', 'hair', 'brow', 'eye', 'nose', 'mouth', 'ear']);
const saveMe = () => { try { localStorage.setItem('proto-me2', JSON.stringify(me)); } catch (e) { } };
let rebuildQ = false;
const rebuild = () => { if (rebuildQ) return; rebuildQ = true; requestAnimationFrame(() => { rebuildQ = false; buildHero(); saveMe(); }); };
$('#mtabs').innerHTML = Object.keys(TABS).map(k => `<button class="tab" data-t="${k}" lang="${LANG}">${word(k)}</button>`).join('');
$('#mtabs').querySelectorAll('.tab').forEach(b => b.onpointerdown = e => { e.stopPropagation(); selectTab(b.dataset.t, true); });
function selectTab(k, speakIt) {
  tab = k; if (speakIt) { say(word(k)); learnBody(k); }
  $('#mtabs').querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === k));
  $('#mtabs').querySelector(`[data-t="${k}"]`).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const mw = $('#mword'); mw.textContent = word(k); mw.onpointerdown = e => { e.stopPropagation(); say(word(k)); };
  const box = $('#mopts'); box.innerHTML = '';
  for (const [type, field, arg] of TABS[k]) {
    const row = document.createElement('div'); row.className = 'orow ' + type;
    if (type === 'styles') for (let i = 0; i < arg; i++) {
      const b = document.createElement('button'); b.className = 'opt pic' + (me[field] === i ? ' on' : ''); b.innerHTML = PICS[k](i); b.setAttribute('aria-label', `${k} ${i + 1}`);
      b.onpointerdown = e => { e.stopPropagation(); me[field] = i; rebuild(); row.querySelectorAll('.opt').forEach((o, j) => o.classList.toggle('on', j === i)); }; row.appendChild(b);
    }
    if (type === 'swatch') {
      if (field === 'hairC') { const lab = document.createElement('button'); lab.className = 'olab'; lab.lang = LANG; lab.textContent = word('colour'); lab.onpointerdown = e => { e.stopPropagation(); say(word('colour')); }; row.appendChild(lab); }
      arg.forEach((c, i) => { const b = document.createElement('button'); b.className = 'opt sw' + (me[field] === i ? ' on' : ''); b.style.background = '#' + c.toString(16).padStart(6, '0'); b.setAttribute('aria-label', `${field} ${i + 1}`);
        b.onpointerdown = e => { e.stopPropagation(); me[field] = i; rebuild(); row.querySelectorAll('.opt').forEach((o, j) => o.classList.toggle('on', j === i)); }; row.appendChild(b); });
    }
    if (type === 'slider') {
      row.innerHTML = `<span class="slic" ${arg === 'tall' ? `lang="${LANG}"` : ''}>${svg(SL[arg])}</span><input type="range" min="0" max="1" step="0.01" value="${me[field]}" aria-label="${field}">`;
      if (arg === 'tall') row.querySelector('.slic').onpointerdown = e => { e.stopPropagation(); say(word('tall')); };
      const r = row.querySelector('input'); r.addEventListener('pointerdown', e => e.stopPropagation()); r.addEventListener('input', () => { me[field] = +r.value; rebuild(); });
    }
    box.appendChild(row);
  }
}
function learnBody(k) { if (!known.has(k)) { known.add(k); updateCount(); } }
function openMaker() {
  making = true; document.body.classList.add('making'); makeYaw = 0;
  player.x = 0; player.z = 4; player.y = H(0, 4); glide(false);
  for (const c of cards) c.life = 0;
  selectTab(tab, false); updateCount();
}
function closeMaker() {
  making = false; document.body.classList.remove('making'); camera.clearViewOffset();
  saveMe(); player.face = Math.PI; player.yaw = 0; hint('Tap anything to learn its name');
}
$('#mdone').onpointerdown = e => { e.stopPropagation(); closeMaker(); };
$('#mdice').onpointerdown = e => { e.stopPropagation();
  const r = n => Math.floor(Math.random() * n);
  Object.assign(me, { body: r(2), height: Math.random(), build: Math.random(), skin: r(SKINS.length), face: r(7), hair: r(7), hairC: r(HAIRC.length), eye: r(5), eyeSize: Math.random(), eyeGap: Math.random(), eyeY: Math.random(), brow: r(5), browY: Math.random(), nose: r(4), noseSize: Math.random(), noseY: Math.random(), mouth: r(5), mouthSize: Math.random(), mouthY: Math.random(), ear: r(2), earSize: Math.random() });
  buildHero(); saveMe(); say(word('me')); selectTab(tab, false); };
$('#mebtn').onpointerdown = e => { e.stopPropagation(); say(word('me')); openMaker(); };
$('#mebtn').textContent = word('me');
$('#voice').onpointerdown = e => { e.stopPropagation(); cycleVoice(); };
// where the character sits on screen beside the creator's panels
function makerCamera(dt) {
  const hs = lerp(.88, 1.12, me.height) * (me.body ? 1 : 1.1), headish = HEADISH.has(tab), land = innerWidth > innerHeight;
  const ty = player.y + (headish ? 1.8 + (me.body ? .12 : 0) : 1.0) * hs, D = (headish ? 1.25 : 3.6) * (land ? 1 : 1.55);
  camera.position.lerp(v3.set(player.x, ty + .05, player.z + D), Math.min(1, dt * 6)); camera.lookAt(player.x, ty, player.z);
  const W = innerWidth, Hh = innerHeight, tabsW = land ? 96 : 0, panelW = land ? Math.min(W * .46, 460) : 0;
  const cx = land ? (tabsW + (W - panelW)) / 2 : W / 2, cy = land ? Hh / 2 : Hh * .25;
  camera.setViewOffset(W, Hh, W / 2 - cx, Hh / 2 - cy, W, Hh);
}

// ---------------- language
$('#langs').innerHTML = Object.entries(LANGS).map(([k, v]) => `<button data-l="${k}" aria-pressed="${k === LANG}" style="font-family:${v.font}">${v.name}</button>`).join('');
$('#langs').querySelectorAll('button').forEach(b => b.onpointerdown = e => { e.stopPropagation(); try { localStorage.setItem('proto-lang', b.dataset.l); } catch (x) { } const u = new URL(location.href); u.searchParams.set('lang', b.dataset.l); location.href = u.href; });

// ---------------- controls: left stick (touch) / WASD, jump (button / Space), drag to look, tap to name
const input = { jx: 0, jy: 0, keys: {} };
addEventListener('keydown', e => { input.keys[e.code] = true; if (e.code === 'Space' && !making) { e.preventDefault(); jump(); } });
addEventListener('keyup', e => input.keys[e.code] = false);
addEventListener('blur', () => { input.keys = {}; input.jx = input.jy = 0; });
const joy = $('#joy'), knob = joy.querySelector('i'); let joyId = null;
joy.addEventListener('pointerdown', e => { e.stopPropagation(); joyId = e.pointerId; joy.setPointerCapture(e.pointerId); moveJoy(e); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) moveJoy(e); });
const endJoy = e => { if (e.pointerId !== joyId) return; joyId = null; input.jx = input.jy = 0; knob.style.transform = ''; };
joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);
function moveJoy(e) { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } input.jx = x; input.jy = y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; }
let glideHinted = false;
function jump() {
  if (race || fading) return;
  if (player.crawl) return setCrawl(false);
  if (!making) learnAct('jump');
  if (player.ride) { if (player.ground) { player.vy = HORSE_JUMP; player.ground = false; } return; }
  if (player.ground) { player.vy = JUMP; player.ground = false; if (!glideHinted) { glideHinted = true; setTimeout(() => !player.ground && bag.kite && hint('Jump again in the air to open your kite'), 250); } return; }
  if (!bag.kite) { if (!glideHinted2) { glideHinted2 = true; hint('No kite yet: the queen bee has one'); } return; }
  glide(!player.glide);
}
let glideHinted2 = false;
function mount() {
  if (player.ride) { // get down beside the horse
    const h = player.ride; player.ride = null; say(word('getoff')); learnAct('getoff');
    const a = h.root.rotation.y + Math.PI / 2; let x = player.x + Math.sin(a) * 1.4, z = player.z + Math.cos(a) * 1.4;
    if (blocked(x, z, player.y)) { x = player.x - Math.sin(a) * 1.4; z = player.z - Math.cos(a) * 1.4; }
    player.x = x; player.z = z; player.y = floorAt(x, z, player.y + 1); hero.g.position.set(0, 0, 0); hero.g.rotation.set(0, 0, 0); rideBtn();
    return;
  }
  if (dist2(horse) > 3.2) return;
  say(word('ride')); learnAct('ride'); glide(false); player.ride = horse; player.x = horse.root.position.x; player.z = horse.root.position.z; player.face = horse.root.rotation.y;
  if (!known.has('horse')) { known.add('horse'); for (const o of byWord.horse) o.fade = .001; updateCount(); }
  rideBtn();
}
const dist2 = t => Math.hypot(t.root.position.x - player.x, t.root.position.z - player.z);
let rideShown = null;
function rideBtn() {
  const show = !making && (player.ride || dist2(horse) < 3.2), k = player.ride ? 'getoff' : 'ride', key = show ? k : '';
  if (key === rideShown) return; rideShown = key;
  const b = $('#ride'); b.classList.toggle('show', !!show); b.textContent = show ? word(k) : '';
}
$('#ride').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); mount(); });
addEventListener('keydown', e => { if (e.code === 'KeyE' && !making) mount(); });
function glide(on) { player.glide = on; glider.root.visible = on; if (on) { player.vy = Math.max(player.vy, -1); hint('', true); } }
const looks = new Map();
renderer.domElement.addEventListener('pointerdown', e => { looks.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0 }); renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', e => { const l = looks.get(e.pointerId); if (!l) return; const dx = e.clientX - l.x, dy = e.clientY - l.y; l.x = e.clientX; l.y = e.clientY; l.moved += Math.abs(dx) + Math.abs(dy);
  if (making) { makeYaw += dx * .01; return; }
  player.yaw -= dx * .006; player.pitch = clamp(player.pitch - dy * .005, -1.1, .6); });
const endLook = e => { const l = looks.get(e.pointerId); looks.delete(e.pointerId); if (l && l.moved < 10 && e.type === 'pointerup') tap(pick(e.clientX, e.clientY, making)); };
renderer.domElement.addEventListener('pointerup', endLook); renderer.domElement.addEventListener('pointercancel', endLook);

// what's under you, and what stops you: hills underfoot; stones, stumps, the chair and the crag top to stand on; the cliffs
function floorAt(x, z, y) {
  let f = H(x, z);
  if (bag.boat) { const w = waterAt(x, z); if (w != null && f < w - .4 && !player.ride) f = Math.max(f, w - .1); }
  if (onBridge(x, z) && y >= deckY(x) - .5) f = Math.max(f, deckY(x));
  for (const c of [...circles, ...nearChunkCircles(x, z)]) if (c.stand != null) { const p = c.root.position; if (Math.hypot(x - p.x, z - p.z) < c.r + .1) { const top = p.y + c.stand; if (y >= top - .35) f = Math.max(f, top); } }
  const a = Math.atan2(z - CRAG.z, x - CRAG.x); if (Math.hypot(x - CRAG.x, z - CRAG.z) < cragR(a) && y >= CRAG.top - .5) f = Math.max(f, CRAG.top);
  for (const [xa, xb, za, zb] of DOCKS) if (x > xa && x < xb && z > za && z < zb && y >= SEA + .9) f = Math.max(f, SEA + 1.4);
  return f;
}
const onDock = (x, z) => DOCKS.some(([xa, xb, za, zb]) => x > xa && x < xb && z > za && z < zb);
function blocked(x, z, y) {
  const me_r = player.ride ? .8 : .3;
  for (const c of [...circles, ...nearChunkCircles(x, z)]) { if (c === boat || c === player.ride || (c.root.visible === false)) continue; const p = c.root.position, dn = Math.hypot(x - p.x, z - p.z); if (dn < c.r + me_r) {
    if (c.float && y < p.y - 2) continue; // under a floating island
    if (c.stand != null && y >= p.y + c.stand - .35) continue;
    if (y >= p.y + (c.h ?? c.top ?? 99) * (c.root.scale ? c.root.scale.y : 1)) continue; // flying over it
    if (dn >= Math.hypot(player.x - p.x, player.z - p.z)) continue; // stepping out of it
    return true; } }
  const a = Math.atan2(z - CRAG.z, x - CRAG.x); if (Math.hypot(x - CRAG.x, z - CRAG.z) < cragR(a) + .35 && y < CRAG.top - .5) return true;
  const g = H(x, z), w = waterAt(x, z);
  if (w != null && g < w - .7 && !onDock(x, z) && (!bag.boat || player.ride) && y < w + .5) return true; // deep water: you need the boat
  if (y < g + 1 && g > H(player.x, player.z) + .02 && slopeAt(x, z) > 1.8) return true; // a cliff: too steep to climb
  return false;
}

// ---------------- each frame
let last = performance.now(), T = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  let mx = input.jx, mz = input.jy; const k = input.keys;
  if (k.KeyW || k.ArrowUp) mz -= 1; if (k.KeyS || k.ArrowDown) mz += 1; if (k.KeyA || k.ArrowLeft) mx -= 1; if (k.KeyD || k.ArrowRight) mx += 1;
  const l = making || race || fading ? 0 : Math.hypot(mx, mz);
  // run (or glide)
  let dx = 0, dz = 0;
  if (l > .05) { const sp = (player.ride ? GALLOP : player.glide ? 12 : player.crawl ? CRAWL * (1 + ST.sneak * .2) : SPEED * (player.run ? 1.55 : 1) * (1 + ST.spd * .08)) * Math.min(1, l) / l * dt, c = Math.cos(player.yaw), s = Math.sin(player.yaw); dx = (mx * c + mz * s) * sp; dz = (-mx * s + mz * c) * sp; player.face = Math.atan2(dx, dz); player.moving = Math.min(1, l) * 1.5; }
  else if (player.glide) { dx = Math.sin(player.face) * 8 * dt; dz = Math.cos(player.face) * 8 * dt; }
  player.lastMove = l;
  if (player.roll > 0) { player.roll -= dt; dx = Math.sin(player.face) * 15 * dt; dz = Math.cos(player.face) * 15 * dt; if (player.roll <= 0) { hero.g.rotation.x = 0; hero.g.position.set(0, 0, 0); } }
  if (knock.x || knock.z) { dx += knock.x * dt; dz += knock.z * dt; const kd = Math.exp(-7 * dt); knock.x *= kd; knock.z *= kd; if (Math.hypot(knock.x, knock.z) < .2) knock.x = knock.z = 0; }
  if (dx || dz) for (let i = 0; i < 3; i++) { const sx = dx / 3, sz = dz / 3; if (!blocked(player.x + sx, player.z, player.y)) player.x += sx; if (!blocked(player.x, player.z + sz, player.y)) player.z += sz; }
  // jump, fall, glide (in a fight, the moves place you)
  player.vy -= GRAV * dt; if (player.glide) player.vy = Math.max(player.vy, -2.2);
  player.y += player.vy * dt;
  { const fl = floorAt(player.x, player.z, player.y);
    if (player.y <= fl) { player.y = fl; player.vy = 0; player.ground = true; if (player.glide) glide(false); }
    else if (player.y - fl > .25) player.ground = false; }
  // the horse under you, or standing where you left it
  if (player.ride) {
    const h = player.ride; h.root.position.set(player.x, player.y, player.z);
    let ry = player.face - h.root.rotation.y; while (ry > Math.PI) ry -= 2 * Math.PI; while (ry < -Math.PI) ry += 2 * Math.PI; h.root.rotation.y += ry * Math.min(1, dt * 8);
    LP.animLimbs(horseLP, player.ground ? clamp(player.moving, 0, 1.5) * 1.3 : 0, dt, horseAnim);
    if (!player.ground) horseLP.legs.forEach((g, i) => g.rotation.x = i < 2 ? -.6 : .6);
  } else LP.animLimbs(horseLP, 0, dt, horseAnim);
  rideBtn();
  // the hero
  heroRoot.position.set(player.x, player.y + (player.ride ? SADDLE - .82 * lerp(.88, 1.12, me.height) * (me.body ? 1 : 1.1) : 0), player.z);
  const faceTo = making ? makeYaw : player.face;
  let dy = faceTo - heroRoot.rotation.y; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; heroRoot.rotation.y += dy * Math.min(1, dt * 14);
  if (player.ride) { heroRoot.rotation.y = player.ride.root.rotation.y; hero.legs.forEach((g, i) => { g.rotation.x = -1.2; g.rotation.z = (i ? -1 : 1) * .45; }); hero.knees.forEach(k => k.rotation.x = 1.3); hero.arms.forEach(a => a.rotation.x = -.7); hero.g.position.y = Math.abs(Math.sin(T * 9)) * .06 * Math.min(1, player.moving); player.moving = 0; }
  else { hero.legs.forEach(g => g.rotation.z = 0); LP.animLimbs(hero, player.ground ? player.moving : 0, dt, heroAnim); player.moving = 0; }
  if (player.glide) { hero.arms.forEach(a => a.rotation.x = -2.9); hero.legs.forEach((g, i) => g.rotation.x = Math.sin(T * 3 + i * 3) * .2); }
  else if (!player.ground) { hero.legs.forEach((g, i) => g.rotation.x = i ? -.5 : .6); hero.arms.forEach(a => a.rotation.x = -1); }
  heroCombat(dt); crawlPose(T);
  if (glider.root.visible) glider.obj.rotation.z = Math.sin(T * 1.7) * .06;
  // camera: behind on a boom; in the creator, in front, closer to the face when a face part is chosen
  if (making) makerCamera(dt);
  else if (race) { camera.position.lerp(v3.set(sx(8) + 4.5, wy(8) + 3.6, 8.5), Math.min(1, dt * 3)); camera.lookAt(sx(2.5), wy(2.5) + .2, 2.5); }
  else {
    const p = clamp(player.pitch, -1.1, .6), hx = player.x, hy = player.y + (player.ride ? 2.6 : player.crawl ? .9 : 1.6), hz = player.z;
    const D = player.ride ? 8.5 : 6.5, bx = Math.sin(player.yaw) * Math.cos(p), bz = Math.cos(player.yaw) * Math.cos(p), by = -Math.sin(p);
    let cx = hx + bx * D, cy = hy + by * D, cz = hz + bz * D; cy = Math.max(cy, H(cx, cz) + .5);
    camera.position.set(cx, cy, cz); camera.lookAt(hx, hy + .2, hz);
  }
  SKY.position.copy(camera.position); if (!making) occlude(dt);
  // things: colour coming back, jiggles (the land itself doesn't move)
  for (const t of things) {
    if (t.fade) { t.fade = Math.min(1, t.fade + dt * 1.6); paint(t, t.fade); if (t.fade >= 1) t.fade = 0; }
    if (t.still) continue;
    let sx = t.base.x, sy = t.base.y, sz = t.base.z;
    if (t.jig > 0) { t.jig = Math.max(0, t.jig - dt * 1.7); const j = t.jig, w = Math.sin((1 - t.jig) * 22) * j; sy *= 1 + w * .09; sx *= 1 - w * .05; sz *= 1 - w * .05; t.root.rotation.z = Math.sin((1 - t.jig) * 17) * j * .035; } else if (t.root.rotation.z) t.root.rotation.z = 0;
    t.root.scale.set(sx, sy, sz);
  }
  // little lives
  for (const b of bees) { b.ph += dt * 2; const hx2 = b.home[0] + Math.cos(b.ph) * 1.1, hz2 = b.home[1] + Math.sin(b.ph * 1.3) * 1.1; b.root.position.set(hx2, H(hx2, hz2) + .9 + Math.sin(b.ph * 2.3) * .3, hz2); b.root.rotation.y = -b.ph; }
  for (const w of walkers) { const W = w.walk; W.t -= dt; if (W.t <= 0) { W.t = rnd(1.5, 4); W.go = Math.random() < .6; W.a += rnd(-1.5, 1.5); }
    const q = w.root.position; if (W.go && !w.jig) { const nx = q.x + Math.sin(W.a) * W.sp * dt, nz = q.z + Math.cos(W.a) * W.sp * dt; if (nx > W.area[0][0] && nx < W.area[0][1] && nz > W.area[1][0] && nz < W.area[1][1]) { q.x = nx; q.z = nz; } else W.a += Math.PI; w.root.rotation.y = W.a; }
    q.y = H(q.x, q.z); if (W.lp) LP.animLimbs(W.lp, W.go ? .7 : 0, dt, W); }
  boat.root.position.y = WATER_Y - .05 + Math.sin(T * 1.3) * .05;
  skyKite.root.position.y = 26 + Math.sin(T * .7) * 1.2; skyKite.obj.rotation.z = Math.sin(T * .9) * .2;
  pond.obj.material.map.offset.set(T * .02, T * .01);
  if (hintT > 0) { hintT -= dt; if (hintT <= 0) $('#hint').style.opacity = 0; }
  forageTick(dt); npcTick(dt, T); raceTick(dt, T); foeTick(dt, T); dropsTick(dt); bearTick(dt, T); tutTick(); streamTick(); instTick(dt); mazeTick(); fireTick(dt); villageTick();
  if (!fading && gorgeAt(player.x, player.z) && player.y < -8) { const P = PASSES[0], G = P.gorge; let acc = 0, q = P.pts[0]; for (let i = 1; i < P.pts.length; i++) { if (acc + P.len[i - 1] >= G.s - G.half - 6) { const t2 = (G.s - G.half - 6 - acc) / P.len[i - 1]; q = [lerp(P.pts[i - 1][0], P.pts[i][0], t2), lerp(P.pts[i - 1][1], P.pts[i][1], t2)]; break; } acc += P.len[i - 1]; } S.inv = 0; hurtMe(1, q[0], q[1] - 5); travel(q[0], q[1], 0, Math.PI); }
  { const w = waterAt(player.x, player.z), on = !!(bag.boat && w != null && H(player.x, player.z) < w - .4 && !player.ride && player.y < w + .3); if (on !== !!player.boat) { player.boat = on; heroBoat.visible = on; } }
  if (riverWater) riverWater.obj.material.map.offset.set(T * .04, T * .01); riverBoats.forEach((b, i) => b.root.position.y = RIVER_Y + Math.sin(T * 1.2 + i * 2) * .07);
  for (const sp of sparks) { sp.life -= dt; sp.m.position.y += sp.v * dt; sp.m.scale.setScalar(Math.max(.01, sp.life)); if (sp.life <= 0 && sp.m.parent) scene.remove(sp.m); }
  for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);
  for (const t2 of things) if (t2.shake > 0) { t2.shake -= dt; t2.root.rotation.y += Math.sin(t2.shake * 40) * .05; }
  if (!race && fishT) { fishT.hop -= dt; if (fishT.hop <= 0 && fishT.hop > -1.2) { fishT.root.visible = true; const k = -fishT.hop / 1.2; fishT.root.position.set(5.5 + k * 2.5, WATER_Y + Math.sin(Math.PI * k) * 1.4, -12.5); fishT.root.rotation.x = -1.6 + k * 3.2; } else if (fishT.hop <= -1.2) { fishT.root.visible = false; fishT.hop = rnd(4, 9); } } stream.obj.material.map.offset.set(0, -T * .28);
  cardsTick(dt);
  renderer.render(scene, camera);
}
for (const k of ['jump', 'punch', 'crawl']) known.add(k);
updateCount(); voiceStatus(); heartsUI(); xpUI(); slotsUI();
streamTick(true);
let hadMe = false; try { hadMe = !!localStorage.getItem('proto-me2'); } catch (e) { }
if (!hadMe) openMaker(); else hint('Tap anything to learn its name');
requestAnimationFrame(frame);
window.__proto = { chunks, streamTick, H, shape, BASIN, BASINS, PASSES, passNear, MZ, openMaze, RB, MR, STAT, TP, THORN, Q0, digHere, playMusic, gotItem, ISL, FIRE, waterAt, slopeAt, groundWord, dirt, cutThorns, travel, chooseAct, learned, get aiming() { return aiming; }, openSlots, assign, useSlot, get SLOTS() { return SLOTS; }, roll, setRun, attack, ST, XP, gainXP, setCrawl, statsUI, foes, S, bear, B, wear, attack, drops, spawnDrop, get fading() { return fading; }, openShop, raceResult, pullBear, occFaded, knock, hurtMe, setWear, bagUI, get bagSel() { return bagSel; }, bag, Q, npcs, talkTo, nextLine, get talking() { return talking; }, take, nearForage, dropSticks, get race() { return race; }, sx, BR, deckY, onBridge, forage, horse, mount, get ride() { return player.ride; }, camera, things, tap, pick, known, player, byWord, say, jump, H, openMaker, closeMaker, selectTab, get me() { return me; }, get tab() { return tab; }, cycleVoice, get mode() { return mode; }, CLIPS, get voice() { return voice; }, get making() { return making; }, proxies: () => proxies, CRAG, HILL, glider };
