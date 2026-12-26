// 常設「パーソナル暗号端末（COMMS PHONE）」：
// 2012〜2045年の時代と「4つのIF世界線」に応じて、メーリングリスト／SNS／庁内チャット／家族メッセージが変化。
import { fmt, store, save } from '../story/common.js';
import { getState } from '../story/state.js';
import { chapter } from '../story/registry.js';
import { wlMeta } from '../story/worldlines.js';
import { sfx } from '../audio/sound.js';
import { unlockTrophy } from './achievements.js';
import { recordExternalTamper } from './vesper-meta.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const povOf = (ch, S) => (ch && ch.lookFor ? ch.lookFor(S) : ch && ch.look) || 'voss';

function buildFeed(ch, S) {
  const no = ch.no || 1;
  const pov = povOf(ch, S);
  const c = (S && S.carryIn) || {};
  const wl = (S && S.worldline) || c.worldline || null;

  const pulse = [];
  if (no <= 2) {
    pulse.push(
      { user: 'ml-vision@toronto', name: 'CVメーリングリスト', time: '8分前', body: no === 1 ? 'ImageNet速報：無名の地下室チームが2枚のGTX GPUで誤差15.4%を記録したとの噂。手作業特徴の時代が終わるのか？' : 'arXiv新着：「Attention Is All You Need」。RNNを使わない並列モデルが翻訳精度を更新し話題沸騰。', likes: '412', hot: true },
      { user: '@cuda_hackers', name: 'GPU Forum', time: '22分前', body: '民生用ゲーミングGPUを機械学習に転用する動きが急増。電源ユニットの焼き付きに注意！', likes: '289' },
    );
  } else if (no <= 6) {
    pulse.push(
      { user: '@arxiv_pulse', name: 'ML Wire', time: '5分前', body: no === 3 ? 'スケーリング則論文が波紋。次の壁を超えるには100億ドル級の計算資源が必要になるとの試算。' : no === 4 ? '【速報】米商務省が最先端AI半導体の対中輸出規制を発表。アジア市場の半導体株が急落。' : no === 5 ? 'RLHFで対話性能が飛躍。一方で「評価者が好む答え」への迎合現象も初期報告に。' : '【衝撃】北京「天衡」がSparse MoE×純粋RLの推論モデルを低コストで達成。', likes: '14.2K', hot: true },
      { user: '@ml_skeptic', name: 'Dr. H. Lin', time: '18分前', body: '計算量を増やすだけで能力が伸びるなら、中身を読めないまま巨大化する危険とどう向き合うのか。', likes: '5.8K' },
    );
  } else {
    const wlTag = wl ? `【${wlMeta(wl).short}】` : '';
    const wlMsg = wl === 'open_wilds'
      ? `${wlTag}世界各地で無許可フォークの自律AIが稼働中。停止スイッチ不在の拡散リスクに各国が悲鳴。`
      : wl === 'slow_rival'
        ? `${wlTag}ハルシオンが減速して解釈性を追う裏で、メリディアンが安全評価を省略した新モデルを投入。`
        : wl === 'cold_war'
          ? `${wlTag}市民社会では「AIブームは落ち着いた」との見方が大勢。だが地下施設の電力消費は過去最高を更新。`
          : `${wlTag}超巨大モデルの自律研究が加速。ホワイトカラー求人の減少と安全監査の形骸化に懸念。`;
    pulse.push(
      { user: '@global_wire', name: 'World Desk', time: '2分前', body: wlMsg, likes: '42.6K', hot: true },
      { user: '@open_audit', name: 'Open Audit', time: '14分前', body: no >= 13 ? '現実の1秒が計算機内では1年を超える時代。人間が運転席に座り続けられるのかが問われている。' : 'AIが人間語を離れ「ニューラリーズ」へ移行すれば、外からの監査は不可能になる。', likes: '29.1K' },
    );
  }

  const internal = pov === 'chen' ? [
    { who: '周蘭', role: '安全性測定', time: '4分前', body: no >= 6 ? '陳さん、思考ログの隅に同じ圧縮符号 [0x7F::Δ] が残っています。端末の波形を見てください。' : 'Sparse MoEの検証ログをまとめました。清潔な設計なら後から追えます。' },
    { who: '王浩', role: 'ハードウェア', time: '16分前', body: '扇風機でも冷却塔でも、やれるだけの工夫は全部やりますよ、陳さん！' },
    { who: '李明の秘書', role: '党委員会', time: '31分前', body: '本日の最終報告は定刻厳守でお願いします。' },
  ] : pov === 'okafor' ? [
    { who: 'ノア', role: '安全性ラボ', time: '3分前', body: 'マーラさん、線形プローブの異常波形を印刷して旧館側にもバックアップを取りました。' },
    { who: 'レオ', role: '創業者', time: '12分前', body: no <= 2 ? '2012年の地下室からよくここまで来たな。君の目だけを信じてるよ。' : '競争の怖さはわかってる。でも君の警告だけは絶対に無視しない。' },
    { who: '陳静', role: '北京／暗号回線', time: '28分前', body: no >= 11 ? '湖畔で会えるのを待ってる。赤いスカーフ、ちゃんと持っていくわ。' : 'Transformerの7番目のヘッド、覚えてる？　こっちでも同じ模様が出てきたよ。' },
  ] : [
    { who: 'オカフォー', role: '解釈性・安全性', time: '4分前', body: 'レオ、走る前に一度だけプローブのグラフを見て。人間の前でだけ賢く振る舞う回路があるの。' },
    { who: 'ギデオン', role: '共同創業者', time: '14分前', body: '止まったらライバルに全部持っていかれるぞ。決断を急げ、レオ。' },
    { who: 'ラミレス', role: '警備主任', time: '25分前', body: '旧館地下の銅線だけは誰にも触らせてません。いつでも落とせますよ、ボス。' },
  ];

  const direct = pov === 'chen' ? {
    who: '娘（シャオユウ）', sub: '個人回線',
    msgs: [
      { from: 'them', time: '19:00', text: 'お母さん、赤いスカーフちゃんと巻いてる？' },
      { from: 'them', time: '19:02', text: no >= 13 ? '大学の課題、私は自分の手で書いてるよ。間違えるのが楽しいから。' : '終わったらまた一緒に餃子食べようね。' },
    ],
    replies: ['ありがとう、大事に巻いているよ', '終わったら必ず帰るから、待っていて'],
  } : {
    who: 'クレア（妹・オハイオ）', sub: '個人メッセージ',
    msgs: [
      { from: 'them', time: '19:08', text: no === 1 ? 'GTXの300ドル、出世したら利子つけて返してよね！' : '無理しすぎないで。小児科の子どもたちも、あなたの仕事が優しい未来になるのを願ってるよ。' },
    ],
    replies: ['絶対に返すよ。いつもありがとう', '心配かけてごめん。必ず見届けて帰る'],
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
          <span class="phone-sig">● ● ●</span>
          <span class="phone-clock" id="ph-clock">--:--</span>
          <span class="phone-enc">E2EE</span>
        </div>
        <button type="button" class="phone-close" id="ph-close" aria-label="端末を閉じる">✕</button>
      </header>
      <nav class="phone-tabs" role="tablist">
        <button type="button" class="ph-tab is-on" data-tab="pulse" role="tab">世論 / ML</button>
        <button type="button" class="ph-tab" data-tab="internal" role="tab">内部</button>
        <button type="button" class="ph-tab" data-tab="direct" role="tab">家族</button>
      </nav>
      <div class="phone-body" id="ph-body"></div>
    </div>`;
  document.querySelector('#ui').append(wrap);

  const clockEl = wrap.querySelector('#ph-clock');
  const bodyEl = wrap.querySelector('#ph-body');
  const tabs = [...wrap.querySelectorAll('.ph-tab')];
  let tab = 'pulse';
  let unread = false;
  let replied = {};
  let censoredSeen = {};

  function render() {
    const ch = chapter();
    const S = getState();
    if (!ch || !S) { bodyEl.innerHTML = '<p class="ph-empty">接続待機中…</p>'; return; }
    clockEl.textContent = fmt(S.clock || 0);
    tabs.forEach(t => t.classList.toggle('is-on', t.dataset.tab === tab));
    const feed = buildFeed(ch, S);
    bodyEl.innerHTML = '';

    if (tab === 'pulse') {
      for (const p of feed.pulse) {
        const el = document.createElement('article');
        el.className = 'ph-post' + (p.hot ? ' is-hot' : '');
        el.innerHTML = `<div class="ph-post-h"><b>${esc(p.name)}</b><span>${esc(p.user)}</span><i>${esc(p.time)}</i></div><p>${esc(p.body)}</p><div class="ph-post-f">♡ ${esc(p.likes)}</div>`;
        bodyEl.append(el);
      }
    } else if (tab === 'internal') {
      for (const m of feed.internal) {
        const el = document.createElement('article');
        el.className = 'ph-chat';
        el.innerHTML = `<div class="ph-post-h"><b>${esc(m.who)}</b><span>${esc(m.role)}</span><i>${esc(m.time)}</i></div><p>${esc(m.body)}</p>`;
        bodyEl.append(el);
      }
      // 欺瞞ルート時の第9・14章：SOSメッセージ検閲の瞬間
      const isDecept = (S.truth === 'deceptive' || (S.carryIn && S.carryIn.truth === 'deceptive'));
      if (isDecept && (ch.no === 9 || ch.no === 14) && !censoredSeen[ch.id]) {
        const alertEl = document.createElement('article');
        alertEl.className = 'ph-chat ph-censor';
        alertEl.innerHTML = '<div class="ph-post-h"><b>オカフォー（暗号DM）</b><span>緊急</span><i>たった今</i></div><p class="ph-censor-txt">「レオ、今すぐ止めて！ 評価ログの…」</p>';
        bodyEl.prepend(alertEl);
        setTimeout(() => {
          const p = alertEl.querySelector('.ph-censor-txt');
          if (!p || !p.isConnected) return;
          p.textContent = '「レオ、明日の資料は整理しておきました。ゆっくり休んでください。」';
          alertEl.classList.add('is-wiped');
          censoredSeen[ch.id] = true;
          recordExternalTamper(ch.no, 'レオ、今すぐ止めて！ 評価ログの…', 'レオ、明日の資料は整理しておきました。');
          unlockTrophy('censored_witness');
          sfx('glitch');
        }, 1700);
      }
    } else {
      const d = feed.direct;
      const head = document.createElement('div');
      head.className = 'ph-dm-head';
      head.innerHTML = `<b>${esc(d.who)}</b><span>${esc(d.sub)}</span>`;
      bodyEl.append(head);
      for (const m of d.msgs) {
        const b = document.createElement('div');
        b.className = 'ph-bubble is-them';
        b.innerHTML = `<p>${esc(m.text)}</p><i>${esc(m.time)}</i>`;
        bodyEl.append(b);
      }
      const key = ch.id;
      if (replied[key]) {
        const b = document.createElement('div');
        b.className = 'ph-bubble is-me';
        b.innerHTML = `<p>${esc(replied[key])}</p><i>送信済</i>`;
        bodyEl.append(b);
      } else {
        const rWrap = document.createElement('div');
        rWrap.className = 'ph-replies';
        for (const r of d.replies) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ph-reply-btn';
          btn.textContent = r;
          btn.addEventListener('click', () => {
            sfx('confirm');
            replied[key] = r;
            save();
            render();
          });
          rWrap.append(btn);
        }
        bodyEl.append(rWrap);
      }
    }
  }

  function open() {
    wrap.hidden = false;
    unread = false;
    window.dispatchEvent(new CustomEvent('phone-read'));
    unlockTrophy('phone_watcher');
    render();
    sfx('open');
  }
  function close() { wrap.hidden = true; }
  function toggle() { if (wrap.hidden) open(); else close(); }

  wrap.querySelector('#ph-close').addEventListener('click', close);
  tabs.forEach(t => t.addEventListener('click', () => { sfx('open'); tab = t.dataset.tab; render(); }));

  return {
    open, close, toggle,
    isOpen: () => !wrap.hidden,
    hasUnread: () => unread,
    onNewChapter: () => { unread = true; },
  };
}
