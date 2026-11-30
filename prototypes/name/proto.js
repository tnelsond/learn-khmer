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
{ const g = new THREE.SphereGeometry(300, 10, 8), c = [], top = new THREE.Color(0x5a90c8), hor = new THREE.Color(0xc8dce0), tmp = new THREE.Color();
  for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 300; tmp.copy(hor).lerp(top, Math.max(0, Math.min(1, y * 1.8))); c.push(tmp.r, tmp.g, tmp.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }))); }
const stoneTex = LP.texture((c, n) => { c.fillStyle = '#9a968c'; c.fillRect(0, 0, n, n); for (let i = 0; i < 70; i++) { const v = 110 + Math.random() * 80 | 0; c.fillStyle = `rgb(${v},${v - 3},${v - 10})`; c.fillRect(Math.random() * n | 0, Math.random() * n | 0, 3 + Math.random() * 6 | 0, 2 + Math.random() * 3 | 0); } });

// ---------------- the land: hills you can climb everywhere; what you can't climb is sheer stone
const HILL = [-14, -40, 16, 9]; // a big round hill: x, z, height, spread
const rawH = (x, z) => 2.6 * Math.sin(x * .045 + 1) * Math.cos(z * .05) + 1.5 * Math.sin(x * .11 + z * .07) + .6 * Math.sin(x * .23 - z * .19)
  + HILL[2] * Math.exp(-((x - HILL[0]) ** 2 + (z - HILL[1]) ** 2) / (2 * HILL[3] ** 2)) + Math.max(0, Math.hypot(x, z) - 50) * .25;
const POND = [7, -13], FLAT = [[POND[0], POND[1], 4.5, rawH(...POND) - .9], [0, 4, 3, rawH(0, 4)], [-9, -14, 3.5, rawH(-9, -14)], [-8, 16, 3.2, rawH(-8, 16)]];
function H(x, z) { let h = rawH(x, z); for (const [px, pz, r, lvl] of FLAT) { const k = smooth(clamp((Math.hypot(x - px, z - pz) - r) / 7, 0, 1)); h = lvl + (h - lvl) * k; }
  const d = Math.abs(x - (28 + 6 * Math.sin(z * .05))); if (d < 5) h -= 2.2 * smooth(1 - d / 5); return h; }
const WATER_Y = FLAT[0][3] + .55;
// the ring of cliffs at the edge, and a flat-topped crag beside the big hill
const GAPS0 = [-.16, 1.75, -1.48, Math.PI]; // passes through the cliffs (see GAPS)
const ringR = a => 63 + 3 * Math.sin(a * 5) + 1.6 * Math.sin(a * 11 + 1) + .8 * Math.sin(a * 23);
const CRAG = { x: -38, z: -38, top: 0 }, cragR = a => 7 + 1.2 * Math.sin(a * 3 + 1) + .7 * Math.sin(a * 7);
CRAG.top = H(CRAG.x, CRAG.z) + 13;

// ---------------- things: everything you can name. Grey until named.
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
  paint(t, 0); return t;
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
{ const b = LP.animal('bear'); b.g.rotation.y = -.6; thing('bear', b.g, { at: [-12.6, 8.2], r: .7, top: 1.6 }); }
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
  const k = t.forage.kind; bag[k] = (bag[k] || 0) + 1; t.forage.gone = t.forage.regrow; t.root.visible = false;
  if (!known.has(k)) { known.add(k); for (const o of byWord[k]) o.fade = .001; updateCount(); }
  const w = word(k) + ' ' + (bag[k] <= 5 ? countWord(bag[k]) : '');
  showName(`${word(k)} ${num(bag[k])}`, heroRoot, new THREE.Vector3(0, 2.3, 0), false); say(w.trim());
  bagUI(); questUI();
}
addEventListener('keydown', e => { if (e.code === 'KeyF' && !making) take(); });
function forageTick(dt) {
  for (const t of forage) if (t.forage.gone > 0) { t.forage.gone -= dt; if (t.forage.gone <= 0) { t.root.visible = true; t.jig = 1; } }
}
// the bag
$('#bagbtn').textContent = word('bag');
$('#bagbtn').addEventListener('pointerdown', e => { e.stopPropagation(); say(word('bag')); $('#bag').classList.toggle('open'); bagUI(); });
function bagUI() {
  const el = $('#bagitems'); const ks = Object.keys(bag).filter(k => bag[k] > 0);
  el.innerHTML = ks.length ? ks.map(k => `<button class="item" data-k="${k}"><span class="pic">${PIC[k] || '•'}</span><b lang="${LANG}">${word(k)}</b><i lang="${LANG}">${num(bag[k])}</i></button>`).join('') : '<span class="empty">…</span>';
  el.querySelectorAll('.item').forEach(b => b.onpointerdown = e => { e.stopPropagation(); const k = b.dataset.k; if (verb === 'eat' && FOOD[k]) { bag[k]--; eatIt(k); return bagUI(); } say(word(k) + ' ' + (bag[k] <= 5 ? countWord(bag[k]) : '')); });
  $('#bagbtn').dataset.n = ks.reduce((a, k) => a + bag[k], 0) || '';
}

// ---------------- people: they speak only Khmer. Pictures, pointing and jiggling things carry the meaning.
const npcs = {};
function npc(id, opts, at, face) {
  const m = LP.person(opts); const t = thing(id, m.g, { at, r: .5, top: opts.small ? 1.5 : 2.1 }); t.root.rotation.y = face; t.npc = { id, m, anim: {}, home: face, point: null };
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
const Q = { flowers: 0, game: 0, wins: 0, losses: 0 };
let talking = null;
function talk(id, key, after) {
  talking = { id, lines: LINES[key], i: 0, after }; showLine();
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
  el.querySelector('.who').textContent = word(T2.id); el.querySelector('.who').onpointerdown = e => { e.stopPropagation(); say(word(T2.id)); };
  el.querySelector('.pics').textContent = (l.pics || '') + (l.big ? ' ' + l.big : '');
  const box = el.querySelector('.line'); box.innerHTML = '';
  for (const w of lineText(l).split(' ')) { const b = document.createElement('button'); b.className = 'tok' + (/^[!?.។]+$/.test(w) ? ' p' : ''); b.lang = LANG; b.textContent = w; const key = Object.keys(WORDS).find(k => word(k) === w); if (key && known.has(key)) b.classList.add('known');
    b.onpointerdown = e => { e.stopPropagation(); say(w); if (key && !known.has(key)) { known.add(key); b.classList.add('known'); } }; box.appendChild(b); }
  sayLine(lineText(l));
  who.npc.point = l.point ? nearestOf(l.point, who) : null; who.npc.wave = l.wave ? 1.6 : 0; who.npc.happy = l.happy ? 1.4 : 0; who.npc.sad = l.sad ? 1.4 : 0;
  if (who.npc.point) { const tgt = who.npc.point; tgt.jig = 1; setTimeout(() => { tgt.jig = 1; }, 700); }
  if (l.give) { bag[l.give] = (bag[l.give] || 0) + 1; bagUI(); if (!known.has(l.give)) { known.add(l.give); updateCount(); } }
}
function nextLine() { if (!talking) return; talking.i++; if (talking.i >= talking.lines.length) { const a = talking.after; closeTalk(); a && a(); } else showLine(); }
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
  if (id === 'chris') {
    if (!Q.game) return talk('chris', 'ch_hello', () => { Q.game = 1; questUI(); });
    return talk('chris', (bag.stick || 0) > 0 ? 'ch_ready' : 'ch_need');
  }
}
function npcTick(dt, t) {
  for (const n of Object.values(npcs)) {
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
  if (Q.game) q.push(`<span class="q">🟥 <b lang="${LANG}">${num(Q.wins)}</b> · 🟦 <b lang="${LANG}">${num(Q.losses)}</b></span>`);
  $('#quests').innerHTML = q.join(''); $('#quests').style.display = q.length ? '' : 'none';
}

// ---------------- poohsticks: drop a stick on the upstream side, see whose comes out first
let race = null;
function stickMesh(c) { const g = new THREE.Group(); LP.box(.7, .07, .07, 0x7a5a3a, 0, 0, 0, g); LP.box(.12, .1, .1, c, .3, .04, 0, g); scene.add(g); return g; }
function canDrop() { return Q.game && !race && (bag.stick || 0) > 0 && onBridge(player.x, player.z) && !player.ride; }
function dropSticks() {
  if (!canDrop()) return;
  bag.stick--; bagUI(); say(word('drop'));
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
    race.done = true; if (win.who === 'me') Q.wins++; else Q.losses++; questUI();
    const g = race.sticks.map(s => s.g); setTimeout(() => g.forEach(x => scene.remove(x)), 6000);
    talk('chris', win.who === 'me' ? 'ch_red' : 'ch_blue');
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
  const d = new THREE.Group(); for (let i = -2; i <= 2; i++) LP.box(.12, 3.4, 1.15, 0x8a5a2a, 0, 1.7, i * 1.18, d); d.rotation.y = -g.a; thing('door', d, { at: [gx + Math.cos(g.a) * .2, y0, gz + Math.sin(g.a) * .2], top: 3.6, hit: 1.6, hitY: 1.6 });
  const b = board(word(g.id), g.pic, 3), bg = new THREE.Group(); b.rotation.y = -Math.PI / 2; bg.add(b); bg.rotation.y = -g.a; const [sxx, szz] = fromGap(g, 88.6); thing(g.id, bg, { at: [sxx, y0 + 4.9, szz], top: .8 });
}

// ---------------- more people
npc('farmer', { top: 0x6a8a3a, bottom: 0x4a3a2a, hair: 0x2a2018, skin: 0x9a6a40, face: 1 }, [14, 9], 2.4);
LP.cone(.6, .28, 0xd8c080, 0, .34, 0, npcs.farmer.npc.m.head, 10);
npc('fisher', { top: 0x3a5a7a, bottom: 0x2a2a3a, hair: 0x14100c, skin: 0xb08058, face: 5 }, [2.2, -10.6], 2.3);
{ const rod = LP.box(.04, .04, 3, 0x6a4a2a, 0, -.6, 1.3, npcs.fisher.npc.m.arms[1]); rod.rotation.x = .5; npcs.fisher.npc.rodArm = true; }
npc('traveller', { top: 0x8a5a3a, bottom: 0x4a4a3a, hair: 0x6a6a60, skin: 0xa8734a, face: 6, staff: true }, [4.6, -.6], 0);
const fishT = (() => { const f = LP.fish(0xe8a040); f.g.scale.setScalar(.5); const t = thing('fish', f.g, { at: [7, WATER_Y, -13], top: .4, hit: .5, hitY: 0 }); t.root.visible = false; t.hop = 0; return t; })();
Object.assign(LINES, {
  fm_hello: [L('សួស្ដី !', '', { wave: 1 }), L('គោ របស់ខ្ញុំ ។', '', { pics: '🐄', point: 'cow' }), L('គោ ពីរ ។', '', { pics: '🐄🐄', big: '២', point: 'cow' })],
  fi_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ត្រី !', '', { pics: '🐟', point: 'water' }), L('ត្រី ល្អ ណាស់ !', '', { pics: '🐟👍', happy: 1 })],
  tr_hello: [L('សួស្ដី !', '', { wave: 1 }), L('ផ្លូវ ទៅ ភូមិឃ្មុំ ។', '', { pics: '🐝', point: 'beeV' }), L('ផ្លូវ ទៅ ភូមិទន្លេ ។', '', { pics: '⛵', point: 'riverV' }), L('ផ្លូវ ទៅ ភូមិភ្នំ ។', '', { pics: '🏰', point: 'mountainV' }), L('ផ្លូវ ទៅ ភូមិតូច ។', '', { pics: '🍄', point: 'smallV' })],
  ch_look: [L('ក្រហម !', '', { pics: '🟥' })], ch_lookb: [L('ខៀវ !', '', { pics: '🟦' })],
});
const talkMore = { farmer: 'fm_hello', fisher: 'fi_hello', traveller: 'tr_hello' };

// ---------------- enemies: touch one and you fight it, turn by turn
const foes = [];
function foe(kind, home, obj) {
  const t = thing(kind, obj.g || obj, { at: home, top: kind === 'crow' ? .5 : .9, hit: .8, hitY: .3 });
  t.foe = { kind, home: [...home], hp: 0, gone: 0, a: rnd(0, 6), t: 0, lp: obj, cool: 0 }; foes.push(t); return t;
}
const crabModel = () => { const g = new THREE.Group(); const b = LP.ball(.38, 0xd8502a, 0, .32, 0, g, 7, 4); b.scale.set(1.3, .55, 1);
  for (const s of [-1, 1]) { LP.ball(.13, 0xe0602a, s * .55, .36, .32, g, 5, 4); LP.ball(.1, 0xe0602a, s * .7, .4, .46, g, 5, 4).scale.set(1, .6, 1.4); LP.box(.03, .2, .03, 0xd8502a, s * .12, .55, .2, g); LP.ball(.045, 0x111111, s * .12, .66, .2, g, 4, 3); for (let i = 0; i < 3; i++) { const l = LP.box(.35, .04, .04, 0xc0401a, s * .5, .2, -.2 + i * .18, g); l.rotation.z = s * -.5; } } return { g }; };
const gooseModel = () => { const b = LP.bird(0xf2f2f2); b.g.scale.setScalar(1.7); const n = LP.box(.08, .32, .08, 0xf2f2f2, 0, .26, .3, b.g); LP.ball(.1, 0xf2f2f2, 0, .44, .34, b.g, 5, 4); LP.cone(.04, .14, 0xe88a20, 0, .44, .48, b.g, 3).rotation.x = Math.PI / 2; b.g.position.y = .5; const g = new THREE.Group(); g.add(b.g); return { g, wings: b.wings }; };
foe('snake', [-30, -27], LP.snake());
foe('crab', [sx(-22) - 3.5, -22], crabModel());
const crowM = LP.bird(0x1c1c24); crowM.g.scale.setScalar(1.3); foe('crow', [-5, -19], crowM);
foe('goose', [12, -8], gooseModel());
const FOE = {
  snake: { hp: 3, pic: '🐍' }, crab: { hp: 3, pic: '🦀', spiky: true }, crow: { hp: 3, pic: '🐦‍⬛', flying: true, likes: ['mango'] }, goose: { hp: 5, pic: '🪿', likes: ['mango', 'flower'] },
};
function foeTick(dt, t) {
  for (const f of foes) {
    const F = f.foe; if (F.gone > 0) { F.gone -= dt; if (F.gone <= 0) { f.root.visible = true; } continue; }
    if (battle && battle.foe === f) continue;
    F.t -= dt; if (F.t <= 0) { F.t = rnd(1.2, 3); F.a += rnd(-1.6, 1.6); }
    const p = f.root.position, sp = F.kind === 'crow' ? 2.2 : F.kind === 'snake' ? .9 : 1.1;
    let nx = p.x + Math.sin(F.a) * sp * dt, nz = p.z + Math.cos(F.a) * sp * dt;
    if (Math.hypot(nx - F.home[0], nz - F.home[1]) > 4.5) { F.a = Math.atan2(F.home[0] - p.x, F.home[1] - p.z); nx = p.x; nz = p.z; }
    p.x = nx; p.z = nz; p.y = H(p.x, p.z) + (F.kind === 'crow' ? 2.4 + Math.sin(t * 2) * .4 : 0); f.root.rotation.y = F.a;
    if (F.lp.segs) F.lp.segs.forEach((s, i) => s.position.x = Math.sin(t * 8 - i * .9) * .1);
    if (F.lp.wings) F.lp.wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(t * (F.kind === 'crow' ? 14 : 3)) * .6);
    if (F.cool > 0) F.cool -= dt;
    else if (!making && !talking && !race && Math.hypot(p.x - player.x, p.z - player.z) < 1.5 && Math.abs(p.y - player.y) < 3) startBattle(f);
  }
}

// ---------------- what a tap does: choose a verb. The default is អ្វី, "what?": name the thing
const VERBS = [['what', '❓'], ['take', '✋'], ['talk', '💬'], ['eat', '🍽️'], ['ride', '🐎']];
let verb = 'what';
$('#verbs').innerHTML = VERBS.map(([k, ic]) => `<button class="verb${k === verb ? ' on' : ''}" data-v="${k}"><i>${ic}</i><b lang="${LANG}">${word(k)}</b></button>`).join('');
$('#verbs').querySelectorAll('.verb').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); setVerb(b.dataset.v, true); }));
function setVerb(k, speakIt) { verb = k; $('#verbs').querySelectorAll('.verb').forEach(b => b.classList.toggle('on', b.dataset.v === k)); if (speakIt) say(word(k)); }
addEventListener('keydown', e => { const i = '12345'.indexOf(e.key); if (i >= 0 && !making && !battle) setVerb(VERBS[i][0], true); });
const ANIMALS = new Set(['dog', 'cow', 'chicken', 'horse', 'bear', 'bee', 'fish']);
const FOOD = { mango: 2, mushroom: 1, honey: 2 };
function nope(t, phrase) {
  t.shake = .5; showName(phrase + ' ✗', t.root, t.root.worldToLocal(t.root.position.clone().setY(t.root.position.y + t.top)), false); say(phrase);
}
function act(t, hit) {
  const near = r => Math.hypot(t.root.position.x - player.x, t.root.position.z - player.z) < r;
  const phrase = `${word(verb)} ${word(t.key)}`;
  if (verb === 'talk') { if (t.npc) { if (!near(9)) return farAway(t); return talkTo(t.npc.id); } if (ANIMALS.has(t.key)) { t.jig = 1; return say(word(t.key)); } return nope(t, phrase); }
  if (verb === 'take') { if (t.forage && t.forage.gone <= 0) { if (!near(t.reach || 3)) return farAway(t); return takeThing(t); } return nope(t, phrase); }
  if (verb === 'eat') { if (t.forage && FOOD[t.forage.kind] && t.forage.gone <= 0) { if (!near(t.reach || 3)) return farAway(t); t.forage.gone = t.forage.regrow; t.root.visible = false; return eatIt(t.forage.kind); } return nope(t, phrase); }
  if (verb === 'ride') { if (t === horse) { if (!near(3.5)) return farAway(t); return mount(); } return nope(t, phrase); }
}
function farAway(t) { showName(word('far'), t.root, t.root.worldToLocal(t.root.position.clone().setY(t.root.position.y + t.top)), false); say(word('far')); }
function eatIt(k) {
  S.hp = Math.min(S.max, S.hp + FOOD[k]); heartsUI(); say(`${word('eat')} ${word(k)}`);
  showName(`${word('eat')} ${word(k)} ♥`, heroRoot, new THREE.Vector3(0, 2.3, 0), false);
  if (!known.has('eat')) { known.add('eat'); updateCount(); }
}
// your hearts
const S = { hp: 5, max: 5 };
function heartsUI() { $('#hearts').innerHTML = Array.from({ length: S.max }, (_, i) => `<span class="${i < S.hp ? 'on' : ''}">♥</span>`).join(''); }

// ---------------- battles: turn by turn, with timing (when you act) and reaction (when you're attacked)
let battle = null;
const wait = ms => new Promise(r => setTimeout(r, ms));
const EMO = { tree: '🌳', house: '🏠', water: '💧', chicken: '🐔', stone: '🪨', flower: '🌸', dog: '🐕', cow: '🐄', cloud: '☁️', sun: '☀️', mountain: '⛰️', boat: '🛶', bee: '🐝', bear: '🐻', honey: '🍯', mushroom: '🍄', chair: '🪑', door: '🚪', leaf: '🍃', kite: '🪁', horse: '🐎', mango: '🥭', stick: '🪵', bridge: '🌉', fish: '🐟', snake: '🐍', crow: '🐦‍⬛', goose: '🪿', crab: '🦀', eye: '👁️', nose: '👃', mouth: '👄', ear: '👂', hand: '✋', foot: '🦶', hair: '💇' };
let tapAt = 0, tapWaiter = null;
$('#battle').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; tapAt = performance.now(); if (tapWaiter) tapWaiter(tapAt); });
addEventListener('keydown', e => { if (battle && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); tapAt = performance.now(); if (tapWaiter) tapWaiter(tapAt); } });
function startBattle(f) {
  if (player.ride) mount(); glide(false); closeTalk(); $('#bag').classList.remove('open');
  const F = f.foe, D = FOE[F.kind]; F.hp = D.hp; F.max = D.hp;
  const c = [player.x, player.z];
  battle = { foe: f, c, busy: false, ang: Math.atan2(f.root.position.z - player.z, f.root.position.x - player.x) };
  document.body.classList.add('fighting');
  placeStage(); hint('', true);
  if (!known.has(F.kind)) { known.add(F.kind); for (const o of byWord[F.kind]) o.fade = .001; updateCount(); }
  showName(word(F.kind) + ' !', f.root, new THREE.Vector3(0, 1.4, 0), false); say(word(F.kind));
  battleUI(); setTimeout(menu, 900);
}
function placeStage() {
  const B = battle, f = B.foe, a = B.ang, [cx, cz] = B.c;
  B.hero = [cx - Math.cos(a) * .2, cz - Math.sin(a) * .2]; B.foePos = [cx + Math.cos(a) * 4.2, cz + Math.sin(a) * 4.2];
  player.x = B.hero[0]; player.z = B.hero[1]; player.y = H(player.x, player.z); player.face = Math.atan2(Math.cos(a), Math.sin(a));
  f.root.position.set(B.foePos[0], H(...B.foePos) + (f.foe.kind === 'crow' ? 1.6 : 0), B.foePos[1]); f.root.rotation.y = player.face + Math.PI;
}
function battleCamera(dt) {
  const B = battle, a = B.ang, [hx, hz] = B.hero, [fx, fz] = B.foePos, mx = (hx + fx) / 2, mz = (hz + fz) / 2, my = (H(hx, hz) + H(fx, fz)) / 2;
  const nx = -Math.sin(a), nz = Math.cos(a);
  camera.position.lerp(v3.set(mx + nx * 7.5, my + 3, mz + nz * 7.5), Math.min(1, dt * 4)); camera.lookAt(mx, my + 1, mz);
}
function battleUI() {
  const f = battle.foe.foe;
  $('#bfoe').innerHTML = `<b lang="${LANG}">${word(f.kind)}</b> ${FOE[f.kind].pic} <span class="hp">${Array.from({ length: f.max }, (_, i) => `<i class="${i < f.hp ? 'on' : ''}"></i>`).join('')}</span>`;
  $('#bfoe b').onpointerdown = e => { e.stopPropagation(); say(word(f.kind)); };
  heartsUI();
}
function card(text, at, cls = '') { const el = document.createElement('div'); el.className = 'bcard ' + cls; el.lang = LANG; el.textContent = text; $('#battle').appendChild(el); const pos = screenOf(at); el.style.left = pos[0] + 'px'; el.style.top = pos[1] + 'px'; setTimeout(() => el.remove(), 1400); return el; }
function screenOf(v) { const p = v.clone().project(camera); return [(p.x * .5 + .5) * innerWidth, (-p.y * .5 + .5) * innerHeight]; }
const foeTop = () => battle.foe.root.position.clone().add(new THREE.Vector3(0, 1.3, 0)), heroTop = () => heroRoot.position.clone().add(new THREE.Vector3(0, 2.2, 0));
function menu() {
  if (!battle) return;
  const box = $('#bmenu'), F = battle.foe.foe, hasStick = (bag.stick || 0) > 0, food = Object.keys(FOOD).filter(k => bag[k] > 0), gifts = Object.keys(bag).filter(k => bag[k] > 0);
  const opts = [['jump', '👟', true], ['hit', '🪵', hasStick], ['wordW', '✨', true], ['give', '🎁', gifts.length > 0], ['eat', '🍽️', food.length > 0], ['run', '💨', true]];
  box.innerHTML = opts.map(([k, ic, ok]) => `<button class="bopt" data-k="${k}" ${ok ? '' : 'disabled'}><i>${ic}</i><b lang="${LANG}">${word(k)}</b></button>`).join('');
  box.classList.add('open');
  box.querySelectorAll('.bopt').forEach(b => b.onpointerdown = e => { e.stopPropagation(); if (b.disabled) return say(word(b.dataset.k)); say(word(b.dataset.k)); const k = b.dataset.k;
    if (k === 'give' || k === 'eat') return pickItem(k, k === 'eat' ? food : gifts);
    box.classList.remove('open'); turn(k); });
}
function pickItem(k, items) {
  const box = $('#bmenu'); box.innerHTML = items.map(i => `<button class="bopt" data-i="${i}"><i>${PIC[i] || '•'}</i><b lang="${LANG}">${word(i)}</b></button>`).join('') + `<button class="bopt" data-back="1"><i>↩</i></button>`;
  box.querySelectorAll('.bopt').forEach(b => b.onpointerdown = e => { e.stopPropagation(); if (b.dataset.back) return menu(); const it = b.dataset.i; say(`${word(k)} ${word(it)}`); box.classList.remove('open'); turn(k, it); });
}
async function turn(k, item) {
  const B = battle, f = B.foe, F = f.foe, D = FOE[F.kind];
  if (k === 'jump') await doJump(f, D);
  if (k === 'hit') await doHit(f, D);
  if (k === 'wordW') await doWord(f, D);
  if (k === 'eat') { bag[item]--; bagUI(); eatIt(item); await wait(900); }
  if (k === 'give') { bag[item]--; bagUI(); await wait(500);
    if ((D.likes || []).includes(item)) { card(`${word(item)} ♥`, foeTop()); say(word('thanks')); F.calm = true; await wait(1200); return endBattle('calm'); }
    card(`${word(item)} ✗`, foeTop()); say(word('wrong')); await wait(900); }
  if (k === 'run') { if (Math.random() < .65) { card(word('run'), heroTop()); await wait(600); return endBattle('run'); } card(`${word('run')} ✗`, heroTop()); await wait(700); }
  battleUI();
  if (F.hp <= 0) return endBattle('win');
  if (S.hp <= 0) return endBattle('lose');
  await wait(500); await foeTurn(f, D); battleUI();
  if (S.hp <= 0) return endBattle('lose');
  menu();
}
function hurtFoe(n, good) { const F = battle.foe.foe; F.hp = Math.max(0, F.hp - n); battle.foe.jig = 1; card(num(n), foeTop(), 'dmg'); battleUI(); }
function hurtMe(n) { S.hp = Math.max(0, S.hp - n); card(num(n), heroTop(), 'dmg me'); heartsUI(); $('#hurt').classList.add('on'); setTimeout(() => $('#hurt').classList.remove('on'), 250); }
const good = () => { card(word('good') + ' !', heroTop(), 'good'); say(word('good')); };
// a ring that closes on a spot: tap as it meets the mark
function ring(at, ms) {
  const el = document.createElement('div'); el.className = 'ring'; $('#battle').appendChild(el); const t0 = performance.now();
  const step = () => { if (!el.isConnected) return; const k = (performance.now() - t0) / ms, p = screenOf(at()); el.style.left = p[0] + 'px'; el.style.top = p[1] + 'px'; el.style.setProperty('--s', Math.max(.3, 3 - 2 * k)); if (k < 1.3) requestAnimationFrame(step); else el.remove(); };
  step(); return el;
}
function tapIn(t0, t1) { return new Promise(res => { const now = performance.now(); if (tapAt >= t0 && tapAt <= t1) return res(true); tapWaiter = t => { if (t >= t0 && t <= t1) { tapWaiter = null; res(true); } }; setTimeout(() => { tapWaiter = null; res(tapAt >= t0 && tapAt <= t1); }, t1 - now + 20); }); }
async function tween(ms, fn) { const t0 = performance.now(); return new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); fn(k); if (k < 1) requestAnimationFrame(step); else res(); }; step(); }); }
async function doJump(f, D) {
  const B = battle, [hx, hz] = B.hero, top = f.root.position.clone(), h0 = H(hx, hz), ft = top.y + (D.flying ? .6 : .7);
  tapAt = 0; const r = ring(() => f.root.position.clone().add(new THREE.Vector3(0, .9, 0)), 650); const t0 = performance.now();
  const hit = tapIn(t0 + 520, t0 + 760);
  await tween(650, k => { player.x = lerp(hx, top.x, k); player.z = lerp(hz, top.z, k); player.y = lerp(h0, ft, k) + Math.sin(Math.PI * k) * 2.4; });
  r.remove();
  if (D.spiky) { hurtMe(1); card(word('ouch') + ' !', heroTop()); say(word('ouch')); }
  else { hurtFoe(1); if (await hit && f.foe.hp > 0) { good(); const t1 = performance.now(); await tween(450, k => { player.y = ft + Math.sin(Math.PI * k) * 1.6; }); hurtFoe(1); } }
  await tween(500, k => { player.x = lerp(top.x, hx, k); player.z = lerp(top.z, hz, k); player.y = lerp(ft, h0, k) + Math.sin(Math.PI * k) * 1.5; });
  player.y = h0;
}
async function doHit(f, D) {
  const B = battle, [hx, hz] = B.hero, [fx, fz] = B.foePos, stop = [lerp(hx, fx, .7), lerp(hz, fz, .7)];
  await tween(350, k => { player.x = lerp(hx, stop[0], k); player.z = lerp(hz, stop[1], k); player.y = H(player.x, player.z); player.moving = 1.5; });
  // a meter: stop it in the gold
  const m = $('#meter'); m.classList.add('open'); const cur = m.querySelector('i'); tapAt = 0; const t0 = performance.now(); let v = 0;
  const pressed = await new Promise(res => { tapWaiter = t => { tapWaiter = null; res(true); }; const step = () => { if (!m.classList.contains('open')) return; v = ((performance.now() - t0) / 900) % 2; v = v > 1 ? 2 - v : v; cur.style.left = (v * 100) + '%'; if (performance.now() - t0 > 3600) { tapWaiter = null; res(false); } else requestAnimationFrame(step); }; step(); });
  m.classList.remove('open');
  attachStick(); stick.visible = true; await tween(260, k => { battle.armX = -2.8 + 3.4 * k; });
  if (D.flying) { card(word('wrong') + ' !', foeTop()); say(word('wrong')); }
  else if (pressed && v > .78 && v < .96) { good(); hurtFoe(2); } else hurtFoe(1);
  await wait(250); stick.visible = false; battle.armX = null;
  await tween(350, k => { player.x = lerp(stop[0], hx, k); player.z = lerp(stop[1], hz, k); player.y = H(player.x, player.z); player.moving = 1.5; });
}
const stick = (() => { const s = LP.box(.07, .07, .9, 0x7a5a3a, 0, -.62, .4, null); s.visible = false; return s; })();
function attachStick() { if (stick.parent) stick.parent.remove(stick); hero.arms[1].add(stick); }
// a word quiz: see a picture, pick its word; or hear a word, pick its picture
function quizItems(n = 3) {
  const pool = Object.keys(EMO).filter(k => WORDS[k]), knownP = pool.filter(k => known.has(k)), ans = (knownP.length ? knownP : pool)[Math.floor(Math.random() * (knownP.length || pool.length))];
  const others = pool.filter(k => k !== ans && word(k) !== word(ans)).sort(() => Math.random() - .5).slice(0, n - 1);
  return { ans, opts: [ans, ...others].sort(() => Math.random() - .5) };
}
function quiz(mode, ms) {
  const { ans, opts } = quizItems(), box = $('#quiz');
  box.innerHTML = `<div class="qq">${mode === 'see' ? `<span class="big">${EMO[ans]}</span>` : `<button class="hear">🔊</button>`}<div class="qbar"><i></i></div></div><div class="qopts">${opts.map(k => `<button class="qopt" data-k="${k}" ${mode === 'see' ? `lang="${LANG}">${word(k)}` : `>${EMO[k]}`}</button>`).join('')}</div>`;
  box.classList.add('open'); if (mode === 'hear') { say(word(ans)); box.querySelector('.hear').onpointerdown = e => { e.stopPropagation(); say(word(ans)); }; }
  const bar = box.querySelector('.qbar i'); bar.style.transition = `width ${ms}ms linear`; requestAnimationFrame(() => bar.style.width = '0%');
  return new Promise(res => {
    const done = ok => { clearTimeout(to); box.classList.remove('open'); if (!ok) { card(word(ans), heroTop(), 'teach'); say(word(ans)); } if (!known.has(ans)) { known.add(ans); for (const o of byWord[ans] || []) o.fade = .001; updateCount(); } res(ok); };
    const to = setTimeout(() => done(false), ms);
    box.querySelectorAll('.qopt').forEach(b => b.onpointerdown = e => { e.stopPropagation(); const k = b.dataset.k; if (mode === 'see') say(word(k)); b.classList.add(k === ans ? 'right' : 'wrong'); setTimeout(() => done(k === ans), 500); });
  });
}
async function doWord(f, D) {
  const ok = await quiz(Math.random() < .5 ? 'see' : 'hear', 6500);
  if (ok) { good(); for (let i = 0; i < 24; i++) sparkle(f.root.position); hurtFoe(D.flying ? 3 : 2); } else { card(word('wrong'), foeTop()); }
  await wait(600);
}
const sparks = [];
function sparkle(p) { const m = LP.ball(.07, LP.MB(0xfff0a0), p.x + rnd(-.6, .6), p.y + rnd(.2, 1.6), p.z + rnd(-.6, .6), scene, 4, 3); sparks.push({ m, v: rnd(1, 3), life: .8 }); }
// the enemy's turn: watch for the "!" and tap just before it lands to guard
async function attack(f, ms = 260, after) {
  const B = battle, [hx, hz] = B.hero, [fx, fz] = B.foePos, y0 = f.root.position.y;
  card('!', foeTop(), 'warn'); f.jig = 1;
  await wait(rnd(500, 1300));
  tapAt = 0; const t0 = performance.now(), impact = t0 + ms;
  const guarded = tapIn(impact - 220, impact + 40);
  await tween(ms, k => { f.root.position.x = lerp(fx, lerp(fx, hx, .8), k); f.root.position.z = lerp(fz, lerp(fz, hz, .8), k); f.root.position.y = y0 + (f.foe.kind === 'crow' ? -k * 1.2 : Math.sin(Math.PI * k) * .4); });
  const g = await guarded, sup = g && Math.abs(tapAt - impact) < 70;
  if (g) { card(word('guard') + (sup ? ' !!' : ''), heroTop(), 'good'); say(word('guard')); if (sup) hurtFoe(1); } else { hurtMe(1); if (after) after(); }
  await tween(300, k => { f.root.position.x = lerp(lerp(fx, hx, .8), fx, k); f.root.position.z = lerp(lerp(fz, hz, .8), fz, k); f.root.position.y = lerp(f.root.position.y, y0, k); });
}
async function foeTurn(f, D) {
  const K = f.foe.kind;
  if (K === 'snake') return attack(f, 240);
  if (K === 'crab') { await attack(f, 220); await wait(150); return attack(f, 200); }
  if (K === 'crow') return attack(f, 320, () => { const ks = Object.keys(bag).filter(k => bag[k] > 0); if (ks.length) { const k = ks[Math.floor(Math.random() * ks.length)]; bag[k]--; bagUI(); card(`${word(k)} ✗`, foeTop(), 'warn'); say(word(k)); } });
  if (K === 'goose') {
    if (Math.random() < .5) return attack(f, 260);
    // it honks a word at you: find its picture to dodge
    card('!', foeTop(), 'warn'); f.jig = 1; await wait(600);
    const ok = await quiz('hear', 4000);
    if (ok) { card(word('guard'), heroTop(), 'good'); } else hurtMe(1);
  }
}
async function endBattle(how) {
  const B = battle, f = B.foe, F = f.foe;
  $('#bmenu').classList.remove('open'); $('#quiz').classList.remove('open');
  if (how === 'win') { card(word('win') + ' !', foeTop(), 'big'); say(word('win')); for (let i = 0; i < 30; i++) sparkle(f.root.position); await tween(700, k => f.root.scale.setScalar(1 - k)); f.root.visible = false; f.root.scale.setScalar(1); F.gone = 90; }
  if (how === 'calm') { card('♥', foeTop(), 'big'); f.root.visible = false; F.gone = 120; }
  if (how === 'lose') { card(word('lose'), heroTop(), 'big'); say(word('lose')); await wait(1400); S.hp = S.max; heartsUI(); player.x = -5; player.z = -7.5; player.y = H(-5, -7.5); F.cool = 6; }
  if (how === 'run') F.cool = 6;
  if (how !== 'win' && how !== 'calm') { f.root.position.set(F.home[0], H(...F.home), F.home[1]); }
  F.cool = Math.max(F.cool, 4);
  await wait(how === 'win' ? 500 : 200);
  battle = null; document.body.classList.remove('fighting'); player.yaw = player.face + Math.PI; heartsUI();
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
  hero = LP.person({ female: me.body === 1, scale: lerp(.88, 1.12, me.height), top: 0xe8e0d0, bottom: 0x3a4a5a, skin: sk0, face: me.face });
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
  if (typeof attachStick === 'function' && stick) attachStick();
}
buildHero();
const SPEED = 10, JUMP = 9, GRAV = 22, GALLOP = 18, HORSE_JUMP = 10;

// ---------------- tapping: jiggle, name, say
const known = new Set();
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
  if (battle || race) return;
  const t = hit.thing, w = word(t.key), first = !known.has(t.key);
  if (first) { known.add(t.key); for (const o of byWord[t.key]) o.fade = .001; updateCount(); }
  if (verb !== 'what') return act(t, hit);
  if (!t.still) jiggle(t);
  showName(w, t.root, t.root.worldToLocal(hit.point ? hit.point.clone() : t.root.position.clone().setY(t.root.position.y + t.top)), first);
  say(w);
  if (first) { known.add(t.key); for (const o of byWord[t.key]) o.fade = .001; updateCount(); }
  hint('');
  if (t.npc) { const b = $('#verbs .verb[data-v=talk]'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
}
function tapPart(hit) {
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
function updateCount() {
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
$('#jump').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); jump(); });
let glideHinted = false;
function jump() {
  if (battle || race) return;
  if (player.ride) { if (player.ground) { player.vy = HORSE_JUMP; player.ground = false; } return; }
  if (player.ground) { player.vy = JUMP; player.ground = false; if (!glideHinted) { glideHinted = true; setTimeout(() => !player.ground && hint('Jump again in the air to open your kite'), 250); } return; }
  glide(!player.glide);
}
function mount() {
  if (player.ride) { // get down beside the horse
    const h = player.ride; player.ride = null; say(word('getoff'));
    const a = h.root.rotation.y + Math.PI / 2; let x = player.x + Math.sin(a) * 1.4, z = player.z + Math.cos(a) * 1.4;
    if (blocked(x, z, player.y)) { x = player.x - Math.sin(a) * 1.4; z = player.z - Math.cos(a) * 1.4; }
    player.x = x; player.z = z; player.y = floorAt(x, z, player.y + 1); hero.g.position.set(0, 0, 0); hero.g.rotation.set(0, 0, 0); rideBtn();
    return;
  }
  if (dist2(horse) > 3.2) return;
  say(word('ride')); glide(false); player.ride = horse; player.x = horse.root.position.x; player.z = horse.root.position.z; player.face = horse.root.rotation.y;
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
  const l = making || battle || race ? 0 : Math.hypot(mx, mz);
  // run (or glide)
  let dx = 0, dz = 0;
  if (l > .05) { const sp = (player.ride ? GALLOP : player.glide ? 12 : SPEED) * Math.min(1, l) / l * dt, c = Math.cos(player.yaw), s = Math.sin(player.yaw); dx = (mx * c + mz * s) * sp; dz = (-mx * s + mz * c) * sp; player.face = Math.atan2(dx, dz); player.moving = Math.min(1, l) * 1.5; }
  else if (player.glide) { dx = Math.sin(player.face) * 8 * dt; dz = Math.cos(player.face) * 8 * dt; }
  if (dx || dz) for (let i = 0; i < 3; i++) { const sx = dx / 3, sz = dz / 3; if (!blocked(player.x + sx, player.z, player.y)) player.x += sx; if (!blocked(player.x, player.z + sz, player.y)) player.z += sz; }
  // jump, fall, glide (in a fight, the moves place you)
  if (!battle) {
    player.vy -= GRAV * dt; if (player.glide) player.vy = Math.max(player.vy, -2.2);
    player.y += player.vy * dt;
    const fl = floorAt(player.x, player.z, player.y);
    if (player.y <= fl) { player.y = fl; player.vy = 0; player.ground = true; if (player.glide) glide(false); }
    else if (player.y - fl > .25) player.ground = false;
  } else player.ground = true;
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
  else { hero.legs.forEach(g => g.rotation.z = 0); LP.animLimbs(hero, player.ground ? player.moving : 0, dt, heroAnim); player.moving = 0; if (battle && battle.armX != null) hero.arms[1].rotation.x = battle.armX; }
  if (player.glide) { hero.arms.forEach(a => a.rotation.x = -2.9); hero.legs.forEach((g, i) => g.rotation.x = Math.sin(T * 3 + i * 3) * .2); }
  else if (!player.ground) { hero.legs.forEach((g, i) => g.rotation.x = i ? -.5 : .6); hero.arms.forEach(a => a.rotation.x = -1); }
  if (glider.root.visible) glider.obj.rotation.z = Math.sin(T * 1.7) * .06;
  // camera: behind on a boom; in the creator, in front, closer to the face when a face part is chosen
  if (making) makerCamera(dt);
  else if (battle) battleCamera(dt);
  else if (race) { camera.position.lerp(v3.set(sx(8) + 4.5, wy(8) + 3.6, 8.5), Math.min(1, dt * 3)); camera.lookAt(sx(2.5), wy(2.5) + .2, 2.5); }
  else {
    const p = clamp(player.pitch, -1.1, .6), hx = player.x, hy = player.y + (player.ride ? 2.6 : 1.6), hz = player.z;
    const D = player.ride ? 8.5 : 6.5, bx = Math.sin(player.yaw) * Math.cos(p), bz = Math.cos(player.yaw) * Math.cos(p), by = -Math.sin(p);
    let cx = hx + bx * D, cy = hy + by * D, cz = hz + bz * D; cy = Math.max(cy, H(cx, cz) + .5);
    camera.position.set(cx, cy, cz); camera.lookAt(hx, hy + .2, hz);
  }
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
  forageTick(dt); npcTick(dt, T); raceTick(dt, T); foeTick(dt, T);
  for (const sp of sparks) { sp.life -= dt; sp.m.position.y += sp.v * dt; sp.m.scale.setScalar(Math.max(.01, sp.life)); if (sp.life <= 0 && sp.m.parent) scene.remove(sp.m); }
  for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);
  for (const t2 of things) if (t2.shake > 0) { t2.shake -= dt; t2.root.rotation.y += Math.sin(t2.shake * 40) * .05; }
  if (!race && fishT) { fishT.hop -= dt; if (fishT.hop <= 0 && fishT.hop > -1.2) { fishT.root.visible = true; const k = -fishT.hop / 1.2; fishT.root.position.set(5.5 + k * 2.5, WATER_Y + Math.sin(Math.PI * k) * 1.4, -12.5); fishT.root.rotation.x = -1.6 + k * 3.2; } else if (fishT.hop <= -1.2) { fishT.root.visible = false; fishT.hop = rnd(4, 9); } } stream.obj.material.map.offset.set(0, -T * .28);
  cardsTick(dt);
  renderer.render(scene, camera);
}
updateCount(); voiceStatus(); heartsUI();
let hadMe = false; try { hadMe = !!localStorage.getItem('proto-me2'); } catch (e) { }
if (!hadMe) openMaker(); else hint('Tap anything to learn its name');
requestAnimationFrame(frame);
window.__proto = { get battle() { return battle; }, startBattle, foes, setVerb, get verb() { return verb; }, act, S, GAPS, gapAt, signs, menu, turn, bag, Q, npcs, talkTo, nextLine, get talking() { return talking; }, take, nearForage, dropSticks, get race() { return race; }, sx, BR, deckY, onBridge, forage, horse, mount, get ride() { return player.ride; }, camera, things, tap, pick, known, player, byWord, say, jump, H, openMaker, closeMaker, selectTab, get me() { return me; }, get tab() { return tab; }, cycleVoice, get mode() { return mode; }, CLIPS, get voice() { return voice; }, get making() { return making; }, proxies: () => proxies, CRAG, HILL, glider };
