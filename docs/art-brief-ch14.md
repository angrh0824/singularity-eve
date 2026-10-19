# SINGULARITY EVE 一枚絵の指示書（第14章「監督委員会の夜」）

2026-10-18

第14章に入れる一枚絵は、4場面・5枚です。3枚目だけ、委員会を本社で開くか旧館で開くかで2通り作ります。

一枚絵は、文章が画面全体に出る場面（プロローグや委員会）の先頭に、横長で表示されます。いまは絵がないので、文章だけが出ています。

| 枚 | ファイル名 | 描くもの | ゲームで出るところ |
| --- | --- | --- | --- |
| 1 | eve-skyline | 雨の夜のサンフランシスコ | 最初のプロローグ |
| 2 | leak-news | 流出を伝えるニュースと、それを見るヴォスの背中 | プロローグの直後 |
| 3a | committee | 本社38階の役員会議室で、委員会が始まる | 午前2時（本社で開いた場合） |
| 3b | committee-annex | 旧館地下の会議室で、委員会が始まる | 午前2時（旧館で開いた場合） |
| 4 | vote | 委員が手を挙げる | 午前6時の投票 |

## 採用した絵（2026-10-18）

Antigravity が作った候補（`art-src/REPORT.md` に生成の記録）から選び、`tools/art_webp.py` でゲーム用に変換した。

| キー | 採用した候補 | 手を入れたところ | 選んだ理由 |
| --- | --- | --- | --- |
| eve-skyline | eve-skyline-2 | なし | 架空の本社ビルが一棟だけで目立ち、実在の有名なビルがほとんど写っていない |
| leak-news | leak-news-1 | テレビの「BREAKING NEWS」の帯と右上の表示をぼかした | 3枚のうち、実在のニュース局のロゴが入っていない唯一の候補 |
| committee | committee-3 | なし | カワセミの印がいちばん整っていて、雨の窓と肩越しの構図が指示に近い |
| committee-annex | committee-annex-1 | なし | 本社版（committee-3）と構図がそろい、入口のスマートフォンの箱がはっきり写っている（2026-10-19に追加） |
| vote | vote-1 | なし | 顔がほぼ画面の外に切れていて、手の形が自然 |

## Geminiへの頼み方

Gemini は Claude の資料（アーティファクト）を開けないので、このファイルを添付するか、指示文を貼り付けて使います。

Antigravity に任せる場合は、`art-src` フォルダを Antigravity で開き、`art-src/ANTIGRAVITY.md` のとおりに作業させます。指示文はそちらにもすべて入っています（指示文を変えるときは、両方のファイルをそろえて直す）。

1. Gemini で新しいチャットを開き、このファイル（`art-brief-ch14.md`）を添付して、下の「最初に送る文」を送る
2. 続けて、各場面の英語の指示文を「1枚ずつ送る文」に入れて送る。1回に1枚ずつ頼むほうが、指示どおりに描かれやすい
3. 気に入らなければ「うまくいかないとき」の言い方で直してもらう。1場面につき3〜4枚作り、良いものを選ぶ
4. 横長にならないときは「16:9の横長で作り直して」と頼む。それでも横長にならなければ、そのまま保存して Claude に渡してください（Claude が切り出します。大事なものを真ん中に置く構図にしてあるのはそのためです）
5. 添付できないときは、ファイルの名前の最後を `.txt` に変えるか、最初に送る文だけで始めてかまいません

**最初に送る文**

```text
これから、ブラウザゲーム「SINGULARITY EVE」の一枚絵を5枚、1枚ずつ作ります。
添付の指示書が仕様です。特に「全部の絵に共通するルール」と「登場人物の見た目」を守ってください。

・絵は写真のような写実寄りで、横長（16:9）にしてください。
・読める文字、ロゴ、実在の人物の顔は入れないでください。
・私が英語の指示文を送ったら、その内容どおりに画像を1枚作ってください。指示文にないものは足さないでください。
・私が直してほしい点を伝えたら、ほかの部分はなるべく変えずに作り直してください。

準備ができたら「OK」とだけ返してください。
```

**1枚ずつ送る文**（`<ここに英語の指示文>` を、各場面の指示文に置き換える）

```text
次の指示文どおりに、横長（16:9）の画像を1枚作ってください。

<ここに英語の指示文>
```

## 全部の絵に共通するルール

5枚とも「写実寄りの、雨の夜の映画の一場面」にそろえます。色をゲームの画面（濃い紺、街灯のオレンジ、ハルシオンの青）に合わせると、文章の画面になじみます。

- **形**：横長の16:9。ゲームでは上下が少し切れることがあるので、大事なものは真ん中あたりに置く
- **タッチ**：写真のような写実寄り。マップのドット絵とはわざと分ける
- **時代**：2027年の秋。見た目は今とほとんど変わらない。空飛ぶ車やホログラムは出さない
- **光と色**：夜。影は深い紺、明かりは街灯の暖かいオレンジと、画面やモニターの冷たい青。派手な原色は避ける
- **天気**：この夜は一晩じゅう雨。窓がある絵には雨粒を入れる
- **入れないもの**：読める文字、実在の会社のロゴ、実在の人物の顔、日本的なもの。指示文にも、既存の映画やゲームの題名、画家や監督の名前を書かない

文字を入れないのは、画像のAIが文字を崩しやすいためです。ニュースの見出しなどは、ゲームの文章のほうで出します。

各場面の指示文には、次の共通の言葉がすでに入っています。自分で新しい絵を頼むときは、最後にこれを付けてください。

```text
Cinematic photorealistic film still, autumn 2027, rainy night. Deep navy shadows, warm sodium-vapor orange highlights, cold cyan-blue light from screens. Subtle film grain, shallow depth of field, 16:9 widescreen. No text, no letters, no logos, no watermark.
```

Midjourney を使う場合は、指示文の最後に `--ar 16:9` を付けると横長になります。

## 登場人物の見た目

5枚とも、人物の顔ははっきり見せない構図にしています。画像のAIは、絵ごとに同じ人の顔を描くのが苦手で、顔が変わると別人に見えてしまうからです。そのかわり、髪・服・体つきをそろえます。

| 人物 | 立場 | 見た目 | 英語での書き方 |
| --- | --- | --- | --- |
| ダニエル・ヴォス | 主人公。ハルシオンのCEO | 40代前半の白人男性。短い焦げ茶の髪で、こめかみに少し白髪。濃紺のジャケットに黒っぽいシャツ、ネクタイなし | a white American man in his early forties, short dark brown hair graying slightly at the temples, charcoal-navy jacket over a dark open-collar shirt, no tie |
| ヴィクトリア・ケイン | 大統領補佐官。委員会の議長 | 50代の白人女性。肩までの銀色まじりの金髪、濃紺のスーツ。背筋がまっすぐ | a white American woman in her fifties, shoulder-length ash-blonde hair streaked with silver, dark navy suit, very upright posture |
| ギデオン・ウォード | 最高研究責任者 | 50代の白人男性。砂色の金髪、セーターの上に灰色のジャケット | a white American man in his fifties, sandy blond hair, gray blazer over a sweater |
| マヤ・オカフォー | アラインメント責任者 | 30代後半のナイジェリア系アメリカ人女性。黒髪を頭の上で丸くまとめ、白っぽいシャツに青い社員証のストラップ | a Nigerian-American woman in her late thirties, natural black hair in a high puff, light gray shirt, blue ID lanyard |
| ほかの委員 | 取締役会の3人、政府の5人（ケインを含む） | 年配の男女。地味なスーツ。人種はさまざま | older men and women of mixed ethnicity in conservative dark suits |

髪と服の色は、マップのドット絵の人物に合わせてあります。年齢と顔だちはこの指示書で初めて決めたものなので、イメージと違うときは変えてください。

この先、顔をはっきり描く絵を作るときは、先に人物ごとの「基準の絵」を1枚ずつ作り、それを参考画像として画像のAIに渡します。多くの画像のAIは、参考画像を受け取れます。

## 1枚目　eve-skyline（プロローグ）

物語の最初に出る絵です。2027年10月14日の雨の夜、この街の一室で世界の行方が決まろうとしている、という空気を一枚で伝えます。

**構図**

- 坂の上の通りから見下ろす、雨の夜のサンフランシスコ中心部
- 真ん中やや右に、架空の高層ビル（ハルシオン本社、38階建て）。上の数階だけが冷たい青に光り、下の階はほとんど暗い
- 手前は、街灯のオレンジを映す濡れた道。奥にベイブリッジの灯りがにじむ
- 人物は入れない

**指示文**

```text
A wide establishing shot of downtown San Francisco on a rainy night in October 2027, seen from a street high on a hill. In the foreground, a wet, empty street reflects warm sodium-vapor orange streetlights. Beyond it rise the downtown towers. Slightly right of center stands a fictional modern 38-story glass office tower: only its top few floors glow with cold cyan-blue light, and most other windows in the city are dark because it is late. Far behind, the lights of the Bay Bridge blur in the rain. Low clouds, steady rain, a quiet and tense mood. No people. Cinematic photorealistic film still, deep navy shadows, warm sodium-vapor orange highlights, cold cyan-blue light, subtle film grain, shallow depth of field, 16:9 widescreen. No text, no letters, no logos, no signs, no watermark.
```

**うまくいかないとき**

- ビルに会社名や看板の文字が出た → 作り直すか、「その文字を消して」と頼む
- 街じゅうが明るすぎる → 「most windows dark, very late at night」を強める

## 2枚目　leak-news（プロローグの直後）

オカフォーの社内メモが漏れたことを、ヴォスがニュースで知る場面です。顔は見せず、動かない背中で事態の重さを伝えます。

**構図**

- 明かりを消した38階のCEO室。ヴォスを斜め後ろから写し、顔は見えない
- 壁の大きなテレビにニュース番組。雨に濡れた本社の玄関の映像と、赤い速報の帯（文字は読めない）
- テレビの青い光だけがヴォスを照らす
- 床から天井までの窓に雨粒。外にはにじんだ夜景とベイブリッジ
- 机の上で、伏せたスマートフォンが光っている（このあと、オカフォーたちから連絡が来る）

**指示文**

```text
Inside a dark executive office on the 38th floor of a San Francisco tower, late in the evening. Seen from behind and slightly to the side: a white American man in his early forties, short dark brown hair graying slightly at the temples, charcoal-navy jacket over a dark open-collar shirt, standing completely still, his face turned away from the camera. He is watching a large wall-mounted TV showing a cable news broadcast: rain-soaked footage of a modern office building entrance at night, with a red breaking-news banner whose writing is blurred and unreadable. The cold blue light of the TV is the only light on him; the room lights are off. Floor-to-ceiling windows covered in raindrops show blurred city lights and the distant Bay Bridge. On the desk, a face-down smartphone glows faintly. Cinematic photorealistic film still, deep navy shadows, warm sodium-vapor orange highlights from the city, cold cyan-blue light from the screen, subtle film grain, shallow depth of field, 16:9 widescreen. No readable text, no logos, no watermark.
```

**うまくいかないとき**

- テレビの文字がはっきり出た → 「テレビの画面をもっとぼかして」と頼む
- 顔がこちらを向いた → 「seen from behind, face not visible」を指示文の頭に移す

## 3枚目　committee と committee-annex（委員会の開会）

午前2時、監督委員会が始まる場面です。プレイヤーが旧館の地下をネットワークから切り離したかどうかで場所が変わるので、2枚作ります。どちらも、ヴォスの肩越しに長い机の奥を見る同じ構図にそろえます。

部屋には10人：取締役会の3人、政府の5人、ギデオン、ヴォス。いちばん奥に、議長のケインが座ります。

### 3a　committee（本社38階の役員会議室）

- 手前にヴォスの肩と後頭部（ぼけている）。視線は机の奥へ
- 奥の端にケイン。後ろの壁の大きなスクリーンが青く光り、ハルシオンのカワセミの印がうっすら浮かぶ。ケインはほとんど影になる
- 片側は床から天井までの窓。雨と夜景
- 机には資料、ノートパソコン、水のグラス

```text
A long boardroom table on the 38th floor of a San Francisco tech company at 2 a.m. About ten people sit around it in tense silence: older men and women of mixed ethnicity in conservative dark suits, with papers, laptops and water glasses in front of them. The camera looks down the length of the table over the shoulder of a man in the foreground (short dark brown hair graying at the temples, charcoal-navy jacket), out of focus, his back to us. At the far end sits the chair: a white American woman in her fifties, shoulder-length ash-blonde hair streaked with silver, dark navy suit, very upright. Behind her, a large wall screen glows cold blue, showing only a faint, simple emblem of a kingfisher in flight; she is almost a silhouette against it. One wall is floor-to-ceiling glass with rain and blurred city lights. Faces are small, in shadow, not clearly visible. Cinematic photorealistic film still, deep navy shadows, warm sodium-vapor orange highlights, cold cyan-blue screen light, subtle film grain, shallow depth of field, 16:9 widescreen. No text, no letters, no other logos, no watermark.
```

### 3b　committee-annex（旧館地下2階の会議室）

- 築60年の建物の、窓のない地下の会議室。コンクリートの壁、むき出しの配管、隅に積まれた段ボール
- ほこりをかぶった古い木の机。明かりは天井の裸電球ひとつ
- 資料は紙だけで、ノートパソコンはない
- 入口の段ボール箱に、全員のスマートフォンが入っている（本文にあるとおり）
- ヴォスとケインの位置は3aと同じ

```text
A windowless basement meeting room in an old 1960s office building at 2 a.m. Bare concrete walls, exposed pipes, stacked cardboard boxes in the corners, and a single bare incandescent bulb hanging above an old, dusty wooden conference table. About ten people sit around it in tense silence: older men and women of mixed ethnicity in conservative dark suits, with only paper documents in front of them, no laptops. Near the door, an open cardboard box holds everyone's smartphones, screens dark. The camera looks down the length of the table over the shoulder of a man in the foreground (short dark brown hair graying at the temples, charcoal-navy jacket), out of focus, his back to us. At the far end sits the chair: a white American woman in her fifties, shoulder-length ash-blonde hair streaked with silver, dark navy suit, very upright. Faces are small, half in shadow, not clearly visible. Cinematic photorealistic film still, deep navy shadows, warm orange light from the bare bulb, subtle film grain, shallow depth of field, 16:9 widescreen. No text, no letters, no logos, no watermark.
```

**うまくいかないとき**

- 人数が合わない → 8〜12人に見えれば十分。そのままでよい
- カワセミの印が崩れた（3a） → 「a blank, glowing blue screen」に変える
- 顔がはっきり描かれた → 「faces in deep shadow, seen from a distance」を足す

## 4枚目　vote（午前6時の投票）

結末を決める評決の場面です。本社でも旧館でも使えるように、部屋がわからないほど寄った「手」だけの絵にします。何人が手を挙げるかはプレイによって変わるので、数ははっきりさせません。

**構図**

- 長い机の上を、低い位置から寄って写す
- 何本かの手がゆっくり挙がりかけている。ほかの手は、迷ったまま机の上で組まれている
- 顔は画面の上で切れて見えない
- 一晩たった机：冷めたコーヒーの紙コップ、書き込みだらけの資料、ペン、老眼鏡
- 明かりは弱く、眠らなかった夜の疲れが漂う

**指示文**

```text
A low, close shot along a long conference table at 6 a.m., after a sleepless night. Several hands are slowly rising into the air at different heights to cast a vote; other hands stay clasped on the table, undecided. All faces are cut off by the top of the frame. On the table: paper cups of cold coffee, documents covered in handwritten notes, pens, a pair of reading glasses. The sleeves are dark suit jackets; the hands belong to older men and women of mixed ethnicity. Dim, tired light; the room itself is out of focus and cannot be identified. Cinematic photorealistic film still, deep navy shadows, warm orange highlights, a cold blue tint, subtle film grain, shallow depth of field, 16:9 widescreen. No text, no letters, no logos, no watermark.
```

**うまくいかないとき**

- 指の数や形がおかしい → 画像のAIは手が苦手です。多めに作って、指が自然なものを選ぶ
- 顔が入ってしまう → 「no faces, cropped at the shoulders」を足す

## 動かしたい場合（任意）

できた一枚絵を、Veo で6秒ほど動かすこともできます。ゲームは、`public/art/<キー>.mp4` があれば、静止画の代わりに動画を流します（2026-10-20から。音なし）。動画のもとにする絵は、採用した候補から文字を消した `art-src/<キー>.png` です。全章の動画の一覧と指示文は `art-src/ANTIGRAVITY.md` にあります。

Veo の「画像から動画を作る」機能に一枚絵を渡し、下の指示文を添えます。大きく動かすと人や建物の形が崩れやすいので、カメラはゆっくり、動きは小さくします。音はゲームのほうで鳴らすので、動画には入れません。

| 絵 | 向き不向き | 動き |
| --- | --- | --- |
| eve-skyline | いちばん向いている | 雨と街の灯り、ビルへゆっくり寄る |
| committee | 向いている | スクリーンの光と窓の雨 |
| committee-annex | 向いている | 揺れる裸電球と、光の中のほこり |
| leak-news | どちらでも | テレビの光のちらつきだけ |
| vote | 向かない | 手が崩れやすいので、静止画のまま |

**eve-skyline**

```text
A very slow push-in toward the glowing top floors of the tower. Rain falls steadily, city lights shimmer in the wet street, a few distant windows flicker. Buildings keep their exact shape. No people, no text, no sound. 6 seconds.
```

**committee**

```text
Almost still. The blue light of the wall screen pulses very faintly, rain streams down the windows, and one person slowly turns a page. The camera drifts forward very slightly. Faces stay in shadow. No text, no sound. 6 seconds.
```

**committee-annex**

```text
Almost still. The bare bulb sways slightly on its cord and its light flickers once; dust floats in the light; one person slowly turns a page. Faces stay in shadow. No text, no sound. 6 seconds.
```

**leak-news**

```text
Almost still. Only the light from the TV changes, flickering softly across the man's back as the news footage plays. Rain runs down the window. He does not move or turn around. No readable text, no sound. 6 seconds.
```

## 出来上がった絵の渡し方

選んだ絵を下のファイル名で保存し、Claude に「置いた」と伝えてください。ゲーム用の形式への変換や大きさの調整は、Claude が行います。

- **置き場所**：`C:\Users\asuki\.dev\singularity-eve\art-src\`。ここに置いた元の絵は GitHub には上げず、ゲーム用に軽くしたものだけを公開します。別の場所に置いた場合は、その場所を教えてください
- **形式**：PNG か JPEG。画像のAIから保存したままで大丈夫です
- **大きさ**：横1920×縦1080ピクセル以上が理想。横1280あれば使えます
- **ファイル名**：`eve-skyline`、`leak-news`、`committee`、`committee-annex`、`vote`（例：`committee.png`）
- **候補が複数あるとき**：`committee-1.png`、`committee-2.png` のように番号を付ける。Claude がゲームの画面に入れて見比べられます
- **動画**：MP4 で、同じファイル名（例：`eve-skyline.mp4`）

**控えておくこと**：商用で出す予定なので、使ったサービスの利用規約で、作った画像を商用に使えるか確かめてください。絵ごとに、使ったサービスの名前と作った日をメモしておくと、あとでクレジットを書くときに困りません。
