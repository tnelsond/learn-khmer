// Prototype 1: naming the world.
// Third person, on rolling hills. Everything starts grey. Tap a thing: it jiggles, its name floats above it in the
// script with a pronunciation, and it is spoken; every thing with that name gets its colour back.
// Run fast, jump (Space or the jump button), drag to look around.
// Speech: the device's own Khmer/Lao voice; PeakSlab recordings only when the device has none.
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

// ---------------- words: [Khmer, Lao, pronunciation if the game's tables lack it]
const WORDS = {
  tree: ['ដើមឈើ', 'ຕົ້ນໄມ້'], house: ['ផ្ទះ', 'ເຮືອນ'], water: ['ទឹក', 'ນ້ຳ'], chicken: ['មាន់', 'ໄກ່'], stone: ['ថ្ម', 'ຫີນ'],
  flower: ['ផ្កា', 'ດອກໄມ້'], dog: ['ឆ្កែ', 'ໝາ'], cow: ['គោ', 'ງົວ'], cloud: ['ពពក', 'ເມກ'], sun: ['ព្រះអាទិត្យ', 'ຕາເວັນ'],
  mountain: ['ភ្នំ', 'ພູ'], boat: ['ទូក', 'ເຮືອ'], bee: ['ឃ្មុំ', 'ເຜິ້ງ'], bear: ['ខ្លាឃ្មុំ', 'ໝີ'], honey: ['ទឹកឃ្មុំ', 'ນ້ຳເຜິ້ງ'],
  mushroom: ['ផ្សិត', 'ເຫັດ'], chair: ['កៅអី', 'ຕັ່ງ'], door: ['ទ្វារ', 'ປະຕູ'], leaf: ['ស្លឹក', 'ໃບໄມ້'], grass: ['ស្មៅ', 'ຫຍ້າ'],
  kite: ['ខ្លែង', 'ວ່າວ'], big: ['ធំ', 'ໃຫຍ່'], small: ['តូច', 'ນ້ອຍ'], me: ['ខ្ញុំ', 'ຂ້ອຍ'],
};
const word = k => WORDS[k][LANG === 'lo' ? 1 : 0];

// ---------------- speech: the device's voice; PeakSlab recordings when it has none
let voice = null;
function findVoice() { try { voice = speechSynthesis.getVoices().find(v => LG.tts.test(v.lang)) || null; } catch (e) { } }
findVoice(); try { speechSynthesis.onvoiceschanged = findVoice; } catch (e) { }
let actx = null, peak = null, peakP = null;
function ensureAudio() { if (!actx) try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } if (actx && actx.state === 'suspended') actx.resume(); }
async function recordings() {
  peakP ??= import(LIB + 'peakaudio.js').then(m => m.peakAudio({ ...LG.peak, sources: ['https://peakslab.org/', LIB] })).then(p => (peak = p)).catch(e => (console.warn('no recordings', e), null));
  return peakP;
}
async function say(w, rate = 1) {
  ensureAudio();
  if (voice) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(w); u.voice = voice; u.lang = voice.lang; u.rate = .85; u.pitch = rate; speechSynthesis.speak(u); return; } catch (e) { } }
  const p = await recordings(); const s = p && p.samples(w);
  if (!s || !actx) return;
  const b = actx.createBuffer(1, s.length, 16000); b.copyToChannel(s, 0);
  const src = actx.createBufferSource(); src.buffer = b; src.playbackRate.value = rate; src.connect(actx.destination); src.start();
}
function blip(f = 660, d = .12) { ensureAudio(); if (!actx) return; const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + d); g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + d * 2); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d * 2); }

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


// ---------------- the land: rolling hills, a hollow for the pond, rising to a ring of high hills
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = k => k * k * (3 - 2 * k);
const rawH = (x, z) => 2.6 * Math.sin(x * .045 + 1) * Math.cos(z * .05) + 1.5 * Math.sin(x * .11 + z * .07) + .6 * Math.sin(x * .23 - z * .19) + Math.max(0, Math.hypot(x, z) - 48) * .45;
const POND = [7, -13], FLAT = [[POND[0], POND[1], 4.5, rawH(...POND) - .9], [0, 4, 3, rawH(0, 4)], [-9, -14, 3.5, rawH(-9, -14)], [-8, 16, 3.2, rawH(-8, 16)]];
function H(x, z) { let h = rawH(x, z); for (const [px, pz, r, lvl] of FLAT) { const k = smooth(clamp((Math.hypot(x - px, z - pz) - r) / 7, 0, 1)); h = lvl + (h - lvl) * k; } return h; }
const WATER_Y = FLAT[0][3] + .55;

// ---------------- things: everything you can name. Grey until named.
const things = [], byWord = {}, circles = [];
const GREY = new THREE.Color();
function thing(key, obj, o = {}) {
  const root = new THREE.Group(); root.add(obj); scene.add(root);
  if (o.at) { const [x, y, z] = o.at.length === 2 ? [o.at[0], null, o.at[1]] : o.at; root.position.set(x, y ?? H(x, z), z); }
  const mats = [];
  root.traverse(m => { if (m.isMesh && m.material && !m.userData.proxy) { m.material = m.material.clone(); if (m.material.color) mats.push([m.material, m.material.color.clone()]); } });
  if (o.hit) { const p = new THREE.Mesh(new THREE.SphereGeometry(o.hit, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); p.userData.proxy = true; p.position.y = o.hitY ?? o.hit * .6; root.add(p); }
  const t = { key, root, obj, mats, base: root.scale.clone(), jig: 0, top: o.top ?? 2, r: o.r || 0, stand: o.stand, still: o.still };
  root.userData.thing = t; things.push(t); (byWord[key] ||= []).push(t);
  if (t.r) circles.push(t);
  paint(t, 0); return t;
}
function paint(t, k) { for (const [m, c] of t.mats) { const l = c.r * .3 + c.g * .59 + c.b * .11; GREY.setRGB(l * .9 + .08, l * .9 + .08, l * .9 + .1); m.color.copy(GREY).lerp(c, k); } }

// the ground (grass): one hilly sheet
{ const g = new THREE.PlaneGeometry(200, 200, 100, 100).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const tex = LP.noiseTex.clone(); tex.repeat.set(70, 70); tex.needsUpdate = true;
  thing('grass', new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x7aa84a, map: tex, flatShading: true })), { at: [0, 0, 0], still: true }); }
// the far world
for (const [x, z, s] of [[0, -150, 1], [-90, -130, .7], [80, -140, .8]]) { const m = new THREE.Group(); LP.cone(60 * s, 70 * s, 0x7a8a7a, 0, 30 * s, 0, m, 7); LP.cone(16 * s, 18 * s, 0xf2f2f6, 0, 56 * s, 0, m, 7); thing('mountain', m, { at: [x, 10, z], still: true, top: 70 * s }); }
thing('sun', LP.glowOrb(0xfff0b0, 9), { at: [70, 95, -200], still: true, top: 12 });
for (const [x, y, z] of [[-30, 44, -80], [25, 50, -100], [60, 42, -60], [-70, 48, -40]]) thing('cloud', LP.cloud(), { at: [x, y, z], still: true, top: 6 });
// the pond in its hollow, and a boat on it
const pond = thing('water', new THREE.Mesh(new THREE.CircleGeometry(6.5, 20).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3a8aa8, map: Object.assign(LP.waterTex.clone(), { needsUpdate: true }) })), { at: [POND[0], WATER_Y, POND[1]], still: true, top: .5 });
pond.obj.material.map.repeat.set(4, 4); circles.push({ root: { position: new THREE.Vector3(POND[0], 0, POND[1]) }, r: 4.6, fixed: true });
const boat = (() => { const b = new THREE.Group(); LP.box(.9, .3, 2.6, 0x7a4a24, 0, .15, 0, b); for (const s of [-1, 1]) LP.box(.1, .3, 2.6, 0x6a3a1a, s * .45, .35, 0, b); return thing('boat', b, { at: [8, WATER_Y - .05, -12], top: .8, hit: 1.3 }); })();
// a stilt house
{ const h = new THREE.Group(); for (const [x, z] of [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]]) LP.box(.22, 2.4, .22, 0x6a4a2a, x, 1.2, z, h);
  LP.box(4.6, .2, 3.8, 0x8a6a3a, 0, 2.4, 0, h); LP.box(4.4, 2.2, 3.6, 0xc8a878, 0, 3.5, 0, h);
  const r = LP.cone(3.8, 2.2, 0x9a5a2a, 0, 5.7, 0, h, 4); r.rotation.y = Math.PI / 4; r.scale.z = .8;
  for (let i = 0; i < 5; i++) LP.box(1, .1, .3, 0x6a4a2a, 2.6, .4 + i * .45, 0, h);
  thing('house', h, { at: [-9, -14], r: 3, top: 7 }); }
// trees; a great honey tree with its bear and honey pot
const tree = (x, z, s = 1) => { const t = new THREE.Group(); LP.cyl(.25 * s, .35 * s, 3 * s, 0x6a4a2a, 0, 1.5 * s, 0, t, 6); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 * s - i * .2, 0), new THREE.MeshLambertMaterial({ color: 0x4a8a3a, flatShading: true })); c.position.set(rnd(-.5, .5) * s, (3.4 + i * .9) * s, rnd(-.5, .5) * s); t.add(c); } return thing('tree', t, { at: [x, z], r: .5 * s, top: 6 * s }); };
for (const [x, z, s] of [[-16, -6, 1.2], [14, -22, 1], [-3, -26, 1.4], [18, 6, 1.1], [-22, 12, 1.3], [26, -8, .9], [-28, -20, 1.2], [8, 26, 1], [30, 18, 1.3], [-34, -2, 1.1], [12, 38, 1.2], [-14, 34, 1], [36, -28, 1.4], [-40, 24, 1.2], [24, 34, .9], [-6, 44, 1.3]]) tree(x, z, s);
{ const big = tree(-15, 6, 2); LP.box(.9, 1.1, .3, 0x1a1008, 0, 2.6, .66, big.obj); }
{ const b = LP.animal('bear'); b.g.rotation.y = -.6; thing('bear', b.g, { at: [-12.6, 8.2], r: .7, top: 1.6 }); }
{ const p = new THREE.Group(); LP.cyl(.32, .26, .55, 0xc89a5a, 0, .28, 0, p, 9); LP.cyl(.22, .3, .1, 0xd8aa6a, 0, .6, 0, p, 9); thing('honey', p, { at: [-11.3, 9.4], top: .9, hit: .5 }); }
// flowers and bees
for (const [x, z] of [[-4, -5], [-5.5, -3.5], [-3, -3], [-6, -6], [-2.4, -6.2], [3, 4], [4.2, 5.2], [16, -12], [17, -13.5], [-20, -12], [10, 14], [11, 15.5]]) { const f = new THREE.Group(); LP.cyl(.03, .03, .5, 0x3a7a2a, 0, .25, 0, f, 4); const c = [0xe84a6a, 0xf0c030, 0xb060d0][Math.floor(rnd(0, 3))]; for (let i = 0; i < 5; i++) LP.ball(.09, c, Math.cos(i * 1.26) * .12, .52, Math.sin(i * 1.26) * .12, f, 5, 4); LP.ball(.07, 0xffe080, 0, .53, 0, f, 5, 4); thing('flower', f, { at: [x, z], top: .8, hit: .4 }); }
const bees = [];
for (let i = 0; i < 4; i++) { const b = new THREE.Group(); LP.ball(.08, 0xf0c020, 0, 0, 0, b, 6, 4).scale.z = 1.4; LP.box(.17, .03, .06, 0x1a1a1a, 0, 0, 0, b); for (const s of [-1, 1]) LP.box(.12, .01, .06, 0xffffff, s * .1, .06, 0, b); const t = thing('bee', b, { at: [-4, 1, -4], top: .3, hit: .5, hitY: 0 }); t.home = i < 2 ? [-4.5, -4.5] : [3.6, 4.6]; t.ph = rnd(0, 6); bees.push(t); }
// animals
const walkers = [];
for (let i = 0; i < 3; i++) { const c = new THREE.Group(), bd = LP.bird(i % 2 ? 0xe8e0d0 : 0x9a4a2a); bd.g.position.y = .26; LP.box(.05, .12, .14, 0xc23b3b, 0, .26, .3, bd.g); c.add(bd.g); const t = thing('chicken', c, { at: [rnd(-6, 2), rnd(2, 8)], top: .8, hit: .5 }); t.walk = { sp: .9, a: rnd(0, 6), t: 0, area: [[-8, 4], [0, 10]] }; walkers.push(t); }
{ const d = LP.animal('dog'); const t = thing('dog', d.g, { at: [2, -3], r: .5, top: 1 }); t.walk = { sp: 1.6, a: 0, t: 0, area: [[-6, 8], [-8, 6]], lp: d }; walkers.push(t); }
for (const [x, z] of [[15, 12], [19, 15]]) { const c = LP.animal('cow'); const t = thing('cow', c.g, { at: [x, z], r: 1, top: 1.8 }); t.walk = { sp: .5, a: rnd(0, 6), t: 0, area: [[10, 26], [6, 22]], lp: c }; walkers.push(t); }
// stones to hop on, mushrooms, a giant's chair, a stump with a very small door, a big leaf, a kite
for (const [x, z, s] of [[5, -6, .8], [-7, 3, .6], [11, -5, 1.1], [-12, -22, 1.4], [20, -15, .7], [-2, 12, .9], [-4, 13.5, 1.2], [-6.2, 15, 1.6], [22, -2, 1.2], [-26, 4, 1]]) thing('stone', LP.rock(s, 0x8a8a84), { at: [x, H(x, z) + s * .25, z], r: s * .85, top: s * 1.1, stand: s * .55 });
for (const [x, z, s] of [[9, -2, 1], [9.6, -1.4, .7], [8.6, -1, .5]]) { const m = new THREE.Group(); LP.cyl(.08 * s, .1 * s, .35 * s, 0xf0e8d8, 0, .17 * s, 0, m, 6); const cap = LP.ball(.28 * s, 0xc83a2a, 0, .38 * s, 0, m, 8, 5); cap.scale.y = .6; for (let i = 0; i < 4; i++) LP.ball(.04 * s, 0xffffff, Math.cos(i * 1.6) * .16 * s, .48 * s, Math.sin(i * 1.6) * .16 * s, m, 4, 3); thing('mushroom', m, { at: [x, z], top: .6 * s, hit: .4 * s }); }
{ const c = new THREE.Group(), W = 0x8a5a2a; LP.box(4, .5, 4, W, 0, 2.6, 0, c); for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) LP.box(.5, 2.6, .5, W, x, 1.3, z, c); LP.box(4, 4.6, .5, W, 0, 5.1, -1.75, c); thing('chair', c, { at: [-9, 18], r: 2.4, top: 7.8, stand: 2.85 }); }
{ const s = new THREE.Group(); LP.cyl(1.3, 1.5, 1.4, 0x7a5a3a, 0, .7, 0, s, 9); LP.cyl(1.25, 1.25, .06, 0xc8a878, 0, 1.42, 0, s, 9); thing('tree', s, { at: [4, 10], r: 1.4, top: 1.6, stand: 1.45 });
  const d = new THREE.Group(); LP.box(.3, .44, .04, 0x3a2a6a, 0, .22, 0, d); LP.ball(.025, 0xe8c040, .09, .22, .03, d, 4, 3); thing('door', d, { at: [4, H(4, 10), 11.48], top: .5, hit: .3, hitY: .22 }); }
{ const l = new THREE.Mesh(new THREE.CircleGeometry(.5, 6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4a9a3a, side: THREE.DoubleSide })); l.scale.z = 1.8; thing('leaf', l, { at: [2.4, H(2.4, 2) + .05, 2], top: .3, hit: .6, hitY: 0 }); }
const kite = (() => { const k = new THREE.Group(); const m = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), new THREE.MeshLambertMaterial({ color: 0xd84a3a, flatShading: true })); m.scale.set(1, 1.3, .12); k.add(m); LP.box(.06, 3, .06, 0xe8d8a0, 0, -2.4, 0, k); return thing('kite', k, { at: [22, 26, -30], top: 2.4, hit: 3, hitY: 0 }); })();

// ---------------- you, seen from behind
const player = { x: 0, z: 4, y: H(0, 4), vy: 0, ground: true, yaw: 0, pitch: -.25, face: Math.PI, moving: 0 };
const hero = LP.person({ top: 0xe8e0d0, bottom: 0x2a3a5a, sash: 0xc23b3b, hair: 0x1a1410, skin: 0xb08058, face: 3 }); scene.add(hero.g);
const heroAnim = {};
const SPEED = 10, JUMP = 9, GRAV = 22;

// ---------------- tapping: jiggle, name, say
const known = new Set();
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(px, py) {
  ndc.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  for (const h of ray.intersectObjects(things.map(t => t.root), true)) { let o = h.object; while (o && !o.userData.thing) o = o.parent; if (o) return o.userData.thing; }
  return null;
}
function tap(t) {
  if (!t) return;
  const w = word(t.key), first = !known.has(t.key);
  jiggle(t); showName(t, w, first); say(w);
  if (first) { known.add(t.key); for (const o of byWord[t.key]) o.fade = .001; blip(523, .1); setTimeout(() => blip(784, .12), 110); updateCount(); }
  hint('');
}
function jiggle(t, amt = 1) { t.jig = 1; t.jigA = amt; }

// the name card, above the thing
const cards = [];
function showName(t, w, first) {
  for (const c of cards.filter(c => c.t === t)) c.life = 0;
  const el = document.createElement('div'); el.className = 'name' + (first ? ' new' : '');
  const rom = w.split(' ').map(x => ROM[x]).filter(Boolean).join(' ');
  el.innerHTML = `<b lang="${LANG}"></b>${rom ? '<i></i>' : ''}`; el.querySelector('b').textContent = w; if (rom) el.querySelector('i').textContent = rom;
  el.onpointerdown = e => { e.stopPropagation(); say(w); jiggle(t); };
  document.body.appendChild(el); cards.push({ el, t, life: 3.2 });
}
const v3 = new THREE.Vector3();
function cardsTick(dt) {
  for (const c of cards) {
    c.life -= dt; const t = c.t;
    v3.set(0, t.top * t.root.scale.y + .3, 0).add(t.root.position); v3.project(camera);
    const vis = v3.z < 1 && c.life > 0;
    c.el.style.transform = `translate(${(v3.x * .5 + .5) * innerWidth}px,${(-v3.y * .5 + .5) * innerHeight}px) translate(-50%,-100%)`;
    c.el.style.opacity = vis ? Math.min(1, c.life * 2) : 0;
    if (c.life < -1) { c.el.remove(); c.dead = true; }
  }
  for (let i = cards.length - 1; i >= 0; i--) if (cards[i].dead) cards.splice(i, 1);
}
function updateCount() { const all = Object.keys(WORDS).filter(k => byWord[k]).length; $('#count').innerHTML = `<b>${[...known].filter(k => byWord[k]).length}</b> / ${all} named`; }
let hintT = 0;
function hint(s) { const h = $('#hint'); if (s) { h.textContent = s; h.style.opacity = 1; hintT = 6; } else if (hintT <= 0) h.style.opacity = 0; }

// ---------------- language
$('#langs').innerHTML = Object.entries(LANGS).map(([k, v]) => `<button data-l="${k}" aria-pressed="${k === LANG}" style="font-family:${v.font}">${v.name}</button>`).join('');
$('#langs').querySelectorAll('button').forEach(b => b.onpointerdown = e => { e.stopPropagation(); try { localStorage.setItem('proto-lang', b.dataset.l); } catch (x) { } const u = new URL(location.href); u.searchParams.set('lang', b.dataset.l); location.href = u.href; });

// ---------------- controls: left stick (touch) / WASD, jump (button / Space), drag to look, tap to name
const input = { jx: 0, jy: 0, keys: {} };
addEventListener('keydown', e => { input.keys[e.code] = true; if (e.code === 'Space') { e.preventDefault(); jump(); } });
addEventListener('keyup', e => input.keys[e.code] = false);
addEventListener('blur', () => { input.keys = {}; input.jx = input.jy = 0; });
const joy = $('#joy'), knob = joy.querySelector('i'); let joyId = null;
joy.addEventListener('pointerdown', e => { e.stopPropagation(); ensureAudio(); joyId = e.pointerId; joy.setPointerCapture(e.pointerId); moveJoy(e); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) moveJoy(e); });
const endJoy = e => { if (e.pointerId !== joyId) return; joyId = null; input.jx = input.jy = 0; knob.style.transform = ''; };
joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);
function moveJoy(e) { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } input.jx = x; input.jy = y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; }
$('#jump').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); ensureAudio(); jump(); });
function jump() { if (!player.ground) return; player.vy = JUMP; player.ground = false; }
const looks = new Map();
renderer.domElement.addEventListener('pointerdown', e => { ensureAudio(); looks.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0 }); renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', e => { const l = looks.get(e.pointerId); if (!l) return; const dx = e.clientX - l.x, dy = e.clientY - l.y; l.x = e.clientX; l.y = e.clientY; l.moved += Math.abs(dx) + Math.abs(dy); player.yaw -= dx * .006; player.pitch = clamp(player.pitch - dy * .005, -1.1, .6); });
const endLook = e => { const l = looks.get(e.pointerId); looks.delete(e.pointerId); if (l && l.moved < 10 && e.type === 'pointerup') tap(pick(e.clientX, e.clientY)); };
renderer.domElement.addEventListener('pointerup', endLook); renderer.domElement.addEventListener('pointercancel', endLook);

// what's under you: the hills, or the top of a stone, the stump, the chair
function floorAt(x, z, y) {
  let f = H(x, z);
  for (const c of circles) if (c.stand != null) { const p = c.root.position; if (Math.hypot(x - p.x, z - p.z) < c.r + .1) { const top = p.y + c.stand; if (y >= top - .35) f = Math.max(f, top); } }
  return f;
}
function blocked(x, z, y) {
  for (const c of circles) { if (c === boat) continue; const p = c.root.position; if (Math.hypot(x - p.x, z - p.z) < c.r + .3) { if (c.stand != null && y >= p.y + c.stand - .35) continue; return true; } }
  return Math.hypot(x, z) > 62;
}

// ---------------- each frame
let last = performance.now(), T = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  // run
  let mx = input.jx, mz = input.jy; const k = input.keys;
  if (k.KeyW || k.ArrowUp) mz -= 1; if (k.KeyS || k.ArrowDown) mz += 1; if (k.KeyA || k.ArrowLeft) mx -= 1; if (k.KeyD || k.ArrowRight) mx += 1;
  const l = Math.hypot(mx, mz);
  if (l > .05) {
    const sp = SPEED * Math.min(1, l) / l * dt, c = Math.cos(player.yaw), s = Math.sin(player.yaw), dx = (mx * c + mz * s) * sp, dz = (-mx * s + mz * c) * sp;
    for (let i = 0; i < 3; i++) { const sx = dx / 3, sz = dz / 3; if (!blocked(player.x + sx, player.z, player.y)) player.x += sx; if (!blocked(player.x, player.z + sz, player.y)) player.z += sz; }
    player.face = Math.atan2(dx, dz); player.moving = Math.min(1, l) * 1.5;
  }
  // jump and fall
  player.vy -= GRAV * dt; player.y += player.vy * dt;
  const fl = floorAt(player.x, player.z, player.y);
  if (player.y <= fl) { if (player.vy < -4 || (player.ground && fl - player.y < .6)) { } player.y = fl; player.vy = 0; player.ground = true; }
  else if (player.y - fl > .25) player.ground = false;
  // the hero
  hero.g.position.set(player.x, player.y, player.z);
  let dy = player.face - hero.g.rotation.y; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; hero.g.rotation.y += dy * Math.min(1, dt * 14);
  LP.animLimbs(hero, player.ground ? player.moving : 0, dt, heroAnim); player.moving = 0;
  if (!player.ground) { hero.legs.forEach((g, i) => g.rotation.x = i ? -.5 : .6); hero.arms.forEach(a => a.rotation.x = -1); }
  // the camera on a boom behind; never under the hills
  const p = clamp(player.pitch, -1.1, .6), hx = player.x, hy = player.y + 1.6, hz = player.z;
  const D = 6.5, bx = Math.sin(player.yaw) * Math.cos(p), bz = Math.cos(player.yaw) * Math.cos(p), by = -Math.sin(p);
  let cx = hx + bx * D, cy = hy + by * D, cz = hz + bz * D; cy = Math.max(cy, H(cx, cz) + .5);
  camera.position.set(cx, cy, cz); camera.lookAt(hx, hy + .2, hz);
  // things: colour coming back, jiggles
  for (const t of things) {
    if (t.fade) { t.fade = Math.min(1, t.fade + dt * 1.6); paint(t, t.fade); if (t.fade >= 1) t.fade = 0; }
    let sx = t.base.x, sy = t.base.y, sz = t.base.z;
    if (t.jig > 0) { t.jig = Math.max(0, t.jig - dt * 1.7); const j = t.jig * t.jigA, w = Math.sin((1 - t.jig) * 22) * j; sy *= 1 + w * .22; sx *= 1 - w * .12; sz *= 1 - w * .12; t.obj.rotation.z = Math.sin((1 - t.jig) * 17) * j * .1; } else if (t.obj.rotation.z) t.obj.rotation.z = 0;
    if (!t.still) t.root.scale.set(sx, sy, sz);
  }
  // little lives
  for (const b of bees) { b.ph += dt * 2; const hx2 = b.home[0] + Math.cos(b.ph) * 1.1, hz2 = b.home[1] + Math.sin(b.ph * 1.3) * 1.1; b.root.position.set(hx2, H(hx2, hz2) + .9 + Math.sin(b.ph * 2.3) * .3, hz2); b.root.rotation.y = -b.ph; }
  for (const w of walkers) { const W = w.walk; W.t -= dt; if (W.t <= 0) { W.t = rnd(1.5, 4); W.go = Math.random() < .6; W.a += rnd(-1.5, 1.5); }
    const q = w.root.position; if (W.go && !w.jig) { const nx = q.x + Math.sin(W.a) * W.sp * dt, nz = q.z + Math.cos(W.a) * W.sp * dt; if (nx > W.area[0][0] && nx < W.area[0][1] && nz > W.area[1][0] && nz < W.area[1][1]) { q.x = nx; q.z = nz; } else W.a += Math.PI; w.root.rotation.y = W.a; }
    q.y = H(q.x, q.z); if (W.lp) LP.animLimbs(W.lp, W.go ? .7 : 0, dt, W); }
  boat.root.position.y = WATER_Y - .05 + Math.sin(T * 1.3) * .05;
  kite.root.position.y = 26 + Math.sin(T * .7) * 1.2; kite.obj.rotation.z = Math.sin(T * .9) * .2;
  pond.obj.material.map.offset.set(T * .02, T * .01);
  if (hintT > 0) { hintT -= dt; if (hintT <= 0) $('#hint').style.opacity = 0; }
  cardsTick(dt);
  renderer.render(scene, camera);
}
updateCount(); hint('Tap anything to learn its name');
requestAnimationFrame(frame);
window.__proto = { things, tap, pick, known, player, byWord, say, jump, H, get voice() { return voice; } };
