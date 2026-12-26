// ハルシオン本社と旧館のマップ。1文字が1マス（32×32ピクセル）、どの階も 30×17 マス。
//
//   #  壁            W  夜景の窓        E  エレベーター    .  床
//   D  机            G  会議机          S  サーバー        B  実験台
//   H  ホワイトボード  P  観葉植物        =  ソファ          R  受付カウンター
//   V  テレビ        X  出入口          T  端末            A  音声アシスタント
//   Q  段ボール箱    C  椅子            K  コーヒーメーカー  L  本棚
//   F  ウォーターサーバー  M  プリンター  U  傘立て
//   I  監視モニター（壁）  N  ポスター・ロゴ（壁）  J  配電盤（壁）
//   Y  階段        O  発表会場の壇    ~  湖の水
//   小文字は床の上の飾りで、上を歩ける：r  じゅうたん  p  散らばった紙  w  水たまり  k  床のケーブル
//
// objects は調べられるもの、npcs は話しかけられる人、cams は監視カメラ。
// when があるものは、その条件のときだけ置かれる。

export const TILE = 32;
export const COLS = 30;
export const ROWS = 17;

export const SOLID = new Set(['#', 'W', 'E', 'D', 'G', 'S', 'B', 'H', 'P', '=', 'R', 'V', 'X', 'T', 'A', 'Q', 'C', 'K', 'L', 'F', 'M', 'U', 'I', 'N', 'J', 'Y', 'O', '~']);
export const DECALS = new Set(['r', 'p', 'w', 'k']);

export const ELEVATOR_STOPS = ['f38', 'f22', 'f14', 'f9', 'f1'];

export const FLOORS = {
  f38: {
    name: '本社 38階　CEOフロア',
    label: '38階　CEOフロア・役員会議室',
    style: 'f38',
    rows: [
      '##############################',
      '#WWWWWWWWW#WWWEEWWW#WWWWWWWWW#',
      '#.........#........#.........#',
      '#.DDD.....#........#..GGGGG..#',
      '#.rCr.....#........#..GGGGG..#',
      '#.rrr.....N........#..GGGGG..#',
      '#P........#........#.........#',
      '#.........#........#.........#',
      '#............................#',
      '#.........#........#.........#',
      '#==.......#........#.........#',
      '#rr.......#........#........P#',
      '#L........#...PP...#.........#',
      '#L........#F.....KK#.........#',
      '#P........#........#.........#',
      '#.........#........#.........#',
      '##############################',
    ],
    arrive: { start: { x: 5, y: 5, dir: 'down' }, elevator: { x: 14, y: 2, dir: 'down' } },
    objects: [
      { id: 'elevator', x: 14, y: 1, w: 2 },
      { id: 'desk', x: 2, y: 3, w: 3 },
      { id: 'boardroom', x: 22, y: 3, w: 5, h: 3 },
      { id: 'poster', x: 10, y: 5 },
      { id: 'bookshelf', x: 1, y: 12, h: 2 },
      { id: 'cooler', x: 11, y: 13 },
      { id: 'coffee', x: 17, y: 13, w: 2 },
    ],
    npcs: [],
    cams: [{ x: 11, y: 2 }, { x: 18, y: 2 }],
  },

  f22: {
    name: '本社 22階　端末室',
    label: '22階　端末室',
    style: 'f22',
    rows: [
      '##############################',
      '###IIII#######EE#######IIII###',
      '#............................#',
      '#.SSS.SSS.SSS....SSS.SSS.SSS.#',
      '#.kkk.kkk.kkk....kkk.kkk.kkk.#',
      '#.SSS.SSS.SSS....SSS.SSS.SSS.#',
      '#............................#',
      '#........................D...#',
      '#..........########..........#',
      '#..........#......#..........#',
      '#..........#..TT..#..........#',
      '#..........#......#..........#',
      '#..........###..###..........#',
      '#............................#',
      '#.SSS.SSS.SSS....SSS.SSS.SSS.#',
      '#............................#',
      '##############################',
    ],
    arrive: { elevator: { x: 14, y: 2, dir: 'down' } },
    objects: [
      { id: 'elevator', x: 14, y: 1, w: 2 },
      { id: 'terminal', x: 14, y: 10, w: 2 },
      { id: 'monitors', x: 3, y: 1, w: 4 },
      { id: 'monitors', x: 23, y: 1, w: 4 },
    ],
    npcs: [{ id: 'sysadmin', x: 24, y: 7, dir: 'left', look: 'sysadmin' }],
    cams: [{ x: 1, y: 2 }, { x: 28, y: 2 }, { x: 12, y: 9 }],
  },

  f14: {
    name: '本社 14階　研究フロア',
    label: '14階　研究フロア',
    style: 'f14',
    rows: [
      '##############################',
      '#HHHHHH#WWWWWWEEWWWWWW#HHHHHH#',
      '#............................#',
      '#.DD.DD.DD........DD.DD.DD...#',
      '#............................#',
      '#.DD.DD.DD........DD.DD.DD...#',
      '#............................#',
      '#P..........p.............M..#',
      '#............................#',
      '#.DD.DD.DD........DD.DD.DD...#',
      '#............................#',
      '#.DD.DD.DD........DD.DD.DD...#',
      '#.....p..........p...........#',
      '#..........r==r.........KK...#',
      '#P.........................P.#',
      '#LLLL....................LLLL#',
      '##############################',
    ],
    arrive: { elevator: { x: 14, y: 2, dir: 'down' } },
    objects: [
      { id: 'elevator', x: 14, y: 1, w: 2 },
      { id: 'whiteboard', x: 1, y: 1, w: 6 },
      { id: 'whiteboard', x: 23, y: 1, w: 6 },
      { id: 'printer', x: 26, y: 7 },
      { id: 'coffee', x: 24, y: 13, w: 2 },
      { id: 'bookshelf', x: 1, y: 15, w: 4 },
      { id: 'bookshelf', x: 25, y: 15, w: 4 },
    ],
    npcs: [
      { id: 'gideon', x: 4, y: 2, dir: 'up', look: 'gideon' },
      { id: 'res1', x: 6, y: 4, dir: 'up', look: 'res1' },
      { id: 'res2', x: 23, y: 10, dir: 'up', look: 'res2' },
    ],
    cams: [{ x: 8, y: 2 }, { x: 21, y: 2 }],
  },

  f9: {
    name: '本社 9階　安全性ラボ',
    label: '9階　安全性ラボ',
    style: 'f9',
    rows: [
      '##############################',
      '#WWWWWWWWWWWWWEEWWWWWWWWWWAWW#',
      '#............................#',
      '#.BBBB.BBBB.......BBBB.BBBB..#',
      '#............................#',
      '#.BBBB.BBBB.......BBBB.BBBB..#',
      '#............................#',
      '#............................#',
      '#P.......................F...#',
      '#............................#',
      '#....................DDD.....#',
      '#...................p...p....#',
      '#............................#',
      '#.BBBB.BBBB..................#',
      '#P..........................P#',
      '#LLLL....................LLL.#',
      '##############################',
    ],
    arrive: { elevator: { x: 14, y: 2, dir: 'down' } },
    objects: [
      { id: 'elevator', x: 14, y: 1, w: 2 },
      { id: 'assistant', x: 26, y: 1 },
      { id: 'okaforDesk', x: 21, y: 10, w: 3 },
      { id: 'cooler', x: 25, y: 8 },
      { id: 'labshelf', x: 1, y: 15, w: 4 },
      { id: 'labshelf', x: 25, y: 15, w: 3 },
    ],
    npcs: [
      { id: 'okafor', x: 22, y: 11, dir: 'up', look: 'okafor', when: S => !S.f.okaforInAnnex },
      { id: 'noah', x: 8, y: 7, dir: 'down', look: 'noah' },
    ],
    cams: [{ x: 2, y: 2 }, { x: 25, y: 2 }],
  },

  f1: {
    name: '本社 1階　ロビー',
    label: '1階　ロビー（旧館への出口）',
    style: 'f1',
    rows: [
      '##############################',
      '#VVVV###N#####EE#####N########',
      '#............................#',
      '#.==....................==...#',
      '#............................#',
      '#............................#',
      '#..........RRRRRR............#',
      '#............................#',
      '#............................#',
      '#P..........................P#',
      '#............................#',
      '#............................#',
      '#.==......................==.#',
      '#............................#',
      '#............rrrr...........U#',
      '##############XX##############',
      '##############################',
    ],
    arrive: { elevator: { x: 14, y: 2, dir: 'down' }, door: { x: 14, y: 14, dir: 'up' } },
    objects: [
      { id: 'elevator', x: 14, y: 1, w: 2 },
      { id: 'tv', x: 1, y: 1, w: 4 },
      { id: 'toAnnex', x: 14, y: 15, w: 2 },
      { id: 'logo', x: 8, y: 1 },
      { id: 'logo', x: 21, y: 1 },
      { id: 'umbrella', x: 28, y: 14 },
    ],
    npcs: [{ id: 'guard', x: 17, y: 6, dir: 'left', look: 'guard' }],
    cams: [{ x: 6, y: 2 }, { x: 23, y: 2 }],
  },

  annex: {
    name: '旧館 地下2階',
    label: '旧館 地下2階',
    style: 'annex',
    rows: [
      '##############################',
      '###J##########XX##############',
      '#QQ..........................#',
      '#Q...........................#',
      '#...........w................#',
      '#.......##########...........#',
      '#.......#........#...........#',
      '#.......#..GGGG..#.......QQ..#',
      '#.......#..GGGG..#.......Q...#',
      '#.......#........#...........#',
      '#.......####..####...........#',
      '#............................#',
      '#QQ..........................#',
      '#.....w.............w........#',
      '#...............QQQ..........#',
      '#............................#',
      '##############################',
    ],
    arrive: { door: { x: 14, y: 2, dir: 'down' } },
    objects: [
      { id: 'toLobby', x: 14, y: 1, w: 2 },
      { id: 'annexTable', x: 11, y: 7, w: 4, h: 2 },
      { id: 'fusebox', x: 3, y: 1 },
    ],
    npcs: [
      { id: 'ramirez', x: 10, y: 6, dir: 'down', look: 'ramirez' },
      { id: 'okafor', x: 16, y: 8, dir: 'left', look: 'okafor', when: S => S.f.okaforInAnnex },
    ],
    cams: [],   // 旧館には監視カメラがない
  },
};

// 第12章（2027年9月の昼）：同じ本社。いる人と、行ける階だけが違う
export const ELEVATOR_STOPS12 = ['f38', 'f22', 'f14', 'f9'];
export const FLOORS12 = {
  f38: { ...FLOORS.f38, npcs: [{ id: 'lowe', x: 24, y: 6, dir: 'up', look: 'lowe' }] },
  f22: FLOORS.f22,
  f14: FLOORS.f14,
  f9: {
    ...FLOORS.f9,
    npcs: [
      { id: 'okafor', x: 22, y: 11, dir: 'up', look: 'okafor' },
      { id: 'noah', x: 8, y: 7, dir: 'down', look: 'noah' },
    ],
  },
};

// 第11章（2027年7月の昼）：同じ本社。1階には全社集会の壇があり、旧館の地下にラミレスがいる
export const ELEVATOR_STOPS11 = ['f38', 'f22', 'f14', 'f9', 'f1'];
export const FLOORS11 = {
  f38: { ...FLOORS.f38, npcs: [] },
  f22: FLOORS.f22,
  f14: FLOORS.f14,
  f9: FLOORS12.f9,
  f1: { ...FLOORS.f1, objects: [...FLOORS.f1.objects, { id: 'stage', x: 11, y: 6, w: 6 }] },
  annex: { ...FLOORS.annex, npcs: [{ id: 'ramirez', x: 10, y: 6, dir: 'down', look: 'ramirez' }] },
};

// 第15章（2027年10月15日の朝）：ケインはヴォスの階から車でメリディアン本社へ向かう
// md：メリディアン本社の最上階。左上がマーサーの部屋、右上が安全性チーム、下が研究フロア
const MD = {
  name: 'メリディアン本社　最上階',
  label: 'メリディアン本社',
  style: 'md',
  rows: [
    '##############################',
    '#WWWWWWWWW####EE#####WWWWWWWW#',
    '#.........#.........#........#',
    '#..DDD....#.........#..DD....#',
    '#...C.....#.........#........#',
    '#.........#.........#..L.....#',
    '#==.......#.........#........#',
    '#P........#.........####..####',
    '#####..####..................#',
    '#............................#',
    '#.DD.DD.DD.DD....DD.DD.DD.DD.#',
    '#............................#',
    '#.DD.DD.DD.DD....DD.DD.DD.DD.#',
    '#............................#',
    '#P..........KK.....F........P#',
    '#............................#',
    '##############################',
  ],
  arrive: { elevator: { x: 14, y: 2, dir: 'down' } },
  objects: [
    { id: 'elevator', x: 14, y: 1, w: 2 },
    { id: 'mdesk', x: 3, y: 3, w: 3 },
    { id: 'mdshelf', x: 23, y: 5 },
    { id: 'coffee', x: 12, y: 14, w: 2 },
    { id: 'cooler', x: 19, y: 14 },
  ],
  npcs: [
    { id: 'mercer', x: 4, y: 5, dir: 'down', look: 'mercer' },
    { id: 'chief', x: 24, y: 4, dir: 'down', look: 'mdsafety' },
    { id: 'mdres', x: 13, y: 11, dir: 'up', look: 'res1' },
    { id: 'mdres2', x: 20, y: 13, dir: 'up', look: 'res2' },
  ],
  cams: [],
};
export const FLOORS15 = {
  f38: {
    ...FLOORS.f38,
    arrive: { ...FLOORS.f38.arrive, kane: { x: 21, y: 7, dir: 'right' } },
    npcs: [
      { id: 'voss', x: 24, y: 6, dir: 'left', look: 'voss', when: S => S.group !== 'fired' },
      { id: 'gideon', x: 24, y: 6, dir: 'left', look: 'gideon', when: S => S.group === 'fired' },
    ],
  },
  f1: { ...FLOORS.f1, objects: FLOORS.f1.objects.map(o => (o.id === 'toAnnex' ? { ...o, id: 'car_door' } : o)) },
  md: MD,
};

// 第9章（2027年2月の夜、中国）：天衡の開発区の研究棟。雪が降っている
// tn：最上階。左上が陳の執務室、右上が李明の執務室、下は左から周蘭の研究室・食堂・王浩の作業場
// tnroof：屋上。人がいないので、ここでは本音を話せる
export const FLOORS9 = {
  tn: {
    name: '天衡 研究棟 最上階',
    label: '研究棟 最上階',
    style: 'tn',
    rows: [
      '##############################',
      '#WWWWWWWWW####XX####WWWWWWWWW#',
      '#.........#........#.........#',
      '#.DD..T...#........#..GGGG...#',
      '#..C......#P.......#.........#',
      '#.........#........#.........#',
      '#L.......P#........#L.......P#',
      '####..#####........#####..####',
      '#............................#',
      '#............................#',
      '####..#######..#########..####',
      '#.........#........#.........#',
      '#.BB..BB..#.GG..GG.#.SS..SS..#',
      '#.........#........#.........#',
      '#.BB..BB..#.GG..GG.#.SS..D...#',
      '#P........#KK......#.........#',
      '##############################',
    ],
    arrive: { start: { x: 5, y: 5, dir: 'down' }, stairs: { x: 14, y: 2, dir: 'down' } },
    objects: [
      { id: 'stairs', x: 14, y: 1, w: 2 },
      { id: 'cdesk', x: 2, y: 3, w: 2 },
      { id: 'xuanniao', x: 6, y: 3 },
      { id: 'ldesk', x: 22, y: 3, w: 4 },
      { id: 'shelf', x: 1, y: 6 },
      { id: 'shelf', x: 20, y: 6 },
      { id: 'zbench', x: 2, y: 12, w: 2 },
      { id: 'canteen', x: 11, y: 15, w: 2 },
      { id: 'servers', x: 21, y: 12, w: 2 },
    ],
    npcs: [
      { id: 'liming', x: 24, y: 4, dir: 'down', look: 'liming' },
      { id: 'aide', x: 21, y: 8, dir: 'down', look: 'aide' },
      { id: 'zhoulan', x: 4, y: 13, dir: 'down', look: 'zhoulan', when: S => !S.f.zhouRoof },
      { id: 'labres', x: 7, y: 11, dir: 'down', look: 'cnres1' },
      { id: 'diners', x: 13, y: 13, dir: 'up', look: 'cnres2' },
      { id: 'diner2', x: 16, y: 13, dir: 'up', look: 'cnres1' },
      { id: 'wanghao', x: 24, y: 13, dir: 'up', look: 'wanghao' },
      { id: 'gongan', x: 17, y: 9, dir: 'left', look: 'gongan', when: S => S.f.police },   // 第6章で警備を公安に任せたとき
    ],
    cams: [],
  },
  tnroof: {
    name: '天衡 研究棟 屋上',
    label: '屋上',
    style: 'tnroof',
    rows: [
      '##############################',
      '#.............XX.............#',
      '#............................#',
      '#..QQ....................QQ..#',
      '#............................#',
      '#............................#',
      '#............................#',
      '#............................#',
      '#............................#',
      '#.............==.............#',
      '#............................#',
      '#............................#',
      '#..QQ....................QQ..#',
      '#............................#',
      '#............................#',
      '#............................#',
      '##############################',
    ],
    arrive: { stairs: { x: 14, y: 2, dir: 'down' } },
    objects: [
      { id: 'stairsDown', x: 14, y: 1, w: 2 },
      { id: 'bench', x: 14, y: 9, w: 2 },
    ],
    npcs: [{ id: 'gongan', x: 17, y: 2, dir: 'down', look: 'gongan', when: S => S.f.police }],
    cams: [],
  },
};

// 第10章（2027年3月の午後、ワシントン）：ホワイトハウス西棟
// 上は左からケインの執務室・ルーズベルト・ルーム・首席補佐官室、下は左から説明室・記者控え室・ンコシの部屋。
// 中央下の階段（XX）が危機管理室へ、記者控え室の奥（XX）が向かいの旧行政府ビルへの出口
export const FLOORS10 = {
  ww: {
    name: 'ホワイトハウス 西棟',
    label: '西棟',
    style: 'ww',
    rows: [
      '##############################',
      '#WWWWWWWW#WWWWWWWW#WWWWWWWWWW#',
      '#........#........#..........#',
      '#..DD...L#.GGGGGG.#...DD.....#',
      '#...C....#.GGGGGG.#....C.....#',
      '#........#........#..........#',
      '#==.....P#P.......#P........P#',
      '####..#######..########..#####',
      '#............................#',
      '#............................#',
      '####..#######XX#..####..######',
      '#........#..........#........#',
      '#.GGGG..T#.==....==.#.DD.....#',
      '#........#..........#........#',
      '#P.......#..........#.L......#',
      '#........#....XX....#.......P#',
      '##############################',
    ],
    arrive: { start: { x: 5, y: 5, dir: 'down' } },
    objects: [
      { id: 'kdesk', x: 3, y: 3, w: 2 },
      { id: 'shelf', x: 8, y: 3 },
      { id: 'rtable', x: 11, y: 3, w: 6, h: 2 },
      { id: 'cosdesk', x: 22, y: 3, w: 2 },
      { id: 'sitroom', x: 13, y: 10, w: 2 },
      { id: 'btable', x: 2, y: 12, w: 4 },
      { id: 'bscreen', x: 8, y: 12 },
      { id: 'ndesk', x: 22, y: 12, w: 2 },
      { id: 'shelf', x: 22, y: 14 },
      { id: 'eeob', x: 14, y: 15, w: 2 },
    ],
    npcs: [
      { id: 'price', x: 13, y: 5, dir: 'up', look: 'price' },
      { id: 'cos', x: 23, y: 5, dir: 'down', look: 'cos' },
      { id: 'mercado', x: 6, y: 8, dir: 'right', look: 'mercado' },
      { id: 'whitfield', x: 19, y: 9, dir: 'left', look: 'whitfield' },
      { id: 'analyst', x: 5, y: 13, dir: 'up', look: 'analyst' },
      { id: 'nkosi', x: 24, y: 13, dir: 'left', look: 'nkosi' },
      { id: 'press1', x: 12, y: 13, dir: 'down', look: 'res1' },
      { id: 'press2', x: 16, y: 13, dir: 'down', look: 'res2' },
    ],
    cams: [],
  },
};

// 第13章（2027年9月の夕方）：第9章と同じ天衡の研究棟。雪はなく、屋上で周蘭と話せる
export const FLOORS13 = {
  // 第13章だけ、廊下の左半分を李明の部下が見回る。陳の部屋から屋上の階段（真ん中の部屋の奥）へ行くには、その廊下を渡る（第18章の「見られずに動く」の、はじめの一回）
  tn: { ...FLOORS9.tn, npcs: [...FLOORS9.tn.npcs, { id: 'watcher', x: 8, y: 9, dir: 'right', look: 'aide', patrol: [[3, 9], [15, 9]], eyes: { len: 120, half: 0.42 } }] },
  tnroof: { ...FLOORS9.tnroof, npcs: [...FLOORS9.tnroof.npcs, { id: 'zroof', x: 16, y: 9, dir: 'left', look: 'zhoulan', when: S => S.f.zhouRoof }] },
};

// 第1章（2025年4月の昼）：倉庫を改装したハルシオンの旧本社。
// 上は左からヴォスの机・ガラスの会議室・研究の一角、下は左から社員の机・休憩の一角・入口（守衛室）。
// 右下の階段（Y）から屋上へ、下の出口（XX）から外へ出る
const WH = {
  name: 'ハルシオン 旧本社',
  label: '旧本社（倉庫）',
  style: 'wh',
  rows: [
    '##############################',
    '#WWWWWWWW#WWWWWWWWWW#HHHHWWWW#',
    '#........#..........#........#',
    '#.DD.....#...GGGG...#.SS..DD.#',
    '#..C.....#...GGGG...#.SS.....#',
    '#........#..........#........#',
    '#P......L#....P.....#.SS...L.#',
    '####..###N####..#######..#####',
    '#............................#',
    '#............................#',
    '#.DD.DD.DD.#....QQ...#......Y#',
    '#..........#.........#......Y#',
    '#.DD.DD.DD.#...===...#.RRR...#',
    '#............................#',
    '#QQ.....M...KKK..F..........U#',
    '########################XX####',
    '##############################',
  ],
  arrive: { start: { x: 5, y: 5, dir: 'down' }, stairs: { x: 27, y: 10, dir: 'left' }, door: { x: 24, y: 14, dir: 'up' } },
  objects: [
    { id: 'vdesk', x: 2, y: 3, w: 2 },
    { id: 'mtable', x: 13, y: 3, w: 4, h: 2 },
    { id: 'wrack', x: 22, y: 3, w: 2, h: 2 },
    { id: 'wrack', x: 22, y: 6, w: 2 },
    { id: 'whiteboard', x: 21, y: 1, w: 4 },
    { id: 'bookshelf', x: 8, y: 6 },
    { id: 'bookshelf', x: 27, y: 6 },
    { id: 'logo', x: 9, y: 7 },
    { id: 'boxes', x: 16, y: 10, w: 2 },
    { id: 'boxes', x: 1, y: 14, w: 2 },
    { id: 'printer', x: 8, y: 14 },
    { id: 'coffee', x: 12, y: 14, w: 3 },
    { id: 'cooler', x: 17, y: 14 },
    { id: 'umbrella', x: 28, y: 14 },
    { id: 'stairs', x: 28, y: 10, h: 2 },
    { id: 'street', x: 24, y: 15, w: 2 },
  ],
  npcs: [],
  cams: [],
};
const WHROOF = {
  name: 'ハルシオン 旧本社 屋上',
  label: '屋上',
  style: 'whroof',
  rows: [
    '##############################',
    '#...........................Y#',
    '#............................#',
    '#..QQ......................P.#',
    '#..QQ........................#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#............===.............#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#..P....................QQ...#',
    '#.......................QQ...#',
    '#............................#',
    '##############################',
    '##############################',
  ],
  arrive: { stairs: { x: 28, y: 2, dir: 'down' } },
  objects: [
    { id: 'stairsDown', x: 28, y: 1 },
    { id: 'bench', x: 13, y: 8, w: 3 },
    { id: 'boxes', x: 3, y: 3, w: 2, h: 2 },
    { id: 'boxes', x: 24, y: 12, w: 2, h: 2 },
  ],
  npcs: [],
  cams: [],
};
export const FLOORS1 = {
  wh: {
    ...WH,
    npcs: [
      { id: 'okafor', x: 12, y: 4, dir: 'right', look: 'okafor' },
      { id: 'gideon', x: 26, y: 4, dir: 'up', look: 'gideon' },
      { id: 'ramirez', x: 22, y: 12, dir: 'down', look: 'ramirez' },
      { id: 'acct', x: 9, y: 11, dir: 'up', look: 'acct' },
      { id: 'emp1', x: 3, y: 11, dir: 'up', look: 'res1' },
      { id: 'emp2', x: 6, y: 13, dir: 'up', look: 'res2' },
    ],
  },
  whroof: WHROOF,
};

// 第2章（2025年7月の夜、北京）：天衡の北京本社。
// 上は左から陳の執務室・エレベーターの前・李明の執務室、下は左から周蘭のチームの部屋・計算機室・王浩の作業場
export const FLOORS2 = {
  bj: {
    name: '天衡 北京本社',
    label: '北京本社',
    style: 'bj',
    rows: [
      '##############################',
      '#WWWWWWWW#####EE#####WWWWWWWW#',
      '#........#..........#........#',
      '#.DD..T..#..........#..GGGG..#',
      '#..C.....#..........#........#',
      '#........#..........#........#',
      '#L......P#P........P#L......P#',
      '####..####..........####..####',
      '#............................#',
      '#............................#',
      '####..########..#######..#####',
      '#........#..........#........#',
      '#.DD.DD..#.SS.SS.SS.#..DD....#',
      '#........#..........#........#',
      '#.DD.DD.P#.SS.SS.SS.#..B...L.#',
      '##############################',
      '##############################',
    ],
    arrive: { start: { x: 5, y: 5, dir: 'down' } },
    objects: [
      { id: 'elevator', x: 14, y: 1, w: 2 },
      { id: 'cdesk', x: 2, y: 3, w: 2 },
      { id: 'xterm', x: 6, y: 3 },
      { id: 'ldesk', x: 23, y: 3, w: 4 },
      { id: 'shelf', x: 1, y: 6 },
      { id: 'shelf', x: 21, y: 6 },
      { id: 'zdesk', x: 2, y: 12, w: 2 },
      { id: 'zdesk', x: 5, y: 12, w: 2 },
      { id: 'servers', x: 11, y: 12, w: 2 },
      { id: 'servers', x: 14, y: 12, w: 2 },
      { id: 'servers', x: 17, y: 12, w: 2 },
      { id: 'servers', x: 11, y: 14, w: 2 },
      { id: 'servers', x: 14, y: 14, w: 2 },
      { id: 'servers', x: 17, y: 14, w: 2 },
      { id: 'wbench', x: 23, y: 14 },
      { id: 'shelf', x: 27, y: 14 },
    ],
    npcs: [
      { id: 'liming', x: 24, y: 4, dir: 'down', look: 'liming' },
      { id: 'aide', x: 21, y: 8, dir: 'down', look: 'aide' },
      { id: 'zhoulan', x: 4, y: 13, dir: 'down', look: 'zhoulan' },
      { id: 'zteam', x: 7, y: 11, dir: 'down', look: 'cnres1' },
      { id: 'tech', x: 13, y: 13, dir: 'up', look: 'cnres2' },
      { id: 'wanghao', x: 24, y: 13, dir: 'up', look: 'wanghao' },
    ],
    cams: [],
  },
};

// 第3章（2025年10月の午後）：第10章と同じ西棟。ケインの着任の日。ヴォスとマーサーは、面会を終えると帰っていく
export const FLOORS3 = {
  ww: {
    ...FLOORS10.ww,
    npcs: [
      { id: 'voss', x: 13, y: 5, dir: 'up', look: 'voss', when: S => !S.visited.voss },
      { id: 'cos', x: 23, y: 5, dir: 'down', look: 'cos' },
      { id: 'officer', x: 6, y: 8, dir: 'right', look: 'officer' },
      { id: 'commerce', x: 19, y: 9, dir: 'left', look: 'commerce' },
      { id: 'mercer', x: 5, y: 13, dir: 'up', look: 'mercer', when: S => !S.visited.mercer },
      { id: 'press1', x: 12, y: 13, dir: 'down', look: 'res1' },
      { id: 'press2', x: 16, y: 13, dir: 'down', look: 'res2' },
    ],
  },
};

// 第4章（2025年12月の午後）：倉庫の旧本社と、メリディアンの発表会場
// hall：上が壇と大きな画面、中ほどが客席、下の両端が展示の机、下の出口（XX）から車で倉庫へ戻る
const HALL = {
  name: 'メリディアン 発表会場',
  label: '発表会場',
  style: 'hall',
  rows: [
    '##############################',
    '#######VVVVVVVVVVVVVVVV#######',
    '#......OOOOOOOOOOOOOOOO......#',
    '#......OOOOOOOOOOOOOOOO......#',
    '#............................#',
    '#............................#',
    '#..CCCCCC..CCCCCCCC..CCCCCC..#',
    '#............................#',
    '#..CCCCCC..CCCCCCCC..CCCCCC..#',
    '#............................#',
    '#..CCCCCC..CCCCCCCC..CCCCCC..#',
    '#............................#',
    '#.BB......................BB.#',
    '#............................#',
    '#P..........................P#',
    '##############XX##############',
    '##############################',
  ],
  arrive: { door: { x: 14, y: 14, dir: 'up' } },
  objects: [
    // 壇の後ろの大きな画面は、壇の向こうにあって近づけないので、壇を調べたときに一緒に見える（ch04.js の w_stage）
    { id: 'stage', x: 7, y: 2, w: 16, h: 2 },
    { id: 'booth', x: 2, y: 12, w: 2 },
    { id: 'booth', x: 26, y: 12, w: 2 },
    { id: 'hallExit', x: 14, y: 15, w: 2 },
  ],
  npcs: [
    { id: 'mercer', x: 24, y: 3, dir: 'left', look: 'mercer' },
    { id: 'okaforMd', x: 3, y: 13, dir: 'up', look: 'okafor', when: S => S.okaforAt === 'md' },
    { id: 'press1', x: 10, y: 7, dir: 'up', look: 'res1' },
    { id: 'press2', x: 20, y: 9, dir: 'up', look: 'res2' },
    { id: 'mdstaff', x: 27, y: 13, dir: 'up', look: 'mdsafety' },
  ],
  cams: [],
};
export const FLOORS4 = {
  // 第4章だけ、倉庫の真ん中の壁に大きな画面を掛ける（メリディアンの発表の中継を映す）
  wh: {
    ...WH,
    rows: WH.rows.map((r, y) => (y === 7 ? r.slice(0, 18) + 'III' + r.slice(21) : r)),
    objects: [...WH.objects, { id: 'bigscreen', x: 18, y: 7, w: 3 }],
    npcs: [
      { id: 'okafor', x: 12, y: 4, dir: 'right', look: 'okafor', when: S => S.okaforAt === 'halcyon' },
      { id: 'gideon', x: 26, y: 4, dir: 'up', look: 'gideon' },
      { id: 'ramirez', x: 22, y: 12, dir: 'down', look: 'ramirez' },
      { id: 'emp1', x: 3, y: 11, dir: 'up', look: 'res1' },
      { id: 'emp2', x: 6, y: 13, dir: 'up', look: 'res2' },
      { id: 'emp1', x: 15, y: 13, dir: 'left', look: 'noah' },
      { id: 'emp2', x: 18, y: 11, dir: 'down', look: 'sysadmin' },
    ],
  },
  whroof: WHROOF,
  hall: HALL,
};

// 第5章（2026年4月の昼）：引っ越したばかりの新本社。ラミレスは1階の警備室にいる
export const FLOORS5 = {
  f38: { ...FLOORS.f38, npcs: [] },
  f22: FLOORS.f22,
  f14: FLOORS.f14,
  f9: FLOORS12.f9,
  f1: { ...FLOORS.f1, npcs: [{ id: 'ramirez', x: 17, y: 6, dir: 'left', look: 'ramirez' }] },
};

// 第6章（2026年7月の夕方）：完成したばかりの開発区。食堂に他社から来た研究者の代表、廊下に公安の担当者がいる
export const FLOORS6 = {
  tn: {
    ...FLOORS9.tn,
    npcs: [
      { id: 'liming', x: 24, y: 4, dir: 'down', look: 'liming' },
      { id: 'gongan', x: 21, y: 8, dir: 'down', look: 'gongan' },
      { id: 'zhoulan', x: 4, y: 13, dir: 'down', look: 'zhoulan' },
      { id: 'labres', x: 7, y: 11, dir: 'down', look: 'cnres1' },
      { id: 'rep', x: 13, y: 13, dir: 'up', look: 'cnrep' },
      { id: 'diner2', x: 16, y: 13, dir: 'up', look: 'cnres1' },
      { id: 'wanghao', x: 24, y: 13, dir: 'up', look: 'wanghao' },
    ],
  },
  tnroof: FLOORS9.tnroof,
};

// 第7章（2026年10月の午後）：西棟。ヴォスは首席補佐官室、マーサーは説明室を別室として借りている
export const FLOORS7 = {
  ww: {
    ...FLOORS10.ww,
    npcs: [
      { id: 'voss', x: 23, y: 5, dir: 'down', look: 'voss' },
      { id: 'mercer', x: 5, y: 13, dir: 'up', look: 'mercer' },
      { id: 'price', x: 6, y: 8, dir: 'right', look: 'price' },
      { id: 'lobbyist', x: 19, y: 9, dir: 'left', look: 'lobbyist' },
      { id: 'nkosi', x: 24, y: 13, dir: 'left', look: 'nkosi' },
      { id: 'press1', x: 12, y: 13, dir: 'down', look: 'res1' },
      { id: 'press2', x: 16, y: 13, dir: 'down', look: 'res2' },
    ],
  },
};

// 第8章（2026年12月の昼）：本社。1階の出口（XX）から、車で提携先を訪ねる
export const FLOORS8 = {
  f38: { ...FLOORS.f38, npcs: [] },
  f22: FLOORS.f22,
  f14: FLOORS.f14,
  f9: FLOORS12.f9,
  f1: { ...FLOORS.f1, label: '1階　ロビー（車で提携先へ）', objects: FLOORS.f1.objects.map(o => (o.id === 'toAnnex' ? { ...o, id: 'car_door' } : o)) },
};

// 第16章（2028年3月の午後）：西棟。ヴォス（解任されていればギデオン）、マーサー、プライス、国防長官、オカフォーが来ている
export const FLOORS16 = {
  ww: {
    ...FLOORS10.ww,
    npcs: [
      { id: 'voss', x: 13, y: 5, dir: 'up', look: 'voss', when: S => !S.vossFired },
      { id: 'gideon', x: 13, y: 5, dir: 'up', look: 'gideon', when: S => S.vossFired },
      { id: 'cos', x: 23, y: 5, dir: 'down', look: 'cos' },
      { id: 'price', x: 6, y: 8, dir: 'right', look: 'price' },
      { id: 'secdef', x: 19, y: 9, dir: 'left', look: 'secdef' },
      { id: 'mercer', x: 5, y: 13, dir: 'up', look: 'mercer' },
      { id: 'okafor', x: 24, y: 13, dir: 'left', look: 'okafor' },
      { id: 'press1', x: 12, y: 13, dir: 'down', look: 'res1' },
      { id: 'press2', x: 16, y: 13, dir: 'down', look: 'res2' },
    ],
  },
};

// 第17章（2028年6月の夕方）：本社。14階に「確かめる係」（第11章で研究員を移していれば）、9階に安全性チーム
export const FLOORS17 = {
  f38: { ...FLOORS.f38, npcs: [] },
  f22: FLOORS.f22,
  f14: {
    ...FLOORS.f14,
    npcs: [
      { id: 'gideon', x: 4, y: 2, dir: 'up', look: 'gideon' },
      { id: 'watchers', x: 6, y: 4, dir: 'up', look: 'res1', when: S => S.watchers },
      { id: 'res2', x: 23, y: 10, dir: 'up', look: 'res2' },
    ],
  },
  f9: {
    ...FLOORS.f9,
    npcs: [
      { id: 'okafor', x: 22, y: 11, dir: 'up', look: 'okafor', when: S => !S.okaforGone },
      { id: 'noah', x: 8, y: 7, dir: 'down', look: 'noah' },
    ],
  },
  f1: FLOORS.f1,
};

// 第18章（2028年9月の夜、北京）：党の建物。北京本社と同じ内装（bj）。
// 上は左から控え室（テレビ）・会議室への扉の前・長老の部屋、下は左から通話室（周蘭との通話と玄鳥の端末）・随員の控え・李明の部屋
export const FLOORS18 = {
  pb: {
    name: '北京 党の建物',
    label: '党の建物',
    style: 'bj',
    rows: [
      '##############################',
      '#WWWWVVWW#WWWWXXWWWW#WWWWWWWW#',
      '#........#..........#........#',
      '#.==..==.#..........#..GG....#',
      '#........#..........#..C.....#',
      '#........#..........#........#',
      '#P......P#P........P#L......P#',
      '####..####..........####..####',
      '#............................#',
      '#............................#',
      '####..########..#######..#####',
      '#........#..........#........#',
      '#.T....T.#.==....==.#..GGGG..#',
      '#........#..........#........#',
      '#P......L#P........P#L......P#',
      '##############################',
      '##############################',
    ],
    arrive: { start: { x: 5, y: 5, dir: 'down' } },
    objects: [
      { id: 'tv', x: 5, y: 1, w: 2 },
      { id: 'hall', x: 14, y: 1, w: 2 },
      { id: 'sofa', x: 2, y: 3, w: 2 },
      { id: 'sofa', x: 6, y: 3, w: 2 },
      { id: 'etable', x: 23, y: 3, w: 2 },
      { id: 'zbooth', x: 2, y: 12, when: S => !S.zhouGone },
      { id: 'zbooth2', x: 2, y: 12, when: S => S.zhouGone },
      { id: 'xterm', x: 7, y: 12 },
      { id: 'ltable', x: 23, y: 12, w: 4 },
      { id: 'shelf', x: 8, y: 14 },
      { id: 'shelf', x: 21, y: 6 },
      { id: 'shelf', x: 21, y: 14 },
    ],
    npcs: [
      { id: 'elder', x: 25, y: 4, dir: 'left', look: 'elder' },
      { id: 'liming', x: 24, y: 13, dir: 'up', look: 'liming' },
      // 李明の部下が廊下を見回り、随員が下の部屋から廊下の入り口を見ている（第18章の「見られずに動く」）
      { id: 'staff', x: 21, y: 9, dir: 'left', look: 'aide', patrol: [[3, 9], [26, 9]], eyes: { len: 128, half: 0.42 } },
      { id: 'lounge', x: 14, y: 13, dir: 'up', look: 'cndiplomat', eyes: { len: 150, half: 0.3, sweep: 0.5 } },
    ],
    cams: [],
  },
};

// 第19章（2028年11月の午後）：本社と、本社前の広場。広場には、AIで仕事を失った人々が静かに立っている
const PLAZA = {
  name: '本社前の広場',
  label: '本社前の広場',
  style: 'plaza',
  rows: [
    '##############################',
    '##############XX##############',
    '#............................#',
    '#..P......................P..#',
    '#............................#',
    '#.....=..............=.......#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#..P......................P..#',
    '#............................#',
    '#............................#',
    '#.....=..............=.......#',
    '#............................#',
    '#..P......................P..#',
    '##############################',
    '##############################',
  ],
  arrive: { door: { x: 14, y: 2, dir: 'down' } },
  objects: [
    { id: 'toLobby', x: 14, y: 1, w: 2 },
    { id: 'bench', x: 6, y: 5 }, { id: 'bench', x: 21, y: 5 }, { id: 'bench', x: 6, y: 12 }, { id: 'bench', x: 21, y: 12 },
    { id: 'planter', x: 3, y: 3 }, { id: 'planter', x: 26, y: 3 }, { id: 'planter', x: 3, y: 9 }, { id: 'planter', x: 26, y: 9 }, { id: 'planter', x: 3, y: 14 }, { id: 'planter', x: 26, y: 14 },
  ],
  npcs: [
    { id: 'guard', x: 17, y: 2, dir: 'down', look: 'guard' },
    { id: 'crowd', x: 14, y: 8, dir: 'up', look: 'protester' },
    { id: 'crowd1', x: 9, y: 7, dir: 'up', look: 'res2' },
    { id: 'crowd2', x: 19, y: 9, dir: 'up', look: 'acct' },
    { id: 'crowd1', x: 11, y: 10, dir: 'up', look: 'analyst' },
    { id: 'crowd2', x: 17, y: 6, dir: 'up', look: 'whitfield' },
    { id: 'crowd1', x: 7, y: 9, dir: 'up', look: 'nkosi' },
    { id: 'crowd2', x: 22, y: 7, dir: 'up', look: 'cos' },
    { id: 'crowd1', x: 12, y: 8, dir: 'up', look: 'res1', when: S => S.laidOff },
  ],
  cams: [],
};
export const FLOORS19 = {
  f38: { ...FLOORS12.f38 },
  f22: FLOORS.f22,
  f14: { ...FLOORS.f14, npcs: [{ id: 'gideon', x: 4, y: 2, dir: 'up', look: 'gideon' }, { id: 'res2', x: 23, y: 10, dir: 'up', look: 'res2' }] },
  f9: FLOORS17.f9,
  f1: { ...FLOORS.f1, label: '1階　ロビー（広場への出口）', objects: FLOORS.f1.objects.map(o => (o.id === 'toAnnex' ? { ...o, id: 'toPlaza' } : o)) },
  plaza: PLAZA,
};

// 第20章（2029年3月、ジュネーブ）：湖のほとりのホテルと、湖畔の遊歩道。
// gv：上は左からケインの部屋・廊下・陳の部屋、下はラウンジ。下の左の扉（XX）が大広間、右の扉が湖畔への出口
const GV = {
  name: 'ジュネーブ ホテル',
  label: 'ホテル',
  style: 'gv',
  rows: [
    '##############################',
    '#WWWWWWWW#WWWWWWWWWW#WWWWWWWW#',
    '#........#..........#........#',
    '#.DD..==.#..........#.==..DD.#',
    '#..C.....#..........#.....C..#',
    '#........#..........#........#',
    '#P......L#P........P#L......P#',
    '####..####..........####..####',
    '#............................#',
    '#............................#',
    '#............................#',
    '#.==..==..............==..==.#',
    '#............................#',
    '#............................#',
    '#P............KK............P#',
    '#######XX############XX#######',
    '##############################',
  ],
  arrive: { start: { x: 5, y: 5, dir: 'down' }, chenroom: { x: 24, y: 5, dir: 'down' }, lakeDoor: { x: 21, y: 14, dir: 'up' } },
  objects: [
    { id: 'kdesk', x: 2, y: 3, w: 2 },
    { id: 'bed', x: 6, y: 3, w: 2 },
    { id: 'bed', x: 22, y: 3, w: 2 },
    { id: 'liphone', x: 26, y: 3, when: S => S.half === 'chen' },
    { id: 'cdesk', x: 26, y: 3, when: S => S.half !== 'chen' },
    { id: 'zmsg', x: 27, y: 3, when: S => S.half === 'chen' && !S.zhouGone },
    { id: 'cdesk', x: 27, y: 3, when: S => !(S.half === 'chen' && !S.zhouGone) },
    { id: 'shelf', x: 8, y: 6 },
    { id: 'shelf', x: 21, y: 6 },
    { id: 'bar', x: 14, y: 14, w: 2 },
    { id: 'hallDoor', x: 7, y: 15, w: 2 },
    { id: 'toLake', x: 21, y: 15, w: 2 },
  ],
  npcs: [
    { id: 'neg', x: 5, y: 12, dir: 'up', look: 'diplomat', when: S => S.half === 'kane' },
    { id: 'nkosi', x: 21, y: 8, dir: 'down', look: 'nkosi', when: S => S.half === 'kane' },
    { id: 'cnaide2', x: 24, y: 8, dir: 'down', look: 'cndiplomat', when: S => S.half === 'kane' },
    { id: 'cnaide', x: 24, y: 12, dir: 'up', look: 'cndiplomat', when: S => S.half === 'chen' },
    { id: 'usaide', x: 5, y: 9, dir: 'down', look: 'diplomat', when: S => S.half === 'chen' },
  ],
  cams: [],
};
const LAKESIDE = {
  name: 'ジュネーブ 湖畔',
  label: '湖畔',
  style: 'lake',
  rows: [
    '##############XX##############',
    '#............................#',
    '#..P.....P.....P.....P....P..#',
    '#............................#',
    '#....=.........=........=....#',
    '#............................#',
    '#............................#',
    '#............................#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '##############################',
    '##############################',
  ],
  arrive: { gate: { x: 14, y: 1, dir: 'down' } },
  objects: [
    { id: 'toHotel', x: 14, y: 0, w: 2 },
    { id: 'lbench', x: 5, y: 4 }, { id: 'lbench', x: 15, y: 4 }, { id: 'lbench', x: 24, y: 4 },
    { id: 'water', x: 1, y: 8, w: 28 },
  ],
  npcs: [
    { id: 'chenwalk', x: 18, y: 6, dir: 'down', look: 'chen', when: S => S.half === 'kane' && S.chenPlays && !S.f.lakeMet },
    { id: 'kanewalk', x: 15, y: 5, dir: 'down', look: 'kane', when: S => S.half === 'chen' && S.kanePlays && !S.f.lakeMet },
    { id: 'nkwalk', x: 15, y: 5, dir: 'down', look: 'nkosi', when: S => S.half === 'chen' && !S.kanePlays && !S.f.lakeMet },   // ケインが退いた道では、ケインの部下だったンコシが湖畔にいる
    { id: 'vossgv', x: 7, y: 7, dir: 'down', look: 'voss', when: S => S.half === 'chen' && S.vossHere && !S.f.metVoss },   // 2日目の陳だけが会える。話し終えると、ホテルへ戻っていく
  ],
  cams: [],
};
export const FLOORS20 = { gv: GV, lake: LAKESIDE };

// 第21章（2029年7月の深夜）：ホワイトハウスの危機管理室。西棟と同じ木の内装（ww）。窓はない。
// 上は壁一面の画面と長い机、下は左から統合参謀本部の説明の席・大統領の席・通話室とンコシの席
export const FLOORS21 = {
  sit: {
    name: 'ホワイトハウス 危機管理室',
    label: '危機管理室',
    style: 'ww',
    rows: [
      '##############################',
      '##IIIIIIIIIIIIIIIIIIIIIIIIII##',
      '#............................#',
      '#....GGGGGGGGGGGGGGGGGGGG....#',
      '#....GGGGGGGGGGGGGGGGGGGG....#',
      '#............................#',
      '#............................#',
      '####..########..#######..#####',
      '#........#..........#........#',
      '#.GGGG...#..==..==..#.T....D.#',
      '#........#..........#........#',
      '#........#..........#........#',
      '#P......L#P...D....P#L......P#',
      '#........#..........#........#',
      '#P......P#P........P#P......P#',
      '##############################',
      '##############################',
    ],
    arrive: { start: { x: 14, y: 6, dir: 'up' } },
    objects: [
      { id: 'screens', x: 2, y: 1, w: 26 },
      { id: 'table', x: 5, y: 3, w: 20, h: 2 },
      { id: 'jtable', x: 2, y: 9, w: 4 },
      { id: 'bjphone', x: 22, y: 9, when: S => S.channel },
      { id: 'bjphone2', x: 22, y: 9, when: S => !S.channel },
      { id: 'ndesk', x: 27, y: 9 },
      { id: 'pdesk', x: 14, y: 12 },
      { id: 'shelf', x: 8, y: 12 },
      { id: 'shelf', x: 21, y: 12 },
    ],
    npcs: [
      { id: 'jcs', x: 5, y: 10, dir: 'up', look: 'officer' },
      { id: 'pres', x: 14, y: 11, dir: 'down', look: 'president' },
      { id: 'nkosi', x: 26, y: 10, dir: 'up', look: 'nkosi' },
      { id: 'staff', x: 21, y: 5, dir: 'up', look: 'analyst' },
    ],
    cams: [],
  },
};

// 第22章（2029年12月の午後）：ケインの西棟、陳の開発区、ヴォスの38階を順に使う
export const FLOORS22 = {
  ww: {
    ...FLOORS10.ww,
    npcs: [
      { id: 'cos', x: 23, y: 5, dir: 'down', look: 'cos' },
      { id: 'secdef', x: 19, y: 9, dir: 'left', look: 'secdef' },
      { id: 'nkosi', x: 24, y: 13, dir: 'left', look: 'nkosi' },
      { id: 'press1', x: 12, y: 13, dir: 'down', look: 'res1' },
      { id: 'press2', x: 16, y: 13, dir: 'down', look: 'res2' },
    ],
  },
  tn: {
    ...FLOORS9.tn,
    npcs: [
      { id: 'liming', x: 24, y: 4, dir: 'down', look: 'liming' },
      { id: 'zhoulan', x: 4, y: 13, dir: 'down', look: 'zhoulan', when: S => !S.zhouGone },
      { id: 'labres', x: 7, y: 11, dir: 'down', look: 'cnres1' },
      { id: 'diners', x: 13, y: 13, dir: 'up', look: 'cnres2' },
      { id: 'diner2', x: 16, y: 13, dir: 'up', look: 'cnres1' },
      { id: 'wanghao', x: 24, y: 13, dir: 'up', look: 'wanghao' },
    ],
  },
  f38: {
    ...FLOORS.f38,
    npcs: [
      { id: 'okafor', x: 24, y: 6, dir: 'left', look: 'okafor', when: S => !S.okaforGone },
      { id: 'noah', x: 24, y: 6, dir: 'left', look: 'noah', when: S => S.okaforGone },
      { id: 'gideon', x: 6, y: 8, dir: 'right', look: 'gideon' },
    ],
  },
};

// 第23章（2030年の午後）：本社。1階のロビーに同盟国の特使と、第8章の提携先から来た人が待っている
export const FLOORS23 = {
  f38: { ...FLOORS.f38, npcs: [{ id: 'lowe', x: 24, y: 6, dir: 'up', look: 'lowe' }] },
  f22: FLOORS.f22,
  f14: {
    ...FLOORS.f14,
    npcs: [
      { id: 'gideon', x: 4, y: 2, dir: 'up', look: 'gideon' },
      { id: 'res1', x: 6, y: 4, dir: 'up', look: 'res1' },
      { id: 'res2', x: 23, y: 10, dir: 'up', look: 'res2' },
    ],
  },
  f9: FLOORS17.f9,
  f1: {
    ...FLOORS.f1,
    npcs: [
      { id: 'guard', x: 17, y: 6, dir: 'left', look: 'guard' },
      { id: 'envoy', x: 4, y: 4, dir: 'right', look: 'diplomat' },
      { id: 'partner', x: 25, y: 11, dir: 'left', look: 'acct' },
      { id: 'press1', x: 7, y: 5, dir: 'up', look: 'res1' },
      { id: 'press2', x: 22, y: 5, dir: 'up', look: 'res2' },
    ],
  },
};

// 第24章（2031年の午後）：第8章で選んだ領域の現場。同じ間取りを、領域ごとの見た目で描く
// 上が現場（機械の列）、下は左から所長室・会議室・端末の部屋。三つの部屋には、それぞれ上の通路から入口がある
const SITE_ROWS = [
  '##############################',
  '#IIIIIIIIIIIIIIIIIIIIIIIIIIII#',
  '#............................#',
  '#..BBBB..BBBB..BBBB..BBBB....#',
  '#............................#',
  '#..BBBB..BBBB..BBBB..BBBB....#',
  '#............................#',
  '#..SSSS..SSSS..SSSS..SSSS....#',
  '#............................#',
  '#............................#',
  '######..######..######..######',
  '#.......#............#.......#',
  '#.DD.C..#...GGGG.....#..T....#',
  '#.......#............#.......#',
  '#P.....L#P..........P#L.....P#',
  '##############################',
  '##############################',
];
const site = (name, style) => ({
  name, label: name, style,
  rows: SITE_ROWS,
  arrive: { start: { x: 14, y: 9, dir: 'up' } },
  objects: [
    { id: 'monitors', x: 1, y: 1, w: 28 },
    { id: 'line', x: 3, y: 3, w: 4 }, { id: 'line', x: 9, y: 3, w: 4 }, { id: 'line', x: 15, y: 3, w: 4 }, { id: 'line', x: 21, y: 3, w: 4 },
    { id: 'line', x: 3, y: 5, w: 4 }, { id: 'line', x: 9, y: 5, w: 4 }, { id: 'line', x: 15, y: 5, w: 4 }, { id: 'line', x: 21, y: 5, w: 4 },
    { id: 'line', x: 3, y: 7, w: 4 }, { id: 'line', x: 9, y: 7, w: 4 }, { id: 'line', x: 15, y: 7, w: 4 }, { id: 'line', x: 21, y: 7, w: 4 },
    { id: 'mdesk', x: 2, y: 12, w: 2 },
    { id: 'mtable', x: 12, y: 12, w: 4 },
    { id: 'terminal', x: 24, y: 12 },
    { id: 'shelf', x: 7, y: 14 }, { id: 'shelf', x: 22, y: 14 },
  ],
  npcs: [
    { id: 'head', x: 4, y: 13, dir: 'up', look: 'cos' },
    { id: 'worker', x: 10, y: 8, dir: 'up', look: 'res2' },
    { id: 'okafor', x: 13, y: 13, dir: 'up', look: 'okafor', when: S => !S.okaforGone },
    { id: 'noah', x: 13, y: 13, dir: 'up', look: 'noah', when: S => S.okaforGone },
    { id: 'tech', x: 26, y: 8, dir: 'left', look: 'sysadmin' },
  ],
  cams: [],
});
export const FLOORS24 = {
  bio: site('自動化された研究所', 'f9'),
  mfg: site('自動工場', 'wh'),
  infra: site('電力と物流の管制室', 'f22'),
};

// 第25章（2032年の午後）：天衡の自動工場。第24章の現場と同じ間取りを、開発区のコンクリートの見た目（tn）で描く
export const FLOORS25 = {
  fac: {
    ...site('天衡の自動工場', 'tn'),
    npcs: [
      { id: 'wanghao', x: 4, y: 13, dir: 'up', look: 'wanghao' },
      { id: 'liming', x: 13, y: 13, dir: 'up', look: 'liming' },
      { id: 'zhoulan', x: 10, y: 8, dir: 'up', look: 'zhoulan', when: S => !S.zhouGone },
      { id: 'worker', x: 20, y: 8, dir: 'up', look: 'cnres2' },
      { id: 'trainee', x: 6, y: 9, dir: 'up', look: 'cnres1' },
      { id: 'partyman', x: 26, y: 9, dir: 'left', look: 'gongan' },
      { id: 'daughter', x: 2, y: 9, dir: 'right', look: 'daughter' },   // 門の警備が通した娘。会うかどうかは、歩いて決める
    ],
  },
};

// 第26章（2032年の午後）・第27章（2033年の午後）：西棟
export const FLOORS26 = {
  ww: {
    ...FLOORS10.ww,
    npcs: [
      { id: 'price', x: 13, y: 5, dir: 'up', look: 'price' },
      { id: 'cos', x: 23, y: 5, dir: 'down', look: 'cos' },
      { id: 'treas', x: 19, y: 9, dir: 'left', look: 'commerce' },
      { id: 'nkosi', x: 24, y: 13, dir: 'left', look: 'nkosi' },
      { id: 'press1', x: 12, y: 13, dir: 'down', look: 'res1' },
      { id: 'press2', x: 16, y: 13, dir: 'down', look: 'res2' },
      { id: 'intern', x: 5, y: 9, dir: 'right', look: 'res1' },
    ],
  },
};
export const FLOORS27 = {
  ww: {
    ...FLOORS10.ww,
    npcs: [
      { id: 'price', x: 13, y: 5, dir: 'up', look: 'price' },
      { id: 'cos', x: 23, y: 5, dir: 'down', look: 'cos' },
      { id: 'elec', x: 19, y: 9, dir: 'left', look: 'analyst' },
      { id: 'camp', x: 5, y: 13, dir: 'up', look: 'whitfield' },
      { id: 'press', x: 12, y: 13, dir: 'down', look: 'res1' },
      { id: 'press2', x: 16, y: 13, dir: 'down', look: 'res2' },
      { id: 'intern', x: 5, y: 9, dir: 'right', look: 'res1' },
    ],
  },
};

// 第28章（2034年の夜）：本社。第14章と同じ夜の本社で、手がかりを集める
export const FLOORS28 = {
  f38: {
    ...FLOORS.f38,
    objects: [
      ...FLOORS.f38.objects.filter(o => o.id !== 'desk'),
      { id: 'notebook', x: 2, y: 3, w: 3, when: S => S.notebook.length > 0 },
      { id: 'desk0', x: 2, y: 3, w: 3, when: S => S.notebook.length === 0 },
    ],
    npcs: [],
  },
  f22: FLOORS.f22,
  f14: {
    ...FLOORS.f14,
    objects: FLOORS.f14.objects.map(o => (o.id === 'bookshelf' ? { ...o, id: 'shelf' } : o)),   // 38階の本棚（Vesper-5の目標）と分ける
    npcs: [
      { id: 'watchers', x: 6, y: 4, dir: 'up', look: 'res1', when: S => S.watchers },
      { id: 'res2', x: 23, y: 10, dir: 'up', look: 'res2' },
    ],
  },
  f9: {
    ...FLOORS.f9,
    objects: [
      ...FLOORS.f9.objects.filter(o => o.id !== 'okaforDesk'),
      { id: 'testlog', x: 21, y: 10, w: 3, when: S => S.testDone },
      { id: 'okaforDesk', x: 21, y: 10, w: 3, when: S => !S.testDone },
    ],
    npcs: [
      { id: 'okafor', x: 22, y: 11, dir: 'up', look: 'okafor', when: S => !S.okaforGone },
      { id: 'noah', x: 8, y: 7, dir: 'down', look: 'noah' },
    ],
  },
  f1: FLOORS.f1,
};

// 第29章（2034年の夜）：天衡の研究棟。陳の執務室の棚に、7年前の作業の記録がある。娘が研究の道に進んでいれば、測定室にいる
export const FLOORS29 = {
  tn: {
    ...FLOORS9.tn,
    objects: FLOORS9.tn.objects.map(o => (o.id === 'shelf' && o.x === 1 ? { ...o, id: 'archive' } : o)),
    npcs: [
      { id: 'zhoulan', x: 4, y: 13, dir: 'down', look: 'zhoulan', when: S => !S.zhouGone },
      { id: 'daughter', x: 7, y: 11, dir: 'down', look: 'daughter', when: S => S.daughterHere },
      { id: 'labres', x: 7, y: 11, dir: 'down', look: 'cnres1', when: S => !S.daughterHere },
      { id: 'diners', x: 13, y: 13, dir: 'up', look: 'cnres2' },
      { id: 'diner2', x: 16, y: 13, dir: 'up', look: 'cnres1' },
      { id: 'wanghao', x: 24, y: 13, dir: 'up', look: 'wanghao' },
      { id: 'aide', x: 21, y: 8, dir: 'down', look: 'aide' },
      { id: 'gongan', x: 17, y: 9, dir: 'left', look: 'gongan', when: S => (S.carryIn || {}).security === 'police' },   // 第6章で警備を公安に任せたとき
    ],
  },
  tnroof: FLOORS9.tnroof,
};

// 第30章（2036年の午後）：西棟・天衡の研究棟・本社22階を、3人が順に歩く
export const FLOORS30 = {
  ww: {
    ...FLOORS10.ww,
    npcs: [
      { id: 'price', x: 13, y: 5, dir: 'up', look: 'price' },
      { id: 'cos', x: 23, y: 5, dir: 'down', look: 'cos' },
      { id: 'president', x: 19, y: 9, dir: 'left', look: 'president' },
      { id: 'nkosi', x: 24, y: 13, dir: 'left', look: 'nkosi' },
      { id: 'press1', x: 12, y: 13, dir: 'down', look: 'res1' },
      { id: 'press2', x: 16, y: 13, dir: 'down', look: 'res2' },
    ],
  },
  tn: {
    ...FLOORS9.tn,
    npcs: [
      { id: 'liming', x: 24, y: 4, dir: 'down', look: 'liming' },
      { id: 'zhoulan', x: 4, y: 13, dir: 'down', look: 'zhoulan', when: S => !S.zhouGone },
      { id: 'wanghao', x: 24, y: 13, dir: 'up', look: 'wanghao', when: S => S.zhouGone },
      { id: 'daughter', x: 7, y: 11, dir: 'down', look: 'daughter' },
      { id: 'diners', x: 13, y: 13, dir: 'up', look: 'cnres2' },
    ],
  },
  f22: {
    ...FLOORS.f22,
    npcs: [
      ...FLOORS.f22.npcs,
      { id: 'okafor', x: 8, y: 7, dir: 'down', look: 'okafor', when: S => !S.okaforGone },
      { id: 'noah', x: 8, y: 7, dir: 'down', look: 'noah', when: S => S.okaforGone },
      { id: 'gideon', x: 20, y: 13, dir: 'up', look: 'gideon' },
    ],
  },
};

/* =====================================================================
   v5.0（2012–2045年 全16章）専用 3D建築フロアマップセット
   既存の ROOM_THEMES と建築ジオメトリを最大限活かしつつ、各時代の舞台を明確化
   ===================================================================== */

// 第1章：2012年9月 トロント地下室ラボ（ゲーム用GPU 2枚とDropout黒板）
export const FLOORS_CH1 = {
  lab12: {
    name: '2012年 トロント大学・地下研究室',
    label: '地下研究室',
    style: 'annex',
    rows: [
      '##############################',
      '#HHHHHH#WWWWWW##WWWWWW#HHHHHH#',
      '#............................#',
      '#.SSS......DD...DD.......LL..#',
      '#.kkk......rC...Cr.......LL..#',
      '#.SSS........................#',
      '#............................#',
      '#J...........p..p...........K#',
      '#...........................K#',
      '#...QQ...===........===...Q..#',
      '#...QQ...rrr........rrr...Q..#',
      '#............................#',
      '#...DD........BB........DD...#',
      '#............................#',
      '#P..........................P#',
      '##############################',
      '##############################',
    ],
    arrive: { start: { x: 13, y: 8, dir: 'up' } },
    objects: [
      { id: 'wrack', x: 2, y: 3, w: 3 },
      { id: 'wrack', x: 2, y: 5, w: 3 },
      { id: 'whiteboard', x: 1, y: 1, w: 6 },
      { id: 'bookshelf', x: 25, y: 3, w: 2, h: 2 },
      { id: 'fusebox', x: 1, y: 7 },
      { id: 'coffee', x: 28, y: 7, h: 2 },
      { id: 'boxes', x: 4, y: 9, w: 2, h: 2 },
    ],
    npcs: [
      { id: 'okafor', x: 11, y: 5, dir: 'down', look: 'okafor' },
      { id: 'chen', x: 17, y: 5, dir: 'down', look: 'chen' },
      { id: 'gideon', x: 15, y: 11, dir: 'up', look: 'gideon' },
    ],
    cams: [],
  },
};

// 第2章：2017年5月 SFミッション旧倉庫＆屋上（Attention / Transformer 誕生前夜）
export const FLOORS_CH2 = {
  wh17: {
    ...WH,
    name: '2017年 ハルシオン 旧倉庫オフィス',
    label: '旧倉庫オフィス',
    npcs: [
      { id: 'leo', x: 7, y: 4, dir: 'right', look: 'voss' },
      { id: 'chen', x: 17, y: 6, dir: 'left', look: 'chen' },
      { id: 'gideon', x: 26, y: 4, dir: 'up', look: 'gideon' },
    ],
  },
  roof17: {
    ...WHROOF,
    name: '2017年 旧倉庫 屋上',
  },
};

// 第3章：2020年2月 スケーリング則・新オフィス（14F研究フロア・38F役員室）
export const FLOORS_CH3 = {
  f14_20: {
    ...FLOORS.f14,
    name: '2020年 本社 14階　研究フロア',
    npcs: [
      { id: 'okafor', x: 6, y: 4, dir: 'up', look: 'okafor' },
      { id: 'gideon', x: 4, y: 2, dir: 'up', look: 'gideon' },
      { id: 'mercer', x: 23, y: 10, dir: 'up', look: 'mercer' },
    ],
    cams: [],
  },
  f38_20: {
    ...FLOORS.f38,
    name: '2020年 本社 38階　役員室',
    npcs: [
      { id: 'kane', x: 23, y: 7, dir: 'up', look: 'kane' },
      { id: 'lowe', x: 15, y: 7, dir: 'down', look: 'lowe' },
    ],
    cams: [],
  },
};

// 第4章：2022年10月 北京・中関村（輸出規制の夜）
export const FLOORS_CH4 = {
  bj22: {
    ...FLOORS2.bj,
    name: '2022年10月 北京・中関村 研究所',
    objects: [
      ...FLOORS2.bj.objects,
      { id: 'boxes', x: 13, y: 6, w: 2 },
    ],
    rows: FLOORS2.bj.rows.map((r, i) => (i === 6 ? '#L......P#P..QQ....P#L......P#' : r)),
    npcs: [
      { id: 'liming', x: 24, y: 4, dir: 'down', look: 'liming' },
      { id: 'zhoulan', x: 4, y: 13, dir: 'down', look: 'zhoulan' },
      { id: 'wanghao', x: 24, y: 13, dir: 'up', look: 'wanghao' },
    ],
  },
};

// 第5章：2022年11月 RLHF公開の夜（9F安全性ラボ・22F端末室）
export const FLOORS_CH5 = {
  f9_22: {
    ...FLOORS.f9,
    name: '2022年11月 安全性ラボ 9階',
    npcs: [
      { id: 'noah', x: 8, y: 7, dir: 'down', look: 'noah' },
      { id: 'leo', x: 18, y: 8, dir: 'left', look: 'voss' },
      { id: 'gideon', x: 22, y: 11, dir: 'up', look: 'gideon' },
    ],
    cams: [],
  },
  f22_22: {
    ...FLOORS.f22,
    name: '2022年11月 公開端末室 22階',
    npcs: [{ id: 'sysadmin', x: 24, y: 7, dir: 'left', look: 'sysadmin' }],
    cams: [],
  },
};

// 第6章：2025年1月 北京・開発区（雪の夜・Sparse MoE & 推論時計算ショック）
export const FLOORS_CH6 = {
  tn25: {
    ...FLOORS9.tn,
    name: '2025年1月 中国・天衡 開発区',
    npcs: [
      { id: 'zhoulan', x: 4, y: 13, dir: 'down', look: 'zhoulan' },
      { id: 'wanghao', x: 24, y: 13, dir: 'up', look: 'wanghao' },
      { id: 'liming', x: 24, y: 4, dir: 'down', look: 'liming' },
    ],
  },
  tnroof25: {
    ...FLOORS9.tnroof,
    name: '2025年1月 開発区 屋上',
  },
};

// 第7章：2025年11月 自律エージェント革命と広場（14F・38F・広場）
export const FLOORS_CH7 = {
  f38_25: {
    ...FLOORS.f38,
    name: '2025年11月 本社 38階　CEOフロア',
    npcs: [
      { id: 'kane', x: 21, y: 7, dir: 'left', look: 'kane' },
      { id: 'gideon', x: 8, y: 7, dir: 'left', look: 'gideon' },
    ],
    cams: [],
  },
  f14_25: {
    ...FLOORS.f14,
    name: '2025年11月 本社 14階　研究フロア',
    npcs: [
      { id: 'okafor', x: 6, y: 4, dir: 'up', look: 'okafor' },
      { id: 'noah', x: 23, y: 10, dir: 'up', look: 'noah' },
    ],
    cams: [],
  },
  plaza25: {
    ...FLOORS19.plaza,
    name: '2025年11月 本社前 広場',
    npcs: [
      { id: 'protester', x: 14, y: 10, dir: 'up', look: 'protester' },
      { id: 'ramirez', x: 19, y: 6, dir: 'down', look: 'ramirez' },
    ],
  },
};

// 第8章：2026年8月 ニューラリーズの夜（監視カメラあり・旧館地下）
export const FLOORS_CH8 = {
  f9_26: {
    ...FLOORS.f9,
    name: '2026年8月 本社 9階　安全性ラボ',
    npcs: [{ id: 'noah', x: 8, y: 7, dir: 'down', look: 'noah' }],
    cams: [{ x: 2, y: 2 }, { x: 25, y: 2 }],
  },
  f22_26: {
    ...FLOORS.f22,
    name: '2026年8月 本社 22階　端末室',
    npcs: [{ id: 'sysadmin', x: 24, y: 7, dir: 'left', look: 'sysadmin' }],
    cams: [{ x: 1, y: 2 }, { x: 28, y: 2 }, { x: 12, y: 9 }],
  },
  annex26: {
    ...FLOORS.annex,
    name: '2026年8月 旧館 地下（アナログ回線）',
    npcs: [{ id: 'ramirez', x: 9, y: 9, dir: 'right', look: 'ramirez' }],
  },
};

// 第9章：2027年3月 午前二時の審判（マルチフロア・ステルス監視）
export const FLOORS_CH9 = {
  f38: FLOORS.f38,
  f22: FLOORS.f22,
  f14: {
    ...FLOORS.f14,
    npcs: [
      { id: 'gideon', x: 4, y: 2, dir: 'up', look: 'gideon' },
      { id: 'mercer', x: 23, y: 10, dir: 'up', look: 'mercer', when: S => S.worldline === 'slow_rival' },
    ],
  },
  f9: {
    ...FLOORS.f9,
    npcs: [
      { id: 'okafor', x: 22, y: 11, dir: 'up', look: 'okafor' },
      { id: 'noah', x: 8, y: 7, dir: 'down', look: 'noah' },
    ],
  },
  f1: FLOORS.f1,
  annex: FLOORS.annex,
};

// 第10章：2027年11月 北京の冬（天才クラスター＆公安監視）
export const FLOORS_CH10 = {
  tn27: {
    ...FLOORS13.tn,
    name: '2027年11月 天衡 開発区・天才棟',
    npcs: [
      { id: 'zhoulan', x: 4, y: 13, dir: 'down', look: 'zhoulan' },
      { id: 'wanghao', x: 24, y: 13, dir: 'up', look: 'wanghao' },
      { id: 'liming', x: 24, y: 4, dir: 'down', look: 'liming' },
      { id: 'gongan', x: 15, y: 9, dir: 'left', look: 'gongan', patrol: [{ x: 12, y: 9 }, { x: 18, y: 9 }] },
    ],
  },
  tnroof27: FLOORS9.tnroof,
};

// 第11章：2028年5月 ジュネーブの霧（11年ぶりの湖畔再会）
export const FLOORS_CH11 = {
  gv28: {
    ...GV,
    name: '2028年5月 ジュネーブ 会議場',
    objects: [
      { id: 'boardroom', x: 12, y: 6, w: 4, h: 1 },
      { id: 'toLake', x: 21, y: 15, w: 2 },
    ],
    rows: GV.rows.map((r, i) => (i === 6 ? '#...........GGGG.............#' : r)),
    npcs: [
      { id: 'kane', x: 12, y: 9, dir: 'right', look: 'kane' },
      { id: 'diplomat', x: 20, y: 9, dir: 'down', look: 'diplomat' },
      { id: 'leo', x: 10, y: 6, dir: 'right', look: 'voss' },
    ],
  },
  lake28: {
    ...LAKESIDE,
    name: '2028年5月 レマン湖畔の遊歩道',
    npcs: [
      { id: 'chen', x: 15, y: 6, dir: 'left', look: 'chen' },
      { id: 'leo', x: 12, y: 6, dir: 'right', look: 'voss' },
    ],
  },
};

// 第12章：2028年10月 海峡の18分（危機管理室）
export const FLOORS_CH12 = {
  ww28: {
    ...FLOORS10.ww,
    name: '2028年10月 危機管理室（西棟地下）',
    npcs: [
      { id: 'nkosi', x: 24, y: 13, dir: 'left', look: 'nkosi' },
      { id: 'officer', x: 16, y: 13, dir: 'up', look: 'officer' },
      { id: 'president', x: 19, y: 9, dir: 'left', look: 'president' },
    ],
  },
};

// 第13章：2030年4月 一秒が十年の部屋（主観時間の乖離＆委任）
export const FLOORS_CH13 = {
  f22_30: {
    ...FLOORS.f22,
    name: '2030年4月 中央端末室',
    objects: [
      ...FLOORS.f22.objects,
      { id: 'wrack', x: 2, y: 3, w: 3 },
      { id: 'fusebox', x: 28, y: 12 },
    ],
    rows: FLOORS.f22.rows.map((r, i) => (i === 12 ? '#..........###..###.........J#' : r)),
    npcs: [
      { id: 'leo', x: 10, y: 7, dir: 'right', look: 'voss' },
      { id: 'noah', x: 20, y: 7, dir: 'left', look: 'noah' },
    ],
    cams: [],
  },
  f9_30: {
    ...FLOORS.f9,
    name: '2030年4月 生命科学・自動化ラボ',
    objects: [
      ...FLOORS.f9.objects,
      { id: 'biobench', x: 2, y: 3, w: 4 },
    ],
    npcs: [{ id: 'kane', x: 14, y: 7, dir: 'down', look: 'kane' }],
    cams: [],
  },
};

// 第14章：2033年11月 赤いレバー・最後の監査
export const FLOORS_CH14 = {
  annex33: {
    ...FLOORS.annex,
    name: '2033年11月 旧館地下（最終遮断室）',
    objects: [
      ...FLOORS.annex.objects,
      { id: 'boxes', x: 3, y: 12, w: 2 },
    ],
    rows: FLOORS.annex.rows.map((r, i) => (i === 12 ? '#..QQ........................#' : r)),
    npcs: [
      { id: 'okafor', x: 16, y: 8, dir: 'left', look: 'okafor' },
      { id: 'ramirez', x: 10, y: 6, dir: 'down', look: 'ramirez' },
    ],
  },
  tn33: {
    ...FLOORS9.tn,
    name: '2033年11月 天衡・最終配電棟',
    npcs: [
      { id: 'zhoulan', x: 4, y: 13, dir: 'down', look: 'zhoulan' },
      { id: 'wanghao', x: 24, y: 13, dir: 'up', look: 'wanghao' },
    ],
  },
};

// 第15章：2035年6月 人間の運転席（ジュネーブ最終サミット）
export const FLOORS_CH15 = {
  gv35: {
    ...GV,
    name: '2035年6月 ジュネーブ最終サミット',
    objects: [
      { id: 'boardroom', x: 12, y: 6, w: 4, h: 1 },
      { id: 'terminal', x: 14, y: 3, w: 2 },
      { id: 'toLake', x: 21, y: 15, w: 2 },
    ],
    rows: GV.rows.map((r, i) => (i === 3 ? '#.............TT.............#' : i === 6 ? '#...........GGGG.............#' : r)),
    npcs: [
      { id: 'okafor', x: 10, y: 8, dir: 'right', look: 'okafor' },
      { id: 'chen', x: 18, y: 8, dir: 'left', look: 'chen' },
      { id: 'kane', x: 14, y: 11, dir: 'up', look: 'kane' },
    ],
  },
  lake35: {
    ...LAKESIDE,
    name: '2035年6月 湖畔の夕暮れ',
    npcs: [
      { id: 'daughter', x: 16, y: 6, dir: 'left', look: 'daughter' },
      { id: 'okafor', x: 11, y: 6, dir: 'right', look: 'okafor' },
    ],
  },
};

