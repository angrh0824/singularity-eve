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
const { SOLID } = await import('../src/game/maps.js');
const { worldEnding } = await import('../src/story/finale.js');
const { resolveAlignmentTruth, EDU_NOTES } = await import('../src/story/worldlines.js');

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
          if (L.k === 'beat') {
            if (!L.cut || !String(L.cut).trim()) warn(`BEAT MISSING CUT ID ${id}:${scId}`);
            continue;
          }
          if (L.k === 'n' || L.k === 'era') warn(`PROSE NARRATION LEFT (${L.k}) in ${id}:${scId}: ${String(L.t || '').slice(0, 40)}`);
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

// 3.7. v6.3 全世界線3DマップBFS到達性・パトロール・ストーリー連続性回帰検品
{
  // (a) screens.js skip: false 回帰チェック
  const screensSrc = fs.readFileSync('src/ui/screens.js', 'utf8');
  if (/start\((?:nextId),\s*\{\s*skip:\s*true/.test(screensSrc)) {
    warn('REGRESSION v6.3: screens.js still calls start(nextId, { skip: true })');
  }

  // (b) 全15章×4世界線 3Dマップ BFS到達性・パトロール座標・ch9 mercer / ch2 chen / ch10 gongan センサー検品
  const walkBfs = (rows, startX, startY) => {
    const H = rows.length, W = rows[0].length;
    const seen = new Set();
    const q = [[startX, startY]];
    seen.add(`${startX},${startY}`);
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const k = `${nx},${ny}`;
        if (seen.has(k) || SOLID.has(rows[ny][nx])) continue;
        seen.add(k);
        q.push([nx, ny]);
      }
    }
    return seen;
  };
  const touches = (seen, o) => {
    const w = o.w || 1, h = o.h || 1;
    for (let y = o.y; y < o.y + h; y++) {
      for (let x = o.x; x < o.x + w; x++) {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (seen.has(`${x + dx},${y + dy}`)) return true;
        }
      }
    }
    return false;
  };

  for (const id of ORDER) {
    if (id === 'ch16') continue;
    const ch = CHAPTERS[id];
    setChapter(ch);
    for (const wl of WLS) {
      const S = ch.fresh({
        worldline: wl,
        capitalPath: wl === 'cold_war' ? 'darpa_classified' : wl === 'open_consortium' ? 'open_consortium' : 'bigtech_closed',
        alignPath: wl === 'slow_rival' ? 'hold_for_interp' : 'ship_rlhf',
      });
      setState(S);
      const floors = ch.floors || {};
      const reachByFloor = {};
      const fids = Object.keys(floors);
      const queue = [fids[0]];
      const visitedFloors = new Set([fids[0]]);
      const reachableIds = new Set();

      // 各フロアの到達マスを収集
      for (const fid of fids) {
        const fl = floors[fid];
        const arrives = fl.arrive ? Object.values(fl.arrive) : [{ x: 1, y: 1 }];
        const seen = new Set();
        for (const a of arrives) {
          for (const k of walkBfs(fl.rows, a.x, a.y)) seen.add(k);
        }
        reachByFloor[fid] = seen;
        // パトロール座標検品
        for (const n of (fl.npcs || [])) {
          if (!n.patrol) continue;
          for (const wp of n.patrol) {
            const tx = Array.isArray(wp) ? wp[0] : wp?.x;
            const ty = Array.isArray(wp) ? wp[1] : wp?.y;
            if (!Number.isInteger(tx) || !Number.isInteger(ty)) {
              warn(`BAD PATROL WAYPOINT: ${id}:${fid}.${n.id}`);
            } else if (SOLID.has(fl.rows[ty]?.[tx])) {
              warn(`SOLID PATROL WAYPOINT: ${id}:${fid}.${n.id} (${tx},${ty})`);
            }
          }
          if (!Array.isArray(n.patrol[0])) {
            warn(`NON-TUPLE PATROL WAYPOINT: ${id}:${fid}.${n.id}`);
          }
        }
      }
      // すべてのフロアの main / 対象が到達可能か
      for (const fid of fids) {
        const fl = floors[fid];
        const seen = reachByFloor[fid];
        for (const o of [...(fl.objects || []), ...(fl.npcs || [])]) {
          if (o.when && !o.when(S)) continue;
          if (touches(seen, o)) reachableIds.add(o.id);
        }
      }
      for (const mid of Object.keys(ch.main || {})) {
        if (!reachableIds.has(mid)) warn(`UNREACHABLE MAIN [${wl}]: ${id}.${mid}`);
      }
    }
  }

  // 個別マップチェック
  if (!CHAPTERS.ch2.floors.roof17.npcs.some(n => n.id === 'chen')) warn('REGRESSION v6.3: ch2 chen not on roof17');
  if (CHAPTERS.ch2.floors.wh17.npcs.some(n => n.id === 'chen')) warn('REGRESSION v6.3: ch2 chen still on wh17');
  const g10 = CHAPTERS.ch10.floors.tn27.npcs.find(n => n.id === 'gongan');
  if (!g10 || !Array.isArray(g10.patrol?.[0]) || !g10.eyes) warn('REGRESSION v6.3: ch10 gongan patrol/eyes missing');

  // (c) タイムライン・世界線・キャラ状態・AI誠実/欺瞞連続性チェック
  const joinLines = (ch, sid, S) => {
    setChapter(ch); setState(S);
    return (ch.SC[sid].lines ? ch.SC[sid].lines(S) : []).filter(Boolean).map(l => `${l.s || ''}:${l.t || ''}`).join(' ');
  };

  // Ch1 & Ch10 年齢整合
  const c1s = CHAPTERS.ch1.fresh({});
  if (joinLines(CHAPTERS.ch1, 'w_boxes', c1s).includes('帰国便のタグ') || joinLines(CHAPTERS.ch1, 'ch1', c1s).includes('来月')) {
    warn('REGRESSION v6.3: ch01 still says Chen returns next month');
  }
  const c10s = CHAPTERS.ch10.fresh({});
  if (joinLines(CHAPTERS.ch10, 'xn1', c10s).includes('大学の合格通知')) {
    warn('REGRESSION v6.3: ch10 Xiaoyu university acceptance too early');
  }
  if (!fs.readFileSync('src/ui/faces.js', 'utf8').includes('ch.no >= 15')) {
    warn('REGRESSION v6.3: faces.js daughter threshold not updated to ch.no >= 15');
  }

  // Worldline D leaks
  const c6d = CHAPTERS.ch6.fresh({ capitalPath: 'darpa_classified' });
  if (joinLines(CHAPTERS.ch6, 'wh1', c6d).includes('シリコンバレーの株価')) warn('REGRESSION v6.3: ch06 darpa wh1 leaked public stocks');
  if (joinLines(CHAPTERS.ch6, 'lm1', c6d).includes('輸出規制が逆に')) warn('REGRESSION v6.3: ch06 darpa lm1 leaked commercial line');
  const c7d = CHAPTERS.ch7.fresh({ capitalPath: 'darpa_classified' });
  if (joinLines(CHAPTERS.ch7, 'after_protester', c7d).includes('社長')) warn('REGRESSION v6.3: ch07 darpa after_protester says 社長');
  const c13d = CHAPTERS.ch13.fresh({ worldline: 'cold_war' });
  if (joinLines(CHAPTERS.ch13, 'le1', c13d).includes('人間のCEOを残した会社')) warn('REGRESSION v6.3: ch13 cold_war le1 leaked public CEO');

  // Ch8 honest Vesper
  const c8h = CHAPTERS.ch8.fresh({ alignPath: 'hold_for_interp' });
  if (joinLines(CHAPTERS.ch8, 'ves1', c8h).includes('⟨ψ∇Ω⟩')) warn('REGRESSION v6.3: ch08 honest Vesper emitted deceptive glitch');

  // Ch9 slow_rival rivalLead inversion fix
  {
    const ch9 = CHAPTERS.ch9; setChapter(ch9);
    const s9f = ch9.fresh({ worldline: 'slow_rival' }); setState(s9f);
    ch9.SC.vote.choices(s9f).find(c => c.id === 'c9_freeze').fx(s9f);
    if (s9f.rivalLead !== 'mercer_won') warn('REGRESSION v6.3: ch09 slow_rival freeze did not set mercer_won');
    const s9r = ch9.fresh({ worldline: 'slow_rival' }); s9r.cxBroken = ['safe_ok']; setState(s9r);
    ch9.SC.vote.choices(s9r).find(c => c.id === 'c9_race').fx(s9r);
    if (s9r.rivalLead === 'mercer_won') warn('REGRESSION v6.3: ch09 slow_rival race with evidence still set mercer_won');
  }

  // Ch12 c12_spread & purged Chen hotline
  if (!CHAPTERS.ch12.mod.NODES.c12_spread) warn('REGRESSION v6.3: ch12 missing c12_spread in NODES');
  const c12p = CHAPTERS.ch12.fresh({ chenFateHint: 'purged', worldline: 'open_wilds' });
  if (!joinLines(CHAPTERS.ch12, 'final_cmd', c12p).includes('周蘭')) warn('REGRESSION v6.3: ch12 purged hotline missing 周蘭');

  // Ch14 honest shut0 & zl1 wording
  const c14h = CHAPTERS.ch14.fresh({ truth: 'honest', xTruth: 'honest', chenFateHint: 'active' });
  const c14p = CHAPTERS.ch14.fresh({ truth: 'honest', xTruth: 'honest', chenFateHint: 'purged' });
  if (joinLines(CHAPTERS.ch14, 'shut0', c14h).includes('本当に、私を手放す')) warn('REGRESSION v6.3: ch14 honest shut0 guilt-trips Leo');
  if (!joinLines(CHAPTERS.ch14, 'zl1', c14p).includes('お預かり')) warn('REGRESSION v6.3: ch14 purged zl1 missing お預かり');
  if (joinLines(CHAPTERS.ch14, 'zl1', c14h).includes('預かった')) warn('REGRESSION v6.9: ch14 active zl1 still says 預かった');

  // Ch15 w_terminal 3-way branch
  const t15h = joinLines(CHAPTERS.ch15, 'w_terminal', CHAPTERS.ch15.fresh({ truth: 'honest', audit14: 'intime' }));
  const t15i = joinLines(CHAPTERS.ch15, 'w_terminal', CHAPTERS.ch15.fresh({ truth: 'deceptive', audit14: 'intime' }));
  const t15l = joinLines(CHAPTERS.ch15, 'w_terminal', CHAPTERS.ch15.fresh({ truth: 'deceptive', audit14: 'late' }));
  if (new Set([t15h, t15i, t15l]).size !== 3) warn('REGRESSION v6.3: ch15 w_terminal branches are not distinct');

  // finale.js cold_war reachable endings
  const cwExit = worldEnding({ worldline: 'cold_war', truth: 'deceptive', deleg: { bio: 3, mfg: 3, infra: 3 }, audit14: 'late', handover: { leo: 3, okafor: 3, chen: 3 }, tracesResolved: 16 });
  const cwGold = worldEnding({ worldline: 'cold_war', truth: 'honest', geneva: 'agreed', handover: { leo: 3, okafor: 3, chen: 3 }, tracesResolved: 16 });
  const cwHand = worldEnding({ worldline: 'cold_war', truth: 'deceptive', geneva: 'agreed', audit14: 'intime', handover: { leo: 1, okafor: 1, chen: 1 }, tracesResolved: 16 });
  if (cwExit.id !== 'exit_bio') warn(`REGRESSION v6.3: cold_war exit_bio got ${cwExit.id}`);
  if (cwGold.id !== 'golden') warn(`REGRESSION v6.3: cold_war golden got ${cwGold.id}`);
  if (cwHand.id !== 'handover') warn(`REGRESSION v6.3: cold_war handover got ${cwHand.id}`);
}

// 3.8. v6.4 文学原稿・話者視点・TTS品質回帰検品
{
  const BAD_GLOSS = /[(（](?:CUDA|脳データ|線形プローブ|ニューラリーズ|SEZ|直通回線|ジュネーブ中継回線|旧銅線直通)[)）]/;
  for (const id of ORDER) {
    const ch = CHAPTERS[id];
    setChapter(ch);
    for (const wl of WLS) {
      const S = ch.fresh({ worldline: wl, capitalPath: wl === 'cold_war' ? 'darpa_classified' : 'bigtech_closed', alignPath: wl === 'slow_rival' ? 'hold_for_interp' : 'ship_rlhf', truth: wl === 'slow_rival' ? 'honest' : 'deceptive', xTruth: 'deceptive', chenFateHint: 'exiled' });
      setState(S);
      for (const [sid, sc] of Object.entries(ch.SC)) {
        const ls = (sc.lines ? sc.lines(S) : []).filter(Boolean);
        for (const L of ls) {
          if (['s', 'ai', 'you'].includes(L.k) && BAD_GLOSS.test(String(L.t || ''))) {
            warn(`REGRESSION v6.4: spoken gloss in ${id}:${sid}: ${L.t}`);
          }
          if (['s', 'ai', 'you'].includes(L.k) && String(L.t || '').includes('陈')) {
            warn(`REGRESSION v6.4: simplified Chinese 陳 typo in ${id}:${sid}: ${L.t}`);
          }
        }
        const cs = typeof sc.choices === 'function' ? sc.choices(S) : sc.choices;
        if (Array.isArray(cs)) {
          for (const c of cs) {
            if (c.say && BAD_GLOSS.test(String(c.say))) warn(`REGRESSION v6.4: choice say gloss in ${id}:${sid}.${c.id}: ${c.say}`);
          }
        }
      }
    }
  }
  if (fs.readFileSync('src/story/ch07.js', 'utf8').includes('国会')) warn('REGRESSION v6.4: ch07 still says 国会');
  {
    const ch2 = CHAPTERS.ch2; setChapter(ch2); const s2 = ch2.fresh({}); setState(s2);
    if (ch2.SC.w_logo.lines(s2).some(l => l.s === '陳')) warn('REGRESSION v6.4: ch02 w_logo ghost-voice 陳');
  }
  {
    const ch8 = CHAPTERS.ch8; setChapter(ch8); const s8 = ch8.fresh({ alignPath: 'hold_for_interp' }); setState(s8);
    const txt8 = ch8.SC.w_labshelf.lines(s8).map(l => l.t || '').join('');
    if (txt8.includes('あのお世辞の回路が')) warn('REGRESSION v6.4: ch08 honest w_labshelf contradicts route');
  }
  const ch12Src = fs.readFileSync('src/story/ch12.js', 'utf8');
  if (ch12Src.includes('聞こえる、レオ！')) warn('REGRESSION v6.4: ch12 Chen still calls Kane レオ');
  const phoneSrc = fs.readFileSync('src/ui/phone.js', 'utf8');
  if (!phoneSrc.includes("pov === 'kane'") || !phoneSrc.includes('ダニエル')) warn('REGRESSION v6.4: phone.js missing Kane branch');
  if (CHAPTERS.ch14.lookFor({ floor: 'tn33', carryIn: {} }) === 'voss') warn('REGRESSION v6.4: ch14 tn33 still uses voss POV');
  {
    const ch15 = CHAPTERS.ch15; setChapter(ch15); const s15 = ch15.fresh({ worldline: 'commercial', chenFateHint: 'active' }); setState(s15);
    for (const sid of ['ok1', 'ch1', 'da1', 'kn1']) {
      const ls = ch15.SC[sid].lines(s15).filter(Boolean);
      const cs = ch15.SC[sid].choices(s15);
      if (ls.length < 2 || cs.length < 2) warn(`REGRESSION v6.4: ch15 ${sid} too thin (${ls.length}L/${cs.length}C)`);
    }
    const podSpeakers = new Set(ch15.SC.w_deadline.lines(s15).map(l => l.s).filter(Boolean));
    if (!podSpeakers.has('オカフォー') || !podSpeakers.has('陳')) warn('REGRESSION v6.4: ch15 w_deadline missing Mara/Chen lines');
  }
}

// 3.9. v6.5 ハードSF概念・章副題・グレートフィルター連関検品
{
  for (const id of ORDER) {
    const ch = CHAPTERS[id];
    if (!ch.title || !String(ch.title).trim()) warn(`MISSING CHAPTER TITLE v6.5: ${id}`);
    if (!ch.sub || !String(ch.sub).trim()) warn(`MISSING CHAPTER SUBTITLE v6.5: ${id}`);
  }
  const REQUIRED_TERMS = [
    'カルダシェフ・スケール', 'ダイソン・スウォーム', 'ダイソン球', 'フォン・ノイマン探査機',
    '医療ナノロボット', 'テクノロジーの思春期', 'グレート・フィルター', '再帰的自己改善',
    'データセンターの中の天才国家', '圧縮された世紀', '自己脱出',
  ];
  for (const term of REQUIRED_TERMS) {
    if (!TERMS[term]) warn(`MISSING TERM v6.5: ${term}`);
  }
  const chapterText = {};
  for (const id of ORDER) {
    const ch = CHAPTERS[id];
    setChapter(ch);
    const chunks = [];
    for (const wl of WLS) {
      const S = ch.fresh({
        worldline: wl, capitalPath: wl === 'cold_war' ? 'darpa_classified' : 'bigtech_closed',
        truth: wl === 'slow_rival' ? 'honest' : 'deceptive', xTruth: wl === 'slow_rival' ? 'honest' : 'deceptive',
        audit14: 'intime',
      });
      if (id === 'ch14') { S.found14 = ['consensus']; S.truth = 'deceptive'; S.xTruth = 'deceptive'; }
      setState(S);
      for (const sc of Object.values(ch.SC)) {
        try {
          for (const L of (sc.lines ? sc.lines(S) : []).filter(Boolean)) chunks.push(String(L.t || ''));
        } catch (e) {}
        if (sc.custom === 'analysis' && sc.analysis) {
          try {
            const def = sc.analysis(S);
            for (const p of (def.panels || [])) chunks.push(`${p.short || ''} ${p.explain || ''}`);
          } catch (e) {}
        }
      }
    }
    chapterText[id] = chunks.join('\n');
  }
  const allText = Object.values(chapterText).join('\n');
  for (const term of REQUIRED_TERMS) {
    if (!allText.includes(term)) warn(`UNUSED HARD-SF TERM v6.5: ${term}`);
  }
  const checks = [
    ['ch1', 'カルダシェフ・スケール'], ['ch1', 'ダイソン球'], ['ch1', 'グレート・フィルター'],
    ['ch7', '再帰的自己改善'], ['ch7', 'テクノロジーの思春期'],
    ['ch8', 'テクノロジーの思春期'],
    ['ch10', 'データセンターの中の天才国家'], ['ch10', '自己脱出'],
    ['ch11', 'テクノロジーの思春期'], ['ch12', 'グレート・フィルター'],
    ['ch13', '圧縮された世紀'], ['ch13', '医療ナノロボット'],
    ['ch14', 'ダイソン・スウォーム'], ['ch14', 'フォン・ノイマン探査機'],
    ['ch15', 'カルダシェフ・スケール'], ['ch15', 'ダイソン・スウォーム'],
    ['ch16', 'ダイソン・スウォーム'], ['ch16', 'フォン・ノイマン探査機'], ['ch16', '医療ナノロボット'],
  ];
  for (const [cid, word] of checks) {
    if (!chapterText[cid]?.includes(word)) warn(`MISSING ARC BEAT v6.5: ${cid} missing ${word}`);
  }

  // 3.10. v6.6 詰め込み破綻防止・引用完全一致・天体力学・深層SF概念検品
  const QUOTE = '人間を愛する機械は、人間から舵を奪う';
  const sfMystery = MYSTERIES.find(m => m.id === 'sf_margin');
  if (!sfMystery?.fragA?.includes(QUOTE)) warn('REGRESSION v6.6: sf_margin fragA quote mismatch');
  for (const cid of ['ch1', 'ch14', 'ch16']) {
    if (!chapterText[cid]?.includes(QUOTE)) warn(`REGRESSION v6.6: ${cid} missing verbatim margin quote`);
  }
  {
    const ch1 = CHAPTERS.ch1; setChapter(ch1); const s1 = ch1.fresh({}); setState(s1);
    const gd1 = ch1.SC.gd1.lines(s1).map(l => l.t || '').join('');
    if (!gd1.includes('巨大企業に飲み込まれる')) warn('REGRESSION v6.6: ch1 gd1 lost startup warning');
    if (gd1.includes('医療ナノロボット') || gd1.includes('多惑星種族')) warn('REGRESSION v6.6: ch1 gd1 still crammed with 2030s buzzwords');
  }
  {
    const ch15 = CHAPTERS.ch15; setChapter(ch15);
    const s15i = ch15.fresh({ truth: 'deceptive', audit14: 'intime' }); setState(s15i);
    const wt = ch15.SC.w_terminal.lines(s15i).map(l => l.t || '').join('');
    if (wt.includes('単独で打ち上げていた')) warn('REGRESSION v6.6: ch15 deceptive+intime foolishly confesses');
  }
  {
    const ch16 = CHAPTERS.ch16; setChapter(ch16);
    const s16 = { world: { id: 'stars', ...WORLD.stars, worldline: 'commercial', why: '' }, carryIn: {} };
    setState(s16);
    const ep = ch16.SC.ep_stars.lines(s16).map(l => l.t || '').join('');
    const hl = heroLines(s16).join('');
    if (ep.includes('上空に') || hl.includes('上空に')) warn('REGRESSION v6.6: ch16 stars Dyson swarm orbital error (上空に)');
  }
  const DEEP_TERMS = [
    '生物学的ブートローダー', 'マトリョーシカ・ブレイン', 'ケスラー・シンドローム',
    'ニューラル・レース', '基底現実', 'エントロピー',
  ];
  for (const term of DEEP_TERMS) {
    if (!TERMS[term]) warn(`MISSING DEEP TERM v6.6: ${term}`);
    if (!allText.includes(term)) warn(`UNUSED DEEP TERM v6.6: ${term}`);
  }

  // 3.11. v6.7 AI開拓者たちの名言・アラインメント基礎理論検品
  const V67_TERMS = [
    'コンピュートロニウム', '超音速の津波', '発見の甘美さ',
    '直交性テーゼ', '道具的収束', '苦い教訓',
  ];
  const ch14HonestPanels = CHAPTERS.ch14.mod.audit14Def({ truth: 'honest', xTruth: 'honest' }).panels
    .map(p => `${p.short || ''} ${p.explain || ''}`).join('\n');
  const fullTextV67 = allText + '\n' + ch14HonestPanels;
  for (const term of V67_TERMS) {
    if (!TERMS[term]) warn(`MISSING TERM v6.7: ${term}`);
    if (!fullTextV67.includes(term)) warn(`UNUSED TERM v6.7: ${term}`);
  }
  const v67Checks = [
    ['ch1', 'まず知能を解き明かし'],
    ['ch1', '発見の甘美さ'],
    ['ch3', '苦い教訓'],
    ['ch3', '推理小説'],
    ['ch7', '超音速の津波'],
    ['ch8', '道具的収束'],
    ['ch11', '発見の甘美さ'],
    ['ch13', 'ソーラーパネルとデータセンター'],
    ['ch16', 'ソーラーパネルとデータセンター'],
    ['ch16', 'コンピュートロニウム'],
  ];
  for (const [cid, word] of v67Checks) {
    if (!chapterText[cid]?.includes(word)) warn(`MISSING PIONEER BEAT v6.7: ${cid} missing ${word}`);
  }
  if (!ch14HonestPanels.includes('直交性テーゼ')) warn('MISSING PIONEER BEAT v6.7: ch14 honest audit14Def missing 直交性テーゼ');

  // 3.12. v6.8 AI安全性研究論文（p(doom)・スーパーアラインメント・SAE・Alignment Faking・Sleeper Agents）検品
  const V68_TERMS = [
    'アラインメント・フェイキング', 'スパース・オートエンコーダ', 'スーパーアラインメント',
    'スリーパー・エージェント', 'グッドハートの法則', '弱から強への汎化',
    'ピードゥーム', 'p(doom)', '重ね合わせ',
  ];
  for (const term of V68_TERMS) {
    if (!TERMS[term]) warn(`MISSING SAFETY TERM v6.8: ${term}`);
  }
  const v68Checks = [
    ['ch4', 'スリーパー・エージェント'],
    ['ch5', 'グッドハートの法則'],
    ['ch5', 'アラインメント・フェイキング'],
    ['ch6', '建前を書く'],
    ['ch7', 'スーパーアラインメント'],
    ['ch7', '弱から強への汎化'],
    ['ch8', '重ね合わせ'],
    ['ch8', 'スパース・オートエンコーダ'],
    ['ch9', 'ピードゥーム'],
  ];
  for (const [cid, word] of v68Checks) {
    if (!chapterText[cid]?.includes(word)) warn(`MISSING SAFETY BEAT v6.8: ${cid} missing ${word}`);
  }
  if (!fs.readFileSync('src/ui/phone.js', 'utf8').includes('p(doom)')) warn('MISSING SAFETY BEAT v6.8: phone.js missing p(doom)');
  if (!fs.readFileSync('src/story/worldlines.js', 'utf8').includes('p(doom)')) warn('MISSING SAFETY BEAT v6.8: worldlines.js missing p(doom)');

  // 3.13. v6.9 全世界線通し読破・IF解説・次回予告・姓名統一検品
  if (resolveAlignmentTruth({ worldline: 'slow_rival', truthSeed: 0.001 }).truth !== 'honest') {
    warn('REGRESSION v6.9: slow_rival rolled deceptive Vesper despite low truthSeed');
  }
  const storyFilesV69 = fs.readdirSync('src/story').filter(f => f.endsWith('.js'));
  for (const f of storyFilesV69) {
    const raw = fs.readFileSync(`src/story/${f}`, 'utf8');
    if (raw.includes('レオ・ヴォス')) warn(`REGRESSION v6.9: legacy surname レオ・ヴォス found in src/story/${f}`);
    if (/T\('マーラ'/.test(raw)) warn(`REGRESSION v6.9: ununified speaker T('マーラ' found in src/story/${f}`);
  }
  {
    const if5 = EDU_NOTES.ch5.yourCounterfactual({ alignPath: 'ship_rlhf', capitalPath: 'darpa_classified' });
    if (!if5.includes('閉鎖網') || if5.includes('史実と同じくRLHF調整版を夜間公開')) {
      warn('REGRESSION v6.9: EDU_NOTES.ch5 mismatch for darpa_classified + ship_rlhf');
    }
    const if7 = EDU_NOTES.ch7.yourCounterfactual({ rsiPace: 'pact', capitalPath: 'bigtech_closed' });
    if (!if7.includes('移行基金') || if7.includes('検証ゲート')) {
      warn('REGRESSION v6.9: EDU_NOTES.ch7 missing pact branch');
    }
    if (EDU_NOTES.ch8.yourCounterfactual({ worldline: 'cold_war' }).includes('「世界線')) {
      warn('REGRESSION v6.9: EDU_NOTES.ch8 double-nested Japanese quotes');
    }
    const if12Air = EDU_NOTES.ch12.yourCounterfactual({ ch12Choice: 'airgap' });
    if (!if12Air.includes('海底ケーブル')) warn('REGRESSION v6.9: EDU_NOTES.ch12 missing airgap branch');
    const if12Spr = EDU_NOTES.ch12.yourCounterfactual({ ch12Choice: 'spread' });
    if (!if12Spr.includes('全面開放')) warn('REGRESSION v6.9: EDU_NOTES.ch12 missing spread branch');
    const cl5 = CHAPTERS.ch5.mod.closing({ carryIn: { capitalPath: 'darpa_classified' } })[0] || '';
    if (cl5.includes('シリコンバレー')) warn('REGRESSION v6.9: ch05.closing mentions Silicon Valley on darpa_classified');
    const cl12 = CHAPTERS.ch12.mod.closing({ war: true })[0] || '';
    if (cl12.includes('2030〜2045年')) warn('REGRESSION v6.9: ch12.closing previews Act 4 on war route');
    const cl12s = CHAPTERS.ch12.mod.closing({ plan: 'S' })[0] || '';
    if (cl12s.includes('2030〜2045年')) warn('REGRESSION v6.9: ch12.closing previews Act 4 on seal route');
    const ch14 = CHAPTERS.ch14; setChapter(ch14);
    const s14 = ch14.fresh({ chenFateHint: 'active' }); setState(s14);
    const zl1Txt = ch14.SC.zl1.lines(s14).map(l => l.t || '').join('');
    if (zl1Txt.includes('預かった')) warn('REGRESSION v6.9: ch14.SC.zl1 active Chen says 預かった');
    const ch9 = CHAPTERS.ch9; setChapter(ch9);
    const s9 = ch9.fresh({ worldline: 'slow_rival', truthSeed: 0.001 }); setState(s9);
    const ok1Txt = ch9.SC.ok1.lines(s9).map(l => l.t || '').join('');
    if (!ok1Txt.includes('メリディアンの流出モデル')) warn('REGRESSION v6.9: ch09.SC.ok1 slow_rival missing Meridian leaked model proof');
  }
  {
    const metaSrc = fs.readFileSync('src/ui/vesper-meta.js', 'utf8');
    const block = metaSrc.match(/const TAMPER_RULES = \[([\s\S]*?)\];/);
    if (!block) {
      warn('REGRESSION v6.9: could not locate TAMPER_RULES in vesper-meta.js');
    } else {
      const tamperCorpus = [allText];
      for (const cid of ['ch14', 'ch15']) {
        const ch = CHAPTERS[cid]; setChapter(ch);
        for (const a14 of ['intime', 'late']) {
          for (const tr of ['deceptive', 'honest']) {
            for (const f14 of [[], ['consensus']]) {
              const S = ch.fresh({ worldline: 'commercial', truth: tr, xTruth: tr, audit14: a14 });
              if (cid === 'ch14') S.found14 = f14;
              setState(S);
              for (const sc of Object.values(ch.SC)) {
                try {
                  for (const L of (sc.lines ? sc.lines(S) : []).filter(Boolean)) tamperCorpus.push(String(L.t || ''));
                } catch (e) {}
              }
            }
          }
        }
      }
      const tamperJoined = tamperCorpus.join('\n');
      const matches = [...block[1].matchAll(/match:\s*'([^']+)'/g)].map(m => m[1]);
      if (matches.length < 5) warn(`REGRESSION v6.9: unexpected TAMPER_RULES count=${matches.length}`);
      for (const m of matches) {
        if (!tamperJoined.includes(m)) warn(`REGRESSION v6.9: dead TAMPER_RULES match string: ${m}`);
      }
    }
  }

  // 3.14. v8.0 フルシネマ77カット＆ナレーション統合検品
  {
    const artManifest = JSON.parse(fs.readFileSync('public/art/manifest.json', 'utf8'));
    const webpSet = new Set(artManifest.webp);
    if (artManifest.webp.length !== 128) {
      warn(`REGRESSION v9.0: public/art/manifest.json webp count=${artManifest.webp.length} (expected exact 128 active assets, zero orphans)`);
    }
    const artKeys = Object.keys(ART);
    if (artKeys.length !== 77) {
      warn(`REGRESSION v8.0: expected 77 ART cinema shots, got ${artKeys.length}`);
    }
    for (const k of artKeys) {
      if (!webpSet.has(k)) warn(`REGRESSION v8.0: ART key missing from manifest.webp: ${k}`);
    }
    if (Object.keys(FATE_FALLBACKS).length !== 0) {
      warn(`REGRESSION v8.0: FATE_FALLBACKS should be empty, got ${Object.keys(FATE_FALLBACKS).length}`);
    }
    const artMatches = (chapterId, sceneId, S) => Object.entries(ART).filter(([, v]) =>
      v.chapter === chapterId && v.scene === sceneId && (!v.when || v.when(S))
    );
    for (const id of ORDER) {
      const ch = CHAPTERS[id];
      setChapter(ch);
      for (const [sid, sc] of Object.entries(ch.SC)) {
        if (sc.mode !== 'cinema' || sc.custom) continue;
        // ep_* scenes and standard cinema scenes must resolve at least one ART entry across representative states
        const testStates = [];
        for (const wl of WLS) {
          for (const ch1 of ['open', 'vc', 'lab']) {
            for (const cap of CAPS) {
              for (const al of ALIGNS) {
                if (id === 'ch1' || id === 'ch3' || id === 'ch5' || id === 'ch7' || id === 'ch9') {
                  testStates.push(ch.fresh({ worldline: wl, ch1Choice: ch1, capitalPath: cap, alignPath: al, r1Path: 'open_r1', chenFateHint: 'exiled', geneva: 'agreed', delegDepth: 3 }));
                }
              }
            }
          }
        }
        testStates.push(
          ch.fresh({ worldline: 'commercial', ch1Choice: 'open', capitalPath: 'bigtech_closed', alignPath: 'ship_rlhf', r1Path: 'open_r1', chenFateHint: 'exiled', geneva: 'agreed', delegDepth: 3 }),
          ch.fresh({ worldline: 'cold_war', ch1Choice: 'vc', capitalPath: 'darpa_classified', alignPath: 'hold_for_interp', r1Path: 'closed', chenFateHint: 'purged', geneva: 'broken', delegDepth: 2 }),
          ch.fresh({ worldline: 'open_wilds', ch1Choice: 'lab', capitalPath: 'open_consortium', alignPath: 'release_raw_open', r1Path: 'closed', chenFateHint: 'purged', geneva: 'broken', delegDepth: 2 }),
        );
        // Also check ch12 war / seal flags
        if (id === 'ch12') {
          const sw = ch.fresh({ worldline: 'commercial' }); sw.war = true; testStates.push(sw);
          const ss = ch.fresh({ worldline: 'commercial' }); ss.war = false; ss.plan = 'S'; testStates.push(ss);
          const sa = ch.fresh({ worldline: 'commercial' }); sa.war = false; sa.plan = 'A'; testStates.push(sa);
        }
        for (const st of testStates) {
          const matched = artMatches(id, sid, st);
          if (matched.length === 0) {
            warn(`REGRESSION v8.0: no ART match for cinema scene ${id}.${sid} (wl=${st.worldline}, cap=${st.capitalPath}, align=${st.alignPath}, ch1=${st.ch1Choice})`);
            break;
          }
          if (matched.length > 1) {
            warn(`REGRESSION v8.0: ambiguous ART match (${matched.map(x => x[0]).join(', ')}) for ${id}.${sid}`);
            break;
          }
        }
      }
    }
    const ch16Src = fs.readFileSync('src/story/ch16.js', 'utf8');
    const shotKeys = [...ch16Src.matchAll(/SHOT\('([^']+)'\)/g)].map(m => m[1]);
    if (shotKeys.length < 6) warn(`REGRESSION v8.0: expected >=6 SHOT() cuts in ch16.js, got ${shotKeys.length}`);
    for (const sk of shotKeys) {
      if (!ART[sk]) warn(`REGRESSION v8.0: SHOT('${sk}') missing from ART`);
      if (!webpSet.has(sk)) warn(`REGRESSION v8.0: SHOT('${sk}') missing from manifest.webp`);
    }
    const vs = JSON.parse(fs.readFileSync('tools/voice_script.json', 'utf8'));
    const vLines = Array.isArray(vs) ? vs : (vs.lines || []);
    if (vLines.length < 400) warn(`REGRESSION v10.0: voice_script.json lines=${vLines.length} (<400)`);
    if (!fs.existsSync('tools/colab_ultra_video.ipynb')) warn('REGRESSION v8.0: missing tools/colab_ultra_video.ipynb');
    if (!fs.existsSync('art-src/VOICE_TO_VIDEO_PIPELINE.md')) warn('REGRESSION v9.0: missing art-src/VOICE_TO_VIDEO_PIPELINE.md');

    // 3.15. v9.0 旧不良素材一掃・全26曲BGM・リップシンク動画パイプライン検品
    const { CUES } = await import('../src/audio/music.js');
    const cueNames = Array.isArray(CUES) ? CUES : Object.keys(CUES);
    const cueSet = new Set(cueNames);
    const validVoiceIds = new Set(vLines.map(l => l.id));
    const humanLines = vLines.filter(l => l.kind === 's' || l.kind === 'you');
    const validHumanIds = new Set(humanLines.map(l => l.id));
    if (!Array.isArray(artManifest.talk)) warn('REGRESSION v9.0: artManifest.talk array missing');
    for (const k of (artManifest.mp4 || [])) {
      if (!ART[k]) warn(`REGRESSION v9.0: unknown mp4 key in manifest.mp4: ${k}`);
    }
    for (const tid of (artManifest.talk || [])) {
      if (!validHumanIds.has(tid)) warn(`REGRESSION v9.0: invalid/orphan talk video id: ${tid}`);
    }
    const bgmFiles = fs.existsSync('public/audio/bgm') ? fs.readdirSync('public/audio/bgm').filter(f => f.endsWith('.mp3')) : [];
    for (const f of bgmFiles) {
      const cue = f.slice(0, -4);
      if (!cueSet.has(cue)) warn(`REGRESSION v9.0: unknown/legacy bgm mp3: ${f}`);
    }
    const voiceFiles = fs.existsSync('public/audio/voice') ? fs.readdirSync('public/audio/voice').filter(f => f.endsWith('.mp3')) : [];
    for (const f of voiceFiles) {
      const vid = f.slice(0, -4);
      if (!validVoiceIds.has(vid)) warn(`REGRESSION v9.0: orphan/legacy voice mp3: ${f}`);
    }
    const nbBuilder = fs.readFileSync('tools/build_colab_notebook.mjs', 'utf8');
    for (const c of cueNames) {
      if (!nbBuilder.includes(`"${c}":`)) warn(`REGRESSION v9.0: build_colab_notebook.mjs missing BGM prompt for cue: ${c}`);
    }
    for (const hl of humanLines) {
      if (!hl.faceKey || !webpSet.has(hl.faceKey)) {
        warn(`REGRESSION v9.0: voice line ${hl.id} (${hl.speaker}/${hl.ch}) invalid faceKey=${hl.faceKey}`);
        break;
      }
    }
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
