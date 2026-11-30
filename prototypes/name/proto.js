// Prototype 1: naming the world.
// First person. Everything starts grey. Tap a thing: it jiggles, its name floats above it in the
// script with a pronunciation, and it is spoken; every thing with that name gets its colour back.
// Two word tiles, big and small: tap one, then tap a thing (or "me") to grow or shrink it.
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

// ---------------- things: everything you can name. Grey until named.
const things = [], byWord = {}, circles = [];
const GREY = new THREE.Color(), tmpC = new THREE.Color();
function thing(key, obj, o = {}) {
  const root = new THREE.Group(); root.add(obj); scene.add(root);
  if (o.at) root.position.set(o.at[0], o.at[1] ?? 0, o.at[2]);
  const mats = [];
  root.traverse(m => { if (m.isMesh && m.material && !m.userData.proxy) { m.material = m.material.clone(); if (m.material.color) mats.push([m.material, m.material.color.clone()]); } });
  if (o.hit) { const p = new THREE.Mesh(new THREE.SphereGeometry(o.hit, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); p.userData.proxy = true; p.position.y = o.hitY ?? o.hit * .6; root.add(p); }
  const t = { key, root, obj, mats, base: root.scale.clone(), size: 0, jig: 0, top: o.top ?? 2, r: o.r || 0, named: 0, still: o.still };
  root.userData.thing = t; things.push(t); (byWord[key] ||= []).push(t);
  if (t.r) circles.push(t);
  paint(t, 0); return t;
}
function paint(t, k) { for (const [m, c] of t.mats) { const l = c.r * .3 + c.g * .59 + c.b * .11; GREY.setRGB(l * .9 + .08, l * .9 + .08, l * .9 + .1); m.color.copy(GREY).lerp(c, k); } }

// ground (grass) and the far world
const ground = thing('grass', new THREE.Mesh(new THREE.CircleGeometry(160, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x7aa04a, map: Object.assign(LP.noiseTex.clone(), { needsUpdate: true }) })), { still: true });
ground.obj.material.map.repeat.set(90, 90);
for (const [x, z, s] of [[0, -150, 1], [-90, -130, .7], [80, -140, .8]]) { const m = new THREE.Group(); LP.cone(60 * s, 70 * s, 0x7a8a7a, 0, 30 * s, 0, m, 7); LP.cone(16 * s, 18 * s, 0xf2f2f6, 0, 56 * s, 0, m, 7); thing('mountain', m, { at: [x, -5, z], still: true, top: 70 * s }); }
const sun = thing('sun', LP.glowOrb(0xfff0b0, 9), { at: [70, 90, -200], still: true, top: 12 });
for (const [x, y, z] of [[-30, 40, -80], [25, 46, -100], [60, 38, -60], [-70, 44, -40]]) thing('cloud', LP.cloud ? LP.cloud() : LP.ball(6, 0xffffff), { at: [x, y, z], still: true, top: 6 });
// the pond and its boat
const pond = thing('water', new THREE.Mesh(new THREE.CircleGeometry(5, 18).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3a8aa8, map: Object.assign(LP.waterTex.clone(), { needsUpdate: true }) })), { at: [7, .04, -13], still: true, top: .5 });
pond.obj.material.map.repeat.set(4, 4); circles.push({ root: { position: new THREE.Vector3(7, 0, -13) }, r: 5, fixed: true });
{ const b = new THREE.Group(); LP.box(.9, .3, 2.6, 0x7a4a24, 0, .15, 0, b); for (const s of [-1, 1]) LP.box(.1, .3, 2.6, 0x6a3a1a, s * .45, .35, 0, b); thing('boat', b, { at: [8, .05, -12], top: .8, hit: 1.3 }); }
// a stilt house
{ const h = new THREE.Group(); for (const [x, z] of [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]]) LP.box(.22, 2.4, .22, 0x6a4a2a, x, 1.2, z, h);
  LP.box(4.6, .2, 3.8, 0x8a6a3a, 0, 2.4, 0, h); LP.box(4.4, 2.2, 3.6, 0xc8a878, 0, 3.5, 0, h);
  const r = LP.cone(3.8, 2.2, 0x9a5a2a, 0, 5.7, 0, h, 4); r.rotation.y = Math.PI / 4; r.scale.z = .8;
  for (let i = 0; i < 5; i++) LP.box(1, .1, .3, 0x6a4a2a, 2.6, .4 + i * .45, 0, h).rotation.z = 0;
  thing('house', h, { at: [-9, 0, -14], r: 3, top: 7 }); }
// trees, a honey tree with its bear and honey pot
const tree = (x, z, s = 1, kind) => { const t = new THREE.Group(); LP.cyl(.25 * s, .35 * s, 3 * s, 0x6a4a2a, 0, 1.5 * s, 0, t, 6); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 * s - i * .2, 0), new THREE.MeshLambertMaterial({ color: kind === 'dark' ? 0x3a6a2a : 0x4a8a3a, flatShading: true })); c.position.set(rnd(-.5, .5) * s, (3.4 + i * .9) * s, rnd(-.5, .5) * s); t.add(c); } return thing('tree', t, { at: [x, 0, z], r: .5 * s, top: 6 * s }); };
for (const [x, z, s] of [[-16, -6, 1.2], [14, -22, 1], [-3, -24, 1.4], [18, 6, 1.1], [-20, 12, 1.3], [24, -8, .9], [-26, -18, 1.2], [6, 22, 1]]) tree(x, z, s);
{ const big = tree(-15, 6, 2); const hole = LP.box(.9, 1.1, .3, 0x1a1008, 0, 2.6, .66, big.obj); }
{ const b = LP.animal('bear'); b.g.rotation.y = -.6; thing('bear', b.g, { at: [-12.6, 0, 8.2], r: .7, top: 1.6 }); }
{ const p = new THREE.Group(); LP.cyl(.32, .26, .55, 0xc89a5a, 0, .28, 0, p, 9); LP.cyl(.22, .3, .1, 0xd8aa6a, 0, .6, 0, p, 9); thing('honey', p, { at: [-11.3, 0, 9.4], top: .9, hit: .5 }); }
// flowers and bees
for (const [x, z] of [[-4, -5], [-5.5, -3.5], [-3, -3], [-6, -6], [-2.4, -6.2], [3, 4], [4.2, 5.2]]) { const f = new THREE.Group(); LP.cyl(.03, .03, .5, 0x3a7a2a, 0, .25, 0, f, 4); const c = [0xe84a6a, 0xf0c030, 0xb060d0][Math.floor(rnd(0, 3))]; for (let i = 0; i < 5; i++) LP.ball(.09, c, Math.cos(i * 1.26) * .12, .52, Math.sin(i * 1.26) * .12, f, 5, 4); LP.ball(.07, 0xffe080, 0, .53, 0, f, 5, 4); thing('flower', f, { at: [x, 0, z], top: .8, hit: .35 }); }
const bees = [];
for (let i = 0; i < 4; i++) { const b = new THREE.Group(); LP.ball(.08, 0xf0c020, 0, 0, 0, b, 6, 4).scale.z = 1.4; LP.box(.17, .03, .06, 0x1a1a1a, 0, 0, 0, b); for (const s of [-1, 1]) LP.box(.12, .01, .06, 0xffffff, s * .1, .06, 0, b); const t = thing('bee', b, { at: [-4, 1, -4], top: .3, hit: .45, hitY: 0 }); t.home = i < 2 ? [-4.5, -4.5] : [3.6, 4.6]; t.ph = rnd(0, 6); bees.push(t); }
// animals
const walkers = [];
for (let i = 0; i < 3; i++) { const c = new THREE.Group(), bd = LP.bird(i % 2 ? 0xe8e0d0 : 0x9a4a2a); bd.g.position.y = .26; LP.box(.05, .12, .14, 0xc23b3b, 0, .26, .3, bd.g); c.add(bd.g); const t = thing('chicken', c, { at: [rnd(-6, 2), 0, rnd(2, 8)], top: .8, hit: .5 }); t.walk = { sp: .9, a: rnd(0, 6), t: 0, area: [[-8, 4], [0, 10]] }; walkers.push(t); }
{ const d = LP.animal('dog'); const t = thing('dog', d.g, { at: [2, 0, -3], r: .5, top: 1 }); t.walk = { sp: 1.6, a: 0, t: 0, area: [[-6, 8], [-8, 6]], lp: d }; walkers.push(t); }
{ const c = LP.animal('cow'); const t = thing('cow', c.g, { at: [15, 0, 12], r: 1, top: 1.8 }); t.walk = { sp: .5, a: 1, t: 0, area: [[10, 22], [6, 18]], lp: c }; walkers.push(t); }
// stones, mushrooms, a giant's chair, a tree stump with a very small door, a big leaf, a kite
for (const [x, z, s] of [[5, -6, .8], [-7, 3, .6], [11, -5, 1.1], [-12, -22, 1.4], [20, -15, .7]]) thing('stone', LP.rock(s, 0x8a8a84), { at: [x, s * .3, z], r: s * .8, top: s * 1.2 });
for (const [x, z, s] of [[9, -2, 1], [9.6, -1.4, .7], [8.6, -1, .5]]) { const m = new THREE.Group(); LP.cyl(.08 * s, .1 * s, .35 * s, 0xf0e8d8, 0, .17 * s, 0, m, 6); const cap = LP.ball(.28 * s, 0xc83a2a, 0, .38 * s, 0, m, 8, 5); cap.scale.y = .6; for (let i = 0; i < 4; i++) LP.ball(.04 * s, 0xffffff, Math.cos(i * 1.6) * .16 * s, .48 * s, Math.sin(i * 1.6) * .16 * s, m, 4, 3); thing('mushroom', m, { at: [x, 0, z], top: .6 * s, hit: .4 * s }); }
{ const c = new THREE.Group(), W = 0x8a5a2a; LP.box(4, .5, 4, W, 0, 4, 0, c); for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) LP.box(.5, 4, .5, W, x, 2, z, c); LP.box(4, 4.6, .5, W, 0, 6.5, -1.75, c); thing('chair', c, { at: [-8, 0, 16], r: 2.6, top: 9.2 }); }
{ const s = new THREE.Group(); LP.cyl(1.3, 1.5, 1.4, 0x7a5a3a, 0, .7, 0, s, 9); LP.cyl(1.25, 1.25, .06, 0xc8a878, 0, 1.42, 0, s, 9); thing('tree', s, { at: [4, 0, 10], r: 1.4, top: 1.6 });
  const d = new THREE.Group(); LP.box(.3, .44, .04, 0x3a2a6a, 0, .22, 0, d); LP.ball(.025, 0xe8c040, .09, .22, .03, d, 4, 3); thing('door', d, { at: [4, 0, 11.48], top: .5, hit: .3, hitY: .22 }); }
{ const l = new THREE.Mesh(new THREE.CircleGeometry(.5, 6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4a9a3a, side: THREE.DoubleSide })); l.scale.z = 1.8; thing('leaf', l, { at: [2.4, .05, 2], top: .3, hit: .6, hitY: 0 }); }
const kite = (() => { const k = new THREE.Group(); const m = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), new THREE.MeshLambertMaterial({ color: 0xd84a3a, flatShading: true })); m.scale.set(1, 1.3, .12); k.add(m); LP.box(.06, 3, .06, 0xe8d8a0, 0, -2.4, 0, k); return thing('kite', k, { at: [22, 22, -30], top: 2.4, hit: 3, hitY: 0 }); })();

// ---------------- you
const player = { x: 0, z: 4, yaw: 0, pitch: -.08, size: 0 };
const EYE = 1.6;
const meScale = () => Math.pow(2.6, player.size);

// ---------------- tapping: jiggle, name, say
const known = new Set(); let held = null;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(px, py) {
  ndc.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  for (const h of ray.intersectObjects(things.map(t => t.root), true)) { let o = h.object; while (o && !o.userData.thing) o = o.parent; if (o && o.visible !== false) return o.userData.thing; }
  return null;
}
function tap(t) {
  if (!t) return;
  if (held) return applyWord(held, t);
  const w = word(t.key), first = !known.has(t.key);
  jiggle(t); showName(t, w, first); say(w);
  if (first) { known.add(t.key); for (const o of byWord[t.key]) o.fade = 0.001; blip(523, .1); setTimeout(() => blip(784, .12), 110); updateCount(); }
  hint('');
}
function jiggle(t, amt = 1) { t.jig = 1; t.jigA = amt; }
function applyWord(k, t) {
  const g = k === 'big' ? 1 : -1;
  if (t === 'me') { const n = Math.max(-1, Math.min(1, player.size + g)); if (n === player.size) { nope(); return; } player.size = n; say(word(k)); hint(n < 0 ? 'You are tiny. Try the door in the stump.' : n > 0 ? 'You are a giant. Try the chair.' : ''); }
  else { if (t.still) { nope(); return; } const n = Math.max(-2, Math.min(2, t.size + g)); if (n === t.size) { nope(); return; } t.size = n; jiggle(t, 1.6); say(word(k) + ' ' + word(t.key)); showName(t, word(t.key) + ' ' + word(k), false); if (!known.has(t.key)) { known.add(t.key); for (const o of byWord[t.key]) o.fade = .001; updateCount(); } }
  sparkle(t === 'me' ? null : t); hold(null);
}
function nope() { blip(220, .15); }
function hold(k) { held = held === k ? null : k; for (const b of ['big', 'small']) $('#' + b).classList.toggle('held', held === b); $('#me').classList.toggle('show', !!held); if (held) hint(`${word(held)} … tap a thing, or ${word('me')}`); }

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
// sparkles
const sparks = [];
function sparkle(t) { const p = t ? t.root.position : new THREE.Vector3(player.x, 0, player.z); for (let i = 0; i < 18; i++) { const m = LP.ball(.06, LP.MB(0xfff0a0), p.x + rnd(-.8, .8), p.y + rnd(.2, 2), p.z + rnd(-.8, .8), scene, 4, 3); sparks.push({ m, v: rnd(1, 2.5), life: .8 }); } }

function updateCount() { const all = Object.keys(WORDS).filter(k => byWord[k]).length; $('#count').innerHTML = `<b>${[...known].filter(k => byWord[k]).length}</b> / ${all} named`; }
let hintT = 0;
function hint(s) { const h = $('#hint'); if (s) { h.textContent = s; h.style.opacity = 1; hintT = 6; } else if (hintT <= 0) h.style.opacity = 0; }

// ---------------- word tiles and language
$('#big').textContent = word('big'); $('#small').textContent = word('small'); $('#me').textContent = word('me');
$('#big').onpointerdown = e => { e.stopPropagation(); say(word('big')); hold('big'); };
$('#small').onpointerdown = e => { e.stopPropagation(); say(word('small')); hold('small'); };
$('#me').onpointerdown = e => { e.stopPropagation(); if (held) applyWord(held, 'me'); };
$('#langs').innerHTML = Object.entries(LANGS).map(([k, v]) => `<button data-l="${k}" aria-pressed="${k === LANG}" style="font-family:${v.font}">${v.name}</button>`).join('');
$('#langs').querySelectorAll('button').forEach(b => b.onpointerdown = e => { e.stopPropagation(); try { localStorage.setItem('proto-lang', b.dataset.l); } catch (x) { } const u = new URL(location.href); u.searchParams.set('lang', b.dataset.l); location.href = u.href; });

// ---------------- controls: left stick (touch) / WASD, drag to look, tap to name
const input = { jx: 0, jy: 0, keys: {} };
addEventListener('keydown', e => input.keys[e.code] = true); addEventListener('keyup', e => input.keys[e.code] = false);
addEventListener('blur', () => { input.keys = {}; input.jx = input.jy = 0; });
const joy = $('#joy'), knob = joy.querySelector('i'); let joyId = null;
joy.addEventListener('pointerdown', e => { e.stopPropagation(); joyId = e.pointerId; joy.setPointerCapture(e.pointerId); moveJoy(e); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) moveJoy(e); });
const endJoy = e => { if (e.pointerId !== joyId) return; joyId = null; input.jx = input.jy = 0; knob.style.transform = ''; };
joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);
function moveJoy(e) { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } input.jx = x; input.jy = y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; }
const looks = new Map();
renderer.domElement.addEventListener('pointerdown', e => { ensureAudio(); looks.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: 0 }); renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', e => { const l = looks.get(e.pointerId); if (!l) return; const dx = e.clientX - l.x, dy = e.clientY - l.y; l.x = e.clientX; l.y = e.clientY; l.moved += Math.abs(dx) + Math.abs(dy); player.yaw -= dx * .006; player.pitch = Math.max(-1.3, Math.min(1.3, player.pitch - dy * .005)); });
const endLook = e => { const l = looks.get(e.pointerId); looks.delete(e.pointerId); if (l && l.moved < 10 && e.type === 'pointerup') tap(pick(e.clientX, e.clientY)); };
renderer.domElement.addEventListener('pointerup', endLook); renderer.domElement.addEventListener('pointercancel', endLook);

function blocked(x, z) {
  const r = .3 * meScale();
  for (const c of circles) { if (c === ground) continue; const p = c.root.position, s = c.fixed ? 1 : c.root.scale.x; if (Math.hypot(x - p.x, z - p.z) < c.r * s + r) {
    if (c.key === 'tree' && c.r > 1.3 && player.size < 0 && Math.abs(x - 4) < .3 && z > 10.6) continue; // the stump's little door
    return true; } }
  return Math.hypot(x, z) > 60;
}

// ---------------- each frame
let last = performance.now(), T = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  // walk
  let mx = input.jx, mz = input.jy; const k = input.keys;
  if (k.KeyW || k.ArrowUp) mz -= 1; if (k.KeyS || k.ArrowDown) mz += 1; if (k.KeyA || k.ArrowLeft) mx -= 1; if (k.KeyD || k.ArrowRight) mx += 1;
  const l = Math.hypot(mx, mz);
  if (l > .05) { const sp = 4.2 * Math.min(1, l) / l * dt * Math.max(.45, meScale() * .8), c = Math.cos(player.yaw), s = Math.sin(player.yaw); const dx = (mx * c + mz * s) * sp, dz = (-mx * s + mz * c) * sp; if (!blocked(player.x + dx, player.z)) player.x += dx; if (!blocked(player.x, player.z + dz)) player.z += dz; }
  const eye = EYE * meScale(); camY += (eye - camY) * Math.min(1, dt * 5);
  camera.position.set(player.x, camY + (l > .05 ? Math.sin(T * 9) * .03 * meScale() : 0), player.z);
  camera.rotation.set(0, 0, 0, 'YXZ'); camera.rotation.order = 'YXZ'; camera.rotation.y = player.yaw; camera.rotation.x = player.pitch;
  // things: colour coming back, jiggles, sizes
  for (const t of things) {
    if (t.fade) { t.fade = Math.min(1, t.fade + dt * 1.6); paint(t, t.fade); if (t.fade >= 1) t.fade = 0, t.named = 1; }
    const target = Math.pow(1.7, t.size);
    let sx = t.base.x * target, sy = t.base.y * target, sz = t.base.z * target;
    t.cur = (t.cur ?? target) + (target - (t.cur ?? target)) * Math.min(1, dt * 6);
    sx = t.base.x * t.cur; sy = t.base.y * t.cur; sz = t.base.z * t.cur;
    if (t.jig > 0) { t.jig = Math.max(0, t.jig - dt * 1.7); const j = t.jig * t.jigA, w = Math.sin((1 - t.jig) * 22) * j; sy *= 1 + w * .22; sx *= 1 - w * .12; sz *= 1 - w * .12; t.obj.rotation.z = Math.sin((1 - t.jig) * 17) * j * .1; } else if (t.obj.rotation.z) t.obj.rotation.z = 0;
    if (t !== ground) t.root.scale.set(sx, sy, sz);
  }
  // little lives
  for (const b of bees) { b.ph += dt * 2; b.root.position.set(b.home[0] + Math.cos(b.ph) * 1.1, .9 + Math.sin(b.ph * 2.3) * .3, b.home[1] + Math.sin(b.ph * 1.3) * 1.1); b.root.rotation.y = -b.ph; }
  for (const w of walkers) { const W = w.walk; W.t -= dt; if (W.t <= 0) { W.t = rnd(1.5, 4); W.go = Math.random() < .6; W.a += rnd(-1.5, 1.5); }
    const p = w.root.position; if (W.go && !w.jig) { const nx = p.x + Math.sin(W.a) * W.sp * dt, nz = p.z + Math.cos(W.a) * W.sp * dt; if (nx > W.area[0][0] && nx < W.area[0][1] && nz > W.area[1][0] && nz < W.area[1][1]) { p.x = nx; p.z = nz; } else W.a += Math.PI; w.root.rotation.y = W.a; }
    if (W.lp) LP.animLimbs(W.lp, W.go ? .7 : 0, dt, W); }
  kite.root.position.y = 22 + Math.sin(T * .7) * 1.2; kite.obj.rotation.z = Math.sin(T * .9) * .2;
  pond.obj.material.map.offset.set(T * .02, T * .01);
  for (const s of sparks) { s.life -= dt; s.m.position.y += s.v * dt; s.m.scale.setScalar(Math.max(.01, s.life)); if (s.life <= 0 && s.m.parent) scene.remove(s.m); }
  if (hintT > 0) { hintT -= dt; if (hintT <= 0) $('#hint').style.opacity = 0; }
  cardsTick(dt);
  renderer.render(scene, camera);
}
let camY = EYE;
updateCount(); hint('Tap anything to learn its name');
requestAnimationFrame(frame);
window.__proto = { things, tap, pick, applyWord, hold, known, player, byWord, say, get voice() { return voice; } };
