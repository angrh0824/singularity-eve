// 地図の点検。ブラウザは使わない。通しの文章の道具（transcript.mjs・sim-endings.mjs）は地図を歩かないので、
// 入口のない部屋や、近づけない人・物があっても気づけない。地図（src/game/maps.js）を変えたら、これで確かめる。
// 使い方：node tools/check-maps.mjs
// 見ること：
//   ・着く場所（arrive）から歩いて、すべての人と物のそばまで行けるか（人は条件 when にかかわらず全員を目当てにする）
//   ・人が、壁や家具などの通れないマスに立っていないか。物が、歩けるマスに置かれていないか
//   ・条件のない物どうしが、同じマスで重なっていないか。人が物のマスに立っていないか
// 通り道をふさぐ人としては、条件 when のない、見回らない人だけを数える（条件つきの人がいるときは、別の形で確かめる）。
const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: false });
const imp = p => import(new URL('../src/' + p, import.meta.url).href);
const { CHAPTERS, ORDER } = await imp('story/chapters.js');
const { SOLID, COLS, ROWS } = await imp('game/maps.js');

const NEI = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const problems = [];
const seenFloor = new Set();
for (const id of ORDER) {
  const ch = CHAPTERS[id];
  if (ch.noHud) continue;   // 第31・32章は歩かない
  for (const [fid, fl] of Object.entries(ch.floors || {})) {
    const where = `第${ch.no}章 ${fl.name || fid}`;
    const sig = JSON.stringify([fl.rows, fl.objects, fl.npcs && fl.npcs.map(n => [n.id, n.x, n.y, !!n.when, !!n.patrol]), fl.arrive]);
    if (seenFloor.has(sig)) continue;   // 同じ階を使い回している章は、一度だけ見る
    seenFloor.add(sig);
    const tile = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? '#' : fl.rows[y][x]);
    const npcs = fl.npcs || [], objs = fl.objects || [];
    const fixed = npcs.filter(n => !n.when && !n.patrol);
    const blocked = (x, y) => SOLID.has(tile(x, y)) || fixed.some(n => n.x === x && n.y === y);
    const seen = new Set();
    for (const [name, a] of Object.entries(fl.arrive || {})) {
      if (blocked(a.x, a.y)) { problems.push(`${where}：着く場所「${name}」(${a.x},${a.y}) がふさがっている`); continue; }
      const q = [[a.x, a.y]];
      seen.add(`${a.x},${a.y}`);
      while (q.length) {
        const [x, y] = q.shift();
        for (const [dx, dy] of NEI) {
          const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
          if (!seen.has(k) && !blocked(nx, ny)) { seen.add(k); q.push([nx, ny]); }
        }
      }
    }
    const near = cells => cells.some(([x, y]) => NEI.some(([dx, dy]) => seen.has(`${x + dx},${y + dy}`)));
    const cellsOf = o => { const c = []; for (let y = o.y; y < o.y + (o.h || 1); y++) for (let x = o.x; x < o.x + (o.w || 1); x++) c.push([x, y]); return c; };
    for (const n of npcs) {
      if (SOLID.has(tile(n.x, n.y))) problems.push(`${where}：${n.id} が通れないマス「${tile(n.x, n.y)}」(${n.x},${n.y}) に立っている`);
      if (!near([[n.x, n.y]])) problems.push(`${where}：${n.id} (${n.x},${n.y}) のそばまで歩いて行けない`);
      for (const o of objs) if (cellsOf(o).some(([x, y]) => x === n.x && y === n.y)) problems.push(`${where}：${n.id} が物 ${o.id} の上に立っている`);
    }
    const occ = {};
    for (const o of objs) {
      for (const [x, y] of cellsOf(o)) {
        if (!SOLID.has(tile(x, y))) problems.push(`${where}：物 ${o.id} が歩けるマス (${x},${y}) に置かれている`);
        const k = `${x},${y}`;
        if (occ[k] && !o.when && !occ[k].when) problems.push(`${where}：物 ${occ[k].id} と ${o.id} が (${k}) で重なっている`);
        occ[k] = o;
      }
      if (!near(cellsOf(o))) problems.push(`${where}：物 ${o.id} (${o.x},${o.y}) のそばまで歩いて行けない`);
    }
  }
}
console.log(problems.length ? problems.join('\n') : '問題は見つかりませんでした');
process.exitCode = problems.length ? 1 : 0;
