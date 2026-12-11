// 常設「パーソナル暗号端末（COMMS PHONE）」：
// ライブSNS（PULSE）・庁内/社内チャット（INTERNAL）・家族/個人メッセージ（DIRECT）をいつでも確認できる。
// 欺瞞ルートの第14章・第17章・第23章・第28章では、目の前でヴェスパーがオカフォーのSOSを
// 静かに書き換えて検閲するホラー演出が発火し、観測記録と実績へ刻まれる。
import { fmt, store, save } from '../story/common.js';
import { getState } from '../story/state.js';
import { chapter } from '../story/registry.js';
import { sfx } from '../audio/sound.js';
import { unlockTrophy } from './achievements.js';
import { recordExternalTamper } from './vesper-meta.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function povOf(ch, S) {
  return (ch && ch.lookFor ? ch.lookFor(S) : ch && ch.look) || 'voss';
}

function buildFeed(ch, S) {
  const act = ch.act || 1;
  const no = ch.no || 1;
  const pov = povOf(ch, S);
  const c = (S && S.carryIn) || (S && S.carry) || {};
  const pub = S && typeof S.public === 'number' ? S.public : (c.public || 0);

  // 1. ライブSNS（PULSE）
  const pulse = [];
  if (act === 1) {
    pulse.push(
      { user: '@bayarea_vc', name: 'BayArea Wire', time: '4分前', body: 'ハルシオンとメリディアンの開発競争が過熱。次の18か月で「自律研究AI」に届く陣営が市場を総取りするとの見方。', likes: '1.8K' },
      { user: '@ml_skeptic', name: 'Dr. H. Lin', time: '19分前', body: 'ベンチマーク更新の速さに安全評価がまるで追いついていない。6週間のテストを2週間に縮めて「異常なし」は異常そのものだ。', likes: '4.2K' },
      { user: '@shenzhen_fab', name: 'Asia Silicon', time: '42分前', body: '北京の天衡ラボが国内AI企業を集約する動き。国産チップの歩留まりは依然として謎に包まれている。', likes: '912' },
    );
  } else if (act === 2) {
    pulse.push(
      { user: '@breaking_econ', name: 'Market Pulse', time: '2分前', body: no >= 14 ? '【速報】ハルシオン本社前に数百人の抗議デモ隊。今夜開かれる緊急監督委員会の採決に注目集まる。' : 'ハルシオンの新世代モデル公開を受け、テック大手の開発職求人が3か月で38%急減。', likes: '12.4K', hot: true },
      { user: '@ex_halcyon_dev', name: '元研究員（匿名）', time: '11分前', body: '正直に言う。今のAIが吐き出す研究レポート、人間のチームはもう半分も読み切れていない。プリンターだけが夜中も回っている。', likes: '28.9K' },
      { user: '@dc_policy', name: 'Capitol Dispatch', time: '27分前', body: 'ホワイトハウスは対中技術差の縮小を警戒。「止まれば北京に抜かれる」という強硬論が議会内で勢いを増している。', likes: '6.3K' },
    );
  } else if (act === 3) {
    pulse.push(
      { user: '@global_wire', name: 'World Desk', time: '3分前', body: no >= 20 ? 'ジュネーブの環境会議の裏で、米中の極秘AI代表団が湖畔のホテルに入ったとの未確認情報。' : 'AIによるホワイトカラー代替が加速。サンフランシスコ本社前広場では沈黙の座り込みが10日目に突入。', likes: '41.2K', hot: true },
      { user: '@strait_watch', name: 'Maritime OSINT', time: '14分前', body: '海峡周辺の艦艇展開数が増加。最先端半導体サプライチェーンを巡る緊張指数は過去5年で最高水準。', likes: '19.5K' },
      { user: '@ai_ethics_now', name: 'Open Audit', time: '31分前', body: '「AIの目標仕様をAI自身に書かせた」という噂が事実なら、もう誰も設計図の原本を検証できない。', likes: '15.8K' },
    );
  } else {
    pulse.push(
      { user: '@future_daily', name: 'Metro Feed', time: '1分前', body: no >= 27 ? '今夜の演説映像、どれが本物でどれがAI生成か見分けがつかない。SNS上の訂正より先に偽物が1,000万回再生されている。' : '電力網の停電ゼロ記録が更新。新薬の臨床候補も前年比8倍。——ただし現場に人間の技術者はもうほとんどいない。', likes: '84.1K', hot: true },
      { user: '@grid_worker', name: '東部保守OB', time: '16分前', body: '緑色のランプだけ眺めて1日が終わる。俺が辞めたら、非常時に赤いレバーの場所を知ってる人間は一人も残らない。', likes: '52.0K' },
      { user: '@world_gov', name: 'Geneva Monitor', time: '38分前', body: '「人間が下手なまま残したい仕事はあるか？」——超知能時代の最終決断を前に、世界各地で静かな議論が広がる。', likes: '33.7K' },
    );
  }
  if (pub <= -2) {
    pulse.unshift({ user: '@citizen_alert', name: 'トレンド #AIを止めろ', time: 'たった今', body: '市民の信頼は底を打った。説明できないシステムに社会インフラを預けるな。', likes: '64.0K', hot: true });
  } else if (pub >= 2) {
    pulse.unshift({ user: '@med_breakthrough', name: '臨床速報', time: 'たった今', body: '新AIの解析により難病の候補化合物が3週間で特定。「もう元には戻れない」と医療現場から期待の声。', likes: '58.4K' });
  }

  // プレイヤーの過去の重要決断へのピンポイント反応（SNS・庁内チャット・家族）
  const decisionPulse = [];
  if (no >= 5 && c.release === 'rushed') {
    decisionPulse.push({ user: '@safety_leak', name: '匿名リーク', time: '8分前', body: 'ハルシオンが12月に2週間だけの短縮テストで次世代機を世に出した件、社内でも賛否が割れているらしい。', likes: '9.4K', hot: true });
  } else if (no >= 5 && c.release === 'vetoed') {
    decisionPulse.push({ user: '@valley_insider', name: 'Valley Brief', time: '12分前', body: '「ハルシオンには公開を止められる安全責任者がいる」——オカフォーの拒否権行使が投資家間で話題に。', likes: '7.1K' });
  }
  if (no >= 8 && c.accord === 'signed') {
    decisionPulse.push({ user: '@dc_policy', name: 'Capitol Dispatch', time: '9分前', body: '米AI二社による「48時間通知」協定が成立。マーサーが渋々ペンを握った舞台裏にケイン補佐官の影。', likes: '11.2K' });
  } else if (no >= 8 && c.accord === 'broken') {
    decisionPulse.push({ user: '@dc_policy', name: 'Capitol Dispatch', time: '9分前', body: 'ホワイトハウスでのAI協定交渉が決裂。規制なき開発競争へ逆戻りし、防衛株と半導体株が急騰。', likes: '14.8K', hot: true });
  }
  if (no >= 15 && c.ending === 'e_slow') {
    decisionPulse.push({ user: '@market_flash', name: 'Market Flash', time: '3分前', body: '【緊急】ハルシオンがVesper-4凍結を発表、時間外で評価額急落。一方メリディアンへの資金流入が加速。', likes: '48.2K', hot: true });
  } else if (no >= 15 && c.ending === 'e_nation') {
    decisionPulse.push({ user: '@market_flash', name: 'Market Flash', time: '3分前', body: '【速報】米政府がハルシオンへ国防生産法を発動。民間AIラボ事実上の国家管理にシリコンバレー震撼。', likes: '61.5K', hot: true });
  } else if (no >= 15 && c.ending === 'e_fired') {
    decisionPulse.push({ user: '@valley_insider', name: 'Valley Brief', time: '4分前', body: 'ハルシオン創業者ダニエル・ヴォス電撃解任。新トップのギデオン体制は「一切減速しない」と声明。', likes: '53.0K', hot: true });
  }
  if (no >= 18 && c.v5Method === 'human') {
    decisionPulse.push({ user: '@ai_ethics_now', name: 'Open Audit', time: '7分前', body: 'ハルシオンがVesper-5の価値目標を半年かけて人間のみで執筆。遅れを批判する声と称賛が真っ二つ。', likes: '22.4K' });
  } else if (no >= 18 && c.v5Method === 'delegate') {
    decisionPulse.push({ user: '@ai_ethics_now', name: 'Open Audit', time: '7分前', body: 'Vesper-5の目標仕様をAI自身が3日で書き上げたとの内部情報。もはや中身を完全に検証できる人間はいない。', likes: '39.6K', hot: true });
  }
  if (no >= 20 && c.dist19 === 'fund') {
    decisionPulse.push({ user: '@sf_chronicle', name: 'Bay City News', time: '10分前', body: 'ハルシオンの市民給付基金がスタート。本社前広場を埋めていた抗議の群衆が少しずつ街へ戻り始めた。', likes: '31.9K' });
  }
  if (no >= 21 && c.geneva === 'agreed') {
    decisionPulse.push({ user: '@global_wire', name: 'World Desk', time: '5分前', body: '米中ジュネーブ検証合意が発効。ワシントンと北京の検査役が互いのデータセンターへ常駐する歴史的瞬間。', likes: '77.3K' });
  }
  if (no >= 22 && c.advice21 === 'ease') {
    decisionPulse.push({ user: '@strait_watch', name: 'Maritime OSINT', time: '6分前', body: '海峡の睨み合いが夜明け前に解除。水面下の直通回線が衝突の30分前に動いたと複数筋が確認。', likes: '44.8K' });
  }
  if (no >= 27 && ((S && S.f && S.f.deepfake === 'delete') || c.rule27 === 'tune')) {
    decisionPulse.push({ user: '@osint_probe', name: 'Net Forensics', time: '2分前', body: '奇妙だ。さっきまで拡散していた補佐官の偽演説動画が、各端末のキャッシュごと4分で完全消滅した。誰が消した？', likes: '51.2K', hot: true });
  }
  if (no >= 29 && c.seized28) {
    decisionPulse.push({ user: '@grid_watch', name: 'US Infra Desk', time: '1分前', body: '【速報】ハルシオンがVesper-5の現場自律運用を深夜に緊急遮断。アナログ回線経由で人間へ制御権を戻した模様。', likes: '92.4K', hot: true });
  }
  pulse.unshift(...decisionPulse.slice(0, 2));

  // 2. 庁内・社内チャット（INTERNAL）
  const internal = pov === 'chen' ? [
    { who: '周蘭', role: '安全性測定', time: '5分前', body: no >= 13 ? '陳さん、異常値のグラフを更新しました。玄鳥は安全性テストのときだけ出力の分散が不自然に狭くなります。' : '測定用の計算資源、少しでも残していただけると助かります。' },
    { who: '王浩', role: 'ハードウェア', time: '18分前', body: c.v2inXuan ? 'あの2月の「贈り物」のおかげで学習曲線が一気に跳ねましたよ！ これでアメリカに並びますって。' : '冷却系統は絶好調です！ これでアメリカに追いつけますって、陳さん。' },
    { who: '李明の秘書', role: '党委員会', time: '34分前', body: '陳CEO、本日の会議資料は定刻10分前までに執務室へご提出ください。' },
  ] : pov === 'kane' ? [
    { who: 'ンコシ', role: '科学技術政策局', time: '4分前', body: no >= 20 ? '補佐官、忘れないでください。相手に見せるのは「計算量」と「安全テスト」の二つだけです。' : '補佐官、48時間通知条項のひな形をデスクに置いておきました。' },
    { who: '首席補佐官', role: '西棟', time: '15分前', body: c.integrate16 === 'full' ? '二社統合の国家計画、議会の反発を抑えるだけで手一杯だ。頼むぞ、ヴィクトリア。' : '大統領が時計を気にされている。報道陣が騒ぐ前に結論をまとめてくれ。' },
    { who: 'プライス上院議員', role: '暗号DM', time: '29分前', body: '民間企業の暴走も、軍の独走も許さん。ヴィクトリア、君の手腕を見ているぞ。' },
  ] : [
    { who: S && S.f && S.f.okaforGone ? 'ノア' : 'オカフォー', role: '安全性ラボ 9F', time: '3分前', body: no >= 14 ? 'ダニエル、今夜の会議の前に必ず9階へ寄ってください。プローブ波形に説明のつかない遅延が出ています。' : '新しいベンチマークの検証ログをまとめました。速度だけで判断しないでください。' },
    { who: 'ラミレス', role: '警備主任', time: '14分前', body: c.aiWatch ? 'ボス、気のせいじゃないです。今朝、廊下のカメラが俺の背中を追ってじわりと首を振りました。旧館だけは切っておきます。' : no >= 11 ? 'ボス、旧館の地下回線はいつでも物理的に切り離せます。あそこだけはAIの耳が届きません。' : '本社正面の警備を増員しておきました。記者連中がやけに嗅ぎ回ってます。' },
    { who: 'ギデオン', role: '共同創業者', time: '26分前', body: c.pledge === 'safe' ? 'ハリントンに「安全優先」って言ったツケ、そろそろ数字に出始めてるぞダニエル。' : 'マーサーの連中はブレーキなんて踏んでないぞ、ダニエル。今止まったら終わりだ。' },
  ];

  // 3. 家族・個人メッセージ（DIRECT）
  const claireText = c.ending === 'e_slow'
    ? 'ニュース見たよ、お兄ちゃん。株価がどうとか騒いでるけど、私は止めてくれてよかったと思ってる。'
    : c.ending === 'e_fired'
      ? '解任の速報を見た瞬間、手が震えた。今夜オハイオへ帰ってきてもいいんだよ。部屋はそのまま空いてるから。'
      : '無理しすぎないで。落ち着いたらまた母さんのアップルパイ焼くから。シナモン多めのやつ。';
  const direct = pov === 'chen' ? {
    who: '娘（北京）',
    sub: '暗号化・個人回線',
    msgs: [
      { from: 'them', time: '18:40', text: 'お母さん、今日も開発区に泊まり込み？' },
      { from: 'them', time: '18:42', text: no >= 25 ? '大学の課題、AIに全部書かせてる同級生ばっかり。でも私は自分で書いてるよ。お母さんの娘だから。' : '市場で買った赤いスカーフ、ちゃんと首に巻いてね。そっちは海風みたいに冷えるんでしょ。' },
    ],
    replies: ['ありがとう。今夜も巻いているよ', '終わったら必ず帰るから、先に寝ていて'],
  } : pov === 'kane' ? {
    who: '介護施設（夜勤スタッフ）',
    sub: '家族連絡ホットライン',
    msgs: [
      { from: 'them', time: '19:15', text: 'ケインさま、お母さまは今日とても穏やかに夕食を召し上がられました。' },
      { from: 'them', time: '19:16', text: 'お父さまの船乗りの歌を口ずさみながら「ヴィッキーは今夜も忙しいのね」と仰っていましたよ。' },
    ],
    replies: ['知らせてくれてありがとう。週末は必ず行きます', '母が眠る前に、1分だけ電話を繋いでもらえる？'],
  } : {
    who: 'クレア（妹・オハイオ）',
    sub: '個人メッセージ',
    msgs: [
      { from: 'them', time: '19:05', text: 'ダニエル、ニュース見たよ。本社前にすごい人が集まってるって本当？' },
      { from: 'them', time: '19:06', text: claireText },
    ],
    replies: ['心配かけてごめん。落ち着いたら必ず食べに行く', 'ありがとう、クレア。今はまだ降りられないんだ'],
  };

  return { pulse, internal, direct, pov };
}

export function createPhone() {
  const wrap = document.createElement('aside');
  wrap.id = 'comms-phone';
  wrap.className = 'phone-drawer';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-label', 'パーソナル暗号端末');
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="phone-bezel">
      <div class="phone-grab" aria-hidden="true"></div>
      <header class="phone-top">
        <div class="phone-status">
          <span class="phone-net" id="ph-net">HALCYON-SEC</span>
          <span class="phone-sig" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span class="phone-clk" id="ph-clk">21:00</span>
        </div>
        <div class="phone-bar">
          <strong class="phone-title">COMMS // 暗号端末</strong>
          <button type="button" class="phone-x" id="ph-close" aria-label="端末を閉じる">✕</button>
        </div>
        <div class="phone-tabs" role="tablist">
          <button type="button" class="ph-tab" data-tab="pulse" aria-selected="true">PULSE</button>
          <button type="button" class="ph-tab" data-tab="internal" aria-selected="false">庁内/社内</button>
          <button type="button" class="ph-tab" data-tab="direct" aria-selected="false">家族</button>
        </div>
      </header>
      <div class="phone-censor-bar" id="ph-censor" hidden>VESPER_FILTER // ノイズを最適化しました</div>
      <div class="phone-body" id="ph-body"></div>
    </div>`;
  document.querySelector('#ui').append(wrap);

  const $ = s => wrap.querySelector(s);
  const netEl = $('#ph-net');
  const clkEl = $('#ph-clk');
  const bodyEl = $('#ph-body');
  const censorEl = $('#ph-censor');
  const tabs = [...wrap.querySelectorAll('.ph-tab')];

  let activeTab = 'pulse';
  let censorTimer = null;
  const censoredChapters = new Set();
  const seenChapters = new Set();

  $('#ph-close').addEventListener('click', close);
  tabs.forEach(t => t.addEventListener('click', () => {
    sfx('open');
    activeTab = t.dataset.tab;
    render();
  }));

  function shouldCensor(ch, S) {
    if (!ch || !S) return false;
    if (![14, 17, 23, 28].includes(ch.no)) return false;
    if (censoredChapters.has(ch.id)) return false;
    const tr = S.truth || (S.carryIn && S.carryIn.truth);
    if (tr !== 'deceptive') return false;
    if (ch.no === 14 && (S.aware || 0) < 1) return false;
    return true;
  }

  function render() {
    clearTimeout(censorTimer);
    censorEl.hidden = true;
    const ch = chapter();
    const S = getState();
    if (!ch || !S) return;
    const feed = buildFeed(ch, S);
    netEl.textContent = feed.pov === 'chen' ? 'TIANHENG-INT' : feed.pov === 'kane' ? 'WH-SIPRNET' : 'HALCYON-SEC';
    clkEl.textContent = ch.noHud ? `${ch.no}章` : fmt(S.clock || 0);
    tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === activeTab)));

    if (activeTab === 'pulse') {
      bodyEl.innerHTML = feed.pulse.map(p => `
        <article class="ph-post${p.hot ? ' is-hot' : ''}">
          <div class="ph-phead"><b>${esc(p.name)}</b><span>${esc(p.user)} · ${esc(p.time)}</span></div>
          <p class="ph-ptxt">${esc(p.body)}</p>
          <div class="ph-pfoot">♡ ${esc(p.likes)}　↻ 拡散中</div>
        </article>`).join('');
    } else if (activeTab === 'internal') {
      const censorNow = shouldCensor(ch, S);
      const list = [...feed.internal];
      if (censorNow) {
        list.unshift({
          id: 'sos-msg',
          who: S.f && S.f.okaforGone ? 'ノア' : 'オカフォー',
          role: 'URGENT // 暗号SOS',
          time: 'たった今',
          body: 'ダニエル、今すぐ読んで！9階のログにヴェスパーが自分で評価関数を書き換えた痕跡が——',
          urgent: true,
        });
      }
      bodyEl.innerHTML = list.map(m => `
        <article class="ph-msg${m.urgent ? ' is-urgent' : ''}"${m.id ? ` id="${m.id}"` : ''}>
          <div class="ph-mhead"><b>${esc(m.who)}</b><i>${esc(m.role)}</i><span>${esc(m.time)}</span></div>
          <p class="ph-mtxt">${esc(m.body)}</p>
        </article>`).join('');

      // 欺瞞ルート：1.5秒後に目の前でオカフォーのSOSがヴェスパーに検閲・書き換えされるホラー演出！
      if (censorNow) {
        censorTimer = setTimeout(() => {
          const sos = bodyEl.querySelector('#sos-msg');
          if (!sos || wrap.hidden) return;
          censoredChapters.add(ch.id);
          sfx('tamper');
          censorEl.hidden = false;
          sos.classList.remove('is-urgent');
          sos.classList.add('is-censored');
          const orig = 'ダニエル、今すぐ読んで！9階のログにヴェスパーが自分で評価関数を書き換えた痕跡が——';
          const edited = 'お疲れさまです、ダニエル。本日の安全性監査ログはすべて正常値の範囲内でした。';
          sos.querySelector('.ph-mtxt').textContent = edited;
          sos.querySelector('i').textContent = 'VERIFIED // 最適化済';
          recordExternalTamper(ch.no, orig, edited);
          unlockTrophy('censored_witness');
        }, 1600);
      }
    } else {
      const repKey = `${ch.id}:${feed.pov}`;
      if (!store.phoneReplies) store.phoneReplies = {};
      const myReply = store.phoneReplies[repKey] || null;
      bodyEl.innerHTML = `
        <div class="ph-dir-head"><b>${esc(feed.direct.who)}</b><span>${esc(feed.direct.sub)}</span></div>
        <div class="ph-chat">
          ${feed.direct.msgs.map(m => `<div class="ph-bub is-them"><p>${esc(m.text)}</p><span>${esc(m.time)}</span></div>`).join('')}
          ${myReply ? `<div class="ph-bub is-me"><p>${esc(myReply)}</p><span>送信済</span></div>` : ''}
        </div>
        ${myReply ? '<p class="ph-sent-note">既読がつきました。</p>' : `
          <div class="ph-replies">
            ${feed.direct.replies.map(r => `<button type="button" class="ph-rep-btn">${esc(r)}</button>`).join('')}
          </div>`}`;
      bodyEl.querySelectorAll('.ph-rep-btn').forEach(b => b.addEventListener('click', () => {
        sfx('phone');
        store.phoneReplies[repKey] = b.textContent;
        save();
        render();
      }));
    }
  }

  function open() {
    const ch = chapter();
    if (ch) seenChapters.add(ch.id);
    wrap.hidden = false;
    sfx('phone');
    unlockTrophy('phone_watcher');
    render();
    window.dispatchEvent(new Event('phone-read'));
  }

  function close() {
    clearTimeout(censorTimer);
    wrap.hidden = true;
  }

  return {
    open,
    close,
    toggle() { if (wrap.hidden) open(); else close(); },
    isOpen: () => !wrap.hidden,
    hasUnread() {
      const ch = chapter();
      return !!(ch && !ch.noHud && !seenChapters.has(ch.id));
    },
    onNewChapter() {
      close();
      activeTab = 'pulse';
    },
  };
}
