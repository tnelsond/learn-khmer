// Prototype 1: naming the world.
// Start by making yourself: tap a part of your body to hear its name, then change it.
// Then third person, on rolling hills you can climb, ringed by stone cliffs. Everything starts grey.
// Tap a thing: it jiggles, its name appears where you tapped, and it is spoken, every time;
// every thing with that name gets its colour back. Run, jump, and in the air jump again to open your kite.
// Speech: the device's own Khmer/Lao voice; PeakSlab recordings when it has none (or it fails),
// played through one shared <audio> element so phones on silent still play them.
const LIB = new URL(document.querySelector('meta[name=lib]').content, location.href).href;
const THREE = await import(LIB + 'three.module.min.js');
const LP = await import(LIB + 'lowpoly.js');
const { LANGS } = await import(LIB + 'i18n.js');

let LANG = 'km'; try { LANG = new URLSearchParams(location.search).get('lang') || localStorage.getItem('proto-lang') || 'km'; } catch (e) { }
if (!LANGS[LANG]) LANG = 'km';
const LG = LANGS[LANG];
document.documentElement.lang = LANG; document.documentElement.style.setProperty('--kh', LG.font);
const { ROM } = await import(LIB + (LANG === 'lo' ? 'audio-lo.js' : 'audio.js'));
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = k => k * k * (3 - 2 * k);

// ---------------- words: [Khmer, Lao]
const WORDS = {
  tree: ['ដើមឈើ', 'ຕົ້ນໄມ້'], house: ['ផ្ទះ', 'ເຮືອນ'], water: ['ទឹក', 'ນ້ຳ'], chicken: ['មាន់', 'ໄກ່'], stone: ['ថ្ម', 'ຫີນ'],
  flower: ['ផ្កា', 'ດອກໄມ້'], dog: ['ឆ្កែ', 'ໝາ'], cow: ['គោ', 'ງົວ'], cloud: ['ពពក', 'ເມກ'], sun: ['ព្រះអាទិត្យ', 'ຕາເວັນ'],
  mountain: ['ភ្នំ', 'ພູ'], boat: ['ទូក', 'ເຮືອ'], bee: ['ឃ្មុំ', 'ເຜິ້ງ'], bear: ['ខ្លាឃ្មុំ', 'ໝີ'], honey: ['ទឹកឃ្មុំ', 'ນ້ຳເຜິ້ງ'],
  mushroom: ['ផ្សិត', 'ເຫັດ'], chair: ['កៅអី', 'ຕັ່ງ'], door: ['ទ្វារ', 'ປະຕູ'], leaf: ['ស្លឹក', 'ໃບໄມ້'], grass: ['ស្មៅ', 'ຫຍ້າ'],
  kite: ['ខ្លែង', 'ວ່າວ'], cliff: ['ច្រាំងថ្ម', 'ໜ້າຜາ'], me: ['ខ្ញុំ', 'ຂ້ອຍ'], skin: ['ស្បែក', 'ຜິວ'],
  // the body
  head: ['ក្បាល', 'ຫົວ'], face: ['មុខ', 'ໜ້າ'], eye: ['ភ្នែក', 'ຕາ'], ear: ['ត្រចៀក', 'ຫູ'], nose: ['ច្រមុះ', 'ດັງ'], mouth: ['មាត់', 'ປາກ'],
  hair: ['សក់', 'ຜົມ'], arm: ['ដៃ', 'ແຂນ'], hand: ['ដៃ', 'ມື'], leg: ['ជើង', 'ຂາ'], foot: ['ជើង', 'ຕີນ'], body: ['ខ្លួន', 'ໂຕ'],
};
const BODY = ['head', 'face', 'eye', 'ear', 'nose', 'mouth', 'hair', 'arm', 'hand', 'leg', 'foot', 'body'];
const word = k => WORDS[k][LANG === 'lo' ? 1 : 0];

// ---------------- speech
const AU = new Audio(); AU.preload = 'auto'; AU.setAttribute('playsinline', '');
function wav(s, rate = 16000) {
  const b = new ArrayBuffer(44 + s.length * 2), v = new DataView(b), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + s.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, s.length * 2, true);
  for (let i = 0; i < s.length; i++) v.setInt16(44 + i * 2, clamp(s[i], -1, 1) * 32767, true);
  return new Blob([b], { type: 'audio/wav' });
}
const SILENT = URL.createObjectURL(wav(new Float32Array(800)));
let unlocked = false;
function unlock() {
  if (unlocked) return; unlocked = true;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
  AU.src = SILENT; AU.play().catch(() => { });
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { }
}
addEventListener('pointerdown', unlock, true); addEventListener('keydown', unlock, true);
let voice = null;
function findVoice() { try { voice = speechSynthesis.getVoices().find(v => LG.tts.test(v.lang.replace('_', '-'))) || null; } catch (e) { } voiceStatus(); }
let recP = null, recState = '';
function recordings() {
  if (!recP) { recState = 'loading'; voiceStatus();
    recP = import(LIB + 'peakaudio.js').then(m => m.peakAudio({ ...LG.peak, sources: ['https://peakslab.org/', LIB] })).then(p => { recState = 'ready'; voiceStatus(); return p; }).catch(e => { console.warn(e); recState = 'none'; voiceStatus(); return null; }); }
  return recP;
}
function voiceStatus() { const el = $('#voice'); if (!el) return; el.textContent = voice ? `🔊 ${voice.name}` : recState === 'ready' ? '🔊 recordings' : recState === 'loading' ? '🔊 loading recordings…' : recState === 'none' ? '🔇 no voice found' : '🔊'; }
findVoice(); try { speechSynthesis.addEventListener('voiceschanged', findVoice); } catch (e) { }
setTimeout(() => { if (!voice) recordings(); }, 1500); // no voice on this device: get the recordings ready
let sayN = 0;
function say(w) {
  const n = ++sayN;
  if (voice) {
    let started = false;
    try {
      if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(w); u.voice = voice; u.lang = voice.lang; u.rate = .85;
      u.onstart = () => started = true; u.onerror = () => { if (!started && n === sayN) playRec(w, n); };
      speechSynthesis.speak(u);
      setTimeout(() => { if (!started && n === sayN && !speechSynthesis.speaking) playRec(w, n); }, 1400);
      return;
    } catch (e) { }
  }
  playRec(w, n);
}
async function playRec(w, n) {
  const p = await recordings(); if (n !== sayN || !p) return;
  const s = p.samples(w); if (!s) return;
  try { if (AU._url) URL.revokeObjectURL(AU._url); AU._url = AU.src = URL.createObjectURL(wav(s)); await AU.play(); } catch (e) { console.warn(e); }
}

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
function H(x, z) { let h = rawH(x, z); for (const [px, pz, r, lvl] of FLAT) { const k = smooth(clamp((Math.hypot(x - px, z - pz) - r) / 7, 0, 1)); h = lvl + (h - lvl) * k; } return h; }
const WATER_Y = FLAT[0][3] + .55;
// the ring of cliffs at the edge, and a flat-topped crag beside the big hill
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
  root.traverse(m => { if (m.isMesh && m.material && !m.userData.proxy) { m.material = m.material.clone(); if (m.material.color) mats.push([m.material, m.material.color.clone()]); } });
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
pond.obj.material.map.repeat.set(4, 4); circles.push({ root: { position: new THREE.Vector3(POND[0], 0, POND[1]) }, r: 4.6 });
const boat = (() => { const b = new THREE.Group(); LP.box(.9, .3, 2.6, 0x7a4a24, 0, .15, 0, b); for (const s of [-1, 1]) LP.box(.1, .3, 2.6, 0x6a3a1a, s * .45, .35, 0, b); return thing('boat', b, { at: [8, WATER_Y - .05, -12], top: .8, hit: 1.3 }); })();
// a stilt house
{ const h = new THREE.Group(); for (const [x, z] of [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]]) LP.box(.22, 2.4, .22, 0x6a4a2a, x, 1.2, z, h);
  LP.box(4.6, .2, 3.8, 0x8a6a3a, 0, 2.4, 0, h); LP.box(4.4, 2.2, 3.6, 0xc8a878, 0, 3.5, 0, h);
  const r = LP.cone(3.8, 2.2, 0x9a5a2a, 0, 5.7, 0, h, 4); r.rotation.y = Math.PI / 4; r.scale.z = .8;
  for (let i = 0; i < 5; i++) LP.box(1, .1, .3, 0x6a4a2a, 2.6, .4 + i * .45, 0, h);
  thing('house', h, { at: [-9, -14], r: 3, top: 7 }); }
// trees; a great honey tree with its bear and honey pot
const tree = (x, z, s = 1) => { const t = new THREE.Group(); LP.cyl(.25 * s, .35 * s, 3 * s, 0x6a4a2a, 0, 1.5 * s, 0, t, 6); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 * s - i * .2, 0), new THREE.MeshLambertMaterial({ color: 0x4a8a3a, flatShading: true })); c.position.set(rnd(-.5, .5) * s, (3.4 + i * .9) * s, rnd(-.5, .5) * s); t.add(c); } return thing('tree', t, { at: [x, z], r: .5 * s, top: 6 * s }); };
for (const [x, z, s] of [[-16, -6, 1.2], [14, -22, 1], [-3, -26, 1.4], [18, 6, 1.1], [-22, 12, 1.3], [26, -8, .9], [-28, -20, 1.2], [8, 26, 1], [30, 18, 1.3], [-34, -2, 1.1], [12, 38, 1.2], [-14, 34, 1], [36, -28, 1.4], [-40, 24, 1.2], [24, 34, .9], [-6, 44, 1.3], [-20, -46, 1.1], [-8, -36, .9], [44, 6, 1.2], [-48, 8, 1]]) tree(x, z, s);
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

// ---------------- you: made in the creator, seen from behind. Plain clothes: better ones are for buying later.
const SKINS = [0xf0c8a0, 0xd8a878, 0xb88458, 0x9a6a40, 0x7a4e2c, 0x5a3820], HAIRC = [0x14100c, 0x3a2414, 0x6a4424, 0x9a7a50, 0xb0b0a8];
let me = { shape: 0, height: 1, face: 3, skin: 2, hairStyle: 0, hairC: 0 };
try { const j = JSON.parse(localStorage.getItem('proto-me')); if (j) me = Object.assign(me, j); } catch (e) { }
const player = { x: 0, z: 4, y: H(0, 4), vy: 0, ground: true, glide: false, yaw: 0, pitch: -.25, face: Math.PI, moving: 0 };
let hero = null, proxies = [];
const heroAnim = {}, heroRoot = new THREE.Group(); scene.add(heroRoot);
const glider = (() => { const k = kiteShape(0xc83a2a); const rim = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), new THREE.MeshLambertMaterial({ color: 0xe8c040, flatShading: true })); rim.scale.set(1, 1.3, .08); rim.position.z = -.03; k.add(rim);
  k.rotation.x = -Math.PI / 2 + .25; for (const s of [-1, 1]) { const st = LP.box(.02, 2.2, .02, 0xe8e0c0, s * .5, -1.1, 0, k); st.rotation.z = s * .25; }
  k.scale.setScalar(.8); const t = thing('kite', k, { at: [0, 2.9, 0], top: .4, parent: heroRoot }); t.root.visible = false; return t; })();
function buildHero() {
  if (hero) heroRoot.remove(hero.g);
  hero = LP.person({ female: me.shape === 1, scale: [.9, 1, 1.1][me.height], top: 0xe8e0d0, bottom: 0x3a4a5a, skin: SKINS[me.skin], hair: me.hairStyle === 2 ? undefined : HAIRC[me.hairC], longHair: me.hairStyle === 1, face: me.face });
  heroRoot.add(hero.g);
  const sk = new THREE.Color(SKINS[me.skin]).lerp(new THREE.Color(0xffe2c4), .2).getHex();
  for (const s of [-1, 1]) LP.ball(.07, sk, s * .285, -.02, -.01, hero.head, 5, 4).scale.set(.5, 1, .8);
  // tap targets on each part of the body
  proxies = []; const d = me.shape === 1 ? .12 : 0;
  const add = (part, parent, x, y, z, r, sy = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), PROXY); m.position.set(x, y, z); m.scale.y = sy; m.userData.part = part; parent.add(m); proxies.push(m); };
  add('head', hero.head, 0, -.02, -.12, .25); add('face', hero.head, 0, -.06, .04, .19);
  for (const s of [-1, 1]) { add('eye', hero.head, s * .09, .035, .25, .075); add('ear', hero.head, s * .3, -.02, 0, .09); }
  add('nose', hero.head, 0, -.06, .28, .04); add('mouth', hero.head, 0, -.15, .26, .065);
  if (me.hairStyle !== 2) add('hair', hero.head, 0, .25, -.02, .23);
  for (const a of hero.arms) { add('arm', a, 0, -.24, 0, .12, 1.8); add('hand', a, 0, -.58, 0, .09); }
  for (const l of hero.legs) add('leg', l, 0, -.2, 0, .14, 1.6);
  for (const k of hero.knees) { add('leg', k, 0, -.14, 0, .11, 1.4); add('foot', k, 0, -.37, .06, .1); }
  add('body', hero.b, 0, 1.15 + d, 0, .3, 1.5);
}
buildHero();
const SPEED = 10, JUMP = 9, GRAV = 22;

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
  const t = hit.thing, w = word(t.key), first = !known.has(t.key);
  if (!t.still) jiggle(t);
  showName(w, t.root, t.root.worldToLocal(hit.point ? hit.point.clone() : t.root.position.clone().setY(t.root.position.y + t.top)), first);
  say(w);
  if (first) { known.add(t.key); for (const o of byWord[t.key]) o.fade = .001; updateCount(); }
  hint('');
}
function tapPart(hit) {
  const k = hit.part, w = word(k), first = !known.has(k);
  heroJig = 1; showName(w, hit.obj, new THREE.Vector3(), first); say(w);
  if (first) { known.add(k); updateCount(); }
  if (making) choosePart(k, true);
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

// ---------------- the character creator: tap a part of yourself, hear its name, change it
let making = false, makeYaw = 0, makeFocus = 'body';
const OPTS = {
  hair: [['hairStyle', 3], ['hairC', HAIRC]],
  head: [['face', 7]], face: [['face', 7]], eye: [['face', 7]], ear: [['face', 7]], nose: [['face', 7]], mouth: [['face', 7]],
  body: [['shape', 2], ['height', 3]],
  arm: [['skin', SKINS]], hand: [['skin', SKINS]], leg: [['skin', SKINS]], foot: [['skin', SKINS]],
};
const num = n => String(n).replace(/\d/g, d => LG.digits[d]);
function choosePart(k, focus) {
  makeFocus = k;
  const p = $('#mopts'); p.innerHTML = '';
  const mw = $('#mword'); mw.textContent = word(k); mw.onpointerdown = e => { e.stopPropagation(); say(word(k)); heroJig = 1; };
  for (const [field, vals] of OPTS[k] || []) {
    const row = document.createElement('div'); row.className = 'orow';
    if (field === 'skin') { const lab = document.createElement('button'); lab.className = 'olab'; lab.lang = LANG; lab.textContent = word('skin'); lab.onpointerdown = e => { e.stopPropagation(); say(word('skin')); }; row.appendChild(lab); }
    const n = typeof vals === 'number' ? vals : vals.length;
    for (let i = 0; i < n; i++) {
      const b = document.createElement('button'); b.className = 'opt' + (me[field] === i ? ' on' : '');
      if (typeof vals === 'number') { b.textContent = num(i + 1); b.lang = LANG; }
      else { b.classList.add('sw'); b.style.background = '#' + vals[i].toString(16).padStart(6, '0'); b.setAttribute('aria-label', field + ' ' + (i + 1)); }
      b.onpointerdown = e => { e.stopPropagation(); me[field] = i; buildHero(); choosePart(k); heroJig = 1; if (typeof vals === 'number') say(LG.numWords(i + 1)); else if (field === 'skin') say(word('skin')); else say(word(k)); try { localStorage.setItem('proto-me', JSON.stringify(me)); } catch (x) { } };
      row.appendChild(b);
    }
    p.appendChild(row);
  }
}
function openMaker() {
  making = true; document.body.classList.add('making'); makeYaw = 0;
  player.x = 0; player.z = 4; player.y = H(0, 4); glide(false);
  for (const c of cards) c.life = 0;
  choosePart('body'); updateCount();
}
function closeMaker() {
  making = false; document.body.classList.remove('making');
  try { localStorage.setItem('proto-me', JSON.stringify(me)); } catch (e) { }
  player.face = Math.PI; player.yaw = 0; hint('Tap anything to learn its name');
}
$('#mdone').onpointerdown = e => { e.stopPropagation(); closeMaker(); };
$('#mebtn').onpointerdown = e => { e.stopPropagation(); say(word('me')); openMaker(); };
$('#mebtn').textContent = word('me');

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
  if (player.ground) { player.vy = JUMP; player.ground = false; if (!glideHinted) { glideHinted = true; setTimeout(() => !player.ground && hint('Jump again in the air to open your kite'), 250); } return; }
  glide(!player.glide);
}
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
  for (const c of circles) if (c.stand != null) { const p = c.root.position; if (Math.hypot(x - p.x, z - p.z) < c.r + .1) { const top = p.y + c.stand; if (y >= top - .35) f = Math.max(f, top); } }
  const a = Math.atan2(z - CRAG.z, x - CRAG.x); if (Math.hypot(x - CRAG.x, z - CRAG.z) < cragR(a) && y >= CRAG.top - .5) f = Math.max(f, CRAG.top);
  return f;
}
function blocked(x, z, y) {
  for (const c of circles) { if (c === boat) continue; const p = c.root.position; if (Math.hypot(x - p.x, z - p.z) < c.r + .3) { if (c.stand != null && y >= p.y + c.stand - .35) continue; return true; } }
  const a = Math.atan2(z - CRAG.z, x - CRAG.x); if (Math.hypot(x - CRAG.x, z - CRAG.z) < cragR(a) + .35 && y < CRAG.top - .5) return true;
  return Math.hypot(x, z) > ringR(Math.atan2(z, x)) - 1;
}

// ---------------- each frame
let last = performance.now(), T = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  let mx = input.jx, mz = input.jy; const k = input.keys;
  if (k.KeyW || k.ArrowUp) mz -= 1; if (k.KeyS || k.ArrowDown) mz += 1; if (k.KeyA || k.ArrowLeft) mx -= 1; if (k.KeyD || k.ArrowRight) mx += 1;
  const l = making ? 0 : Math.hypot(mx, mz);
  // run (or glide)
  let dx = 0, dz = 0;
  if (l > .05) { const sp = (player.glide ? 12 : SPEED) * Math.min(1, l) / l * dt, c = Math.cos(player.yaw), s = Math.sin(player.yaw); dx = (mx * c + mz * s) * sp; dz = (-mx * s + mz * c) * sp; player.face = Math.atan2(dx, dz); player.moving = Math.min(1, l) * 1.5; }
  else if (player.glide) { dx = Math.sin(player.face) * 8 * dt; dz = Math.cos(player.face) * 8 * dt; }
  if (dx || dz) for (let i = 0; i < 3; i++) { const sx = dx / 3, sz = dz / 3; if (!blocked(player.x + sx, player.z, player.y)) player.x += sx; if (!blocked(player.x, player.z + sz, player.y)) player.z += sz; }
  // jump, fall, glide
  player.vy -= GRAV * dt; if (player.glide) player.vy = Math.max(player.vy, -2.2);
  player.y += player.vy * dt;
  const fl = floorAt(player.x, player.z, player.y);
  if (player.y <= fl) { player.y = fl; player.vy = 0; player.ground = true; if (player.glide) glide(false); }
  else if (player.y - fl > .25) player.ground = false;
  // the hero
  heroRoot.position.set(player.x, player.y, player.z);
  const faceTo = making ? makeYaw : player.face;
  let dy = faceTo - heroRoot.rotation.y; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; heroRoot.rotation.y += dy * Math.min(1, dt * 14);
  LP.animLimbs(hero, player.ground ? player.moving : 0, dt, heroAnim); player.moving = 0;
  if (player.glide) { hero.arms.forEach(a => a.rotation.x = -2.9); hero.legs.forEach((g, i) => g.rotation.x = Math.sin(T * 3 + i * 3) * .2); }
  else if (!player.ground) { hero.legs.forEach((g, i) => g.rotation.x = i ? -.5 : .6); hero.arms.forEach(a => a.rotation.x = -1); }
  if (heroJig > 0) { heroJig = Math.max(0, heroJig - dt * 1.8); const w = Math.sin((1 - heroJig) * 22) * heroJig; hero.g.scale.set(1 - w * .06, 1 + w * .1, 1 - w * .06); } else hero.g.scale.set(1, 1, 1);
  if (glider.root.visible) glider.obj.rotation.z = Math.sin(T * 1.7) * .06;
  // camera: behind on a boom; in the creator, in front, closer to the face when a face part is chosen
  if (making) {
    const headish = ['head', 'face', 'eye', 'ear', 'nose', 'mouth', 'hair'].includes(makeFocus), hs = [.9, 1, 1.1][me.height] * (me.shape ? 1 : 1.1), ty = player.y + (headish ? 1.82 + (me.shape ? .12 : 0) : 1.0) * hs, D = headish ? 1.3 : 3.4;
    camera.position.lerp(v3.set(player.x, ty + .1, player.z + D), Math.min(1, dt * 6)); camera.lookAt(player.x, ty, player.z);
  } else {
    const p = clamp(player.pitch, -1.1, .6), hx = player.x, hy = player.y + 1.6, hz = player.z;
    const D = 6.5, bx = Math.sin(player.yaw) * Math.cos(p), bz = Math.cos(player.yaw) * Math.cos(p), by = -Math.sin(p);
    let cx = hx + bx * D, cy = hy + by * D, cz = hz + bz * D; cy = Math.max(cy, H(cx, cz) + .5);
    camera.position.set(cx, cy, cz); camera.lookAt(hx, hy + .2, hz);
  }
  // things: colour coming back, jiggles (the land itself doesn't move)
  for (const t of things) {
    if (t.fade) { t.fade = Math.min(1, t.fade + dt * 1.6); paint(t, t.fade); if (t.fade >= 1) t.fade = 0; }
    if (t.still) continue;
    let sx = t.base.x, sy = t.base.y, sz = t.base.z;
    if (t.jig > 0) { t.jig = Math.max(0, t.jig - dt * 1.7); const j = t.jig, w = Math.sin((1 - t.jig) * 22) * j; sy *= 1 + w * .22; sx *= 1 - w * .12; sz *= 1 - w * .12; t.root.rotation.z = Math.sin((1 - t.jig) * 17) * j * .1; } else if (t.root.rotation.z) t.root.rotation.z = 0;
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
  cardsTick(dt);
  renderer.render(scene, camera);
}
updateCount(); voiceStatus();
let hadMe = false; try { hadMe = !!localStorage.getItem('proto-me'); } catch (e) { }
if (!hadMe) openMaker(); else hint('Tap anything to learn its name');
requestAnimationFrame(frame);
window.__proto = { camera, things, tap, pick, known, player, byWord, say, jump, H, openMaker, closeMaker, choosePart, me, get making() { return making; }, get voice() { return voice; }, get recState() { return recState; }, proxies: () => proxies, CRAG, HILL, glider };
