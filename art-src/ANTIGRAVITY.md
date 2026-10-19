# 作業指示：SINGULARITY EVE の一枚絵と動画（依頼の一覧）

このファイルは、Antigravity のエージェントへの作業指示です。ゲームの章が増えるたびに、Claude が下の「依頼の一覧」に新しい場面を足していきます。作業を頼まれたら、毎回このファイルを上から読み直してください。

## 1回の作業の進め方

1. 「依頼の一覧」を上から見て、状態が「未着手」の場面を順に選ぶ。このフォルダに、その場面の候補（`<キー>-1.png` など）がすでに3枚ある場面は、済んでいるので飛ばす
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
6. 横長の16:9で作る。大きさを指定できるなら、横1920×縦1080ピクセル以上にする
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
| 6 | snow-zone | 第9章 | 雪の夜の開発区。窓がひとつだけ灯る研究棟 | 未着手 |
| 7 | situation-room | 第10章 | 危機管理室。壁一面の画面と、その前に立つ議長 | 未着手 |
| 8 | research-floor | 第11章 | 昼の研究フロア。手を止めた研究者たち | 未着手 |
| 9 | audit-graph | 第12章 | 安全性ラボ。ひとかたまりだけ沈んだグラフ | 未着手 |
| 10 | twin-graphs | 第13章 | 夕方の研究室。そっくりな二つのグラフ | 未着手 |
| 11 | dawn-highway | 第15章 | 夜明けの高速道路と、南へ走る黒い車列 | 未着手 |

保存するファイル名は `<キー>-1.png`、`<キー>-2.png`、`<キー>-3.png`。

## 1枚ごとの確かめ方

保存する前に、生成した画像を自分で見て、次を確かめてください。

- 横長（16:9）になっているか
- 読める文字（どの国の言葉でも）、ロゴ、国章や紋章が入っていないか（ぼやけて読めないものはかまわない）
- 人物の顔がはっきり描かれていないか。どの場面も、顔は小さいか、影の中か、後ろ向きか、画面の外にある
- 手や指の形がおかしくないか
- その場面の「構図」に合っているか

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
| ほかの人々 | men and women of mixed ethnicity in conservative dark suits |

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

## 報告

作業が終わるたびに、このフォルダの `REPORT.md` の最後に書き足してください。商用で使うときの記録になります。

- 作業した日
- 画像の生成に使った道具とモデルの名前（Antigravity の画面に出ている名前のまま）
- ファイルごとに：使った指示文（そのまま／「うまくいかないとき」の言葉を足した）、作り直した回数、気になった点
- 上限で止まった場合は、どこまで作ったか

最後にユーザーへ、作ったファイルの一覧と、次の一文を伝えてください。

> 候補ができました。Claude にレビューを頼んでください。

## 動画（ユーザーから「動画も作って」と言われたときだけ）

番号のない `<キー>.png`（ユーザーが選んだ絵）がある場面について、その絵をもとに動画を作ります。選ばれた絵がない場面は作りません。動画も1回の作業の15枚に数えるかどうかは、道具の上限に従ってください。

- 長さは6秒前後。横長16:9。音は入れない
- カメラはゆっくり、動きは小さく。人や建物の形が崩れたものは保存しない
- 保存するファイル名は `<キー>.mp4`（すでにあれば `<キー>-2.mp4`）
- vote は動画にしない（手の形が崩れやすいため）
- 絵から動画を作る道具が使えないときは、作らずに、報告にそう書く

| キー | 指示文 |
| --- | --- |
| eve-skyline | `A very slow push-in toward the glowing top floors of the tower. Rain falls steadily, city lights shimmer in the wet street, a few distant windows flicker. Buildings keep their exact shape. No people, no text, no sound. 6 seconds.` |
| leak-news | `Almost still. Only the light from the TV changes, flickering softly across the man's back as the news footage plays. Rain runs down the window. He does not move or turn around. No readable text, no sound. 6 seconds.` |
| committee | `Almost still. The blue light of the wall screen pulses very faintly, rain streams down the windows, and one person slowly turns a page. The camera drifts forward very slightly. Faces stay in shadow. No text, no sound. 6 seconds.` |
| committee-annex | `Almost still. The bare bulb sways slightly on its cord and its light flickers once; dust floats in the light; one person slowly turns a page. Faces stay in shadow. No text, no sound. 6 seconds.` |
| snow-zone | `Almost still. Snow keeps falling, steam drifts from the cooling towers, the red aviation lights blink slowly. The single lit window stays lit. No people, no text, no sound. 6 seconds.` |
| dawn-highway | `The convoy drives slowly away from the camera into the sunrise. Mist moves gently over the hills, reflections shimmer on the wet road. No people, no text, no sound. 6 seconds.` |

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
