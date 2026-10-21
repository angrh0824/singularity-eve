// 第1章から第32章まで、でたらめに選ぶ遊び手を何千回も走らせて、結末の出やすさを数える。ブラウザは使わない。
// 使い方：node tools/sim-endings.mjs [回数] [方針]
//   方針：careful（よく人と話し、黙らず、「おそれがある」と書かれた選択をたいてい避ける）／ random（何も避けない）
// 環境変数：PREFER=選択肢のid,...（あれば必ずそれを選ぶ。狙った結末に届くかを見る）、CH=章（その章の結末の割合）、
//   AT=章 KEYS=値,...（その章に入るときの値の分布）、SCENES=章:場面,...（場面に来た割合）、STAT="(carry, world) => キー"（自由な集計）
const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: false });
const imp = p => import(new URL('../src/story/' + p, import.meta.url).href);
const { CHAPTERS, ORDER } = await imp('chapters.js');
const reg = await imp('registry.js');
const st = await imp('state.js');
const P = await imp('personal.js');
const F = await imp('finale.js');
const ch14 = await imp('ch14.js');
const ch15 = await imp('ch15.js');
const MOD = id => CHAPTERS[id].mod || { ch14, ch15 }[id];

const N_RUNS = +(process.argv[2] || 2000);
const MODE = process.argv[3] || 'random';
const PREFER = (process.env.PREFER || '').split(',').filter(Boolean);
const SCENES = (process.env.SCENES || '').split(',').filter(Boolean);   // 章:場面 を数える（例 ch14:cl1）
const sceneSeen = {};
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
  const segmented = !!ch.povFor;
  const wSeen = new Set();
  let steps = 0;
  const hub = () => {
    if (S.travel) { S.floor = S.travel.to; S.travel = null; }
    // 見られずに動く（章の設定の watch）：この遊び手は歩かないので、マップに戻るたびに一定の確率で監視カメラに見られたことにする（NOEYE=1 で切る）
    const w = ch.watch;
    if (w && !process.env.NOEYE && !S.f.noCams && !(w.off && w.off(S)) && (S.eyeHits || 0) < (w.max || 1) && Math.random() < (MODE === 'careful' ? 0.15 : 0.3)) {
      S.eyeHits = (S.eyeHits || 0) + 1;
      w.onFull(S, '社内');
    }
    const r = ch.route(S);
    if (r) return r;
    const floors = segmented ? [S.floor] : Object.keys(ch.floors);
    const here = present(ch, S, floors);
    const mains = here.filter(o => ch.main[o.id] && !S.visited[ch.main[o.id].key] && S.clock + S.pend + ch.main[o.id].cost <= ch.deadline);
    const ws = here.filter(o => !ch.main[o.id] && ch.SC['w_' + o.id] && !wSeen.has(o.id));
    const roll = Math.random();
    const pTalk = MODE === 'careful' ? 0.9 : 0.7;
    if (mains.length && roll < pTalk) {
      const o = rnd(mains), m = ch.main[o.id];
      S.visited[m.key] = true; S.pend += m.cost;
      return m.scene;
    }
    if (ws.length && roll < pTalk + 0.2) { const o = rnd(ws); wSeen.add(o.id); return 'w_' + o.id; }
    // 締め切りまで時間を進める
    S.clock = Math.max(S.clock, ch.deadline);
    const d = ch.route(S);
    if (d) return d;
    // 締め切りで何も起きない章：「いま決める」を探す
    for (const o of present(ch, S, Object.keys(ch.floors))) {
      const sc = ch.SC['w_' + o.id];
      const cs = sc && val(sc.choices, S);
      const go = cs && cs.find(c => c.label === 'いま決める');
      if (go) return go.next;
    }
    throw new Error('stuck at hub');
  };
  let id = ch.start(Math.random() < 0.5);
  for (;;) {
    if (++steps > 3000) throw new Error('too many steps');
    if (id === 'hub') { id = hub(); continue; }
    if (id === '__end') {
      const coda = ch.SC.coda;
      if (coda && !S.codaDone && (!coda.when || coda.when(S))) { S.codaDone = true; id = 'coda'; continue; }
      break;
    }
    const sc = ch.SC[id];
    if (!sc) throw new Error('missing scene ' + id);
    S.cur = id;
    if (SCENES.includes(chId + ':' + id)) inc(sceneSeen, chId + ':' + id);
    if (sc.enter) sc.enter(S);
    (sc.lines ? sc.lines(S) : []).filter(Boolean).forEach(L => { if (!L.k) throw new Error('bad line in ' + id); });
    val(sc.dateline, S); val(sc.place, S);
    if (sc.custom === 'analysis') sc.result(S, { found: sc.simulate ? sc.simulate(S) : [] });
    if (sc.custom === 'shutdown' || sc.custom === 'crisis') sc.result(S, sc.simulate(S));   // 止める操作と危機も、結果だけまねる
    if (sc.custom === 'testimony') sc.result(S, sc.simulate(S));   // 謎解きと反論（画面でしか遊べない）は、結果だけまねる
    const cs = (val(sc.choices, S) || []).filter(c => !c.disabled);
    if (cs.length) {
      let vis = cs.filter(c => !c.timeout); const to = cs.filter(c => c.timeout);
      // 注意深い遊び手は、危ないと書かれた選択をたいてい避ける
      if (MODE === 'careful' && vis.some(c => !c.risk) && Math.random() < 0.85) vis = vis.filter(c => !c.risk);
      const pTimeout = MODE === 'careful' ? 0 : 0.06;
      const pref = PREFER.length && vis.find(c => PREFER.includes(c.id));
      const c = pref || (to.length && (Math.random() < pTimeout || !vis.length) ? to[0] : rnd(vis));
      S.last = c.id || null;
      S.echo = c.noEcho ? null : (c.say || c.label);
      if (c.id) st.record(c.id);
      if (c.fx) c.fx(S);
      id = c.next || val(sc.next, S);
    } else id = val(sc.next, S);
  }
  let eid;
  let out;
  if (ch.id === 'ch14') {
    [eid] = ch14.pickEnding(S); S.endingId = eid;
    out = P.withPersonal('ch14', S, ch14.carryOut(S));
  } else {
    eid = MOD(ch.id).pickEnding(S);
    out = P.withPersonal(ch.id, S, MOD(ch.id).carryOut(S));
  }
  return { carry: out, eid, S };
}

const count = {}, fate = { kane: {}, chen: {}, voss: {} }, chEnd = {}, ties = { vossTie: {}, kaneTie: {}, chenTie: {} };
const inc = (o, k) => { o[k] = (o[k] || 0) + 1; };
const diag = {};
const stat = {};
let done = 0;
for (let n = 0; n < N_RUNS; n++) {
  let carry = null;
  try {
    for (let i = 0; i < ORDER.length; i++) {
      const id = ORDER[i];
      const ch = CHAPTERS[id];
      if (process.env.AT === id) for (const k of (process.env.KEYS || '').split(',')) inc(diag[k] || (diag[k] = {}), String(carry ? carry[k] : undefined));
      if (carry && ch.absent && ch.absent(carry)) {
        const r = MOD(id).skipped(carry);
        carry = r.carry;
        inc(chEnd, id + ':skip');
        if (r.end) break;
        if (r.jump) i = ORDER.indexOf(r.jump) - 1;
        continue;
      }
      const { carry: c2, eid } = playChapter(id, carry);
      inc(chEnd, id + ':' + eid);
      carry = c2;
    }
    const w = carry.world || F.worldEnding(carry);
    if (process.env.STAT) { const k = eval(process.env.STAT)(carry, w); if (k != null) inc(stat, String(k)); }
    inc(count, w.id);
    const f = carry.fates || F.fates(carry, w);
    for (const k of ['kane', 'chen', 'voss']) inc(fate[k], f[k]);
    for (const k of Object.keys(ties)) inc(ties[k], P.closeness(carry[k] || 0));
    done++;
  } catch (e) { err((e && e.message) || e, e); }
}
const pct = (o, tot) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k.padEnd(12)} ${(v / tot * 100).toFixed(1).padStart(5)}%`).join('\n');
console.log(`runs ${done}/${N_RUNS}  mode ${MODE}`);
console.log('--- 世界の結末'); console.log(pct(count, done));
const missing = Object.keys(F.WORLD).filter(k => !count[k]); if (missing.length) console.log('一度も出ない:', missing.join(', '));
for (const k of ['kane', 'chen', 'voss']) { console.log('--- ' + k); console.log(pct(fate[k], done)); }
for (const k of Object.keys(ties)) { console.log('--- ' + k); console.log(pct(ties[k], done)); }
if (process.env.CH) console.log(Object.entries(chEnd).filter(([k]) => k.startsWith(process.env.CH + ':')).map(([k, v]) => `${k} ${(v / done * 100).toFixed(1)}%`).join('\n'));
if (process.env.AT) for (const [k, o] of Object.entries(diag)) { console.log('--- at ' + process.env.AT + ' ' + k); console.log(pct(o, done)); }
if (SCENES.length) { console.log('--- scenes'); console.log(pct(sceneSeen, done)); }
if (process.env.STAT) { console.log('--- stat'); console.log(pct(stat, done)); }
if (errors.size) { console.log('--- errors'); for (const [k, v] of errors) console.log(k, '\n   ', v); }
