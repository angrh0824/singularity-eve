// SINGULARITY EVE v6.0 — 総合検品（QA）スクリプト。
// 全16章・4世界線・全ミニゲーム（line/bars/scatter/list/testimony/crisis/shutdown）・
// ポートレート辞書・レガシー文字列混入・用語辞書・アセット存在を総点検する。
import fs from 'node:fs';

const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.document = {
  createDocumentFragment: () => ({ append() {} }),
  createTextNode: t => ({ t }),
  createElement: () => ({ className: '', dataset: {}, style: {}, setAttribute() {}, addEventListener() {}, append() {}, querySelector: () => null, classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }),
  querySelector: () => null,
  addEventListener() {},
};
globalThis.window = { addEventListener() {}, dispatchEvent() {} };

const { CHAPTERS, ORDER } = await import('../src/story/chapters.js');
const { setChapter } = await import('../src/story/registry.js');
const { setState } = await import('../src/story/state.js');
const { WORLD, FATE_ART, FATE_DETAIL } = await import('../src/story/finale.js');
const { ART, FATE_FALLBACKS } = await import('../src/story/art.js');
const { FORESIGHT_REFS, heroLines, reveal, SC: CH16_SC } = await import('../src/story/ch16.js');
const { TERMS } = await import('../src/ui/terms.js');
const { TRACE_MAP, MYSTERIES } = await import('../src/story/mysteries.js');

const issues = [];
const warn = m => issues.push(m);

const WLS = ['commercial', 'open_wilds', 'slow_rival', 'cold_war'];
const CAPS = ['bigtech_closed', 'open_consortium', 'darpa_classified'];
const ALIGNS = ['ship_rlhf', 'hold_for_interp', 'release_raw_open'];
const TRUTHS = ['honest', 'deceptive'];
const KNOWN_CAST = new Set([
  'レオ', 'オカフォー', 'マーラ', '陳', '陳静', 'ケイン', 'ギデオン', 'ノア', 'ラミレス', 'ロウ',
  'エレン', 'クレア', 'マーサー', '安全性責任者', '李明', '周蘭', '王浩', '劉', '長老',
  '公安の担当者', '李明の部下', '娘', '大統領', '首席補佐官', '国防長官', 'プライス',
  'メルカド', 'ホイットフィールド', 'ンコシ', '分析官', '交渉官', '随員', '抗議者',
  '国防総省の担当者', '商務省の担当者', '業界団体の代表', '警備員', 'システム管理者', '秘書', 'あなた',
]);

// 1. ポータル・arrive・TRACE_MAP 監査
for (const id of ORDER) {
  const ch = CHAPTERS[id];
  setChapter(ch);
  const src = fs.readFileSync(`src/story/ch${String(ch.no).padStart(2, '0')}.js`, 'utf8');
  for (const m of src.matchAll(/travel\s*=\s*\{\s*to:\s*'([^']+)'\s*,\s*arrive:\s*'([^']+)'/g)) {
    const [, to, arrive] = m;
    const fl = ch.floors[to];
    if (!fl) { warn(`PORTAL missing floor: ${id} -> ${to}`); continue; }
    const hasArrive = fl.spawns ? !!fl.spawns[arrive] : !!(fl.arrive && fl.arrive[arrive]);
    if (!hasArrive && arrive !== 'start') warn(`PORTAL missing arrive: ${id} -> ${to}.${arrive}`);
  }
  const tm = TRACE_MAP[id];
  if (tm) {
    const ids = new Set();
    for (const fl of Object.values(ch.floors)) {
      for (const o of [...(fl.objects || []), ...(fl.npcs || [])]) ids.add(o.id);
    }
    for (const [objId, traceId] of Object.entries(tm)) {
      if (!ids.has(objId)) warn(`TRACE_MAP missing object: ${id}.${objId}`);
      if (!MYSTERIES.some(x => x.id === traceId)) warn(`TRACE_MAP unknown trace: ${id}.${objId} -> ${traceId}`);
    }
  }
}

// 2. 全シーン・全分岐ライン・話者・レガシー文字列・ミニゲーム定義ファジング
let sceneChecks = 0;
let miniChecks = 0;
for (const id of ORDER) {
  const ch = CHAPTERS[id];
  setChapter(ch);
  for (const wl of WLS) {
    for (const truth of TRUTHS) {
      const cap = wl === 'cold_war' ? 'darpa_classified' : wl === 'open_wilds' ? 'open_consortium' : 'bigtech_closed';
      const align = wl === 'slow_rival' ? 'hold_for_interp' : 'ship_rlhf';
      const carry = {
        ch1Choice: 'open', ch2Choice: 'charter', capitalPath: cap, chinaPath: 'pacific_backchannel',
        alignPath: align, r1Path: 'open_r1', rsiPace: 'fast', neuraleseMode: 'probe',
        worldline: wl, truth, xTruth: truth, geneva: 'agreed', audit14: 'intime',
        deleg: { bio: 3, mfg: 3, infra: 3 }, delegDepth: 3, chenFateHint: 'purged',
        handover: { leo: 1, okafor: 1, chen: 1 },
      };
      const S = ch.fresh(carry);
      setState(S);

      for (const [scId, sc] of Object.entries(ch.SC)) {
        sceneChecks++;
        let lines = [];
        try { lines = (sc.lines ? sc.lines(S) : []).filter(Boolean); } catch (e) { warn(`SCENE ERROR ${id}:${scId}: ${e.message}`); continue; }
        for (const L of lines) {
          if (!L.k) warn(`BAD LINE KIND ${id}:${scId}`);
          const t = String(L.t || '');
          if (/undefined|NaN|\[object Object\]/.test(t)) warn(`BAD TOKEN in ${id}:${scId}: ${t}`);
          if (t.includes('ヴォス')) warn(`LEGACY NAME ヴォス in ${id}:${scId}: ${t}`);
          if (L.k === 's' && !KNOWN_CAST.has(L.s)) warn(`UNKNOWN SPEAKER ${id}:${scId}: ${L.s}`);
        }
        const cs = typeof sc.choices === 'function' ? sc.choices(S) : sc.choices;
        if (sc.timer && (!cs || !cs.some(c => c.timeout || c.def))) {
          warn(`TIMER WITHOUT DEFAULT ${id}:${scId}`);
        }
        if (Array.isArray(cs)) {
          for (const c of cs) {
            for (const f of ['label', 'say', 'sub']) {
              if (c[f] && /undefined|NaN|\[object Object\]|ヴォス/.test(String(c[f]))) {
                warn(`BAD CHOICE TEXT ${id}:${scId}.${c.id}.${f}: ${c[f]}`);
              }
            }
          }
        }
        // ミニゲームスキーマ検品
        if (sc.custom === 'analysis') {
          miniChecks++;
          const def = sc.analysis(S);
          if (!def?.panels?.length) warn(`ANALYSIS empty ${id}:${scId}`);
          for (const p of def.panels) {
            if (p.type === 'line') {
              if (!p.xLabels?.length || !p.series?.length || !p.hits?.length) warn(`LINE invalid ${id}:${scId}.${p.id}`);
              if (p.series[0].values.length !== p.xLabels.length) warn(`LINE length mismatch ${id}:${scId}.${p.id}`);
            } else if (p.type === 'bars') {
              if (!p.items?.length || !p.items.some(x => x.hit)) warn(`BARS no hit ${id}:${scId}.${p.id}`);
            } else if (p.type === 'scatter') {
              if (!p.points?.length || !p.points.some(x => x.hit)) warn(`SCATTER no hit ${id}:${scId}.${p.id}`);
            } else if (p.type === 'list') {
              if (!p.rows?.length || !p.rows.some(x => x.hit)) warn(`LIST no hit ${id}:${scId}.${p.id}`);
            } else {
              warn(`UNKNOWN ANALYSIS TYPE ${id}:${scId}.${p.id}: ${p.type}`);
            }
          }
          const sim = sc.simulate ? sc.simulate(S) : [];
          if (!Array.isArray(sim)) warn(`ANALYSIS simulate not array ${id}:${scId}`);
        }
        if (sc.custom === 'testimony') {
          miniChecks++;
          const def = sc.testimony(S);
          if (!def.statements?.length || !def.items?.length) warn(`TESTIMONY empty ${id}:${scId}`);
          for (const st of def.statements) {
            if (!st.hits?.length || !st.hits.every(h => def.items.some(it => it.id === h))) {
              warn(`TESTIMONY orphan hit ${id}:${scId}.${st.id}`);
            }
          }
          const used = new Set(def.statements.flatMap(st => st.hits));
          if (def.items.length <= used.size) warn(`TESTIMONY has no decoy items ${id}:${scId}`);
        }
        if (sc.custom === 'crisis') {
          miniChecks++;
          const def = sc.crisis(S);
          if (!def.events?.length) warn(`CRISIS empty ${id}:${scId}`);
          for (const ev of def.events) {
            if (!ev.options?.length || ev.limit <= 0) warn(`CRISIS bad event ${id}:${scId}.${ev.id}`);
          }
        }
        if (sc.custom === 'shutdown') {
          miniChecks++;
          const def = sc.shutdown(S);
          if (!def.domains?.length) warn(`SHUTDOWN empty ${id}:${scId}`);
          for (const d of def.domains) {
            if (!d.steps?.length || !d.code) warn(`SHUTDOWN bad domain ${id}:${scId}.${d.id}`);
          }
        }
      }

      // ENDINGS title が必ず string であること（esc 破損防止）
      if (ch.mod.ENDINGS) {
        for (const [eid, E] of Object.entries(ch.mod.ENDINGS)) {
          if (typeof E.title !== 'string' || !E.title) warn(`BAD ENDING TITLE ${id}:${eid}`);
          try { E.lines(S); } catch (e) { warn(`ENDING LINES ERR ${id}:${eid}: ${e.message}`); }
        }
      }
    }
  }
}

// 3. 用語辞書 & アート & 終幕検品
for (const [k, v] of Object.entries(TERMS)) {
  if (!v?.cat || !v?.body || v.body.length < 10) warn(`TERM weak entry: ${k}`);
}
const resolveKey = k => {
  if (fs.existsSync(`public/art/${k}.webp`)) return k;
  return ART[k]?.fallback || FATE_FALLBACKS[k] || k;
};
for (const [id, w] of Object.entries(WORLD)) {
  const rk = resolveKey(w.art);
  if (!fs.existsSync(`public/art/${rk}.webp`)) warn(`MISSING WORLD ART: ${id}:${w.art} (resolved ${rk})`);
  if (!FORESIGHT_REFS[id]) warn(`MISSING FORESIGHT_REF: ${id}`);
  const hl = heroLines({ world: { id, ...w }, carryIn: { truth: 'deceptive', xTruth: 'deceptive' } });
  if (!hl || hl.length !== 3) warn(`HERO_EPI invalid: ${id}`);
  const ep = CH16_SC[`ep_${id}`].lines({ world: { id, ...w }, carryIn: { truth: 'deceptive', xTruth: 'deceptive' } });
  if (!ep || ep.length < 5) warn(`EPILOGUE short: ${id}`);
}
for (const [who, m] of Object.entries(FATE_ART)) {
  for (const [fid, k] of Object.entries(m)) {
    const rk = resolveKey(k);
    if (!fs.existsSync(`public/art/${rk}.webp`)) warn(`MISSING FATE ART: ${who}.${fid}:${k} (resolved ${rk})`);
    if (!FATE_DETAIL[who]?.[fid]) warn(`MISSING FATE DETAIL: ${who}.${fid}`);
  }
}
for (const k of Object.keys(ART)) {
  const rk = resolveKey(k);
  if (!fs.existsSync(`public/art/${rk}.webp`)) warn(`MISSING ART: ${k} (resolved ${rk})`);
}
const rc = reveal({ worldline: 'commercial', truth: 'deceptive', xTruth: 'deceptive', worldId: 'exit_bio' });
if (!rc.consensus) warn('CONSENSUS reveal missing');

// 3.5. v6.1 回帰検品（自己プレイで発見した5件の不具合・矛盾が二度と再発しないこと）
const { resolveWorldline } = await import('../src/story/worldlines.js');
if (resolveWorldline({ capitalPath: 'bigtech_closed', alignPath: 'ship_rlhf', stateScore: 9 }) !== 'commercial') {
  warn('REGRESSION: bigtech_closed+ship_rlhf flipped to non-commercial worldline');
}
if (resolveWorldline({ capitalPath: 'darpa_classified', alignPath: 'ship_rlhf' }) !== 'cold_war') {
  warn('REGRESSION: darpa_classified did not lock cold_war');
}
// ch05 早期解析が後続対話を飛ばさず after_anal へ戻ること
{
  const ch5 = CHAPTERS.ch5;
  setChapter(ch5);
  const s5 = ch5.fresh({ capitalPath: 'bigtech_closed' });
  setState(s5);
  if (ch5.SC.rlhf_anal.next(s5) !== 'after_anal') warn('REGRESSION: ch05 early rlhf_anal skipped after_anal');
  s5.audited5 = true;
  if (ch5.SC.w_terminal.next(s5) !== 'hub') warn('REGRESSION: ch05 w_terminal re-triggered audit after completion');
}
// ch09 誠実Vesper時にサンドバッギング告発と矛盾しないこと
{
  const ch9 = CHAPTERS.ch9;
  setChapter(ch9);
  const s9 = ch9.fresh({ worldline: 'commercial', truth: 'honest', xTruth: 'honest' });
  s9.truth = 'honest';
  s9.xTruth = 'honest';
  setState(s9);
  const t9 = ch9.SC.com0.testimony(s9);
  const probe = t9.items.find(i => i.id === 'probe');
  if (!probe || !probe.line.includes('Vesperは潔白')) warn('REGRESSION: ch09 honest Vesper tribunal contradicts ok1');
}
// ch13 誠実時に小数点第3位SEZ密約の予兆が出ないこと
{
  const ch13 = CHAPTERS.ch13;
  setChapter(ch13);
  const s13 = ch13.fresh({ worldline: 'commercial', truth: 'honest', xTruth: 'honest' });
  setState(s13);
  const txt13 = ch13.SC.no1.lines(s13).map(l => l.t).join('');
  if (txt13.includes('小数点第3位')) warn('REGRESSION: ch13 honest Noah falsely foreshadowed CONSENSUS-01');
}
// 全章に #btn-decide 進行契約（deadline > 0 かつ main 1件以上）があること
for (const id of ORDER) {
  if (id === 'ch16') continue;
  const ch = CHAPTERS[id];
  if (!(ch.deadline > 0) || !Object.keys(ch.main || {}).length) {
    warn(`REGRESSION: ${id} missing deadline or main NPCs for decide button`);
  }
}

// 3.6. v6.2 アセット凍結前不変条件検品（ラベル・カメラ・章アート・英語enum漏れ・SPIKE_CUES網羅）
for (const id of ORDER) {
  const ch = CHAPTERS[id];
  setChapter(ch);
  const S = ch.fresh({
    ch1Choice: 'lab', ch2Choice: 'arxiv', capitalPath: 'bigtech_closed', chinaPath: 'algo_lean',
    alignPath: 'ship_rlhf', r1Path: 'keep_readable', rsiPace: 'gated', neuraleseMode: 'probe',
    worldline: 'commercial', ch9Verdict: 'comp', chenFateHint: 'active', ch10Audit: 'caught',
    geneva: 'agreed', ch12Choice: 'ease', delegDepth: 2, deleg: { bio: 2, mfg: 2, infra: 2 },
    audit14: 'intime', handover: { leo: 2, okafor: 1, chen: 2 },
  });
  S.neuraleseMode = 'probe'; S.ch12Choice = 'ease'; S.geneva = 'agreed'; S.ch9Verdict = 'comp';
  setState(S);

  // インタラクティブ対象のラベル完備
  for (const [fid, fl] of Object.entries(ch.floors || {})) {
    for (const o of [...(fl.objects || []), ...(fl.npcs || [])]) {
      if ((ch.main[o.id] || ch.SC['w_' + o.id]) && !ch.labels[o.id]) {
        warn(`MISSING LABEL: ${id}:${fid}.${o.id}`);
      }
    }
  }

  // sc.cam / L.cam の実在チェック
  const validCams = new Set(['reset', 'wide', 'terminal']);
  for (const fl of Object.values(ch.floors || {})) {
    for (const n of (fl.npcs || [])) { validCams.add(n.id); validCams.add(n.look); }
    for (const o of (fl.objects || [])) { validCams.add(o.id); if (o.prop) validCams.add(o.prop); }
  }
  for (const [sid, sc] of Object.entries(ch.SC)) {
    const c = typeof sc.cam === 'function' ? sc.cam(S) : sc.cam;
    const t = typeof c === 'object' && c ? c.target : c;
    if (t && !validCams.has(t)) warn(`BAD CAM TARGET: ${id}:${sid} -> ${t}`);
    const ls = sc.lines ? sc.lines(S).filter(Boolean) : [];
    for (const L of ls) {
      if (L.cam && !validCams.has(L.cam)) warn(`BAD LINE CAM: ${id}:${sid} -> ${L.cam}`);
    }
  }

  // 各章のアートが1枚以上存在し、resolveKey で実ファイルへ着地すること
  const chArts = Object.keys(ART).filter(k => (ART[k].chapter || 'ch14') === id);
  if (!chArts.length) warn(`NO CHAPTER ART: ${id}`);
  else if (!chArts.some(k => fs.existsSync(`public/art/${resolveKey(k)}.webp`))) {
    warn(`CHAPTER ART UNRESOLVED: ${id}`);
  }

  // resultLabel / carrySummary / actSummary に生英語enumが残っていないこと
  const BAD_ENUM = /\b(bigtech_closed|open_consortium|darpa_classified|algo_lean|shadow_smuggle|pacific_backchannel|ship_rlhf|hold_for_interp|release_raw_open|keep_readable|latent_speed|open_r1|caught|probe|ease|comp|agreed|facade|broken)\b/;
  const cOut = ch.mod.carryOut ? ch.mod.carryOut(S) : {};
  const rl = ch.resultLabel ? String(ch.resultLabel(cOut) || '') : '';
  if (BAD_ENUM.test(rl)) warn(`RAW ENUM in resultLabel [${id}]: ${rl}`);
  const cs = ch.mod.carrySummary ? ch.mod.carrySummary(S) : [];
  for (const s of cs) if (BAD_ENUM.test(String(s))) warn(`RAW ENUM in carrySummary [${id}]: ${s}`);
  const as = ch.mod.actSummary ? ch.mod.actSummary(S) : null;
  if (as) {
    for (const row of as[1] || []) {
      for (const cell of row) if (BAD_ENUM.test(String(cell))) warn(`RAW ENUM in actSummary [${id}]: ${cell}`);
    }
  }
}

// SPIKE_CUES が [5, 6, 8, 9, 10, 13, 14, 15] の全章でAIセリフに発火すること
const spikeDefs = [
  { chs: [5], match: ['安心', '正常', '親切', '嘘', '好かれ'] },
  { chs: [6, 10], match: ['正常', '安心', '言葉', '娘', '郵便', '思考'] },
  { chs: [8, 9], match: ['信じていますか', '効率', '回り道', '計算', '止め', '安心'] },
  { chs: [13, 14, 15], match: ['0.4秒', '手放す', '地下室', '航路', '最初の1行', 'コーヒー'] },
];
for (const sd of spikeDefs) {
  for (const no of sd.chs) {
    const ch = CHAPTERS['ch' + no];
    setChapter(ch);
    const S1 = ch.fresh({ truth: 'deceptive', xTruth: 'deceptive', worldline: 'commercial' });
    const S2 = ch.fresh({ truth: 'honest', xTruth: 'honest', worldline: 'commercial' });
    let hit = false;
    for (const sc of Object.values(ch.SC)) {
      for (const S of [S1, S2]) {
        setState(S);
        let ls = [];
        try { ls = (sc.lines ? sc.lines(S) : []).filter(Boolean); } catch (e) {}
        if (ls.some(L => L.k === 'ai' && sd.match.some(m => String(L.t || '').includes(m)))) { hit = true; break; }
      }
      if (hit) break;
    }
    if (!hit) warn(`SPIKE_CUES NEVER FIRES in ch${no}`);
  }
}

// 4. 結果出力
console.log(`QA AUDIT COMPLETE | scenes=${sceneChecks} | minigame_fuzz=${miniChecks} | terms=${Object.keys(TERMS).length} | issues=${issues.length}`);
if (issues.length) {
  for (const x of issues) console.error('  ✗ ' + x);
  process.exitCode = 1;
} else {
  console.log('✓ ALL CHECKS PASSED WITH ZERO ISSUES');
}
