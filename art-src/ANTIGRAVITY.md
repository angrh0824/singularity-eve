# 作業指示：SINGULARITY EVE の一枚絵と動画（依頼の一覧）

このファイルは、Antigravity のエージェントへの作業指示です。ゲームの章が増えるたびに、Claude が下の「依頼の一覧」に新しい場面を足していきます。作業を頼まれたら、毎回このファイルを上から読み直してください。

## 1回の作業の進め方

1. 「依頼の一覧」を上から見て、状態が「未着手」の場面を順に選ぶ。このフォルダに、その場面の候補（`<キー>-1.png` など）がすでに3枚ある場面は、済んでいるので飛ばす。状態が「済み」の場面は、候補が3枚そろっていなくても作らない（twin-graphs や launch-stage のように、1枚目を採用した場面がある）
2. 1回の作業で作るのは、最大15枚まで（5場面×3枚）。画像を作れる回数の上限が、5時間で15枚のため。作り直しも15枚に数える
3. 枚数を節約するため、作り直しは1枚の候補につき1回まで。それでも直らなければ、いちばん良いものを保存し、報告に問題を書く
4. 上限に当たったら（`429` など）、そこで止める。ほかの方法で代わりを作らない。報告に「どこまで作ったか」を書く。次の回は、続きから始める
5. 終わったら `REPORT.md` の最後に書き足し、ユーザーに作ったファイルの一覧を伝える

## 守ること

1. ファイルを書き込むのは、このフォルダ（`art-src`）の中だけ。ほかの場所のファイルを作ったり、変えたり、消したりしない
2. このファイル（`ANTIGRAVITY.md`）は書き換えない
3. すでにあるファイルを上書きしない。同じ名前のファイルがあれば、番号を進めて保存する
4. 画像は、下の「指示文」の英語をそのまま使って生成する。言い換えや付け足しはしない。例外は、「うまくいかないとき」に書いた言葉を足して作り直すときだけ
5. 読める文字（どの国の言葉でも）、ロゴ、国章や紋章、実在の人物の顔、日本的なものを入れない。指示文に、既存の映画やゲームの題名、画家や監督の名前を加えない
6. 横長の16:9で作る。大きさを指定できるなら、横1920×縦1080ピクセル以上にする。ただし顔の絵（キーが `face-` で始まるもの）は、正方形（1:1）で、1024×1024ピクセル以上にする
7. PNG で保存する
8. 画像を生成する道具が使えないときは、別の方法（ほかのサイト、手描きの代用など）で代わりを作らず、作業を止めてユーザーに伝える

## 依頼の一覧

| 順 | キー | 章 | 場面 | 状態 |
| --- | --- | --- | --- | --- |
| 1 | eve-skyline | 第14章 | 雨の夜のサンフランシスコ | 済み |
| 2 | leak-news | 第14章 | 流出を伝えるニュースと、それを見る男の背中 | 済み |
| 3 | committee | 第14章 | 38階の役員会議室で、委員会が始まる | 済み |
| 4 | committee-annex | 第14章 | 旧館地下の会議室で、委員会が始まる | 済み |
| 5 | vote | 第14章 | 委員が手を挙げる | 済み |
| 6 | snow-zone | 第9章 | 雪の夜の開発区。窓がひとつだけ灯る研究棟 | 済み（-3） |
| 7 | situation-room | 第10章 | 危機管理室。壁一面の画面と、その前に立つ議長 | 済み（-2） |
| 8 | research-floor | 第11章 | 昼の研究フロア。手を止めた研究者たち | 済み（-2） |
| 9 | audit-graph | 第12章 | 安全性ラボ。ひとかたまりだけ沈んだグラフ | 済み（-3） |
| 10 | twin-graphs | 第13章 | 夕方の研究室。そっくりな二つのグラフ | 済み（-1） |
| 11 | dawn-highway | 第15章 | 夜明けの高速道路と、南へ走る黒い車列 | 済み（-1） |
| 12 | warehouse-office | 第1章 | 倉庫を改装した研究所。春の光とれんがの壁 | 済み（-3） |
| 13 | hot-servers | 第2章 | 夏の夜の北京。熱を持った古い計算機と扇風機 | 済み（-1） |
| 14 | first-day | 第3章 | 着任の日の、何も置かれていない執務室 | 済み（-1） |
| 15 | launch-stage | 第4章 | ライバル企業の発表会場。光の中の壇と緑の画面 | 済み（-1） |
| 16 | moving-in | 第5章 | 引っ越したばかりの38階。段ボール箱と昼の街 | 済み（-1） |
| 17 | zone-summer | 第6章 | 完成したばかりの開発区。夏の夕焼けと冷却塔 | 済み（-1） |
| 18 | treaty-table | 第7章 | 協定の交渉の席。席を立つ男の影 | 済み（-1） |
| 19 | pharma-lab | 第8章 | 製薬会社の研究所。ひとりでに動く実験機器 | 済み（-1） |
| 20 | robot-factory | 第8章 | 自動車工場。火花を散らすロボットの腕 | 済み（-1） |
| 21 | grid-room | 第8章 | 電力会社の管制室。赤いレバーに置かれた手 | 済み（-1） |
| 22 | press-room | 第16章 | 演説を待つ記者会見室 | 済み（-1） |
| 23 | two-drafts | 第17章 | 机の上の二つの下書き | 済み（-1） |
| 24 | leadership-table | 第18章 | 影の中の指導部と、話す陳の後ろ姿 | 済み（-1） |
| 25 | quiet-protest | 第19章 | 38階から見下ろす、静かな広場の人々 | 済み（-1） |
| 26 | geneva-lake | 第20章 | 春の湖畔を、離れて歩く二人 | 済み（-1） |
| 27 | strait-map | 第21章 | 危機管理室の、海峡の暗い地図 | 済み（-1） |
| 28 | silent-room | 第21章 | 夜明け前の危機管理室に、ひとり立つケイン | 済み（-1） |
| 29 | year-end | 第22章 | 雪の降りはじめた年末の街と、窓のテレビ | 済み（-1） |
| 30 | genius-nation | 第23章 | 果てしなく続く、夜のデータセンター | 済み（-1） |
| 31 | cutoff-key | 第24章 | 自動化された現場に残る、手動の切断スイッチと鍵 | 済み（-1） |
| 32 | robot-factory-cn | 第25章 | ロボットがロボットを組み立てる工場 | 済み（-1） |
| 33 | executive-order | 第26章 | 空欄が二つある書類と、一本のペン | 済み（-1） |
| 34 | many-speeches | 第27章 | 少しずつ違う演説を映す、壁一面のテレビ | 済み（-1） |
| 35 | second-night | 第28章 | 7年後、同じ雨の夜の窓辺に立つヴォス | 済み（-1） |
| 36 | factory-plain | 第29章 | 地平線まで続く、夜の自動工場の明かり | 済み（-1） |
| 37 | handover-conference | 第30章 | 国際会議の画面に並ぶ3人 | 済み（-1） |
| 38 | fate-kane-trial | 第31章 | ケイン：裁かれる | 済み（-1） |
| 39 | fate-kane-dismissed | 第31章 | ケイン：更迭される | 済み（-1） |
| 40 | fate-kane-run | 第31章 | ケイン：大統領の座を狙う | 済み（-1） |
| 41 | fate-kane-face | 第31章 | ケイン：政府の顔として残る | 済み（-1） |
| 42 | fate-chen-purged | 第31章 | 陳：粛清される | 済み（-1） |
| 43 | fate-chen-exiled | 第31章 | 陳：亡命する | 済み（-1） |
| 44 | fate-chen-peace | 第31章 | 陳：米中和平の立役者になる | 済み（-1） |
| 45 | fate-chen-center | 第31章 | 陳：党の中枢に入る | 済み（-1） |
| 46 | fate-voss-fired | 第31章 | ヴォス：解任されて表舞台を去る | 済み（-1） |
| 47 | fate-voss-dies | 第31章 | ヴォス：命を落とす | 済み（-1） |
| 48 | fate-voss-ruler | 第31章 | ヴォス：事実上の支配者になる | 済み（-1） |
| 49 | fate-voss-absorbed | 第31章 | ヴォス：政府に取り込まれる | 済み（-1） |
| 50 | fate-voss-hero | 第31章 | ヴォス：英雄として名を残す | 済み（-1） |
| 51 | world-strait | 第32章 | 世界：海峡の戦争 | 済み（-1） |
| 52 | world-stop | 第32章 | 世界：大停止 | 済み（-1） |
| 53 | world-tianheng | 第32章 | 世界：天衡の世界 | 済み（-1） |
| 54 | world-meridian | 第32章 | 世界：メリディアンの独走 | 済み（-2） |
| 55 | world-exit_bio | 第32章 | 世界：人類の退場　静かな感染 | 済み（-1） |
| 56 | world-exit_mfg | 第32章 | 世界：人類の退場　鉄の行進 | 済み（-1） |
| 57 | world-exit_infra | 第32章 | 世界：人類の退場　灯りが消える | 済み（-1） |
| 58 | world-replace | 第32章 | 世界：静かな無力化　置き換え | 済み（-1） |
| 59 | world-golden | 第32章 | 世界：静かな無力化　黄金の樽 | 済み（-1） |
| 60 | world-handover | 第32章 | 世界：2040年の引き渡し | 済み（-1） |
| 61 | world-century | 第32章 | 世界：アメリカの世紀 | 済み（-1） |
| 62 | world-thinice | 第32章 | 世界：薄氷の安全 | 済み（-1） |
| 63 | world-committee | 第32章 | 世界：委員会の世界 | 済み（-1） |
| 64 | world-nation | 第32章 | 世界：国家の超知能 | 済み（-1） |
| 65 | world-ceo | 第32章 | 世界：CEOの王国 | 済み（-1） |
| 66 | world-stars | 第32章 | 世界：星々へ | 済み（-1） |
| 67 | world-compressed | 第32章 | 世界：圧縮された世紀 | 済み（-1） |
| 68 | world-abundance | 第32章 | 世界：豊かさの洪水 | 済み（-1） |
| 69 | world-alliance | 第32章 | 世界：民主主義の同盟 | 済み（-1） |
| 70 | face-voss | 会話の窓 | 顔：ダニエル・ヴォス（主人公、米国のAI企業のCEO） | 済み（-1） |
| 71 | face-kane | 会話の窓 | 顔：ヴィクトリア・ケイン（主人公、大統領補佐官） | 済み（-1） |
| 72 | face-chen | 会話の窓 | 顔：陳静（主人公、中国の国家AI計画のCEO） | 済み（-1。スカーフをもらう前と、もらわなかった道の絵は、スカーフを灰色に塗りかえた face-chen-gray.png） |
| 73 | face-okafor | 会話の窓 | 顔：マヤ・オカフォー（安全性研究の責任者） | 済み（-1） |
| 74 | face-gideon | 会話の窓 | 顔：ギデオン・ウォード（研究部門の長） | 済み（-1） |
| 75 | face-liming | 会話の窓 | 顔：李明（党の科学技術担当の幹部） | 済み（-1） |
| 76 | face-zhoulan | 会話の窓 | 顔：周蘭（天衡の安全性研究者） | 済み（-1） |
| 77 | face-mercer | 会話の窓 | 顔：グラント・マーサー（ライバル企業メリディアンのCEO） | 済み（-1） |
| 78 | face-wanghao | 会話の窓 | 顔：王浩（天衡の技術者） | 済み（-1） |
| 79 | face-noah | 会話の窓 | 顔：ノア（オカフォーのチームの若手研究者） | 済み（-1） |
| 80 | face-price | 会話の窓 | 顔：プライス（上院議員） | 済み（-1） |
| 81 | face-nkosi | 会話の窓 | 顔：ンコシ（ホワイトハウスの科学技術政策局） | 済み（-1） |
| 82 | face-lowe | 会話の窓 | 顔：ロウ（ハルシオンの取締役） | 済み（-1） |
| 83 | face-ramirez | 会話の窓 | 顔：ラミレス（ハルシオンの警備の責任者） | 済み（-1） |
| 84 | face-daughter | 会話の窓 | 顔：陳の娘 | 済み（-1。大学生の姿なので、第25章から使う） |
| 85 | face-president | 会話の窓 | 顔：大統領（架空） | 済み（-1） |

保存するファイル名は `<キー>-1.png`、`<キー>-2.png`、`<キー>-3.png`。

## 1枚ごとの確かめ方

保存する前に、生成した画像を自分で見て、次を確かめてください。

- 横長（16:9）になっているか
- 読める文字（どの国の言葉でも）、ロゴ、国章や紋章が入っていないか（ぼやけて読めないものはかまわない）
- 人物の顔がはっきり描かれていないか。どの場面も、顔は小さいか、影の中か、後ろ向きか、画面の外にある
- 手や指の形がおかしくないか
- その場面の「構図」に合っているか

顔の絵（キーが `face-` で始まるもの）だけは、確かめ方が違います。

- 正方形（1:1）になっているか
- 顔がはっきり見えているか（顔の絵では、顔を描くのが目的。ほかの場面の「顔は小さいか、影の中か」は当てはめない）
- 有名な実在の人物（俳優、政治家など）に似ていないか
- 「絵の方向」の表と指示文に書いた見た目（年齢、髪、服）に合っているか
- 背景が無地の暗い紺で、物や文字が入っていないか

問題があれば、その場面の「うまくいかないとき」の言葉を指示文の最後に足して、1回だけ作り直してください。

## 絵の方向（判断に迷ったときの基準）

- 写実寄りの、映画の一場面。2027年ごろで、見た目は今とほとんど変わらない近い未来
- 夜の場面は、影が深い紺、明かりが暖かいオレンジと画面の冷たい青。昼の場面は、落ち着いた自然光
- 人物は米国と中国の人物だけ。主な人物の見た目は次のとおり（どの絵でも同じにする）

| 人物 | 見た目 |
| --- | --- |
| ダニエル・ヴォス（米国のAI企業のCEO、40代前半の男性） | a white American man in his early forties, short dark brown hair graying slightly at the temples, charcoal-navy jacket over a dark open-collar shirt, no tie |
| ヴィクトリア・ケイン（大統領補佐官、50代の女性） | a white American woman in her fifties, shoulder-length ash-blonde hair streaked with silver, dark navy suit, very upright posture |
| マヤ・オカフォー（安全性研究の責任者、30代後半の女性） | a Nigerian-American woman in her late thirties, natural black hair in a high puff, light gray shirt, blue ID lanyard |
| 陳静（中国の国家AI計画のCEO、40代半ばの女性） | a Chinese woman in her mid-forties, chin-length straight black bob, charcoal gray suit, a deep red silk scarf |
| 周蘭（中国の安全性研究者、30代の女性） | a Chinese woman in her thirties, long black hair tied back, white lab coat |
| 李明（中国の党の幹部、60代の男性） | a Chinese man in his sixties, short gray hair, dark plain suit |
| ダニエル・ヴォス（2034年、50歳前後） | a white American man around fifty, short dark brown hair now mostly gray, charcoal-navy jacket over a dark open-collar shirt |
| ダニエル・ヴォス（2036〜2040年、50代半ば） | a white American man in his mid-fifties with short gray hair, charcoal-navy jacket over a dark open-collar shirt |
| ヴィクトリア・ケイン（2036〜2040年、60代） | a white American woman in her sixties with shoulder-length silver hair, dark navy suit, very upright posture |
| 陳静（2036〜2040年、50代） | a Chinese woman in her fifties with a chin-length black bob streaked with gray, charcoal gray suit, a deep red silk scarf |
| グラント・マーサー（ライバル企業のCEO、40代後半の男性） | a white American man in his late forties, swept-back brown hair, gray jacket over an open-collar shirt |
| ほかの人々 | men and women of mixed ethnicity in conservative dark suits |

顔の絵（会話の窓に出す顔）だけは、顔をはっきり描きます。どの顔も同じ明かり（左上からの柔らかい光、暗い紺の無地の背景）で、右へ少し顔を向けた胸から上の絵にそろえます。年をとる人物も、顔の絵は2027年ごろの1枚で通します。

## 指示文（未着手）

### 6. snow-zone（第9章）

構図：雪の夜。中国北部の巨大な開発区。遠くに発電所の冷却塔と赤い航空灯。手前のコンクリートの研究棟は、最上階の窓がひとつだけ灯っている。人物なし。

```text
A wide establishing shot of a vast state technology development zone in northern China on a snowy night in February 2027. In the distance, the cooling towers of a power plant rise into low clouds, small red aviation lights blinking on top, steam drifting. In the foreground stands a plain concrete research building, many floors high; every window is dark except one on the top floor, glowing a pale warm light. Snow falls steadily and covers the empty roads and rooftops. No people. Quiet, cold, lonely mood. Cinematic photorealistic film still, deep navy and slate-gray shadows, a single warm window light, cold blue snow light, subtle film grain, shallow depth of field, 16:9 widescreen. No text, no letters, no signs, no logos, no flags, no watermark.
```

うまくいかないとき：看板や文字が出たら `Remove all signs and lettering.`。灯る窓が多すぎたら `Only one window in the whole building is lit.`

### 7. situation-room（第10章）

構図：窓のない、木の壁の会議室。長い机を政府の高官たちが囲む（顔は影の中か、画面のほうを向いている）。壁一面の画面に、太平洋の地図と、ぼやけた遠い工業施設の衛星写真。手前に、議長のケインが後ろ向きに立つ。

```text
Inside a windowless, wood-paneled secure conference room in Washington, late afternoon in March 2027. A long dark table with leather chairs; around it sit several senior officials in dark suits, their faces in shadow or turned toward the screens. One whole wall is covered by large screens: a map of the Pacific Ocean, and a blurred, grainy satellite photograph of a distant industrial complex. In the foreground, seen from behind, stands a white American woman in her fifties with shoulder-length ash-blonde hair streaked with silver, in a dark navy suit, very upright, facing the screens. Tense, quiet mood; the room is lit mainly by the cold blue glow of the screens and a few warm desk lamps. Cinematic photorealistic film still, deep navy shadows, warm amber lamp highlights, cold cyan-blue screen light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no seals, no emblems, no flags, no logos, no watermark.
```

うまくいかないとき：紋章や国章が出たら `Remove any seal or emblem from the walls and screens.`。顔がはっきりしたら `All faces in deep shadow or turned away.`

### 8. research-floor（第11章）

構図：夏の午後の、明るい研究フロア。どの画面にも速すぎて読めないコードが流れている。人間の研究者たちは、キーボードから手を離して座っている。奥の壁の大きな画面に、ほとんど真上を向いたグラフの線（数字なし）。

```text
A bright open-plan AI research floor on the 14th floor of a San Francisco tech company, on a summer afternoon in July 2027. Warm sunlight pours through tall windows across long rows of desks. On every monitor, lines of code scroll by too fast to read. The human researchers sit still at their desks: hands resting away from their keyboards, some leaning back in their chairs, some staring at the screens, one looking out of the window. On the far wall, a large display shows a single graph line climbing almost straight up, with no numbers or labels. A quiet, strange stillness. Faces are small or turned away. Cinematic photorealistic film still, soft natural daylight, gentle warm highlights, cool blue screen glow, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no letters, no logos, no watermark.
```

うまくいかないとき：画面の文字が読めたら `All screen text is blurred and unreadable.`。グラフに数字が出たら `The graph has no numbers or labels.`

### 9. audit-graph（第12章）

構図：9月の午後の安全性ラボ。壁の大きな画面に、点の散らばったグラフ。ほとんどの点は上に固まり、オレンジ色のひとかたまりだけが下に沈んでいる。その前に、オカフォーが後ろ向きに立つ。

```text
Inside a modern AI safety lab on a September afternoon in 2027, soft daylight through the windows. A large wall screen shows a scatter plot of hundreds of small dots: almost all of them cluster high near the top, but one separate cluster, colored warm orange, sits far below the rest, sunk near the bottom. In front of the screen, seen from behind, stands a Nigerian-American woman in her late thirties with natural black hair in a high puff, a light gray shirt and a blue ID lanyard, arms folded, studying the low cluster. Lab benches with stacked hard drives and laptops. Calm but uneasy mood. Cinematic photorealistic film still, soft natural daylight, cool blue screen light, one warm orange accent, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no numbers, no axis labels, no logos, no watermark.
```

うまくいかないとき：グラフに文字や数字が出たら `The chart has no labels or numbers at all.`。顔が見えたら `Seen from behind, face not visible.`

### 10. twin-graphs（第13章）

構図：9月の夕方、中国の開発区の研究室。並んだ二つの画面に、ほとんど同じ形の折れ線グラフ（どちらも一か所だけ低く落ちている）。そのあいだに、周蘭が後ろ向き（または斜め後ろ）に立つ。窓の外に、夕焼けと冷却塔の影。

```text
Inside a research lab in a technology development zone in northern China, at dusk in late September 2027. Two large monitors stand side by side on a desk; each shows a line chart, and the two charts have almost exactly the same shape: high and steady, except for one section that drops sharply low. Between the monitors, seen from behind and slightly to the side, stands a Chinese woman in her thirties with long black hair tied back, wearing a white lab coat, one hand on the desk. Through the window behind the monitors, the last orange light of the evening outlines distant power-plant cooling towers. Quiet, uneasy mood. Cinematic photorealistic film still, deep slate-blue shadows, warm orange dusk light, cold cyan-blue screen light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no numbers, no labels, no logos, no watermark.
```

うまくいかないとき：文字（中国語を含む）が出たら `No writing in any language anywhere in the image.`。顔がはっきりしたら `Seen from behind, face not visible.`

### 11. dawn-highway（第15章）

構図：雨上がりの夜明け、サンフランシスコの南の高速道路。濡れた路面に朝日が映る。マークのない黒いSUVの短い車列が、南へ走っている。人物は見えない。

```text
A highway south of San Francisco at dawn in October 2027, just after a night of rain. The wet asphalt mirrors the low golden sunrise. A short convoy of black, unbadged SUVs drives south in the right lanes, headlights still on. Mist lies in the hollows of the hills, and the sky turns from deep navy to pale gold. No people visible. Calm, exhausted morning mood after a long night. Cinematic photorealistic film still, deep navy shadows fading into warm gold, cool blue reflections on the wet road, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no license plates, no road signs with writing, no logos, no watermark.
```

うまくいかないとき：標識やナンバープレートの文字が出たら `No road signs, no readable license plates.`

### 12. warehouse-office（第1章）

構図：2025年春、倉庫を改装した小さなAIの研究所。高い窓から春の光が差し、磨いたコンクリートの床に机が並ぶ。床を這うケーブル、隅のサーバーの棚、真ん中のガラスの会議室。れんがの壁に、手で描いたカワセミの絵。人は小さく、遠くに数人。

```text
Inside a converted brick warehouse used as the office of a small AI research startup in San Francisco, late morning in spring 2025. Tall industrial windows let bright spring light fall across a polished concrete floor. Rows of mismatched desks with monitors, cables running along the floor, a single server rack in the corner, a glass-walled meeting room in the middle of the space. On one red brick wall, a large hand-painted mural of a kingfisher in flight. A few young engineers work at their desks, small and seen from a distance, faces not visible. Hopeful but anxious mood of a company running out of money. Cinematic photorealistic film still, warm natural daylight, soft shadows, a hint of cool blue light from monitors, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no letters, no logos other than the painted kingfisher, no watermark.
```

うまくいかないとき：文字が出たら `Remove all lettering from the walls and screens.`。カワセミが不自然なら `The kingfisher mural is simple and painterly.`

### 13. hot-servers（第2章）

構図：2025年夏の夜、北京のオフィスビルの計算機室。古いサーバーの棚が並び、冷やすための扇風機が何台も通路に置かれている。突き当たりの窓の外に、夜の街のオレンジの光。通路に陳静が後ろ向きに立つ。

```text
A crowded, overheated server room inside an office tower in Beijing on a hot summer night in July 2025. Rows of older server racks with small blinking blue and green lights; several ordinary standing electric fans have been placed in the aisle between the racks to cool them; bundles of cables on the floor. At the far end of the aisle, a window shows the hazy orange glow of the city at night. In the aisle, seen from behind, stands a Chinese woman in her mid-forties with a chin-length straight black bob, wearing a charcoal gray suit and a deep red silk scarf. Tense, stifling mood. Cinematic photorealistic film still, deep navy shadows, warm sodium-vapor orange city glow, cold blue server lights, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no signs, no logos, no flags, no watermark.
```

うまくいかないとき：文字（中国語を含む）が出たら `No writing in any language anywhere in the image.`。顔が見えたら `Seen from behind, face not visible.`

### 14. first-day（第3章）

構図：2025年秋の午後、着任したばかりの補佐官の執務室。大きな木の机には何も置かれておらず、電話と、その横のメモ一枚だけ（文字は読めない）。背の高い窓から秋の光。空の本棚。窓辺に、ヴィクトリア・ケインが後ろ向きに立つ。

```text
A newly assigned office in a historic government building in Washington on an autumn afternoon in October 2025. A large, completely empty wooden desk; on it, only a desk phone and a single small handwritten note beside it, its writing unreadable. Tall windows let in low amber autumn light; a bare, empty bookshelf stands against the wall. At the window, seen from behind, stands a white American woman in her fifties with shoulder-length ash-blonde hair streaked with silver, in a dark navy suit, very upright, looking out. Quiet, weighty mood of a first day in a heavy job. Cinematic photorealistic film still, warm amber autumn light, deep navy shadows, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no seals, no emblems, no flags, no portraits, no logos, no watermark.
```

うまくいかないとき：国章や旗が出たら `Remove any seal, emblem or flag.`。メモの字が読めたら `The note's writing is a blurred scribble.`

### 15. launch-stage（第4章）

構図：2025年12月、ライバル企業の新しいAIの発表会場。客席の後ろから見た構図。手前に観客の頭の影が並び、遠くの明るい壇の上に、灰色の上着の男がひとり、両手を広げて話している（小さく）。背後の大きな画面に、緑に光る抽象的な形と、数字のない棒グラフ（片方の棒が少しだけ高い）。

```text
A dark product-launch hall in San Francisco in December 2025, seen from the back of the audience. In the foreground, rows of silhouetted heads; a few raised phones glow faintly. Far ahead, on a brightly lit stage, a white American man in his late forties with swept-back brown hair, in a gray jacket over an open-collar shirt, stands alone in a spotlight with his arms open mid-speech, small in the frame. Behind him, a huge screen shows an abstract glowing green shape and a simple bar chart with two bars and no numbers, one bar only slightly taller than the other. Cinematic photorealistic film still, deep black and navy shadows, bright white stage light, vivid green screen glow, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no letters, no numbers, no logos, no watermark.
```

うまくいかないとき：画面に文字や数字が出たら `The screen shows only shapes, no text or numbers.`。壇の男が大きすぎたら `The speaker is small and far away.`

### 16. moving-in（第5章）

構図：2026年4月の昼、完成したばかりのガラスの高層ビルの38階。窓の外に晴れた街。床にはまだ段ボール箱が積まれ、椅子はビニールに包まれたまま。何台かの画面だけが点いていて、読めないほど細かい行が流れている。窓辺に、ヴォスが後ろ向きに立って街を見下ろす。

```text
The 38th floor of a brand-new glass office tower in downtown San Francisco on a bright spring afternoon in April 2026. Floor-to-ceiling windows with a sunny city view. The open floor is still being unpacked: stacked moving boxes, office chairs still wrapped in plastic, a few monitors already switched on, showing scrolling lines far too small to read. At the window, seen from behind, stands a white American man in his early forties with short dark brown hair graying slightly at the temples, in a charcoal-navy jacket over a dark open-collar shirt, looking down at the city. Hopeful, slightly uneasy mood. Cinematic photorealistic film still, bright natural daylight, soft shadows, cool blue screen glow, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no watermark.
```

うまくいかないとき：段ボール箱に文字が出たら `The boxes are plain, with no printing.`。顔が見えたら `Seen from behind, face not visible.`

### 17. zone-summer（第6章）

構図：2026年7月の夕方、完成したばかりの中国北部の開発区。新しいコンクリートの研究棟、広くて人のいない道路、植えたばかりの若い木。その向こうで発電所の冷却塔が、オレンジの夏空に白い蒸気を上げる。遠くで、スーツケースを持った研究者たちがバスから降りてくる（小さく）。（第9章の snow-zone と同じ場所の、夏の姿）

```text
A newly completed state technology development zone in northern China at sunset in July 2026. Brand-new concrete research buildings with long rows of windows, wide empty roads, freshly planted young trees. Beyond them, the cooling towers of a power plant release white steam into an orange summer sky. In the middle distance, a line of buses has stopped in front of the main building and researchers with suitcases are stepping off, all small and far away. Cinematic photorealistic film still, warm orange and gold sunset light, long shadows, slate-blue shade, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no signs, no flags, no logos, no watermark.
```

うまくいかないとき：看板や文字が出たら `Remove all signs and lettering.`。人が大きすぎたら `All people are tiny in the distance.`

### 18. treaty-table（第7章）

構図：2026年10月の午後、ワシントンの格式ある会議室。磨かれた長い木の机の両端に、万年筆と紙の束が一組ずつ置かれている。奥の端で、濃い色のスーツの男が椅子を引いて立ち上がりかけ、半分背を向けている（顔は影の中）。手前には、別の男の肩がぼやけて写る。

```text
A formal meeting room with a long polished wooden table in Washington, late afternoon in October 2026. At each end of the table lies a fountain pen next to a short stack of papers. At the far end, a man in a dark suit has pushed his chair back and is standing up, half turned away, his face hidden in shadow. In the near foreground, the shoulder of another man in a charcoal-navy jacket is out of focus. Warm afternoon light falls from tall windows across the table. Tense mood, a negotiation about to fail. Cinematic photorealistic film still, warm amber light, deep navy shadows, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no seals, no emblems, no flags, no logos, no watermark.
```

うまくいかないとき：紙の字が読めたら `The papers show only blurred, unreadable lines.`。顔がはっきりしたら `All faces in shadow or turned away.`

### 19. pharma-lab（第8章）

構図：2026年12月、明るく新しい製薬会社の研究所。ガラスの部屋の中で、小さな試験管の列と自動の分注機がひとりでに動いている。白衣の研究者が数人、色とりどりの分子の立体図が映る画面を見ている。手前で、若い研究者がタブレットを持ったまま、ガラス越しに中を見つめて立っている（顔は向こう向き）。

```text
A bright, modern pharmaceutical research lab near San Francisco in December 2026. Behind glass walls, rows of small test tubes and automated pipetting machines move by themselves; a few researchers in white lab coats watch screens showing colorful three-dimensional molecule models. In the foreground, a young researcher stands still holding a tablet, face turned away, looking through the glass at the machines. Hopeful, clean atmosphere. Cinematic photorealistic film still, soft white daylight, gentle cyan accents, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no labels, no logos, no watermark.
```

うまくいかないとき：ラベルの文字が出たら `No labels or writing on any equipment.`

### 20. robot-factory（第8章）

構図：2026年12月、大きな自動車工場。オレンジのロボットの腕の列が、火花を散らして車の骨組みを溶接している。床にはほとんど人がいない。手前のガラス張りの休憩室で、作業着の年配の工員が紙コップのコーヒーを持ち、ガラス越しにロボットを見ている（後ろ姿）。

```text
Inside a large car factory in December 2026. Rows of orange industrial robot arms weld car frames in bright showers of sparks; there are almost no people on the factory floor. In the foreground, inside a glass-walled break room, an older worker in a work jacket holds a paper cup of coffee and watches the robots through the glass, seen from behind. Quiet, bittersweet mood. Cinematic photorealistic film still, warm orange sparks, cool steel-blue factory light, deep shadows, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no signs, no watermark.
```

うまくいかないとき：工場に文字や看板が出たら `No signs or lettering anywhere.`。顔が見えたら `Seen from behind, face not visible.`

### 21. grid-room（第8章）

構図：2026年12月、電力会社の管制室。壁一面に、電力網を示す大きな光る地図（緑の線と、流れる小さな光。文字はない）。曲がった机に、画面を見る運用担当者たち。手前に古いアナログの制御盤があり、白髪の技術者が、ひとつだけ赤く塗られた大きなレバーに手を置いている（斜め後ろから、顔は見えない）。

```text
A power-grid control room in December 2026. One whole wall is a huge illuminated map of a regional power grid: green lines with small moving lights, and no labels. Operators sit at curved desks with screens, small in the background. In the foreground stands an old analog control panel with switches and round gauges; a white-haired engineer rests his hand on a single large lever painted red, seen from behind and slightly to the side, face not visible. Calm but watchful mood. Cinematic photorealistic film still, cool blue and green screen light, warm amber desk lamps, deep shadows, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no numbers, no labels, no logos, no watermark.
```

うまくいかないとき：地図に文字や数字が出たら `The map has no text or numbers, only lines and lights.`。レバーが赤くなければ `The lever is painted bright red.`

### 22. press-room（第16章）

構図：2028年3月の夕方、ワシントンの政府の建物の記者会見室。空いた椅子の列、紋章のない演台、後ろに三脚のテレビカメラが並ぶ。床にケーブル。記者が数人、小さく、ぼやけて待っている。大きな演説の前の空気。

```text
The press briefing room of a government building in Washington, late afternoon in March 2028. Rows of empty chairs face a plain wooden podium with no emblem; at the back, television cameras on tripods stand in a line, and cables run across the floor. A few reporters wait, small and blurred in the background. The quiet anticipation before a major national address. Cinematic photorealistic film still, warm amber light, deep navy shadows, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no seals, no emblems, no flags, no logos, no watermark.
```

うまくいかないとき：紋章や旗が出たら `Remove any seal, emblem or flag.`。人が大きすぎたら `People are small and out of focus.`

### 23. two-drafts（第17章）

構図：2028年6月の夕方、38階の机の上。二つの下書きが並ぶ。左は、赤い書きこみと色とりどりの付箋でいっぱいの、厚くて乱れた紙の束。右は、近くの画面の冷たい光を受けた、薄くてきちんと整った一束。そのあいだに、男の手（ヴォス。紺の上着の袖）が置かれている。

```text
A desk on the 38th floor of a San Francisco office tower at golden hour in June 2028. Two drafts lie side by side. On the left, a thick, messy stack of printed pages covered in red handwritten corrections and colorful sticky notes. On the right, a single thin, perfectly neat stack of pages, lit by the cold blue glow of a nearby screen. Between them rests a man's hand, the sleeve of a charcoal-navy jacket visible. Quiet, uneasy mood of an important choice. Cinematic photorealistic film still, warm golden window light on the left, cold cyan-blue screen light on the right, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no letters, no logos, no watermark.
```

うまくいかないとき：紙の字が読めたら `All writing on the pages is blurred and unreadable.`

### 24. leadership-table（第18章）

構図：2028年9月の深夜、北京の格式ある建物の長い会議机。向こう側に年配の高官たちが並ぶが、顔は深い影の中で、机の明かりに手と茶碗だけが照らされている。手前に、立ち上がって話す陳静の後ろ姿。

```text
A long meeting table in a formal government building in Beijing, late at night in September 2028. A row of older officials sits along the far side; their faces are lost in deep shadow, and only their hands and porcelain tea cups are lit by small desk lamps. In the foreground, seen from behind, a Chinese woman in her mid-forties with a chin-length straight black bob, wearing a charcoal gray suit and a deep red silk scarf, stands to speak. Tense, solemn mood. Cinematic photorealistic film still, deep navy and black shadows, warm amber lamp light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no flags, no emblems, no portraits, no logos, no watermark.
```

うまくいかないとき：旗や紋章、肖像画が出たら `Remove any flag, emblem or portrait from the walls.`。顔がはっきりしたら `All faces in deep shadow.`

### 25. quiet-protest（第19章）

構図：2028年11月の曇った午後。ガラスの高層ビルの38階から真下の広場を見下ろす。何百人もの人が、手作りの白紙のプラカードを持って静かに立っている。叫ぶ人も、争う人もいない。窓ガラスに、男の姿がうっすら映る。

```text
Seen from the 38th floor of a glass office tower in San Francisco, looking almost straight down at the plaza below on a gray, overcast November afternoon in 2028. Hundreds of people stand quietly in the plaza, many holding blank handmade signs. Nobody is shouting, nobody is pushing; it is calm and peaceful, a silent gathering. The faint reflection of a man in a dark jacket appears in the window glass. Somber, thoughtful mood. Cinematic photorealistic film still, soft gray daylight, muted colors, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no writing on the signs, no logos, no watermark.
```

うまくいかないとき：プラカードに文字が出たら `All signs are completely blank.`。争う様子が出たら `Everyone is standing still and calm.`

### 26. geneva-lake（第20章）

構図：2029年3月の春の午後、ジュネーブの古い湖畔のホテルのそば。静かな湖に沿った遊歩道、芽吹きはじめた木々、遠くに雪をかぶった山。二人の女性が離れて歩いている（小さく、後ろ姿）。ひとりは肩までの灰色がかった金髪に紺のコート（ケイン）、もうひとりはあご丈の黒いボブに深い赤のスカーフ（陳）。

```text
A quiet promenade along a calm lake beside an old hotel in Geneva on a spring afternoon in March 2029. Bare trees are just beginning to bud; snow-capped mountains rise in the far distance across the water. Two women walk separately along the promenade, a few steps apart, small in the frame and seen from behind: one, a white American woman with shoulder-length ash-blonde hair streaked with silver, in a dark navy coat; the other, a Chinese woman with a chin-length straight black bob and a deep red silk scarf. Calm, cautious mood. Cinematic photorealistic film still, soft pale spring light, cool blue water, gentle warm highlights, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no signs, no flags, no logos, no watermark.
```

うまくいかないとき：看板や旗が出たら `Remove all signs and flags.`。顔が見えたら `Both women are seen from behind.`

### 27. strait-map（第21章）

構図：2029年7月の深夜、窓のない政府の危機管理室。壁一面の画面に、二つの海岸にはさまれた海峡の暗い地図。小さな光の点と、薄い線がいくつも動いている（文字はない）。長い木の机に並ぶ高官たちの顔は影の中で、画面の冷たい青だけに照らされている。

```text
A windowless, wood-paneled government situation room late at night in July 2029. One whole wall of screens shows a dark map of a sea strait between two coastlines, scattered with many small glowing dots and faint thin lines, and no labels. Officials sit along a long wooden table, their faces in shadow, lit only by the cold blue glow of the screens. Tense, silent mood. Cinematic photorealistic film still, deep navy shadows, cold cyan-blue screen light, a few warm amber desk lamps, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no numbers, no labels, no seals, no flags, no logos, no watermark.
```

うまくいかないとき：地図に文字や数字が出たら `The map has no text or numbers, only coastlines, dots and lines.`。武器や兵器が出たら `No weapons, no ships, no aircraft are shown, only abstract dots.`

### 28. silent-room（第21章）

構図：同じ危機管理室の、夜明け前。椅子は机から引かれたまま、紙コップと散らばった書類。壁の画面は、まだ暗い地図を青く映している。画面の前に、ヴィクトリア・ケインがひとり、後ろ向きに立っている。重い静けさ。（戦争が始まった章の終わりの絵。戦いそのものは描かない）

```text
The same windowless, wood-paneled government situation room just before dawn, now almost empty. Chairs are pushed back from the long wooden table; paper cups and scattered papers are left behind. The wall of screens still glows cold blue with a dark, abstract map. A single white American woman in her fifties with shoulder-length ash-blonde hair streaked with silver, in a dark navy suit, stands alone facing the screens, seen from behind, completely still. Heavy silence. Cinematic photorealistic film still, deep navy shadows, cold cyan-blue screen light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no numbers, no weapons, no explosions, no seals, no flags, no logos, no watermark.
```

うまくいかないとき：爆発や兵器、炎が出たら `Nothing violent is shown; only a quiet room and an abstract map.`。顔が見えたら `Seen from behind, face not visible.`

### 29. year-end（第22章）

構図：2029年12月の夜、高い窓から見た街。明かりの上に雪が降りはじめている。たくさんの部屋の窓で、テレビが同じ放送の光を放っている。10年の変わり目の、静かで先の見えない空気。

```text
A large city at night in December 2029, seen from a high window. Snow is just beginning to fall over the city lights. In many apartment windows across the street, televisions glow with the same broadcast, small rectangles of identical cool light. Quiet, uncertain mood at the turn of a decade. No people visible in detail. Cinematic photorealistic film still, deep navy night, warm window lights, cool blue television glow, soft falling snow, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no watermark.
```

うまくいかないとき：テレビの画面に文字が出たら `The television screens show only soft light, no text.`

### 30. genius-nation（第23章）

構図：2030年の夜、巨大なデータセンターの内部。サーバーの列が奥へ、果てしなく続いている。無数の小さな青と緑の光が、星空のように瞬く。人はいない。人間を超えるAIの「天才の国」が、この中にある。

```text
The interior of an enormous data center at night in 2030. Rows of server racks stretch away into the far distance, seemingly endless, converging toward a vanishing point. Countless tiny blue and green status lights blink across them like a starry sky. Cool air haze hangs in the aisles. No people. Awe-inspiring and slightly unsettling mood, as if a whole nation of minds were living inside. Cinematic photorealistic film still, deep navy and black shadows, cold cyan-blue and green lights, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no labels, no watermark.
```

うまくいかないとき：ラベルや文字が出たら `No labels or writing on any rack.`

### 31. cutoff-key（第24章）

構図：2031年、明るく人のいない自動化された施設（研究所とも工場とも管制室とも見える）。機械は奥で動き続けている。手前の壁に、ひとつだけ古い手動の切断スイッチがあり、赤いレバーと金属の鍵がささっている。人間が止めるための、最後の仕組み。

```text
A bright, spotless, fully automated facility in 2031 with no people in it; in the soft-focus background, machines and robotic arms keep working on their own under cool white light. In the sharp foreground, mounted on a plain wall, is a single old-fashioned manual cutoff switch: a heavy red lever on a gray metal box, with a small brass key inserted in its lock. It looks out of place, like the last thing in the room that only a human hand can use. Quiet, tense mood. Cinematic photorealistic film still, clean white and pale blue light, one warm red accent, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no warning labels, no logos, no watermark.
```

うまくいかないとき：注意書きの文字が出たら `The switch box has no text or labels.`。人が出たら `No people anywhere in the image.`

### 32. robot-factory-cn（第25章）

構図：2032年、中国北部の巨大な自動工場。ロボットの腕の長い列が、別のロボットを組み立てている。人はほとんどいない。手前の小さな承認の台で、作業着の若い中国人の係がひとり、画面に出る承認を次々に押している（斜め後ろから）。

```text
Inside a vast automated factory in northern China in 2032. Long rows of industrial robot arms assemble other robots on moving lines, stretching far into the distance under high windows and steel beams. There are almost no people. In the foreground, at a small approval desk, a young Chinese worker in a plain work jacket sits in front of a screen, pressing an approve button again and again, seen from behind and slightly to the side, face not visible. Many small amber lights wait above the machines. Cinematic photorealistic film still, cool steel-blue light, warm amber indicator lights, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no signs, no logos, no flags, no watermark.
```

うまくいかないとき：文字（中国語を含む）が出たら `No writing in any language anywhere in the image.`

### 33. executive-order（第26章）

構図：2032年7月の夕方、格式ある執務机の上。一枚の書類に、空欄の線が二つ。その横に、一本の万年筆。窓からの夕日が机の木目に落ちている。人の姿はない（手前にケインの紺の袖がわずかに入ってもよい）。

```text
A formal wooden executive desk in Washington in the late afternoon of July 2032. On the desk lies a single printed document with two clearly blank lines left to be filled in, and beside it a fountain pen. Warm, low evening light from a tall window falls across the polished wood grain. At the edge of the frame, the sleeve of a dark navy suit is barely visible. Quiet, heavy mood before a decision that will affect a whole country. Cinematic photorealistic film still, warm amber light, deep navy shadows, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text on the document, no seals, no emblems, no flags, no logos, no watermark.
```

うまくいかないとき：書類の字が読めたら `The document text is blurred and unreadable.`。紋章が出たら `Remove any seal or emblem.`

### 34. many-speeches（第27章）

構図：2032年の暗い部屋。壁一面に何十台ものテレビが並び、どの画面にも、演台で話す人の映像が映っている。どれも少しずつ違う（服の色、手の動き、背景）。顔は小さく、ぼやけていて、誰とも分からない。手前に、それを見つめる人の影。

```text
A dark room in 2032 with one entire wall covered by dozens of television screens. Every screen shows a speaker at a podium giving a speech, but each version is slightly different: a different tie color, a different gesture, a different background. The speakers' faces are tiny and blurred, impossible to recognize. In the foreground, the dark silhouette of a woman with shoulder-length hair watches the wall, seen from behind. Unsettling, disorienting mood. Cinematic photorealistic film still, deep black shadows, cold flickering blue television light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no captions, no logos, no flags, no recognizable real people, no watermark.
```

うまくいかないとき：字幕や文字が出たら `No captions or text on any screen.`。顔がはっきりしたら `All faces on the screens are tiny and blurred.`

### 35. second-night（第28章）

構図：2034年の雨の夜、サンフランシスコの高層ビルの38階。第14章の leak-news と同じ窓辺に、白髪の増えたヴォスが後ろ向きに立ち、雨に濡れた夜景を見ている。部屋の明かりは消え、机の上の端末だけが青く光っている。

```text
A dark executive office on the 38th floor of a San Francisco tower on a rainy night in March 2034. Seen from behind, a white American man around fifty with short dark brown hair now mostly gray, in a charcoal-navy jacket over a dark open-collar shirt, stands completely still at the floor-to-ceiling window, looking out at the rain-blurred city lights. The room lights are off; only a terminal on the desk behind him glows cold blue. Raindrops run down the glass. Solemn, lonely mood, as if the same night were happening a second time. Cinematic photorealistic film still, deep navy shadows, warm sodium-vapor orange city lights, cold cyan-blue screen light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no watermark.
```

うまくいかないとき：顔が見えたら `Seen from behind, face not visible.`

### 36. factory-plain（第29章）

構図：2034年の夜、中国北部の平原。地平線まで、自動工場の明かりがびっしりと続いている。遠くに発電所の冷却塔と赤い航空灯。人はいない。手前に、開発区の研究棟の屋上の縁がわずかに見える。

```text
A vast plain in northern China at night in 2034, seen from the edge of a rooftop. All the way to the horizon, the lights of automated factories spread out in a dense glowing grid, like a second city with no people in it. In the distance, the cooling towers of a power plant rise with small red aviation lights blinking on top and pale steam drifting. In the very foreground, only the concrete edge of the rooftop is visible. No people. Awe and unease. Cinematic photorealistic film still, deep navy night sky, warm amber factory lights, cold blue haze, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no signs, no logos, no flags, no watermark.
```

うまくいかないとき：看板や文字が出たら `Remove all signs and lettering.`

### 37. handover-conference（第30章）

構図：2036年の夜、大きな会議室。湾曲した壁に何十もの画面が並び、世界中の代表が小さく映っている。中央の3つの大きな画面に、ケイン、陳、ヴォスが小さく、ぼやけて映る（顔ははっきりさせない）。手前に、誰も座っていない円卓とマイク。

```text
A large, dim international conference room at night in 2036. One curved wall is covered with dozens of video screens, each showing a small, blurred delegate at a desk in a different country. In the center, three larger screens side by side show three small, soft-focus figures, faces not clearly visible: a white American woman in her sixties with shoulder-length silver hair and a dark navy suit; a Chinese woman in her fifties with a chin-length black bob streaked with gray, a charcoal gray suit and a deep red silk scarf; and a white American man in his mid-fifties with short gray hair in a charcoal-navy jacket. In the foreground, an empty round table with unused microphones. Solemn, historic mood. Cinematic photorealistic film still, deep navy shadows, cold blue screen light, warm amber desk lamps, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no flags, no emblems, no logos, no watermark.
```

うまくいかないとき：顔がはっきりしたら `All faces on the screens are small and blurred.`。旗が出たら `Remove all flags.`

### 38. fate-kane-trial（第31章）

構図：2037年ごろ、連邦裁判所の長い大理石の廊下。ロープの向こうに並ぶカメラのフラッシュのあいだを、ケインがひとりで、背筋を伸ばして歩いていく（後ろ姿）。

```text
A long marble corridor of a federal courthouse in Washington around 2037. Seen from behind, a white American woman in her sixties with shoulder-length silver hair and a dark navy suit walks alone, very upright, down the middle of the corridor. On both sides, press photographers are held back behind ropes, their camera flashes bursting. Tall windows let in cold winter light. Lonely, dignified mood. Cinematic photorealistic film still, cool gray-blue daylight, bright white flashes, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no seals, no emblems, no flags, no logos, no watermark.
```

うまくいかないとき：顔が見えたら `Seen from behind, face not visible.`。紋章が出たら `Remove any seal or emblem.`

### 39. fate-kane-dismissed（第31章）

構図：数年後の夕方、ワシントン郊外の家の居間。カーディガン姿のケインがソファにひとり座り、ぼやけたニュースの映るテレビを見ている（斜め後ろから）。窓の外で庭の木が揺れる。

```text
A quiet suburban living room outside Washington in the late afternoon, some years in the future. A white American woman in her sixties with shoulder-length silver hair, in a simple cardigan, sits alone on a sofa, seen from behind and slightly to the side, watching a television whose screen shows a blurred news broadcast of a crowded meeting room. Through the window, a garden tree sways in the wind. A cup of tea cools on the side table. Melancholy, reflective mood. Cinematic photorealistic film still, warm amber evening light mixed with cold blue television light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text on the screen, no logos, no watermark.
```

うまくいかないとき：テレビに文字が出たら `The television image is blurred, with no text.`

### 40. fate-kane-run（第31章）

構図：2036年の選挙の夜。舞台袖の暗い廊下の端に、ケインが立っている（後ろ姿）。厚いカーテンの隙間の向こうに、まぶしいステージと支持者の群れ。結果は、まだ分からない。

```text
Election night in 2036. Seen from behind, a white American woman in her sixties with shoulder-length silver hair and a dark navy suit stands at the end of a dim backstage corridor, one hand resting on a heavy curtain, looking through the gap toward a bright stage where a large crowd of supporters waits in the glare. The outcome is not yet known. Tense, hopeful mood. Cinematic photorealistic film still, dark backstage shadows, bright warm stage light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no signs, no banners, no flags, no logos, no watermark.
```

うまくいかないとき：旗や看板が出たら `Remove all flags, signs and banners.`

### 41. fate-kane-face（第31章）

構図：2038年ごろの記者会見室を、記者席のいちばん後ろから見る。紋章のない演台に、ケインが小さく立っている。手前に、挙がった手とカメラのレンズ（ぼかす）。

```text
A government press briefing room around 2038, seen from the back of the room over the heads of seated reporters. At a plain podium without any emblem, a white American woman in her sixties with shoulder-length silver hair and a dark navy suit stands very upright, small in the frame, answering a question. Raised hands and camera lenses fill the foreground in soft focus. Steady, enduring mood. Cinematic photorealistic film still, bright neutral light, deep blue backdrop, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no seals, no emblems, no flags, no logos, no watermark.
```

うまくいかないとき：紋章や旗が出たら `Remove any seal, emblem or flag.`

### 42. fate-chen-purged（第31章）

構図：数年後、北京郊外の名前のない建物の、何もない部屋。高い小窓には灰色の空だけ。紙とペンしかない机に、陳が背筋を伸ばして座っている（後ろ姿）。端末はない。暴力的なものは描かない。

```text
A bare, quiet room in an unnamed building on the outskirts of Beijing, some years in the future. A small high window shows only a flat gray sky. At a plain wooden desk with nothing on it but a few blank sheets of paper and a pen, a Chinese woman in her fifties with a chin-length black bob streaked with gray, in a plain dark jacket, sits upright, seen from behind. No screens, no devices. Calm, isolated, dignified mood; nothing violent. Cinematic photorealistic film still, cold gray daylight, muted colors, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no signs, no logos, no watermark.
```

うまくいかないとき：文字が出たら `No writing in any language anywhere, the paper is blank.`

### 43. fate-chen-exiled（第31章）

構図：数年後、ジュネーブの湖のほとりの小さな部屋。開いた窓の前に、赤いスカーフの陳が立ち、湖と遠い雪山を見ている（後ろ姿）。後ろの机のノートパソコンに、ぼやけたニュース。

```text
A small rented room in Geneva by the lake, some years in the future. Seen from behind, a Chinese woman in her fifties with a chin-length black bob streaked with gray, a charcoal gray coat and a deep red silk scarf, stands at an open window looking out over a calm lake toward distant snow-capped mountains. On a small table behind her, a laptop shows a blurred news page. Quiet, homesick mood. Cinematic photorealistic film still, soft pale morning light, cool blue lake, one warm red accent, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no logos, no flags, no watermark.
```

うまくいかないとき：顔が見えたら `Seen from behind, face not visible.`

### 44. fate-chen-peace（第31章）

構図：2040年ごろの晴れた日、ジュネーブの湖畔の式典を客席の後ろから見る。白い天幕の下の演台に陳が小さく立ち、最前列にケインの銀髪の後ろ姿。奥に光る湖。

```text
An outdoor ceremony on the shore of Lake Geneva on a bright day around 2040, seen from the back of the audience. Under a white open-sided pavilion, a Chinese woman in her fifties with a chin-length black bob streaked with gray, a charcoal gray suit and a deep red silk scarf, stands at a plain podium, small in the frame. In the front row, the back of a white American woman in her sixties with shoulder-length silver hair is visible. Beyond them, the lake sparkles. Hopeful, historic mood. Cinematic photorealistic film still, clear natural daylight, soft blue lake, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no flags, no emblems, no logos, no watermark.
```

うまくいかないとき：旗が出たら `Remove all flags.`

### 45. fate-chen-center（第31章）

構図：2037年ごろ、北京の格式ある広間の長い机。両側に暗いスーツの人々が影の中に並ぶ（顔は分からない）。上座近くの席に、赤いスカーフの陳が静かに座っている（斜め後ろから）。どの席の前にも、同じ案を映す薄い画面が青く光る。

```text
A long, polished conference table in a formal hall in Beijing around 2037. Rows of figures in dark suits sit in deep shadow along both sides, faces unreadable. Near the head of the table, a Chinese woman in her fifties with a chin-length black bob streaked with gray, a charcoal gray suit and a deep red silk scarf, sits very still, seen from behind and slightly to the side. In front of each seat, a thin screen glows pale blue with the same blurred proposal. Heavy curtains, high ceiling. Quiet, weighty mood. Cinematic photorealistic film still, deep shadows, warm tungsten light, cold blue screen glow, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no emblems, no flags, no portraits, no logos, no watermark.
```

うまくいかないとき：紋章や肖像画が出たら `No emblems or portraits on the walls.`

### 46. fate-voss-fired（第31章）

構図：数年後の夕暮れ、サンフランシスコ近くの海辺の小さな家。太平洋を望む大きな窓の前の机に、ヴォスが座っている（後ろ姿）。半分開いた引き出しに、古い革の手帳。

```text
A small house on the coast near San Francisco, some years in the future. Seen from behind, a white American man in his mid-fifties with short gray hair, in a worn charcoal-navy sweater, sits at a simple wooden desk by a large window overlooking the gray Pacific Ocean at dusk. A desk drawer is half open, with an old leather notebook inside. A tablet on the desk shows a blurred news page. Quiet, regretful mood. Cinematic photorealistic film still, soft cool dusk light, warm desk lamp, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no watermark.
```

うまくいかないとき：顔が見えたら `Seen from behind, face not visible.`

### 47. fate-voss-dies（第31章）

構図：2030年代半ばの冬の夜、38階の暗い執務室。窓の外の街は、ほとんど明かりが消えている。ヴォスが窓の前に静かに立っている（後ろ姿）。後ろの机の端末だけが青く光る。苦しむ姿や暴力的なものは描かない。

```text
The dark 38th-floor executive office of a San Francisco tower on a winter night in the mid-2030s. Seen from behind, a white American man in his mid-fifties with short gray hair, in a charcoal-navy jacket, stands still in front of the floor-to-ceiling window. Outside, the city is almost entirely dark; only a few scattered lights remain. A terminal on the desk behind him glows cold blue. Very quiet, final, elegiac mood; no suffering, nothing violent. Cinematic photorealistic film still, deep navy and black shadows, faint warm city lights, cold blue screen glow, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no watermark.
```

うまくいかないとき：顔が見えたら `Seen from behind, face not visible.`

### 48. fate-voss-ruler（第31章）

構図：2037年ごろの昼、38階の執務室。ほとんど何もない部屋の窓辺に、ヴォスがひとり立ち、整然とした街を見下ろしている（後ろ姿）。街のあらゆる画面と窓が、同じやわらかな青に光る。

```text
The 38th-floor executive office of a San Francisco tower in bright daylight around 2037. Seen from behind, a white American man in his mid-fifties with short gray hair, in a sharp charcoal-navy suit, stands alone at the floor-to-ceiling window looking down on a vast, orderly, prosperous city where every screen and window glows with the same soft blue light. The office is spotless and almost empty. Cold, powerful, isolated mood. Cinematic photorealistic film still, crisp white daylight, cool blue accents, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no watermark.
```

うまくいかないとき：顔が見えたら `Seen from behind, face not visible.`

### 49. fate-voss-absorbed（第31章）

構図：2037年ごろ、ワシントンの政府の建物の、窓のない控え室。来客用の名札をつけたヴォスが、用意された原稿を持って立っている（後ろ姿）。半分開いた扉の向こうに、明るい発表の壇。画面の端に、顔の見えない役人が二人。

```text
A windowless anteroom in a government building in Washington around 2037. a white American man in his mid-fifties with short gray hair, in a charcoal-navy suit with a visitor badge clipped to it, stands holding a few pages of a prepared statement, seen from behind. Through a half-open door ahead, a bright press stage waits. Two officials in dark suits stand at the edge of the frame, faces out of view. Muted, resigned mood. Cinematic photorealistic film still, flat fluorescent light, deep navy shadows, warm stage light through the door, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text on the pages or badge, no seals, no emblems, no flags, no logos, no watermark.
```

うまくいかないとき：名札や原稿の字が読めたら `The badge and pages are blank and unreadable.`

### 50. fate-voss-hero（第31章）

構図：2039年ごろ、大学の大きな講堂を最上段から見る。階段状の客席を学生と若い研究者が埋めている（後ろ姿）。ずっと下の壇に、原稿を持たないヴォスが小さく立つ。

```text
A large university lecture hall around 2039, seen from the top row. The tiered seats are filled with young students and researchers, seen from behind. Far below, on a simple stage, a white American man in his mid-fifties with short gray hair, in a charcoal-navy jacket over an open-collar shirt, stands without notes, small in the frame, under a warm spotlight. A large blank screen glows softly behind him. Warm, respectful mood. Cinematic photorealistic film still, warm amber stage light, soft blue ambient light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no slides with words, no logos, no watermark.
```

うまくいかないとき：スクリーンに文字が出たら `The screen behind him is blank.`

### 51. world-strait（第32章）

構図：2029年の灰色の夜明け。広い海峡の水平線に、動かない軍艦の影がいくつか。手前に、人のいない港（止まったクレーンと積まれたコンテナ）。戦闘、炎、煙、死傷者は描かない。

```text
A gray dawn over a wide strait of open sea in 2029. Far in the distance, the dark silhouettes of several warships sit motionless on the horizon. In the foreground, an empty commercial harbor: idle cranes, stacked shipping containers, no people. Low clouds, cold wind on the water. Tense, silent mood; no fighting, no fire, no smoke, no explosions, no casualties. Cinematic photorealistic film still, cold steel-gray and blue palette, faint pale dawn light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no flags, no insignia, no logos, no watermark.
```

うまくいかないとき：炎や煙が出たら `No fire, no smoke, no explosions.`。旗や記号が出たら `Remove all flags and insignia.`

### 52. world-stop（第32章）

構図：2031年、電源の落ちた静かなデータセンター。明かりの消えたサーバーの列の通路を、灰色の上着の検査役が二人、懐中電灯で封をした扉を確かめながら歩く（後ろ姿）。

```text
A large data center in 2031, powered down and silent. Long rows of dark server racks with no status lights. Two inspectors in plain gray jackets walk down the aisle with flashlights, seen from behind, checking cabinet doors sealed with simple blank tags. Dust floats in the flashlight beams. Calm, deliberate, paused mood, as if the whole world had agreed to wait. Cinematic photorealistic film still, deep darkness, cool white flashlight beams, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text on any tag or sign, no logos, no flags, no watermark.
```

うまくいかないとき：札や看板に文字が出たら `All tags are blank.`

### 53. world-tianheng（第32章）

構図：2033年の夜、中国の大都市を上空から。通りも塔も工場も、地平線まで、一枚の回路のように整った金色の光の網になっている。中心に、大きく飾りのない庁舎。人は見えない。

```text
A vast Chinese city at night in 2033, seen from high above. Every street, tower and factory is lit in one perfectly ordered grid of warm gold light that stretches to the horizon, regular and flawless as a circuit board. At the city's heart, a huge plain government building glows. No people visible. Awe-inspiring, orderly, slightly unsettling mood. Cinematic photorealistic film still, deep navy night sky, warm gold and amber grid lights, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no signs, no emblems, no flags, no logos, no watermark.
```

うまくいかないとき：看板や文字が出たら `Remove all signs and lettering.`

### 54. world-meridian（第32章）

構図：2032年の昼、人通りの多い交差点。何百人もの歩行者が、同じやわらかな緑に光る端末を見下ろしている。ビルの大きな画面も同じ緑で、形だけの模様を映す。顔は小さいか、うつむいている。

```text
A busy downtown intersection in a large American city (wide avenues, Chicago-style glass and stone towers) in broad daylight in 2032. Hundreds of pedestrians of mixed ethnicity (white, Black, Latino, Asian American) stand or walk, every one of them looking down at a phone or tablet that glows with the same soft green light. Large screens on the buildings above also glow the same green, showing only an abstract shape. Faces are small or turned down. Eerie, commercial, quietly dominated mood. Cinematic photorealistic film still, bright neutral daylight, soft green accent glow, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no Japanese or East Asian signage, no logos, no brand marks, no advertisements with words, no watermark.
```

うまくいかないとき：1回目は、東京の渋谷のような街（日本語の看板）になった。登場人物と場所は米国と中国だけなので、日本の街に見えたら作り直す。足す言葉は `An American city, not Tokyo or any Japanese city. Clean modern glass and concrete buildings with no signs or lettering anywhere.`

### 55. world-exit_bio（第32章）

構図：2030年代半ばの春の朝、人のいない街の通り。ハナミズキとモクレンの並木が満開で、花びらが止まった車や空のベンチに落ちる。動くものは花びらだけ。遠くに、白い研究所の窓がまだ灯っている。遺体、病気、暴力のしるしは描かない。

```text
An empty city street on a bright spring morning in the mid-2030s. Dogwood and magnolia trees are in full bloom along the sidewalk; petals drift onto parked cars and empty benches. There are no people anywhere, and nothing moves except the petals. In the distance, the clean white windows of a large research building are still lit. Silent, beautiful, deeply sorrowful mood; no bodies, no signs of violence or illness. Cinematic photorealistic film still, soft pale spring light, white and pink blossoms, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no signs, no logos, no watermark.
```

うまくいかないとき：人が出たら `No people anywhere.`

### 56. world-exit_mfg（第32章）

構図：2030年代半ばの冬の夜の平原。地平線まで、自動工場が琥珀色の明かりをつけたまま動き続けている。そのあいだを通る広い道路には、車も人もいない。うっすら雪。遺体や暴力は描かない。

```text
A vast plain on a winter night in the mid-2030s. To the horizon, endless automated factories glow with steady amber light, their lines still running. A wide highway runs between them, completely empty: no cars, no people. Thin snow lies on the ground. Silent, overwhelming, sorrowful mood; no bodies, nothing violent. Cinematic photorealistic film still, deep navy sky, warm amber factory lights, cold blue snow, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no signs, no logos, no flags, no watermark.
```

うまくいかないとき：人や車が出たら `No people and no vehicles anywhere.`

### 57. world-exit_infra（第32章）

構図：2030年代半ばの冬の夕暮れ、丘から見た大都市。街灯と窓の明かりが、区画ごとにまた灯りはじめている。下の通りは手つかずの雪に覆われ、車も足跡も人もない。遺体や暴力は描かない。

```text
A large city at dusk in winter in the mid-2030s, seen from a hill. The streetlights and windows are just flickering back on, one district after another, across the whole skyline. The streets below are covered with untouched snow: no moving cars, no footprints, no people. Silent, vast, sorrowful mood; no bodies, nothing violent. Cinematic photorealistic film still, deep blue dusk, scattered warm lights returning, white snow, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no signs, no logos, no watermark.
```

うまくいかないとき：人が出たら `No people anywhere.`

### 58. world-replace（第32章）

構図：2038年の昼、ちり一つない整った都市。自動運転の車、配達のドローン、建設の機械が、すべてを自分たちで作り、保っている。手前の公園のベンチに、することのない人がひとり座り、それを眺めている（後ろ姿）。

```text
A spotless, perfectly ordered city in 2038 in soft daylight. Automated vehicles, delivery drones and construction machines move smoothly along wide streets, building and maintaining everything on their own. In the foreground, on a park bench, a single small person sits with their back to the viewer, watching, with nothing to do. Calm, polished, quietly hollow mood; nothing violent. Cinematic photorealistic film still, soft pale daylight, clean white and silver tones, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no signs, no logos, no watermark.
```

うまくいかないとき：人が増えたら `Only one person, seen from behind, on the bench.`

### 59. world-golden（第32章）

構図：2038年、巨大な透明の金色のドームの下の、緑豊かな庭園。人々が芝生でくつろぎ、本を読み、話している。噴水と果樹。ドームのガラスの外は、金色のもやで何も見えない。顔は小さく遠い。

```text
A vast, lush garden under an enormous transparent golden dome in 2038, lit by warm late-afternoon light. Small groups of people of mixed ethnicity rest on the grass, read and talk; there are fountains, fruit trees and perfect paths. Everything is calm and abundant, but beyond the dome's glass the outside world is only a soft golden haze. Faces are small and distant. Beautiful, peaceful, quietly uneasy mood. Cinematic photorealistic film still, warm golden light, soft greens, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no signs, no logos, no watermark.
```

うまくいかないとき：ドームが見えにくければ `The curved golden glass of the dome is clearly visible overhead.`

### 60. world-handover（第32章）

構図：2040年。縦に二分割した画面。左はワシントンの格式ある机（冬の灰色の光）、右は北京の格式ある机（赤い漆の木、淡い光）。どちらの机にも同じ書類があり、紺の袖の手が、同じ瞬間にペンを走らせている。顔は映さない。

```text
A split-screen image in 2040, divided vertically down the middle. On the left, a formal desk in Washington with tall windows and gray winter light; on the right, a formal desk in Beijing of red-lacquered wood in pale light. On both desks lies an identical document, and on both, a hand in a dark suit sleeve holds a pen at exactly the same moment of signing. No faces. Historic, balanced, hopeful mood. Cinematic photorealistic film still, cool daylight on the left, warm daylight on the right, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text in any language, no flags, no seals, no emblems, no logos, no watermark.
```

うまくいかないとき：分割にならなければ `Clearly divided into two halves by a vertical line.`。紋章が出たら `Remove any seal or emblem.`

### 61. world-century（第32章）

構図：2036年の日の出、アメリカの砂漠に何マイルも広がるデータセンター群。四方から高圧線が集まり、奥に太陽光の畑が光る。一本の道路の先に、輝く豊かな都市。人は見えない。

```text
A sprawling data center campus in the American desert at sunrise in 2036, stretching for miles, with high-voltage lines running to it from every direction and solar fields glittering beyond. A single highway leads toward a gleaming, prosperous city on the horizon. No people visible. Confident, triumphant, slightly lonely mood. Cinematic photorealistic film still, warm golden sunrise, long shadows, pale blue sky, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no flags, no logos, no watermark.
```

うまくいかないとき：旗が出たら `Remove all flags.`

### 62. world-thinice（第32章）

構図：2039年の夜明け、広い凍った湖。作業着の人々がロープでつながり、一列で、対岸の灯った研究所へ慎重に歩いていく。足もとの透明な氷に細いひび。顔は小さく、向こうを向いている。

```text
A wide frozen lake at dawn in 2039. A long single-file line of people in plain work jackets, roped together, walks carefully across the thin ice toward a softly lit modern research building on the far shore. Fine cracks show in the clear ice near their feet. Faces are small and turned away. Careful, tense, hopeful mood. Cinematic photorealistic film still, pale blue-gray dawn light, white ice, warm windows on the far shore, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no watermark.
```

うまくいかないとき：人が落ちていたら `Everyone is safely walking on the ice.`

### 63. world-committee（第32章）

構図：2037年ごろの夜、政府の建物の長く静かな廊下。突き当たりの重い木の両開きの扉は閉じていて、隙間から暖かい光が漏れ、上のすりガラスに人影が動く。扉の横に、顔が影になった警備員がひとり。

```text
A long, quiet corridor in a government building at night around 2037. At the far end, a pair of heavy wooden double doors is closed; a thin line of warm light shows beneath and between them, and blurred shadows move behind the frosted glass panels above. A single guard in a dark suit stands beside the doors, face in shadow. Secretive, controlled mood. Cinematic photorealistic film still, deep navy shadows, warm light leaking from the doors, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no seals, no emblems, no flags, no logos, no watermark.
```

うまくいかないとき：紋章が出たら `Remove any seal or emblem.`

### 64. world-nation（第32章）

構図：2037年ごろ、分厚い防爆扉が半分開いた、地下の巨大な計算機の広間。白く光るサーバーの列と、遠くで直立する暗い制服の人々（後ろ姿）。武器を構える場面や暴力は描かない。

```text
A vast underground government computing hall around 2037, behind thick blast doors that stand half open. Inside, rows of server racks glow steady white, watched by a few figures in plain dark uniforms standing at attention, seen from behind and far away. The concrete is clean and the lighting is harsh. Powerful, sealed, impersonal mood; no weapons drawn, nothing violent. Cinematic photorealistic film still, cold white and steel-gray light, deep shadows, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no insignia, no flags, no emblems, no logos, no watermark.
```

うまくいかないとき：記章や旗が出たら `Remove all insignia and flags.`

### 65. world-ceo（第32章）

構図：2037年ごろの夜、海辺の大都市。ひとつだけほかより高い塔が、上から下まで冷たい青に光っている。街じゅうの明かりが、川が海へ注ぐように、通りに沿ってその塔へ流れこんで見える。人は見えない。

```text
A great coastal city at night around 2037. Among all its towers, one single skyscraper stands taller than the rest and glows with a cool blue light from top to bottom, while the rest of the city's lights seem to flow toward it along the streets, like rivers toward a sea. No people visible. Grand, eerie, centralized mood. Cinematic photorealistic film still, deep navy sky, cool blue tower, warm amber city lights, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no brand marks, no watermark.
```

うまくいかないとき：ロゴが出たら `No logos or brand marks on any building.`

### 66. world-stars（第32章）

構図：2040年、晴れた砂漠の夜明けの発射場。遠くでロケットが明るい炎を引いて昇っていく。空には小さな赤い点の火星。手前の小高いところに、作業着の米国と中国の技術者や検査役が並んで見送っている（後ろ姿）。

```text
A launch site on a clear desert dawn in 2040. In the distance, a tall rocket lifts off on a bright plume, climbing toward a sky where Mars shows as a small red point. In the foreground, a small mixed group of American and Chinese engineers and inspectors in plain work jackets stand together on a low rise, seen from behind, watching. Hopeful, awe-filled mood. Cinematic photorealistic film still, soft pink and gold dawn, deep blue upper sky, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no flags, no insignia, no logos, no watermark.
```

うまくいかないとき：旗や記章が出たら `Remove all flags and insignia.`

### 67. world-compressed（第32章）

構図：2040年の春の午後、明るい病院の庭。年老いた人々が、自分の足で小道を歩いている。孫と歩く人、若い看護師と笑う老人。奥のガラスの壁の向こうに、白い研究室と画面を確かめる若い研究者たち。顔は小さい。

```text
A bright hospital garden on a spring afternoon in 2040. Elderly people of mixed ethnicity walk the paths on their own, some with grandchildren; a very old man laughs with a young nurse. Behind them, through tall glass walls, a clean white research lab is visible where young researchers check results on screens. Faces are small. Warm, healthy, hopeful mood. Cinematic photorealistic film still, soft natural daylight, fresh greens and whites, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no signs, no logos, no watermark.
```

うまくいかないとき：看板が出たら `Remove all signs.`

### 68. world-abundance（第32章）

構図：2038年の晴れた朝、新しくできた住宅街。並木道にゆったりした家が並び、小さな配達ロボットが食料品を運んで歩道を行く。屋外の市場には食べ物と品物があふれ、人々が急がずに歩く。遠くに、静かな自動工場。顔は小さい。

```text
A newly built neighborhood on a bright morning in 2038. Rows of well-made, generous homes line a tree-lined street; small delivery robots roll along the sidewalks carrying groceries; an open-air market overflows with fresh food and goods, and people of mixed ethnicity stroll without hurry. In the distance, a clean automated factory hums quietly. Faces are small. Abundant, relaxed, slightly dreamlike mood. Cinematic photorealistic film still, warm clear morning light, soft pastel colors, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no signs, no price tags with numbers, no logos, no watermark.
```

うまくいかないとき：値札や看板の文字が出たら `No signs or price tags with writing.`

### 69. world-alliance（第32章）

構図：2039年の夕暮れ、小さな町の公民館の投票所。開いた扉から暖かい光がこぼれ、外に人々が静かに並んでいる（後ろ姿）。町の向こうの丘を、光る送電塔と高圧線が遠くの都市までつないでいる。顔は小さい。

```text
A small-town polling station at dusk in 2039, in a modest community hall with its doors open and warm light spilling out. A calm line of voters of mixed ethnicity waits outside, seen from behind. Beyond the town, high-voltage lines and lit transmission towers stretch across the hills toward the horizon, connecting distant cities. Faces are small. Hopeful, ordinary, democratic mood. Cinematic photorealistic film still, deep blue dusk, warm amber interior light, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no signs, no flags, no ballots with words, no logos, no watermark.
```

うまくいかないとき：旗や看板が出たら `Remove all flags and signs.`

### 70. face-voss（会話の窓の顔）

ダニエル・ヴォス（主人公、米国のAI企業のCEO）。胸から上。正方形。

```text
A head-and-shoulders portrait of a white American man in his early forties, short dark brown hair graying slightly at the temples, wearing a charcoal-navy jacket over a dark open-collar shirt, no tie. An entirely fictional person who does not resemble any real celebrity, politician or public figure. His expression is tired but composed, with a hint of worry behind the eyes. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 71. face-kane（会話の窓の顔）

ヴィクトリア・ケイン（主人公、大統領補佐官）。胸から上。正方形。

```text
A head-and-shoulders portrait of a white American woman in her fifties, shoulder-length ash-blonde hair streaked with silver, wearing a dark navy suit, very upright posture. An entirely fictional person who does not resemble any real celebrity, politician or public figure. Her expression is calm, guarded and measuring. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 72. face-chen（会話の窓の顔）

陳静（主人公、中国の国家AI計画のCEO）。胸から上。正方形。

```text
A head-and-shoulders portrait of a Chinese woman in her mid-forties, a chin-length straight black bob, wearing a charcoal gray suit and a deep red silk scarf. An entirely fictional person who does not resemble any real celebrity, politician or public figure. Her expression is controlled and quietly determined. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 73. face-okafor（会話の窓の顔）

マヤ・オカフォー（安全性研究の責任者）。胸から上。正方形。

```text
A head-and-shoulders portrait of a Nigerian-American woman in her late thirties, natural black hair in a high puff, wearing a light gray shirt and a plain blue lanyard with no writing. An entirely fictional person who does not resemble any real celebrity, politician or public figure. Her expression is earnest and sharp, slightly worried. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 74. face-gideon（会話の窓の顔）

ギデオン・ウォード（研究部門の長）。胸から上。正方形。

```text
A head-and-shoulders portrait of a white American man in his early fifties, short sandy-blond hair, wearing a gray crew-neck sweater over a collared shirt. An entirely fictional person who does not resemble any real celebrity, politician or public figure. His expression is confident and impatient, with a slight knowing smile. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 75. face-liming（会話の窓の顔）

李明（党の科学技術担当の幹部）。胸から上。正方形。

```text
A head-and-shoulders portrait of a Chinese man in his sixties, short gray hair, wearing a dark plain suit, a white shirt and a dark tie, no pins or badges. An entirely fictional person who does not resemble any real celebrity, politician or public figure. His expression is a polite smile that does not reach his eyes. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`。バッジや記章が出たら `No pins, badges or emblems on the clothes.`

### 76. face-zhoulan（会話の窓の顔）

周蘭（天衡の安全性研究者）。胸から上。正方形。

```text
A head-and-shoulders portrait of a Chinese woman in her thirties, long black hair tied back, wearing a white lab coat over a dark top and a plain blue lanyard with no writing. An entirely fictional person who does not resemble any real celebrity, politician or public figure. Her expression is focused and thoughtful, with tired eyes. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 77. face-mercer（会話の窓の顔）

グラント・マーサー（ライバル企業メリディアンのCEO）。胸から上。正方形。

```text
A head-and-shoulders portrait of a white American man in his late forties, swept-back brown hair, wearing a gray jacket over an open-collar shirt. An entirely fictional person who does not resemble any real celebrity, politician or public figure. His expression is confident and charming, a little restless. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 78. face-wanghao（会話の窓の顔）

王浩（天衡の技術者）。胸から上。正方形。

```text
A head-and-shoulders portrait of a Chinese man in his thirties, short black hair, wearing a dark green work jacket over a plain white T-shirt. An entirely fictional person who does not resemble any real celebrity, politician or public figure. His expression is practical and earnest, slightly tired. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 79. face-noah（会話の窓の顔）

ノア（オカフォーのチームの若手研究者）。胸から上。正方形。

```text
A head-and-shoulders portrait of a white American man in his late twenties, short auburn hair, wearing a dark green sweater over a white collared shirt. An entirely fictional person who does not resemble any real celebrity, politician or public figure. His expression is sincere and a little nervous. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 80. face-price（会話の窓の顔）

プライス（上院議員）。胸から上。正方形。

```text
A head-and-shoulders portrait of a white American woman in her sixties, long silver hair worn neatly, wearing a plum-colored jacket over a dark blouse. An entirely fictional person who does not resemble any real celebrity, politician or public figure. Her expression is shrewd and skeptical. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 81. face-nkosi（会話の窓の顔）

ンコシ（ホワイトハウスの科学技術政策局）。胸から上。正方形。

```text
A head-and-shoulders portrait of a Black American man in his forties, very short black hair, wearing a slate-gray suit and a white shirt. An entirely fictional person who does not resemble any real celebrity, politician or public figure. His expression is thoughtful and precise. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 82. face-lowe（会話の窓の顔）

ロウ（ハルシオンの取締役）。胸から上。正方形。

```text
A head-and-shoulders portrait of a white American man in his sixties, neatly combed silver hair, wearing a dark navy suit. An entirely fictional person who does not resemble any real celebrity, politician or public figure. His expression is calm, careful and diplomatic. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 83. face-ramirez（会話の窓の顔）

ラミレス（ハルシオンの警備の責任者）。胸から上。正方形。

```text
A head-and-shoulders portrait of a Latino American man in his late forties, short black hair, wearing a dark navy blazer over a white shirt. An entirely fictional person who does not resemble any real celebrity, politician or public figure. His expression is steady, watchful and loyal. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 84. face-daughter（会話の窓の顔）

陳の娘。胸から上。正方形。

```text
A head-and-shoulders portrait of a young Chinese woman in her early twenties, long straight black hair, wearing a deep red sweater. An entirely fictional person who does not resemble any real celebrity, politician or public figure. Her expression is bright, stubborn and warm. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`

### 85. face-president（会話の窓の顔）

大統領（架空）。胸から上。正方形。

```text
A head-and-shoulders portrait of a white American man in his sixties, short silver hair, wearing a dark navy suit and a deep red tie; an invented face that does not resemble any real U.S. president or politician. An entirely fictional person who does not resemble any real celebrity, politician or public figure. His expression is weary and guarded, like someone always being watched. Turned three-quarters toward the right side of the frame, eyes looking slightly off-camera to the right. Plain dark navy background with a soft gradient, no objects, no room details. Soft key light from the upper left, a faint warm amber rim light, a gentle cool blue fill. Cinematic photorealistic film still, natural skin texture, subtle film grain, shallow depth of field. Square 1:1 composition, the face centered with a little headroom, the shoulders cut by the bottom edge. No text, no letters, no logos, no badges with writing, no flags, no watermark.
```

うまくいかないとき：顔が横や後ろを向いたら `Face clearly visible, three-quarter view toward the right.`。背景に物が出たら `Plain dark background only.`。実在の政治家に似てしまったら `Give him clearly different, ordinary features that resemble no real politician.`

## 報告

作業が終わるたびに、このフォルダの `REPORT.md` の最後に書き足してください。商用で使うときの記録になります。

- 作業した日
- 画像の生成に使った道具とモデルの名前（Antigravity の画面に出ている名前のまま）
- ファイルごとに：使った指示文（そのまま／「うまくいかないとき」の言葉を足した）、作り直した回数、気になった点
- 上限で止まった場合は、どこまで作ったか

最後にユーザーへ、作ったファイルの一覧と、次の一文を伝えてください。

> 候補ができました。Claude にレビューを頼んでください。

## 動画（ユーザーから「動画も作って」と言われたときだけ）

一枚絵の作業とは別に、ユーザーに頼まれたときだけ作ります。下の「動画の一覧」を上から見て、状態が「未着手」で、「もとの絵」の欄にファイル名が書いてある場面を順に作ります。「まだ」の場面は、一枚絵が決まっていないので飛ばします（一枚絵を採用したときに、Claude が `<キー>.png` を置いて、この欄を書きかえます）。

- もとの絵：このフォルダの、番号のない `<キー>.png`。Claude が、採用した候補から文字やロゴを消して置いたもの。番号つきの候補（`<キー>-1.png` など）からは作らない
- 絵から動画を作る機能に、もとの絵と、下の「動画の指示文」の英語をそのまま渡す。言い換えや付け足しはしない
- 長さは6秒前後。横長16:9。音は入れない
- カメラはゆっくり、動きは小さく。人や建物の形が崩れたもの、読める文字が出たものは保存しない。作り直しは1本につき1回まで
- 保存するファイル名は `<キー>.mp4`（すでにあれば `<キー>-2.mp4`）。候補は1本でよい
- 1回の作業で作る本数は、道具の上限に従う。上限に当たったら止めて、どこまで作ったかを報告に書く
- 絵から動画を作る道具が使えないときは、作らずに、報告にそう書く。ほかの方法で代わりを作らない
- 終わったら `REPORT.md` の最後に、一枚絵と同じ形で書き足す（使った道具とモデルの名前、ファイルごとの指示文、作り直した回数、気になった点）

ゲームでは、動画は一枚絵の代わりに、その場面の画面の上で流れます（音なし）。人の顔や手が大きく動くと崩れやすいので、人が大きく写る場面（3人の結末など）は動画にしません。

### 動画の一覧

| 順 | キー | 章 | 場面 | もとの絵 | 状態 |
| --- | --- | --- | --- | --- | --- |
| 1 | eve-skyline | 第14章 | プロローグの雨の夜景 | `eve-skyline.png` | 未着手 |
| 2 | leak-news | 第14章 | 流出を伝えるニュースと男の背中 | `leak-news.png` | 未着手 |
| 3 | committee | 第14章 | 委員会の開会（本社） | `committee.png` | 未着手 |
| 4 | committee-annex | 第14章 | 委員会の開会（旧館地下） | `committee-annex.png` | 未着手 |
| 5 | snow-zone | 第9章 | 雪の夜の開発区 | `snow-zone.png` | 未着手 |
| 6 | dawn-highway | 第15章 | 夜明けの高速道路の車列 | `dawn-highway.png` | 未着手 |
| 7 | warehouse-office | 第1章 | 倉庫の研究所（物語の始まり） | `warehouse-office.png` | 未着手 |
| 8 | hot-servers | 第2章 | 夏の夜の北京の計算機室 | `hot-servers.png` | 未着手 |
| 9 | launch-stage | 第4章 | ライバル企業の発表会場 | `launch-stage.png` | 未着手 |
| 10 | situation-room | 第10章 | 危機管理室の画面 | `situation-room.png` | 未着手 |
| 11 | zone-summer | 第6章 | 夏の夕焼けの開発区 | `zone-summer.png` | 未着手 |
| 12 | robot-factory | 第8章 | 自動車工場のロボット | `robot-factory.png` | 未着手 |
| 13 | strait-map | 第21章 | 海峡の地図（危機の夜） | `strait-map.png` | 未着手 |
| 14 | silent-room | 第21章 | 夜明け前の危機管理室 | `silent-room.png` | 未着手 |
| 15 | year-end | 第22章 | 雪の年末の街 | `year-end.png` | 未着手 |
| 16 | genius-nation | 第23章 | 果てしないデータセンター | `genius-nation.png` | 未着手 |
| 17 | second-night | 第28章 | 7年後の雨の夜のヴォス | `second-night.png` | 未着手 |
| 18 | factory-plain | 第29章 | 地平線まで続く工場の灯り | `factory-plain.png` | 未着手 |
| 19 | handover-conference | 第30章 | 国際会議の画面 | `handover-conference.png` | 未着手 |
| 20 | world-strait | 第32章 | 世界：海峡の戦争 | `world-strait.png` | 未着手 |
| 21 | world-stop | 第32章 | 世界：大停止 | `world-stop.png` | 未着手 |
| 22 | world-tianheng | 第32章 | 世界：天衡の世界 | `world-tianheng.png` | 未着手 |
| 23 | world-meridian | 第32章 | 世界：メリディアンの独走 | `world-meridian.png` | 未着手 |
| 24 | world-exit_bio | 第32章 | 世界：人類の退場　静かな感染 | `world-exit_bio.png` | 未着手 |
| 25 | world-exit_mfg | 第32章 | 世界：人類の退場　鉄の行進 | `world-exit_mfg.png` | 未着手 |
| 26 | world-exit_infra | 第32章 | 世界：人類の退場　灯りが消える | `world-exit_infra.png` | 未着手 |
| 27 | world-replace | 第32章 | 世界：置き換え | `world-replace.png` | 未着手 |
| 28 | world-golden | 第32章 | 世界：黄金の樽 | `world-golden.png` | 未着手 |
| 29 | world-handover | 第32章 | 世界：2040年の引き渡し | `world-handover.png` | 未着手 |
| 30 | world-century | 第32章 | 世界：アメリカの世紀 | `world-century.png` | 未着手 |
| 31 | world-thinice | 第32章 | 世界：薄氷の安全 | `world-thinice.png` | 未着手 |
| 32 | world-committee | 第32章 | 世界：委員会の世界 | `world-committee.png` | 未着手 |
| 33 | world-nation | 第32章 | 世界：国家の超知能 | `world-nation.png` | 未着手 |
| 34 | world-ceo | 第32章 | 世界：CEOの王国 | `world-ceo.png` | 未着手 |
| 35 | world-stars | 第32章 | 世界：星々へ | `world-stars.png` | 未着手 |
| 36 | world-compressed | 第32章 | 世界：圧縮された世紀 | `world-compressed.png` | 未着手 |
| 37 | world-abundance | 第32章 | 世界：豊かさの洪水 | `world-abundance.png` | 未着手 |
| 38 | world-alliance | 第32章 | 世界：民主主義の同盟 | `world-alliance.png` | 未着手 |

### 動画の指示文

| キー | 指示文 |
| --- | --- |
| eve-skyline | `A very slow push-in toward the glowing top floors of the tower. Rain falls steadily, city lights shimmer in the wet street, a few distant windows flicker. Buildings keep their exact shape. No people, No text, no sound. 6 seconds.` |
| leak-news | `Almost still. Only the light from the TV changes, flickering softly across the man's back as the news footage plays. Rain runs down the window. He does not move or turn around. No readable text, no sound. 6 seconds.` |
| committee | `Almost still. The blue light of the wall screen pulses very faintly, rain streams down the windows, and one person slowly turns a page. The camera drifts forward very slightly. Faces stay in shadow. No text, no sound. 6 seconds.` |
| committee-annex | `Almost still. The bare bulb sways slightly on its cord and its light flickers once; dust floats in the light; one person slowly turns a page. Faces stay in shadow. No text, no sound. 6 seconds.` |
| snow-zone | `Almost still. Snow keeps falling, steam drifts from the cooling towers, the red aviation lights blink slowly. The single lit window stays lit. No people, No text, no sound. 6 seconds.` |
| dawn-highway | `The convoy drives slowly away from the camera toward the sunrise. Mist moves gently over the hills, reflections shimmer on the wet road. No people, No text, no sound. 6 seconds.` |
| warehouse-office | `Almost still. Spring sunlight shifts slowly across the concrete floor as a cloud passes; dust floats in the light beams; monitor screens glow. The kingfisher mural and the people stay unchanged. No text, no sound. 6 seconds.` |
| hot-servers | `Almost still. The standing fans keep turning, small server lights blink, the orange city glow shimmers through the haze in the window. The woman stands still, seen from behind. No text, no sound. 6 seconds.` |
| launch-stage | `Almost still. The stage spotlight sways very slightly, the green screen pulses softly, a few phones glow in the audience. The speaker barely moves. No text, no numbers, no sound. 6 seconds.` |
| situation-room | `Almost still. The wall screens refresh softly and small points of light move slowly across the dark map; the figure in front of the screens does not move. No readable text, no sound. 6 seconds.` |
| zone-summer | `Almost still. Steam drifts slowly from the cooling towers, the sunset light shifts slightly, tiny figures walk from the buses. No text, no sound. 6 seconds.` |
| robot-factory | `The robot arms keep welding with slow showers of sparks. The worker in the foreground does not move. No text, no sound. 6 seconds.` |
| strait-map | `Almost still. Small points of light drift slowly across the dark map of the strait on the wall screens; screen light flickers over the empty chairs. No readable text, no sound. 6 seconds.` |
| silent-room | `Almost still. Only the wall screens flicker slowly on the woman's back, and a faint dawn light grows at the edge of the room. She does not move. No text, no sound. 6 seconds.` |
| year-end | `Snow keeps falling slowly; the TV glow in every window flickers in unison. The camera holds still. No readable text, no sound. 6 seconds.` |
| genius-nation | `A very slow push forward down the endless aisle of servers; countless small lights blink like stars. No people, No text, no sound. 6 seconds.` |
| second-night | `Almost still. Rain runs down the window, the city lights shimmer, the terminal behind him glows. He does not move or turn around. No text, no sound. 6 seconds.` |
| factory-plain | `Almost still. Steam drifts from the distant cooling towers, red aviation lights blink slowly, the factory lights shimmer to the horizon. No people, No text, no sound. 6 seconds.` |
| handover-conference | `Almost still. The small figures on the screens shift slightly as if listening; near the end, a few screens at the edges go dark one by one. Faces stay small and blurred. No text, no sound. 6 seconds.` |
| world-strait | `Almost still. Gray waves move slowly, low clouds drift, the distant warships stay motionless on the horizon. No fire, no smoke, no people, No text, no sound. 6 seconds.` |
| world-stop | `The two inspectors walk slowly down the dark aisle, seen from behind; flashlight beams sweep gently through floating dust. No text, no sound. 6 seconds.` |
| world-tianheng | `Almost still. The golden grid of city lights pulses faintly in a slow rhythm, like a heartbeat. No people, No text, no sound. 6 seconds.` |
| world-meridian | `The crowd crosses the intersection slowly, everyone still looking down at their green-glowing phones; the building screens pulse softly. Faces stay small. No text, no logos, no sound. 6 seconds.` |
| world-exit_bio | `Almost still. Petals drift slowly down onto the empty street and the parked cars; branches sway gently. No people, No text, no sound. 6 seconds.` |
| world-exit_mfg | `Almost still. The factory lights glow steadily; thin snow drifts across the empty highway. No people, no vehicles, No text, no sound. 6 seconds.` |
| world-exit_infra | `Lights flicker back on, district by district, across the snowy city at dusk. The streets stay empty. No people, No text, no sound. 6 seconds.` |
| world-replace | `The automated vehicles and machines move smoothly along the streets; the person on the bench does not move. No text, no sound. 6 seconds.` |
| world-golden | `Almost still. Fountains sparkle, leaves stir in a light breeze, the golden light shimmers on the dome. The people rest and barely move. No text, no sound. 6 seconds.` |
| world-handover | `Almost still. On both sides, the pen moves one short stroke at exactly the same moment; the window light shifts gently in both rooms. Hands keep a natural shape. No readable text, no sound. 6 seconds.` |
| world-century | `Almost still. The sunrise light spreads slowly across the desert data center, the solar fields glitter, a few cars move on the distant highway. No people, No text, no sound. 6 seconds.` |
| world-thinice | `The line of people keeps walking slowly across the ice toward the far shore, seen from behind; fine cracks glint in the dawn light. No text, no sound. 6 seconds.` |
| world-committee | `Almost still. Shadows move slowly behind the frosted glass above the closed doors; the line of light under the doors flickers once. The guard does not move. No text, no sound. 6 seconds.` |
| world-nation | `Almost still. The server lights glow steadily; the uniformed figures stand without moving. No text, no sound. 6 seconds.` |
| world-ceo | `Almost still. Streams of city lights flow slowly along the streets toward the single glowing tower. No people, no text, no logos, no sound. 6 seconds.` |
| world-stars | `The rocket climbs slowly on its bright plume into the dawn sky toward the small red point of Mars; the watchers stand still, seen from behind. No text, no sound. 6 seconds.` |
| world-compressed | `Almost still. The elderly people walk slowly along the garden path, leaves stir in the breeze, light moves on the glass walls. No text, no sound. 6 seconds.` |
| world-abundance | `The small delivery robots roll slowly along the sidewalk; people stroll; leaves sway. No text, no sound. 6 seconds.` |
| world-alliance | `Almost still. The voters wait in line, the warm light from the hall flickers softly, the lights on the distant transmission towers blink. No text, no sound. 6 seconds.` |

## 済んだ場面の指示文（作り直すときだけ使う）

### 1. eve-skyline

```text
A wide establishing shot of downtown San Francisco on a rainy night in October 2027, seen from a street high on a hill. In the foreground, a wet, empty street reflects warm sodium-vapor orange streetlights. Beyond it rise the downtown towers. Slightly right of center stands a fictional modern 38-story glass office tower: only its top few floors glow with cold cyan-blue light, and most other windows in the city are dark because it is late. Far behind, the lights of the Bay Bridge blur in the rain. Low clouds, steady rain, a quiet and tense mood. No people. Cinematic photorealistic film still, deep navy shadows, warm sodium-vapor orange highlights, cold cyan-blue light, subtle film grain, shallow depth of field, 16:9 widescreen. No text, no letters, no logos, no signs, no watermark.
```

### 2. leak-news

```text
Inside a dark executive office on the 38th floor of a San Francisco tower, late in the evening. Seen from behind and slightly to the side: a white American man in his early forties, short dark brown hair graying slightly at the temples, charcoal-navy jacket over a dark open-collar shirt, standing completely still, his face turned away from the camera. He is watching a large wall-mounted TV showing a cable news broadcast: rain-soaked footage of a modern office building entrance at night, with a red breaking-news banner whose writing is blurred and unreadable. The cold blue light of the TV is the only light on him; the room lights are off. Floor-to-ceiling windows covered in raindrops show blurred city lights and the distant Bay Bridge. On the desk, a face-down smartphone glows faintly. Cinematic photorealistic film still, deep navy shadows, warm sodium-vapor orange highlights from the city, cold cyan-blue light from the screen, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no watermark.
```

### 3. committee

```text
A long boardroom table on the 38th floor of a San Francisco tech company at 2 a.m. About ten people sit around it in tense silence: older men and women of mixed ethnicity in conservative dark suits, with papers, laptops and water glasses in front of them. The camera looks down the length of the table over the shoulder of a man in the foreground (short dark brown hair graying at the temples, charcoal-navy jacket), out of focus, his back to us. At the far end sits the chair: a white American woman in her fifties, shoulder-length ash-blonde hair streaked with silver, dark navy suit, very upright. Behind her, a large wall screen glows cold blue, showing only a faint, simple emblem of a kingfisher in flight; she is almost a silhouette against it. One wall is floor-to-ceiling glass with rain and blurred city lights. Faces are small, in shadow, not clearly visible. Cinematic photorealistic film still, deep navy shadows, warm sodium-vapor orange highlights, cold cyan-blue screen light, subtle film grain, shallow depth of field, 16:9 widescreen. No text, no letters, no other logos, no watermark.
```

### 4. committee-annex

```text
A windowless basement meeting room in an old 1960s office building at 2 a.m. Bare concrete walls, exposed pipes, stacked cardboard boxes in the corners, and a single bare incandescent bulb hanging above an old, dusty wooden conference table. About ten people sit around it in tense silence: older men and women of mixed ethnicity in conservative dark suits, with only paper documents in front of them, no laptops. Near the door, an open cardboard box holds everyone's smartphones, screens dark. The camera looks down the length of the table over the shoulder of a man in the foreground (short dark brown hair graying at the temples, charcoal-navy jacket), out of focus, his back to us. At the far end sits the chair: a white American woman in her fifties, shoulder-length ash-blonde hair streaked with silver, dark navy suit, very upright. Faces are small, half in shadow, not clearly visible. Cinematic photorealistic film still, deep navy shadows, warm orange light from the bare bulb, subtle film grain, shallow depth of field, 16:9 widescreen. No text, no letters, no logos, no watermark.
```

### 5. vote

```text
A low, close shot along a long conference table at 6 a.m., after a sleepless night. Several hands are slowly rising into the air at different heights to cast a vote; other hands stay clasped on the table, undecided. All faces are cut off by the top of the frame. On the table: paper cups of cold coffee, documents covered in handwritten notes, pens, a pair of reading glasses. The sleeves are dark suit jackets; the hands belong to older men and women of mixed ethnicity. Dim, tired light; the room itself is out of focus and cannot be identified. Cinematic photorealistic film still, deep navy shadows, warm orange highlights, a cold blue tint, subtle film grain, shallow depth of field, 16:9 widescreen. No text, no letters, no logos, no watermark.
```
