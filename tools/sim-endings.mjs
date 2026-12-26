// 第1章〜第16章（2012–2045年・4つのIF世界線）のモンテカルロ到達性シミュレーション。
// 使い方：node tools/sim-endings.mjs [回数] [方針]
const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: false });
const imp = p => import(new URL('../src/story/' + p, import.meta.url).href);
const { CHAPTERS, ORDER } = await imp('chapters.js');
const reg = await imp('registry.js');
const st = await imp('state.js');
const F = await imp('finale.js');

const N_RUNS = +(process.argv[2] || 3000);
const MODE = process.argv[3] || 'random';
const rnd = a => a[Math.floor(Math.random() * a.length)];
const val = (v, S) => (typeof v === 'function' ? v(S) : v);
const errors = new Map();
const err = (k, e) => { if (!errors.has(k)) errors.set(k, String(e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); };

function present(ch, S, floors) {
  const out = [];
  for (const f of floors) {
    const fl = ch.floors[f];
    if (!fl) continue;
    for (const o of [...(fl.objects || []), ...(fl.npcs || [])]) if (!o.when || o.when(S)) out.push(o);
  }
  return out;
}

function playChapter(chId, carry) {
  const ch = CHAPTERS[chId];
  reg.setChapter(ch);
  const S = ch.fresh(carry);
  st.setState(S);
  S.floor = ch.startFloor;
  const wSeen = new Set();
  let steps = 0;

  const hub = () => {
    if (S.travel) { S.floor = S.travel.to; S.travel = null; }
    const r = ch.route(S);
    if (r) return r;
    const here = present(ch, S, Object.keys(ch.floors));
    const mains = here.filter(o => ch.main[o.id] && !S.visited[ch.main[o.id].key] && S.clock + S.pend + ch.main[o.id].cost <= ch.deadline);
    const ws = here.filter(o => !ch.main[o.id] && ch.SC['w_' + o.id] && !wSeen.has(o.id) && o.id !== 'elevator' && o.id !== 'toAnnex' && o.id !== 'toLobby' && o.id !== 'stairs' && o.id !== 'stairsDown' && o.id !== 'toRoof' && o.id !== 'toPlaza');
    const roll = Math.random();
    if (mains.length && roll < 0.72) {
      const o = rnd(mains), m = ch.main[o.id];
      S.visited[m.key] = true; S.pend += m.cost;
      return m.scene;
    }
    if (ws.length && roll < 0.9) {
      const o = rnd(ws); wSeen.add(o.id);
      return 'w_' + o.id;
    }
    S.clock = Math.max(S.clock, ch.deadline);
    const d = ch.route(S);
    if (d) return d;
    throw new Error(`stuck at hub in ${chId}`);
  };

  let id = ch.start(Math.random() < 0.5);
  for (;;) {
    if (++steps > 1500) throw new Error(`too many steps in ${chId} (last=${id})`);
    if (id === 'hub') { id = hub(); continue; }
    if (id === '__end') break;
    const sc = ch.SC[id];
    if (!sc) throw new Error(`missing scene ${id} in ${chId}`);
    if (sc.enter) sc.enter(S);
    (sc.lines ? sc.lines(S) : []).filter(Boolean).forEach(L => { if (!L.k) throw new Error(`bad line in ${chId}:${id}`); });
    val(sc.dateline, S); val(sc.place, S);
    if (sc.custom === 'analysis') sc.result(S, { found: sc.simulate ? sc.simulate(S) : [] });
    if (sc.custom === 'shutdown' || sc.custom === 'crisis' || sc.custom === 'testimony') sc.result(S, sc.simulate(S));
    const cs = (val(sc.choices, S) || []).filter(c => !c.disabled);
    if (cs.length) {
      let vis = cs.filter(c => !c.timeout);
      if (MODE === 'careful' && vis.some(c => !c.risk) && Math.random() < 0.9) vis = vis.filter(c => !c.risk);
      const c = rnd(vis.length ? vis : cs);
      if (c.id) st.record(c.id);
      if (c.fx) c.fx(S);
      id = c.next || val(sc.next, S);
    } else {
      id = val(sc.next, S);
    }
  }
  const eid = ch.mod.pickEnding(S);
  const out = ch.mod.carryOut(S);
  return { carry: out, eid, S };
}

const wCount = {}, wlCount = {}, fate = { voss: {}, okafor: {}, chen: {} };
const inc = (o, k) => { o[k] = (o[k] || 0) + 1; };
let done = 0;

for (let n = 0; n < N_RUNS; n++) {
  let carry = null;
  try {
    // 痕跡照合数も 0〜16 で満遍なくテストして全16結末の到達性を検証
    const traces = n % 17;
    for (let i = 0; i < ORDER.length; i++) {
      const id = ORDER[i];
      const ch = CHAPTERS[id];
      if (carry && ch.absent && ch.absent(carry)) {
        const r = ch.mod.skipped(carry);
        carry = r.carry;
        if (r.jump) i = ORDER.indexOf(r.jump) - 1;
        continue;
      }
      if (id === 'ch16' && carry) carry = { ...carry, tracesResolved: traces };
      const { carry: c2 } = playChapter(id, carry);
      carry = c2;
    }
    inc(wCount, carry.world.id);
    inc(wlCount, carry.worldline);
    for (const k of ['voss', 'okafor', 'chen']) inc(fate[k], carry.fate[k]);
    done++;
  } catch (e) {
    err(e.message, e);
  }
}

const pct = (o, tot) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k.padEnd(14)} ${(v / tot * 100).toFixed(1).padStart(5)}% (${v})`).join('\n');
console.log(`runs ${done}/${N_RUNS}  mode ${MODE}`);
console.log('\n--- 4つのIF世界線 ---\n' + pct(wlCount, done));
console.log('\n--- 16の世界結末 ---\n' + pct(wCount, done));
const missW = Object.keys(F.WORLD).filter(k => !wCount[k]);
console.log('未到達の世界結末:', missW.length ? missW.join(', ') : 'なし（全16種到達！）');
for (const k of ['voss', 'okafor', 'chen']) {
  console.log(`\n--- ${k} ---\n` + pct(fate[k], done));
  const missF = Object.keys(F.FATES[k]).filter(f => !fate[k][f]);
  if (missF.length) console.log(`未到達 (${k}):`, missF.join(', '));
}
if (errors.size) {
  console.log('\n--- ERRORS ---');
  for (const [k, v] of errors) console.log(k, '\n  ', v);
  process.exitCode = 1;
}
