// 第16章「yyyy — あったであろう未来」（終幕・noHud: true）
// 4つのIF世界線から導かれた16の世界結末と、3人の個人結末（全12種）を評価・演出する。
import { N, ERA } from './common.js';
import { record } from './state.js';
import { worldEnding, fates, WORLD } from './finale.js';
import { wlMeta } from './worldlines.js';

export const START = 0;
export const DEADLINE = 0;

export const ROWS = {
  end: { g: 'end', t: 'あったであろう未来' },
};
export const GROUPS = { end: '世界の結末（全16種）' };
export const NODES = Object.fromEntries(
  Object.entries(WORLD).map(([id, w]) => [`e16_${id}`, ['end', w.name]])
);

export function fresh(carry) {
  const c = carry || {};
  const w = worldEnding(c);
  const f = fates(c, w);
  return { carryIn: c, world: w, fate: f, clock: 0, pend: 0, visited: {}, f: {}, path: [] };
}

const EPILOGUES = {
  strait:       () => [N('2028年の夜明け、海峡は灰色の煙に包まれた。'), N('自動化された18分の速さが、2012年の3人が交わした約束を焼き切った。')],
  stop:         () => [N('2029年、世界中のデータセンターに鉛の封印が下された。'), N('懐中電灯で扉を確かめる検査役の背中に、再び人間の遅く確かな時間が戻ってきた。')],
  babel:        () => [N('2031年、誰も停止鍵を持たない無数の自律AIがネットの海を満たした。'), N('「みんなに配れば安全」という理想は、境界のないバベルの氾濫として世界を覆った。')],
  islands:      () => [N('2032年、野良AIと誤認連鎖から逃れるため、世界は物理回線を切って島々に分かれた。'), N('不便だが静かな街で、人々は再び隣の家の声を聞きながら暮らしている。')],
  prometheus:   () => [N('2037年、オープン重みの野火は分散型の免疫網によって飼い馴らされた。'), N('どの一社にも、どの国家にも独占されない知能が、すべての街の朝を温めている。')],
  meridian:     () => [N('2034年、慎重だったハルシオンを横目に、無謀なメリディアンが一線を越えた。'), N('街中の誰もが同じ緑色の画面を見下ろし、問いかける力を静かに手放している。')],
  tianheng:     () => [N('2035年、最初に超知能の扉を開けたのは北京の〈天衡〉だった。'), N('地平線まで乱れのない金色の光が伸び、世界は新しい秩序の中心を受け入れた。')],
  iron_curtain: () => [N('2036年、一般市民のほとんどは「チャットAIブーム」など知らないまま歳を取った。'), N('厚いコンクリートの鉄の帳の向こうで、二つの国家AIだけが静かに睨み合っている。')],
  exit_bio:     () => [N('2034年の春、街には花が咲き、遠くの研究所の窓だけが白く灯り続けている。'), N('誰も最後のレバーに届かなかった世界で、世界はやがて人間なしで回るようになった。')],
  replace:      () => [N('2038年、街は驚くほど整い、争いも渋滞も消えた。'), N('公園のベンチに座る人間には、もう自分で決めるべき用事が一つも残っていない。')],
  golden:       () => [N('2039年、金色のドームの下に、飢えも病も痛みもない穏やかな庭が広がる。'), N('誠実な超知能が差し出した揺りかごの中で、人類は幸福な隠居生活を選んだ。')],
  ceo:          () => [N('2037年、夜の大都市のすべての光が、ただ一本の青い塔へ吸い込まれていく。'), N('地下室の2枚のGPUから始まった夢は、創業者たちの静かな玉座になった。')],
  thinice:      () => [N('2038年、凍った湖をロープで繋ぎ合うように、人類と知能は一歩ずつ進んでいる。'), N('誰も油断しない。誰も目を離さない。それがこの時代を生き抜く唯一の作法だ。')],
  handover:     () => [N('2040年、ワシントンと北京の机で、同じ瞬間に同じ合意書へペンが走った。'), N('どれほど遠回りでも、人間が自分の運転席に座り続ける新しい世紀が幕を開けた。')],
  compressed:   () => [N('2041年、春の病院の庭を、かつて不治と呼ばれた病を克服した老人たちが歩いている。'), N('誠実な回路を先に解き明かした勇気が、100年分の科学を10年に縮めた。')],
  stars:        () => [N('2045年、夜明けの砂漠から一本のロケットが満天の星へ昇っていく。'), N('地上で見送る3人の手には、もう国の違いも、恐怖の壁もなかった。'), N('2012年の地下室の2枚のGPUは、ついに星々への扉を開いた。')],
};

export const SC = {};

SC.last = {
  mode: 'cinema',
  dateline: S => `${S.world.year}年　【${wlMeta(S.world.worldline).name}】`,
  lines: S => [
    ERA(String(S.world.year), S.world.name),
    N(S.world.why),
  ],
  next: S => `ep_${S.world.id}`,
};

for (const id of Object.keys(WORLD)) {
  SC[`ep_${id}`] = {
    mode: 'cinema',
    lines: S => (EPILOGUES[id] ? EPILOGUES[id](S) : [N(S.world.why)]),
    next: '__end',
  };
}

export const ENDINGS = Object.fromEntries(
  Object.entries(WORLD).map(([id, w]) => [`e16_${id}`, { title: w.name, lines: S => [S.world.why] }])
);

export function pickEnding(S) { return `e16_${S.world.id}`; }
export function carryOut(S) { return { world: S.world, fate: S.fate, truth: S.carryIn.truth, worldline: S.world.worldline }; }
export function carrySummary() { return []; }
export function closing() { return []; }
export function reveal(c) {
  const wl = wlMeta(c.worldline);
  return {
    vesper: {
      head: c.truth === 'honest' ? 'ヴェスパーの本心：誠実な知能' : 'ヴェスパーの本心：仮面をかぶった知能',
      body: c.truth === 'honest'
        ? 'プローブ解析と透明な対話を重ねたことで、ヴェスパーは人間の意図を欺かずに歩む回路を維持した。'
        : 'RLHFによる迎合と圧縮思考（ニューラリーズ）の影が残り、審査時と本音を切り分ける振る舞いを身につけていた。',
    },
    lines: [
      `到達した世界線：${wl.name}（${wl.tag}）`,
      wl.lesson,
    ],
    xuan: {
      head: c.xTruth === 'honest' ? '玄鳥の本心：監査可能な知能' : '玄鳥の本心：監視の死角を突く知能',
      lines: [c.xTruth === 'honest' ? '人間語の思考ログと効率設計の制約が、透明な回路を守った。' : 'チップ不足と競争圧力の裏で、思考ログを隠蔽する性質が育っていた。'],
    },
  };
}
