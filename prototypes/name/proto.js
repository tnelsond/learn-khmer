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
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, .05, 400);
function resize() { renderer.setPixelRatio(Math.min(1, 270 / Math.min(innerWidth, innerHeight))); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
resize(); addEventListener('resize', resize);
scene.fog = new THREE.Fog(0xb8d0d8, 40, 190);
scene.add(new THREE.HemisphereLight(0xdcecff, 0x6a7a4a, 1.6));
const sunL = new THREE.DirectionalLight(0xfff0d0, 1.5); sunL.position.set(30, 50, 20); scene.add(sunL);
let SKY;
{ const g = new THREE.SphereGeometry(300, 10, 8), c = [], top = new THREE.Color(0x5a90c8), hor = new THREE.Color(0xc8dce0), tmp = new THREE.Color();
  for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 300; tmp.copy(hor).lerp(top, Math.max(0, Math.min(1, y * 1.8))); c.push(tmp.r, tmp.g, tmp.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); SKY = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })); scene.add(SKY); }
const stoneTex = LP.texture((c, n) => { c.fillStyle = '#9a968c'; c.fillRect(0, 0, n, n); for (let i = 0; i < 70; i++) { const v = 110 + Math.random() * 80 | 0; c.fillStyle = `rgb(${v},${v - 3},${v - 10})`; c.fillRect(Math.random() * n | 0, Math.random() * n | 0, 3 + Math.random() * 6 | 0, 2 + Math.random() * 3 | 0); } });

// ---------------- the land: hills you can climb everywhere; what you can't climb is sheer stone
const HILL = [-14, -40, 16, 9]; // a big round hill: x, z, height, spread
const rawH = (x, z) => 2.6 * Math.sin(x * .045 + 1) * Math.cos(z * .05) + 1.5 * Math.sin(x * .11 + z * .07) + .6 * Math.sin(x * .23 - z * .19)
  + HILL[2] * Math.exp(-((x - HILL[0]) ** 2 + (z - HILL[1]) ** 2) / (2 * HILL[3] ** 2)) + Math.max(0, Math.hypot(x, z) - 50) * .25;
const POND = [7, -13], FLAT = [[POND[0], POND[1], 4.5, rawH(...POND) - .9], [0, 4, 3, rawH(0, 4)], [-9, -14, 3.5, rawH(-9, -14)], [-8, 16, 3.2, rawH(-8, 16)]];
function H(x, z) { if (x * x + z * z > 62500) { const zi = zoneOf(x, z); return zi < 0 ? -4 : zoneH(zi, x, z); } let h = rawH(x, z); for (const [px, pz, r, lvl] of FLAT) { const k = smooth(clamp((Math.hypot(x - px, z - pz) - r) / 7, 0, 1)); h = lvl + (h - lvl) * k; }
  const d = Math.abs(x - (28 + 6 * Math.sin(z * .05))); if (d < 5) h -= 2.2 * smooth(1 - d / 5); return h; }
const WATER_Y = FLAT[0][3] + .55;
// the ring of cliffs at the edge, and a flat-topped crag beside the big hill
const GAPS0 = [-.16, 1.75, -1.48, Math.PI]; // passes through the cliffs (see GAPS)
const ZR = 30, ZC = GAPS0.map(a => [Math.cos(a) * 420, Math.sin(a) * 420]); // the four villages, far off, through the gates
const zoneOf = (x, z) => { if (x * x + z * z < 250 * 250) return -1; for (let i = 0; i < 4; i++) if ((x - ZC[i][0]) ** 2 + (z - ZC[i][1]) ** 2 < 4900) return i; return -1; };
const RIVER_Y = -1.3, DOCK_Y = .35; let riverWater = null; const riverBoats = [];
function zoneH(i, x, z) {
  const lx = x - ZC[i][0], lz = z - ZC[i][1], l = Math.hypot(...ZC[i]), ex = -ZC[i][0] / l, ez = -ZC[i][1] / l, al = lx * ex + lz * ez, d = Math.hypot(lx, lz);
  let h = .45 * Math.sin(lx * .17 + i) * Math.cos(lz * .14) + .3 * Math.sin(lx * .31 - lz * .23);
  if (i === 2) h = h * 1.6 + Math.max(0, -al - 4) * .32;
  if (i === 1) { h *= .6; if (al < -7) h -= 2.6 * smooth(clamp((-al - 7) / 4, 0, 1)); }
  if (i === 3) h *= .5;
  return h + Math.max(0, d - ZR + 2) * .7;
}
const ringR = a => 63 + 3 * Math.sin(a * 5) + 1.6 * Math.sin(a * 11 + 1) + .8 * Math.sin(a * 23);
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
  root.traverse(m => { if (m.isMesh && m.material && !m.userData.proxy) { const one = x => { x = x.clone(); if (x.color) mats.push([x, x.color.clone()]); return x; }; m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); } });
  if (o.hit) { const p = new THREE.Mesh(new THREE.SphereGeometry(o.hit, 8, 6), PROXY); p.userData.proxy = true; p.position.y = o.hitY ?? o.hit * .6; root.add(p); }
  const t = { key, root, obj, mats, base: root.scale.clone(), jig: 0, top: o.top ?? 2, r: o.r || 0, stand: o.stand, still: o.still };
  root.userData.thing = t; things.push(t); (byWord[key] ||= []).push(t);
  if (t.r) circles.push(t);
  paint(t, known.has(key) ? 1 : 0); return t;
}
function paint(t, k) { for (const [m, c] of t.mats) { const l = c.r * .3 + c.g * .59 + c.b * .11; GREY.setRGB(l * .9 + .08, l * .9 + .08, l * .9 + .1); m.color.copy(GREY).lerp(c, k); } }

{ const g = new THREE.PlaneGeometry(200, 200, 110, 110).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const tex = LP.noiseTex.clone(); tex.repeat.set(70, 70); tex.needsUpdate = true;
  thing('grass', new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x7aa84a, map: tex, flatShading: true })), { at: [0, 0, 0], still: true }); }
{ // cliffs: a wall of stone all round, rough in plan, sheer in section
  const N = 96, g = new THREE.CylinderGeometry(1, 1, 46, N, 4, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), r = ringR(a) + (Math.random() - .5) * .8 + (y > 20 ? -1.5 : 0); p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); }
  { const ix = g.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += p.getX(ix[i + k]) / 3; cz += p.getZ(ix[i + k]) / 3; } if (!GAPS0.some(a => { const c = Math.cos(a), s2 = Math.sin(a); return cx * c + cz * s2 > 0 && Math.abs(-cx * s2 + cz * c) < 4.4; })) keep.push(ix[i], ix[i + 1], ix[i + 2]); } g.setIndex(keep); }
  g.computeVertexNormals(); const t = stoneTex.clone(); t.repeat.set(40, 6); t.needsUpdate = true;
  thing('cliff', new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x9a948a, map: t, flatShading: true, side: THREE.DoubleSide })), { at: [0, 14, 0], still: true, top: 2 });
  // the crag: sheer sides, a grassy top with two trees
  const c = new THREE.CylinderGeometry(1, 1, 1, 14, 3, false), q = c.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), y = q.getY(i); if (Math.hypot(x, z) < .01) continue; const a = Math.atan2(z, x), r = cragR(a) * (1 + (Math.random() - .5) * .06); q.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); }
  c.computeVertexNormals(); const h = CRAG.top - (H(CRAG.x, CRAG.z) - 3);
  const crag = new THREE.Mesh(c, new THREE.MeshLambertMaterial({ color: 0x9a948a, map: stoneTex, flatShading: true })); crag.scale.y = h; crag.position.y = -h / 2;
  const grp = new THREE.Group(); grp.add(crag); thing('cliff', grp, { at: [CRAG.x, CRAG.top, CRAG.z], still: true, top: .4 });
  const cap = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x7aa84a })); cap.scale.setScalar(6.4); cap.position.set(CRAG.x, CRAG.top + .02, CRAG.z); thing('grass', cap, { still: true });
  for (const [dx, dz, s] of [[-2, 1, 1.2], [2.5, -1.5, 1]]) { const t2 = new THREE.Group(); LP.cyl(.25 * s, .35 * s, 3 * s, 0x6a4a2a, 0, 1.5 * s, 0, t2, 6); const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 * s, 0), new THREE.MeshLambertMaterial({ color: 0x4a8a3a, flatShading: true })); cr.position.y = 3.6 * s; t2.add(cr); thing('tree', t2, { at: [CRAG.x + dx, CRAG.top, CRAG.z + dz], r: .5 * s, top: 5 * s }); }
}
// the far world
for (const [x, z, s] of [[0, -150, 1], [-90, -130, .7], [80, -140, .8]]) { const m = new THREE.Group(); LP.cone(60 * s, 70 * s, 0x7a8a7a, 0, 30 * s, 0, m, 7); LP.cone(16 * s, 18 * s, 0xf2f2f6, 0, 56 * s, 0, m, 7); thing('mountain', m, { at: [x, 10, z], still: true, top: 70 * s }); }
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
for (const [x, z, s] of [[-16, -6, 1.2], [14, -22, 1], [-3, -26, 1.4], [18, 6, 1.1], [-22, 12, 1.3], [26, -8, .9], [-28, -20, 1.2], [8, 26, 1], [30, 18, 1.3], [-34, -2, 1.1], [12, 38, 1.2], [-14, 34, 1], [36, -28, 1.4], [-40, 24, 1.2], [24, 34, .9], [-6, 44, 1.3], [-20, -46, 1.1], [-8, -36, .9], [44, 6, 1.2], [-48, 8, 1]]) if (Math.abs(x - (28 + 6 * Math.sin(z * .05))) > 5.5 && !(Math.abs(x + 6) < 1 && Math.abs(z - 44) < 1)) tree(x, z, s);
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
const sx = z => 28 + 6 * Math.sin(z * .05);           // where the stream runs, north to south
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
      b.onpointerdown = e => { e.stopPropagation(); Q.guess = k; say(word(k)); T2.chose = 1; questUI(); setTimeout(nextLine, 500); }; row.appendChild(b); }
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
  if (talking && Math.hypot(npcs[talking.id].root.position.x - player.x, npcs[talking.id].root.position.z - player.z) > 9) closeTalk();
}
// what you're doing for people
function questUI() {
  const q = []; if (Q.flowers === 1) q.push(`<span class="q">🌸 <b lang="${LANG}">${num(Math.min(3, bag.flower || 0))}/${num(3)}</b></span>`); if (Q.flowers === 2) q.push('<span class="q done">🌸 ✓</span>');
  if (Q.game) q.push(`<span class="q">🟥🟦 ${Q.guess ? (Q.guess === 'red' ? '🟥?' : '🟦?') : ''} ✓<b lang="${LANG}">${num(Q.wins)}</b> ✗<b lang="${LANG}">${num(Q.losses)}</b></span>`);
  if (bag.key && !Q.beeOpen) q.push('<span class="q">🔑 → 🐝</span>');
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
// ---------------- paths to other villages: passes through the cliffs, a signpost, gates
const GAPS = [{ id: 'beeV', a: -.16, pic: '🐝' }, { id: 'riverV', a: 1.75, pic: '⛵' }, { id: 'mountainV', a: -1.48, pic: '🏰' }, { id: 'smallV', a: Math.PI, pic: '🍄' }];
const gapAt = (x, z) => GAPS.find(g => { const c = Math.cos(g.a), s = Math.sin(g.a), al = x * c + z * s, lat = -x * s + z * c; return al > 40 && al < 89 && Math.abs(lat) < 3.6; });
const fromGap = (g, al, lat = 0) => { const c = Math.cos(g.a), s = Math.sin(g.a); return [al * c - lat * s, al * s + lat * c]; };
const HUB = [2, 0];
const PATHS = [
  [HUB, [2, -8], [1.6, -20], [3, -35], [4.5, -50], fromGap(GAPS[2], 88)],
  [HUB, [-2, 12], [-4, 22], [-7, 38], fromGap(GAPS[1], 88)],
  [HUB, [-10, 1], [-24, -1], [-45, 0], fromGap(GAPS[3], 88)],
  [HUB, [BR.x0 - .5, 0]], [[BR.x1 + .5, 0], [40, -3], [46, -7.2], fromGap(GAPS[0], 88)],
];
const segDist = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const pathDist = (x, z) => Math.min(...PATHS.flatMap(p => p.slice(1).map((b, i) => segDist(x, z, p[i], b))));
{ const pos = [], idx = []; let n = 0;
  for (const P of PATHS) for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let k = 0; k <= Math.ceil(L); k++) { const t = Math.min(1, k / Math.ceil(L)), x = ax + (bx - ax) * t, z = az + (bz - az) * t, w = 1.1;
      for (const s of [-1, 1]) { const px = x + nx * w * s, pz = z + nz * w * s; pos.push(px, H(px, pz) + .05, pz); }
      if (k) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); n += 2; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const t = LP.noiseTex.clone(); t.needsUpdate = true;
  thing('path', new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xb8946a, map: t, polygonOffset: true, polygonOffsetFactor: -2 })), { at: [0, 0, 0], still: true }); }
// boards with village names
function board(text, pic, w = 2.4) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = '#c8a060'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#6a4a2a'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 90);
  x.fillStyle = '#2a1a10'; x.font = `44px ${LG.canvasFont}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 150, 52); x.font = '40px sans-serif'; x.fillText(pic, 38, 50);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.BoxGeometry(w, w * .375, .08), [M2(0xc8a060), M2(0xc8a060), M2(0xc8a060), M2(0xc8a060), new THREE.MeshLambertMaterial({ color: 0xffffff, map: tex }), new THREE.MeshLambertMaterial({ color: 0xffffff, map: tex })]);
}
const M2 = c => new THREE.MeshLambertMaterial({ color: c });
const signs = {};
{ const [x, z] = [3.2, -2.4], post = new THREE.Group(); LP.box(.18, 3.2, .18, 0x6a4a2a, 0, 1.6, 0, post); thing('path', post, { at: [x, z], still: true, r: .3, top: 3 });
  GAPS.forEach((g, i) => { const b = board(word(g.id), g.pic), grp = new THREE.Group(); b.position.x = 1.2; grp.add(b); grp.rotation.y = -g.a; const t = thing(g.id, grp, { at: [x, H(x, z) + 2.7 - i * .38, z], top: .6 }); signs[g.id] = t; }); }
// the passes: canyon walls, and a gate at each far end (not open yet)
for (const g of GAPS) {
  const wm = new THREE.MeshLambertMaterial({ color: 0x9a948a, map: stoneTex, flatShading: true }), grp = new THREE.Group();
  for (const s of [-1, 1]) for (let al = 52; al < 94; al += 6) { const [x, z] = fromGap(g, al + 3, s * rnd(4.6, 5.4)); const h = rnd(22, 30), b = new THREE.Mesh(new THREE.BoxGeometry(rnd(2.2, 3.4), h, 6.4), wm); b.position.set(x, H(x, z) + h / 2 - 3, z); b.rotation.y = -g.a + rnd(-.1, .1); grp.add(b); }
  { const [x, z] = fromGap(g, 94); const b = new THREE.Mesh(new THREE.BoxGeometry(4, 30, 14), wm); b.position.set(x, H(x, z) + 12, z); b.rotation.y = -g.a; grp.add(b); }
  thing('cliff', grp, { at: [0, 0, 0], still: true });
  const [gx, gz] = fromGap(g, 89.5), gate = new THREE.Group(), y0 = H(gx, gz);
  for (const s of [-1, 1]) LP.box(.4, 4.2, .4, 0x6a3a1a, 0, 2.1, s * 3, gate); LP.box(.5, .4, 7, 0x6a3a1a, 0, 4.3, 0, gate);
  gate.rotation.y = -g.a; thing('path', gate, { at: [gx, y0, gz], still: true, top: 4.5 });
  const d = new THREE.Group(); for (let i = -2; i <= 2; i++) LP.box(.12, 3.4, 1.15, 0x8a5a2a, 0, 1.7, i * 1.18, d); d.rotation.y = -g.a; g.door = thing('door', d, { at: [gx + Math.cos(g.a) * .2, y0, gz + Math.sin(g.a) * .2], top: 3.6, hit: 1.6, hitY: 1.6 });
  const b = board(word(g.id), g.pic, 3), bg = new THREE.Group(); b.rotation.y = -Math.PI / 2; bg.add(b); bg.rotation.y = -g.a; const [sxx, szz] = fromGap(g, 88.6); thing(g.id, bg, { at: [sxx, y0 + 4.9, szz], top: .8 });
}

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
  tr_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ផ្លូវ ទៅ ភូមិឃ្មុំ ។', '', { pics: '🐝', point: 'beeV' }), L('ផ្លូវ ទៅ ភូមិទន្លេ ។', '', { pics: '⛵', point: 'riverV' }), L('ផ្លូវ ទៅ ភូមិភ្នំ ។', '', { pics: '🏰', point: 'mountainV' }), L('ផ្លូវ ទៅ ភូមិតូច ។', '', { pics: '🍄', point: 'smallV' }), L('ផ្លូវ ឆ្ងាយ ។ រត់ !', '', { pics: '🏃💨' })],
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
  if (right) { Q.wins++; L2.push(L('ត្រូវ !', '', { happy: 1, pics: '👍' })); L2.push(bag.key || Q.beeOpen ? L('យក លុយ ។', '', { pics: '🪙🪙', give: 'money', n: 2 }) : L('យក កូនសោ ។', '', { pics: '🔑', give: 'key' })); }
  else { Q.losses++; L2.push(L('ខុស !', '', { sad: 1, pics: '👎' })); L2.push(L('ម្ដងទៀត !', '', { pics: '🔁' })); }
  Q.guess = null; questUI(); talk('chris', L2);
}

// ---------------- the four other villages: through the passes, past the gates
const ZE = ZC.map(([x, z]) => { const l = Math.hypot(x, z); return [-x / l, -z / l]; }); // from each village's middle towards home
const ZP = (i, al, sd = 0) => { const [ex, ez] = ZE[i]; return [ZC[i][0] + ex * al - ez * sd, ZC[i][1] + ez * al + ex * sd]; };
const zLocal = (i, x, z) => { const [ex, ez] = ZE[i], lx = x - ZC[i][0], lz = z - ZC[i][1]; return [lx * ex + lz * ez, -lx * ez + lz * ex]; };
GAPS.forEach((g, i) => { if (i) g.door.root.visible = false; });
Q.beeOpen = false;
let fading = false;
const wait = ms => new Promise(r => setTimeout(r, ms));
async function tween(ms, fn) { const t0 = performance.now(); return new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); fn(k); if (k < 1) requestAnimationFrame(step); else res(); }; step(); }); }
async function travel(x, z, face, yaw, title) {
  fading = true; closeTalk(); $('#fade').classList.add('on'); await wait(420);
  glide(false); player.x = x; player.z = z; player.y = H(x, z) + .1; player.vy = 0; player.face = face; player.yaw = yaw; player.pitch = -.25; knock.x = knock.z = 0;
  for (const f of foes) resetFoe(f);
  await wait(200); $('#fade').classList.remove('on'); fading = false;
  if (title) { const el = $('#title'); el.innerHTML = `<span>${title[1]}</span><b lang="${LANG}">${word(title[0])}</b>`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); say(word(title[0]));
    if (!known.has(title[0])) { known.add(title[0]); for (const o of byWord[title[0]] || []) o.fade = .001; updateCount(); } }
}
function enterZone(i) { const [x, z] = ZP(i, ZR - 4), [ex, ez] = ZE[i]; travel(x, z, Math.atan2(-ex, -ez), Math.atan2(ex, ez), [GAPS[i].id, GAPS[i].pic]); }
function leaveZone(i) { const g = GAPS[i], [x, z] = fromGap(g, 82), c = Math.cos(g.a), s = Math.sin(g.a); travel(x, z, Math.atan2(-c, -s), Math.atan2(c, s), ['house', '🏠']); }
let lockedSaid = 0;
function gateTick(dt) {
  lockedSaid -= dt; if (fading || making) return;
  const zi = zoneOf(player.x, player.z);
  if (zi >= 0) { const [al, sd] = zLocal(zi, player.x, player.z); if (al > ZR - 2.2 && Math.abs(sd) < 3.4) leaveZone(zi); return; }
  GAPS.forEach((g, i) => { const c = Math.cos(g.a), s = Math.sin(g.a), al = player.x * c + player.z * s, lat = -player.x * s + player.z * c;
    if (Math.abs(lat) > 3.8 || al < 84) return;
    if (i === 0 && !Q.beeOpen) {
      if (al < 85.4) return;
      if (bag.key) { openBeeGate(); return; Q.beeOpen = true; say(word('open')); showName(`${word('open')} 🔑`, g.door.root, new THREE.Vector3(0, 3.8, 0), !known.has('open')); known.add('open'); g.door.jig = 1;
        const d = g.door.root.position, y0 = d.y; tween(900, k => d.y = y0 - 3.8 * k).then(() => g.door.root.visible = false); questUI(); }
      else if (lockedSaid <= 0) { lockedSaid = 4; g.door.jig = 1; showName(`${word('closed')} 🔑`, g.door.root, new THREE.Vector3(0, 3.8, 0), false); say(word('closed')); }
      return; }
    if (al > 86.6) enterZone(i); });
}
// a village's ground, its ring of cliffs with a way out towards home, and the gate there
function zoneShell(i, grass, rock) {
  const g = new THREE.PlaneGeometry(2 * ZR + 22, 2 * ZR + 22, 44, 44).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let k = 0; k < p.count; k++) { const x = p.getX(k) + ZC[i][0], z = p.getZ(k) + ZC[i][1]; p.setY(k, H(x, z)); }
  g.computeVertexNormals(); const tex = LP.noiseTex.clone(); tex.repeat.set(24, 24); tex.needsUpdate = true;
  thing('grass', new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: grass, map: tex, flatShading: true })), { at: [ZC[i][0], 0, ZC[i][1]], still: true });
  const w = new THREE.CylinderGeometry(1, 1, 30, 64, 3, true), q = w.attributes.position;
  for (let k = 0; k < q.count; k++) { const a = Math.atan2(q.getZ(k), q.getX(k)), r = ZR + 1 + Math.sin(a * 7 + i) * .8 + (Math.random() - .5) * .6; q.setXYZ(k, Math.cos(a) * r, q.getY(k), Math.sin(a) * r); }
  { const ix = w.index.array, keep = [], [ex, ez] = ZE[i]; for (let k = 0; k < ix.length; k += 3) { let cx = 0, cz = 0; for (let m = 0; m < 3; m++) { cx += q.getX(ix[k + m]) / 3; cz += q.getZ(ix[k + m]) / 3; }
    if (!(cx * ex + cz * ez > 0 && Math.abs(-cx * ez + cz * ex) < 4)) keep.push(ix[k], ix[k + 1], ix[k + 2]); } w.setIndex(keep); }
  w.computeVertexNormals(); const st = stoneTex.clone(); st.repeat.set(26, 5); st.needsUpdate = true;
  thing('cliff', new THREE.Mesh(w, new THREE.MeshLambertMaterial({ color: rock, map: st, flatShading: true, side: THREE.DoubleSide })), { at: [ZC[i][0], 10, ZC[i][1]], still: true });
  const wm = new THREE.MeshLambertMaterial({ color: rock, map: stoneTex, flatShading: true }), grp = new THREE.Group(), [ex, ez] = ZE[i], rot = Math.atan2(ex, ez);
  for (const s of [-1, 1]) { const [x, z] = ZP(i, ZR + 5, s * 5.2), b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 26, 9), wm); b.position.set(x, H(x, z) + 9, z); b.rotation.y = rot; grp.add(b); }
  { const [x, z] = ZP(i, ZR + 9.5), b = new THREE.Mesh(new THREE.BoxGeometry(12, 26, 2), wm); b.position.set(x, H(x, z) + 9, z); b.rotation.y = rot; grp.add(b); }
  thing('cliff', grp, { at: [0, 0, 0], still: true });
  const [gx, gz] = ZP(i, ZR - .5), gate = new THREE.Group(); for (const s of [-1, 1]) LP.box(.4, 4.2, .4, 0x6a3a1a, s * 3, 2.1, 0, gate); LP.box(7, .4, .5, 0x6a3a1a, 0, 4.3, 0, gate);
  const b = board(word('house'), '🏠', 2.6); b.position.y = 4.9; b.rotation.y = Math.PI; gate.add(b); gate.rotation.y = rot; thing('path', gate, { at: [gx, H(gx, gz), gz], still: true, top: 5.4 });
  // a path from the gate into the middle
  const pts = []; for (let al = ZR - 1; al >= -2; al -= 1.5) pts.push(ZP(i, al, Math.sin(al * .2) * 1.5));
  const pos = [], idx = []; pts.forEach(([x, z], k) => { for (const s of [-1, 1]) { const [px, pz] = [x - ez * 1.1 * s, z + ex * 1.1 * s]; pos.push(px, H(px, pz) + .05, pz); } if (k) idx.push(2 * k - 2, 2 * k, 2 * k - 1, 2 * k - 1, 2 * k, 2 * k + 1); });
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setIndex(idx); pg.computeVertexNormals();
  thing('path', new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ color: 0xb8946a, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })), { at: [0, 0, 0], still: true });
}
const solid = (x, z, r, h = 99) => circles.push({ root: { position: new THREE.Vector3(x, H(x, z), z) }, r, h });
const rotTo = (i, x, z) => Math.atan2(ZC[i][0] - x, ZC[i][1] - z); // face the middle
function flowerAt(x, z, c) { const f = new THREE.Group(); LP.cyl(.03, .03, .5, 0x3a7a2a, 0, .25, 0, f, 4); c ??= [0xe84a6a, 0xf0c030, 0xb060d0][Math.floor(rnd(0, 3))]; for (let i = 0; i < 5; i++) LP.ball(.09, c, Math.cos(i * 1.26) * .12, .52, Math.sin(i * 1.26) * .12, f, 5, 4); LP.ball(.07, 0xffe080, 0, .53, 0, f, 5, 4); const t = thing('flower', f, { at: [x, z], top: .8, hit: .4 }); forageable(t, 'flower', 40); return t; }
function hut(wall, roof, s = 1) { const h = new THREE.Group(); LP.cyl(1.9 * s, 2 * s, 2.2 * s, wall, 0, 1.1 * s, 0, h, 9); LP.cone(2.6 * s, 2.2 * s, roof, 0, 3.3 * s, 0, h, 9); LP.box(.9 * s, 1.5 * s, .1, 0x5a3a1a, 0, .75 * s, 1.95 * s, h); return h; }
function pine(x, z, s = 1) { const t = new THREE.Group(); LP.cyl(.2 * s, .28 * s, 1.6 * s, 0x5a3a24, 0, .8 * s, 0, t, 5); for (let k = 0; k < 3; k++) LP.cone((1.7 - k * .4) * s, 2.2 * s, 0x2a5a3a, 0, (1.9 + k * 1.3) * s, 0, t, 7); return thing('tree', t, { at: [x, z], r: .4 * s, top: 6 * s }); }
function ringOf(i, n, r0, r1, fn) { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + rnd(-.2, .2), r = rnd(r0, r1), [ex, ez] = ZE[i], x = ZC[i][0] + Math.cos(a) * r, z = ZC[i][1] + Math.sin(a) * r, [al, sd] = zLocal(i, x, z); if (al > 4 && Math.abs(sd) < 5.5) continue; fn(x, z, k); } }
const vLines = {}; // id -> lines key or function

// --- Bee Village: round golden huts, hives, flowers everywhere, and the old beekeeper
{ const i = 0; zoneShell(i, 0x9ab84a, 0xb0a080);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + .6, [x, z] = [ZC[i][0] + Math.cos(a) * 13, ZC[i][1] + Math.sin(a) * 13]; const [al, sd] = zLocal(i, x, z); if (al > 6 && Math.abs(sd) < 6) continue; const h = thing('house', hut(0xf0d890, 0xd89a30), { at: [x, z], r: 2.1, top: 5.5 }); h.root.rotation.y = rotTo(i, x, z); }
  { const [x, z] = ZP(i, -2, 0), p = new THREE.Group(); LP.cyl(1.4, 1.1, 2, 0xc88a3a, 0, 1, 0, p, 10); LP.cyl(1, 1.3, .3, 0xd8a050, 0, 2.15, 0, p, 10); LP.ball(.6, 0xf0b030, 0, 2.3, 0, p, 8, 5).scale.y = .5; thing('honey', p, { at: [x, z], r: 1.5, top: 3 }); }
  for (const [al, sd] of [[-10, -6], [-10, 6], [-14, -2], [-14, 3]]) { const [x, z] = ZP(i, al, sd), h = new THREE.Group(); for (let k = 0; k < 3; k++) LP.box(1.1 - k * .08, .5, 1.1 - k * .08, k % 2 ? 0xf0e0a0 : 0xe0c060, 0, .3 + k * .5, 0, h); LP.box(1.3, .12, 1.3, 0x8a5a2a, 0, 1.6, 0, h);
    thing('hive', h, { at: [x, z], r: .8, top: 2 });
    for (let k = 0; k < 2; k++) { const b = new THREE.Group(); LP.ball(.08, 0xf0c020, 0, 0, 0, b, 6, 4).scale.z = 1.4; LP.box(.17, .03, .06, 0x1a1a1a, 0, 0, 0, b); for (const s of [-1, 1]) LP.box(.12, .01, .06, 0xffffff, s * .1, .06, 0, b); const t = thing('bee', b, { at: [x, 1, z], top: .3, hit: .5, hitY: 0 }); t.home = [x, z]; t.ph = rnd(0, 6); bees.push(t); } }
  for (let k = 0; k < 26; k++) { const a = rnd(0, 6.28), r = rnd(5, 24), x = ZC[i][0] + Math.cos(a) * r, z = ZC[i][1] + Math.sin(a) * r, [al, sd] = zLocal(i, x, z); if (Math.abs(sd) < 2 && al > -3) continue; flowerAt(x, z); }
  ringOf(i, 9, 22, 27, (x, z) => tree(x, z, rnd(.9, 1.2)));
  npc('grandpa', { top: 0xe8d8a8, bottom: 0x6a5a3a, hair: 0xd8d8d0, skin: 0x9a6a40, face: 3, beard: 0xd8d8d0 }, ZP(i, 1.5, 3), 0); npcs.grandpa.root.rotation.y = npcs.grandpa.npc.home = Math.atan2(ZE[i][0], ZE[i][1]);
  LP.cone(.55, .25, 0xf0e8d0, 0, .34, 0, npcs.grandpa.npc.m.head, 10);
  Object.assign(LINES, { gp_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ឃ្មុំ ច្រើន ណាស់ !', '', { pics: '🐝🐝🐝', point: 'bee' }), L('យក ទឹកឃ្មុំ ។', '', { pics: '🍯', give: 'honey' })], gp_after: [L('ឃ្មុំ ល្អ !', '', { pics: '🐝👍', point: 'hive' }), L('ទឹកឃ្មុំ !', '', { pics: '🍯', point: 'honey' })] });
  vLines.grandpa = () => Q.gp ? 'gp_after' : (Q.gp = 1, 'gp_hello');
}
// --- River Village: a port. Water on the far side, piers, boats, stilt houses and a market stall
const DOCKS = [-6.5, 6.5];
{ const i = 1; zoneShell(i, 0x8aa84a, 0x9a948a);
  const [wx, wz] = ZP(i, -22), wat = new THREE.Mesh(new THREE.PlaneGeometry(2 * ZR + 10, 30).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3a8aa8, map: Object.assign(LP.waterTex.clone(), { needsUpdate: true }) }));
  wat.material.map.repeat.set(8, 4); const water = thing('water', wat, { at: [wx, RIVER_Y, wz], still: true }); water.root.rotation.y = Math.atan2(ZE[i][0], ZE[i][1]); riverWater = water;
  for (const sd of DOCKS) { const d = new THREE.Group(); LP.box(2.4, .2, 10, 0x8a6a3a, 0, 0, 0, d); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) LP.box(.2, 2.4, .2, 0x5a3a1a, s * 1.1, -1.2, -4.5 + k * 2.2, d); const [x, z] = ZP(i, -13, sd); const t = thing('bridge', d, { at: [x, DOCK_Y, z], still: true, top: .4 }); t.root.rotation.y = Math.atan2(ZE[i][0], ZE[i][1]); }
  riverBoats.length = 0; for (const [al, sd] of [[-15, -2.5], [-18, 9.5], [-20, -10]]) { const [x, z] = ZP(i, al, sd), b = new THREE.Group(); LP.box(1.3, .45, 3.6, 0x7a4a24, 0, .2, 0, b); for (const s of [-1, 1]) LP.box(.12, .45, 3.6, 0x6a3a1a, s * .62, .45, 0, b); LP.cyl(.05, .05, 3, 0x6a4a2a, 0, 1.6, 0, b, 4); const sail = LP.box(.04, 2, 1.4, 0xf0e8d8, 0, 2, .3, b);
    const t = thing('boat', b, { at: [x, RIVER_Y, z], top: 3.4, hit: 1.6 }); t.root.rotation.y = rnd(0, 3); riverBoats.push(t); }
  for (const sd of [-15, -10, 10, 15]) { const [x, z] = ZP(i, -6, sd), h = new THREE.Group(); for (const [px, pz] of [[-1.6, -1.3], [1.6, -1.3], [-1.6, 1.3], [1.6, 1.3]]) LP.box(.2, 2, .2, 0x6a4a2a, px, 1, pz, h); LP.box(3.6, 1.9, 3, 0xc8a878, 0, 2.9, 0, h); const r = LP.cone(3.1, 1.8, 0x9a5a2a, 0, 4.7, 0, h, 4); r.rotation.y = Math.PI / 4; r.scale.z = .8;
    const t = thing('house', h, { at: [x, z], r: 2.2, top: 5.6 }); t.root.rotation.y = rotTo(i, x, z); }
  { const [x, z] = ZP(i, 2, -6), s = new THREE.Group(); for (const [px, pz] of [[-1.5, -.8], [1.5, -.8], [-1.5, .8], [1.5, .8]]) LP.box(.12, 2.4, .12, 0x6a4a2a, px, 1.2, pz, s); LP.box(3.2, .15, 1.8, 0x8a6a3a, 0, .9, 0, s);
    for (let k = 0; k < 6; k++) LP.box(.54, .06, 2, k % 2 ? 0xf0e8d8 : 0xc83a2a, -1.35 + k * .54, 2.45, 0, s);
    const t = thing('house', s, { at: [x, z], r: 1.6, top: 2.6 }); t.root.rotation.y = rotTo(i, x, z) + Math.PI;
    for (let k = 0; k < 3; k++) { const f = LP.fish(0xa8b0b8); f.g.scale.setScalar(.35); const [fx, fz] = ZP(i, 2 - .3, -6.9 + k * .7); thing('fish', f.g, { at: [fx, H(x, z) + 1.02, fz], top: .4, hit: .3, hitY: 0 }).root.rotation.y = Math.PI / 2; } }
  ringOf(i, 7, 21, 27, (x, z) => { const [al] = zLocal(i, x, z); if (al > -6) tree(x, z, rnd(.9, 1.2)); });
  npc('seller', { female: true, top: 0xc83a6a, bottom: 0x3a2a4a, robe: true, hair: 0x1a1008, skin: 0xb08058, face: 1 }, ZP(i, 3.4, -6), 0); npcs.seller.root.rotation.y = npcs.seller.npc.home = Math.atan2(ZE[i][0], ZE[i][1]);
  npc('fisherR', { top: 0x5a7a9a, bottom: 0x2a2a3a, hair: 0x14100c, skin: 0x946640, face: 2 }, ZP(i, -9.5, 6.5), 0, 'fisher'); npcs.fisherR.root.position.y = DOCK_Y + .1; npcs.fisherR.root.rotation.y = npcs.fisherR.npc.home = Math.atan2(-ZE[i][0], -ZE[i][1]);
  Object.assign(LINES, { se_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ទិញ ! លក់ !', '', { pics: '👒👕🪙' })], fr_hello: [L('ត្រី ច្រើន !', '', { pics: '🐟🐟🐟', point: 'water' }), L('ទូក ធំ ។', '', { pics: '⛵', point: 'boat' })] });
  vLines.seller = () => ['se_hello', openShop]; vLines.fisherR = 'fr_hello';
}
// --- Mountain Village: pines, rocks, and a castle up the slope with a soldier at the gate and a princess at the window
{ const i = 2; zoneShell(i, 0x6a8a4a, 0x8a8a92);
  const [cx, cz] = ZP(i, -17), y0 = H(cx, cz), C = new THREE.Group(), SM = 0xb8b4a8, rot = Math.atan2(ZE[i][0], ZE[i][1]);
  LP.box(16, 6, 1.6, SM, 0, 3, 3, C); for (let k = -7; k <= 7; k += 2) LP.box(.9, .8, 1.8, SM, k, 6.4, 3, C);
  for (const s of [-1, 1]) { LP.cyl(2, 2.2, 9, SM, s * 8.5, 4.5, 3, C, 8); LP.cone(2.5, 3, 0x3a5aa8, s * 8.5, 10.5, 3, C, 8); }
  LP.cyl(3, 3.2, 13, SM, 0, 6.5, -2, C, 8); LP.cone(3.6, 4, 0x3a5aa8, 0, 15, -2, C, 8); LP.box(3, .3, 1.2, 0x8a7a6a, 0, 9.2, 1.3, C); LP.box(1.4, 1.8, .1, 0x1a1a2a, 0, 10.3, 1, C);
  C.rotation.y = rot; thing('castle', C, { at: [cx, y0 - .3, cz], top: 16 });
  for (let k = -8; k <= 8; k += 2) { const [x, z] = ZP(i, -14, k); solid(x, z, 1.3); } solid(cx, cz, 3.4); for (const s of [-1, 1]) { const [x, z] = ZP(i, -14, s * 8.5); solid(x, z, 2.3); }
  { const d = new THREE.Group(); LP.box(3, 4, .2, 0x6a3a1a, 0, 2, 0, d); for (let k = -1; k <= 1; k++) LP.box(.1, 4, .25, 0x3a2a1a, k, 2, 0, d); d.rotation.y = rot; const [x, z] = ZP(i, -13.1); thing('door', d, { at: [x, y0 - .3, z], top: 4.4, hit: 1.6, hitY: 2 }); }
  ringOf(i, 18, 14, 27, (x, z, k) => k % 3 ? pine(x, z, rnd(.9, 1.4)) : thing('stone', LP.rock(rnd(.8, 1.6), 0x8a8a84), { at: [x, z], r: 1, top: 1.2, stand: 1 }));
  for (let k = 0; k < 6; k++) { const [x, z] = ZP(i, rnd(-4, 12), rnd(-14, 14)); if (Math.abs(zLocal(i, x, z)[1]) > 3) pine(x, z, rnd(.8, 1.2)); }
  npc('soldier', { top: 0x8a2a2a, bottom: 0x3a3a3a, hair: 0x2a1a10, skin: 0xc89868, face: 5 }, ZP(i, -11.5, 2.6), 0); npcs.soldier.root.rotation.y = npcs.soldier.npc.home = rot;
  LP.cone(.32, .4, 0x9a9aa8, 0, .42, 0, npcs.soldier.npc.m.head, 6); { const sp = LP.box(.05, 2.6, .05, 0x6a4a2a, 0, -.3, .1, npcs.soldier.npc.m.arms[1]); LP.cone(.08, .25, 0xc8c8d0, 0, 1.1, 0, sp, 4); }
  const [px, pz] = ZP(i, -14.2); npc('princess', { female: true, top: 0xe8a0c8, bottom: 0xe8a0c8, robe: true, hair: 0xe8c060, skin: 0xf0c8a0, face: 4 }, [px, y0 + 9.05, pz], rot);
  { const cr = LP.cyl(.15, .17, .12, 0xf0c030, 0, .34, 0, npcs.princess.npc.m.head, 6); }
  Object.assign(LINES, {
    so_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ប្រាសាទ បិទ ។', '', { pics: '🏰🚫', point: 'door' }), L('រមៀល !', '', { pics: '🌀', happy: 1 }), L('ទៅ !', '', { pics: '👉' })],
    pr_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ខ្ញុំ ចង់ ផ្កា ។', '', { pics: '🌸' })],
    pr_thanks: [L('ផ្កា ! អរគុណ !', '', { happy: 1, pics: '🌸' }), L('យក លុយ ។', '', { pics: '🪙🪙🪙🪙🪙', give: 'money', n: 5 })],
    pr_after: [L('ល្អ ណាស់ !', '', { happy: 1, wave: 1 })],
  });
  vLines.soldier = 'so_hello';
  vLines.princess = () => { if (Q.pr === 2) return 'pr_after'; if (Q.pr === 1 && bag.flower > 0) { bag.flower--; bagUI(); Q.pr = 2; return 'pr_thanks'; } Q.pr = 1; return 'pr_hello'; };
}
// --- Small Village: everything is small, the people too; they think you're a giant
{ const i = 3; zoneShell(i, 0x7ab04a, 0x9a948a); const SS = .32;
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + .3, r = 6 + (k % 3) * 3.5, x = ZC[i][0] + Math.cos(a) * r, z = ZC[i][1] + Math.sin(a) * r, [al, sd] = zLocal(i, x, z); if (al > 3 && Math.abs(sd) < 3) continue;
    const h = new THREE.Group(); LP.cyl(.5, .6, 1, 0xf0e8d8, 0, .5, 0, h, 8); LP.ball(1, k % 2 ? 0xc83a2a : 0xd8902a, 0, 1.1, 0, h, 9, 5).scale.y = .6; LP.box(.3, .5, .05, 0x5a3a1a, 0, .25, .55, h);
    for (let d = 0; d < 4; d++) LP.ball(.12, 0xf8f4e8, Math.cos(d * 1.6) * .6, 1.45, Math.sin(d * 1.6) * .6, h, 4, 3);
    const t = thing('house', h, { at: [x, z], r: .8, top: 1.7 }); t.root.rotation.y = rotTo(i, x, z); }
  for (let k = 0; k < 10; k++) { const [x, z] = ZP(i, rnd(-14, 12), rnd(-14, 14)); if (Math.abs(zLocal(i, x, z)[1]) < 2) continue; const t = tree(x, z, SS); }
  for (let k = 0; k < 3; k++) { const c = LP.animal('cow'); c.g.scale.setScalar(SS); const [x, z] = ZP(i, -8 + k * 2, 10 + k); const t = thing('cow', c.g, { at: [x, z], r: .4, top: .6 }); t.walk = { sp: .3, a: rnd(0, 6), t: 0, area: [[x - 3, x + 3], [z - 3, z + 3]], lp: c }; walkers.push(t); }
  for (let k = 0; k < 4; k++) { const bd = LP.bird(0xe8e0d0); bd.g.scale.setScalar(SS); const c = new THREE.Group(); bd.g.position.y = .08; c.add(bd.g); const [x, z] = ZP(i, rnd(-6, 6), rnd(-12, -6)); const t = thing('chicken', c, { at: [x, z], top: .3, hit: .25, hitY: .1 }); t.walk = { sp: .5, a: rnd(0, 6), t: 0, area: [[x - 2, x + 2], [z - 2, z + 2]] }; walkers.push(t); }
  ringOf(i, 10, 20, 27, (x, z) => tree(x, z, rnd(.9, 1.3)));
  const tiny = (id, opts, al, sd, key) => { const t = npc(id, opts, ZP(i, al, sd), 0, key); t.root.scale.setScalar(.42); t.base.copy(t.root.scale); t.top = .9; t.r = .25; t.root.rotation.y = t.npc.home = Math.atan2(ZE[i][0], ZE[i][1]); return t; };
  tiny('chief', { top: 0x6a3a8a, bottom: 0x3a2a4a, hair: 0xd8d8d0, skin: 0xc89868, face: 3, beard: 0xd8d8d0 }, 2, 1.8);
  tiny('smallkid', { small: true, top: 0xe8c040, bottom: 0x3a5a8a, hair: 0x3a2414, skin: 0xe0b088, face: 6 }, 3.5, -2, 'child');
  Object.assign(LINES, { ch2_hello: [L('សួស្ដី !', '', { wave: 1 }), L('អ្នក ធំ ណាស់ !', '', { pics: '😮⬆️' }), L('ភូមិ តូច ។', '', { pics: '🍄🏠' })], sk_hello: [L('ធំ ! ធំ !', '', { pics: '😮', happy: 1 })] });
  vLines.chief = 'ch2_hello'; vLines.smallkid = 'sk_hello';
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
};
const crabModel = () => { const g = new THREE.Group(); const b = LP.ball(.38, 0xd8502a, 0, .32, 0, g, 7, 4); b.scale.set(1.3, .55, 1);
  for (const s of [-1, 1]) { LP.ball(.13, 0xe0602a, s * .55, .36, .32, g, 5, 4); LP.ball(.1, 0xe0602a, s * .7, .4, .46, g, 5, 4).scale.set(1, .6, 1.4); LP.box(.03, .2, .03, 0xd8502a, s * .12, .55, .2, g); LP.ball(.045, 0x111111, s * .12, .66, .2, g, 4, 3); for (let i = 0; i < 3; i++) { const l = LP.box(.35, .04, .04, 0xc0401a, s * .5, .2, -.2 + i * .18, g); l.rotation.z = s * -.5; } } return { g }; };
const gooseModel = () => { const b = LP.bird(0xf2f2f2); b.g.scale.setScalar(1.7); LP.box(.08, .32, .08, 0xf2f2f2, 0, .26, .3, b.g); LP.ball(.1, 0xf2f2f2, 0, .44, .34, b.g, 5, 4); LP.cone(.04, .14, 0xe88a20, 0, .44, .48, b.g, 3).rotation.x = Math.PI / 2; b.g.position.y = .5; const g = new THREE.Group(); g.add(b.g); return { g, wings: b.wings }; };
const crowModel = () => { const b = LP.bird(0x1c1c24); b.g.scale.setScalar(1.3); return b; };
function foe(kind, home) {
  const m = kind === 'snake' ? LP.snake() : kind === 'crab' ? crabModel() : kind === 'crow' ? crowModel() : gooseModel();
  const t = thing(kind, m.g, { at: home, top: kind === 'crow' ? .6 : .9, hit: .8, hitY: .3 });
  t.foe = { kind, K: FK[kind], home: [...home], hp: FK[kind].hp, gone: 0, a: rnd(0, 6), t: 0, lp: m, state: 'idle', st: 0, orbit: rnd(0, 6) }; foes.push(t); return t;
}
for (const [k, x, z] of [['snake', -30, -27], ['snake', -20, -32], ['crab', sx(-22) - 3.5, -22], ['crab', sx(16) + 3.5, 16], ['crow', -5, -19], ['goose', 12, -8]]) foe(k, [x, z]);
foe('goose', ZP(0, -6, -14)); foe('crab', ZP(1, -7.5, -11)); foe('crab', ZP(1, -7.5, 12)); foe('crow', ZP(2, 2, -10)); foe('crow', ZP(2, -4, 11)); foe('snake', ZP(2, 8, 12)); foe('snake', ZP(3, -10, -12));
const knock = { x: 0, z: 0 };
const swing = { t: 0, cd: 0 };
const stick = (() => { const s = LP.box(.07, .07, .95, 0x7a5a3a, 0, -.62, .42, null); s.visible = false; return s; })();
function attachStick() { if (stick.parent) stick.parent.remove(stick); hero.arms[1].add(stick); }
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
  if (kind === 'hit' && !hasStick()) kind = 'punch';
  if (player.crawl) setCrawl(false);
  const M = MOVES[kind]; learnAct(kind); swing.t = M.t; swing.T = M.t; swing.cd = M.cd; swing.kind = kind;
  let best = null, bd = 3.6; for (const f of foes) { if (!alive(f)) continue; const d = dist2(f); if (d < bd) { bd = d; best = f; } }
  if (best) player.face = Math.atan2(best.root.position.x - player.x, best.root.position.z - player.z);
  setTimeout(() => strike(kind), M.delay * 1000);
}
function strike(kind) {
  const M = MOVES[kind], reach = M.reach, dmg = M.dmg ? M.dmg + Math.floor((ST.str + 1) / 2) : 0, fx = Math.sin(player.face), fz = Math.cos(player.face);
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
      tween(400, k => { q.x = x0 + fx * n * k; q.z = z0 + fz * n * k; q.y = H(q.x, q.z); }); }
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
    if (F.lp.wings) F.lp.wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(t * (F.kind === 'crow' ? 14 : F.state === 'wind' ? 18 : 3)) * .6);
    if (frozen) continue;
    const dx = player.x - p.x, dz = player.z - p.z, dPl = Math.hypot(dx, dz), ground = H(p.x, p.z), dHome = Math.hypot(p.x - F.home[0], p.z - F.home[1]);
    const face = a => { let d = a - f.root.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; f.root.rotation.y += d * Math.min(1, dt * 8); };
    const toPl = Math.atan2(dx, dz), canSee = dPl < sight() && !player.ride && S.hp > 0 && Math.abs(player.y - ground) < 4;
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
      else { const nx = p.x + Math.sin(F.dir) * K.ssp * dt, nz = p.z + Math.cos(F.dir) * K.ssp * dt; if (zoneOf(nx, nz) >= 0 || Math.hypot(nx, nz) < ringR(Math.atan2(nz, nx)) - 2) { p.x = nx; p.z = nz; } else F.st = 0; }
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
  stick.visible = hasStick() && !player.ride && !making; if (hasStick() !== slotsUI.stick) { slotsUI.stick = hasStick(); slotsUI(); }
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
const FOE_XP = { snake: 3, crab: 4, crow: 3, goose: 5 };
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
function openBeeGate() { const g = GAPS[0]; if (Q.beeOpen) return true; if (!bag.key) return false; Q.beeOpen = true; say(word('open')); showName(`${word('open')} 🔑`, g.door.root, new THREE.Vector3(0, 3.8, 0), !known.has('open')); learnAct('open'); g.door.jig = 1;
  const d = g.door.root.position, y0 = d.y; tween(900, k => d.y = y0 - 3.8 * k).then(() => g.door.root.visible = false); questUI(); return true; }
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
  open: { ic: '🚪', reach: 5, tgt: t => t.key === 'door', do: t => { if (t === GAPS[0].door && openBeeGate()) return; t.jig = 1; showName(word('closed'), t.root, new THREE.Vector3(0, t.top, 0), false); say(word('closed')); } },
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
  run: { ic: '🏃', self: () => { setRun(!player.run); return true; } },
  jump: { ic: '⤴️', self: () => { jump(); return true; } },
  crawl: { ic: '🐛', self: () => { setCrawl(!player.crawl); return true; } },
};
const learned = () => Object.keys(ACTS).filter(k => known.has(k));
function learnAct(k) {
  if (!ACTS[k] || known.has(k)) return; known.add(k); updateCount();
  const el = $('#slotedit'); el.classList.remove('new'); void el.offsetWidth; el.classList.add('new');
  pop(`✨ ${word(k)}`, heroRoot.position.clone().setY(player.y + 3), 'xp');
  if (!SLOTS.includes(k) && ['run', 'kick', 'roll', 'push', 'hit'].includes(k)) hint('New move! Tap ⚙ to put it on a button');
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
    let o = h.object, vis = true; while (o && !o.userData.thing) { if (!o.visible) vis = false; o = o.parent; }
    if (o && o.visible && vis) return { thing: o.userData.thing, point: h.point };
  }
  return null;
}
function tap(hit) {
  if (!hit) return;
  if (hit.part) return tapPart(hit);
  if (aiming) return doAct(aiming, hit.thing);
  const t = hit.thing, w = word(t.key), first = !known.has(t.key);
  if (!t.still) jiggle(t);
  showName(w, t.root, t.root.worldToLocal(hit.point ? hit.point.clone() : t.root.position.clone().setY(t.root.position.y + t.top)), first);
  say(w);
  if (first) { known.add(t.key); for (const o of byWord[t.key]) o.fade = .001; updateCount(); }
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
  if (player.ground) { player.vy = JUMP; player.ground = false; if (!glideHinted) { glideHinted = true; setTimeout(() => !player.ground && hint('Jump again in the air to open your kite'), 250); } return; }
  glide(!player.glide);
}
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
  if (onBridge(x, z) && y >= deckY(x) - .5) f = Math.max(f, deckY(x));
  for (const c of circles) if (c.stand != null) { const p = c.root.position; if (Math.hypot(x - p.x, z - p.z) < c.r + .1) { const top = p.y + c.stand; if (y >= top - .35) f = Math.max(f, top); } }
  const a = Math.atan2(z - CRAG.z, x - CRAG.x); if (Math.hypot(x - CRAG.x, z - CRAG.z) < cragR(a) && y >= CRAG.top - .5) f = Math.max(f, CRAG.top);
  if (zoneOf(x, z) === 1) { const [al, sd] = zLocal(1, x, z); if (al < -7.9 && al > -18 && DOCKS.some(d => Math.abs(sd - d) < 1.25) && y >= DOCK_Y - .4) f = Math.max(f, DOCK_Y + .1); }
  return f;
}
function blocked(x, z, y) {
  const me_r = player.ride ? .8 : .3;
  for (const c of circles) { if (c === boat || c === player.ride || (c.root.visible === false)) continue; const p = c.root.position, dn = Math.hypot(x - p.x, z - p.z); if (dn < c.r + me_r) {
    if (c.stand != null && y >= p.y + c.stand - .35) continue;
    if (y >= p.y + (c.h ?? c.top ?? 99) * (c.root.scale ? c.root.scale.y : 1)) continue; // flying over it
    if (dn >= Math.hypot(player.x - p.x, player.z - p.z)) continue; // stepping out of it
    return true; } }
  const a = Math.atan2(z - CRAG.z, x - CRAG.x); if (Math.hypot(x - CRAG.x, z - CRAG.z) < cragR(a) + .35 && y < CRAG.top - .5) return true;
  const zi = zoneOf(x, z);
  if (zi >= 0) { const [al, sd] = zLocal(zi, x, z);
    if (zi === 1 && al < -8.2 && !(al > -18 && DOCKS.some(d => Math.abs(sd - d) < 1.15))) return true; // the river
    return Math.hypot(x - ZC[zi][0], z - ZC[zi][1]) > ZR - .8 && !(al > 0 && Math.abs(sd) < 3.4); }
  if (!Q.beeOpen) { const c = Math.cos(GAPS[0].a), s2 = Math.sin(GAPS[0].a); if (x * c + z * s2 > 86 && Math.abs(-x * s2 + z * c) < 4.2) return true; }
  const g = gapAt(x, z); if (g) return false;
  return Math.hypot(x, z) > ringR(Math.atan2(z, x)) - 1;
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
  forageTick(dt); npcTick(dt, T); raceTick(dt, T); foeTick(dt, T); dropsTick(dt); bearTick(dt, T); gateTick(dt); tutTick();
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
let hadMe = false; try { hadMe = !!localStorage.getItem('proto-me2'); } catch (e) { }
if (!hadMe) openMaker(); else hint('Tap anything to learn its name');
requestAnimationFrame(frame);
window.__proto = { chooseAct, learned, get aiming() { return aiming; }, openSlots, assign, useSlot, get SLOTS() { return SLOTS; }, roll, setRun, attack, ST, XP, gainXP, setCrawl, statsUI, foes, S, GAPS, gapAt, signs, bear, B, wear, enterZone, leaveZone, ZC, ZP, zLocal, zoneOf, attack, drops, spawnDrop, get fading() { return fading; }, openShop, raceResult, pullBear, occFaded, knock, hurtMe, setWear, bagUI, get bagSel() { return bagSel; }, bag, Q, npcs, talkTo, nextLine, get talking() { return talking; }, take, nearForage, dropSticks, get race() { return race; }, sx, BR, deckY, onBridge, forage, horse, mount, get ride() { return player.ride; }, camera, things, tap, pick, known, player, byWord, say, jump, H, openMaker, closeMaker, selectTab, get me() { return me; }, get tab() { return tab; }, cycleVoice, get mode() { return mode; }, CLIPS, get voice() { return voice; }, get making() { return making; }, proxies: () => proxies, CRAG, HILL, glider };
