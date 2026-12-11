// 第1章から第32章まで、1人の遊び手が通しで遊んだときの文章を、1本のテキストに書き出す（校閲用）。ブラウザは使わない。
// 使い方：node tools/transcript.mjs [方針] 出力ファイル
//   方針：careful（よく人と話し、黙らず、「おそれがある」と書かれた選択をたいてい避ける）／ random（何も避けない）
// 環境変数：PREFER=選択肢のid,...（あれば必ずそれを選ぶ）
//   FORCE_AT=章 FORCE='{"キー":値}'（その章のあとで、引き継ぐ値を書きかえる。めったに出ない道筋を作るとき）、FORCE_NOTE=そのとき本文に入れる注記
//   FORCES='{"章":{"キー":値}, ...}'（いくつもの章のあとで、まとめて書きかえる。章をまたぐ糸を1本の道でそろえて読むとき）
//   CONT=1（第2章から先を、ゲームの「次の章へ」と同じく「ここまでのこと」を飛ばして始める。続けて遊ぶ人が読む文章を確かめるとき）
// 書き出しの約束：「（心の声）」は主人公の心の声、［案内］は操作の案内、［手帳］は右上に小さく出る表示、「＞」はその道筋で選んだ答え。
// マップで調べる物や、すれ違う人のひとことは、遊ぶときは歩きながら一つずつ出会うが、ここでは続けて並ぶ。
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

const MODE = process.argv[2] || 'careful';
const OUTFILE = process.argv[3] || 'transcript.txt';
const PREFER = (process.env.PREFER || '').split(',').filter(Boolean);
const OUT = [];
const say = t => OUT.push(t);
const TIPS = new Set();
const rnd = a => a[Math.floor(Math.random() * a.length)];
const val = (v, S) => (typeof v === 'function' ? v(S) : v);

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
    S.clock = Math.max(S.clock, ch.deadline);
    const d = ch.route(S);
    if (d) return d;
    for (const o of present(ch, S, Object.keys(ch.floors))) {
      const sc = ch.SC['w_' + o.id];
      const cs = sc && val(sc.choices, S);
      const go = cs && cs.find(c => c.label === 'いま決める');
      if (go) return go.next;
    }
    throw new Error('stuck at hub');
  };
  // CONT=1 なら、ゲームの「次の章へ」と同じく、第2章から先は「ここまでのこと」を飛ばして始める（続けて遊ぶ人の見る文章）
  let id = ch.start(process.env.CONT === '1' && ch.no > 1);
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
    if (sc.enter) sc.enter(S);
    const dl = val(sc.dateline, S); if (dl && sc.mode === 'cinema') say(`\n――　${dl}`);
    (sc.lines ? sc.lines(S) : []).filter(Boolean).forEach(L => {
      if (L.once) { if (TIPS.has(L.once)) return; TIPS.add(L.once); }
      if (L.k === 'note') { say(`［手帳］${L.t}`); return; }
      const who = { s: L.s, ai: (ch.aiNameFor ? ch.aiNameFor(S) : ch.aiName) || 'ヴェスパー', m: 'メッセージ　' + L.s, th: '（心の声）', era: L.d, news: 'ニュース', sys: '［案内］', big: '' }[L.k];
      say(L.k === 'n' ? L.t : L.k === 'big' ? `　　${L.t}` : L.k === 'news' ? `【ニュース】${L.t}　${L.sub || ''}` : `${who}「${L.t}」`);
    });
    if (sc.custom === 'analysis') sc.result(S, { found: sc.simulate ? sc.simulate(S) : [] });
    if (sc.custom === 'crisis') {   // 危機は画面でしか遊べないので、出来事と対応を書き出す
      for (const ev of sc.crisis(S).events) say(`［出来事］${ev.title}　${ev.desc}　→　${ev.options.filter(o => !o.disabled).map(o => o.label).join('／')}`);
    }
    if (sc.custom === 'shutdown' || sc.custom === 'crisis') sc.result(S, sc.simulate(S));   // 止める操作と危機も、結果だけまねる
    if (sc.custom === 'testimony') {   // 反論は画面でしか遊べないので、主張と手帳を書き出し、崩した主張の言葉を並べる
      const def = sc.testimony(S);
      const r = sc.simulate(S);
      def.statements.forEach((st, i) => say(`［主張${i + 1}］${def.who}「${st.text}」`));
      say(`［手帳］${def.items.map(it => it.name).join('／')}`);
      def.statements.filter(st => r.broken.includes(st.id)).forEach(st => {
        const it = def.items.find(x => st.hits.includes(x.id));
        say(`${def.me}「${it.line}」`);
        (st.broken || []).forEach(l => say(l.who ? `${l.who}「${l.text}」` : l.text));
      });
      if (r.lost) say('［反論］信用を失った');
      sc.result(S, r);
    }
    const cs = (val(sc.choices, S) || []).filter(c => !c.disabled);
    if (cs.length) {
      let vis = cs.filter(c => !c.timeout); const to = cs.filter(c => c.timeout);
      if (MODE === 'careful' && vis.some(c => !c.risk) && Math.random() < 0.85) vis = vis.filter(c => !c.risk);
      const pTimeout = MODE === 'careful' ? 0 : 0.06;
      const pref = (PREFER.length && vis.find(c => PREFER.includes(c.id))) || (vis.every(c => !c.id) && vis[0]);
      const c = pref || (to.length && (Math.random() < pTimeout || !vis.length) ? to[0] : rnd(vis));
      const said = c.say || c.label;
      const stripQuotes = s => (s && s.startsWith('「') && s.endsWith('」') ? s.slice(1, -1) : s);
      say(`　＞ ${said ? stripQuotes(String(said)) : '（答えないまま、時間が過ぎた）'}`);
      S.last = c.id || null;
      S.echo = c.noEcho ? null : said;
      if (c.id) st.record(c.id);
      if (c.fx) c.fx(S);
      id = c.next || val(sc.next, S);
    } else id = val(sc.next, S);
  }
  // 結末の画面の文（結末の見出し、その下の文、締めの文）
  let eid, variant, out;
  if (ch.id === 'ch14') {
    [eid, variant] = ch14.pickEnding(S); S.endingId = eid;
    out = P.withPersonal('ch14', S, ch14.carryOut(S));
  } else {
    eid = MOD(ch.id).pickEnding(S);
    out = P.withPersonal(ch.id, S, MOD(ch.id).carryOut(S));
  }
  const mod = MOD(ch.id);
  const E = mod.ENDINGS && mod.ENDINGS[eid];
  say(`\n［結末］${E ? E.title : eid}`);
  let lines = [];
  try { lines = E && E.lines ? E.lines(S, S.tally, variant) : []; } catch (e) { lines = []; }
  try { if (mod.closing) lines = lines.concat(mod.closing(S)); } catch (e) { /* 締めの文がない章 */ }
  for (const l of lines.filter(Boolean)) say(`　${l}`);
  return { carry: out };
}

let carry = null;
for (let i = 0; i < ORDER.length; i++) {
  const id = ORDER[i];
  const ch = CHAPTERS[id];
  if (carry && ch.absent && ch.absent(carry)) {
    const r = MOD(id).skipped(carry);
    say(`\n\n=== 第${ch.no}章　${ch.title}（この章は飛ばされる：${r.why}）===\n［結末］${r.title}\n` + r.lines.filter(Boolean).map(l => `　${l}`).join('\n'));
    carry = r.carry;
    if (r.end) break;
    if (r.jump) i = ORDER.indexOf(r.jump) - 1;
    continue;
  }
  say(`\n\n==============================\n第${ch.no}章　${ch.title}\n==============================`);
  carry = playChapter(id, carry).carry;
  const FORCES = JSON.parse(process.env.FORCES || '{}');
  if (FORCES[id]) Object.assign(carry, FORCES[id]);
  if (process.env.FORCE_AT === id) {
    Object.assign(carry, JSON.parse(process.env.FORCE || '{}'));
    if (process.env.FORCE_NOTE) say(`\n（注：${process.env.FORCE_NOTE}）`);
  }
}
const w = carry.world || F.worldEnding(carry);
const f = carry.fates || F.fates(carry, w);
const FN = F.FATES;
const head = [
  `SINGULARITY EVE　通しの文章（${new Date().toLocaleDateString('sv-SE')} 書き出し）`,
  `世界の結末：${w.name}（${w.year}年）`,
  `ケイン：${FN.kane[f.kane]}　陳：${FN.chen[f.chen]}　ヴォス：${FN.voss[f.voss]}`,
  '',
];
const fs = await import('node:fs');
fs.writeFileSync(OUTFILE, head.concat(OUT).join('\n'));
console.log(head.slice(1, 3).join('\n'));
