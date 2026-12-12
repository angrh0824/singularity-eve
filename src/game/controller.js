// マップと物語のつなぎ役。
// 誰に話しかけると何が起き、どれだけ時間が進むか。会話のあとに割り込む電話や、締め切りの場面もここで決める。
// 章ごとの中身（本筋の会話、時間、割り込み）は src/story/chapters.js にある。
import { durJ } from '../story/common.js';
import { chapter } from '../story/registry.js';
import { useChapter } from '../story/chapters.js';
import { getState, setState } from '../story/state.js';
import { TRACE_MAP, mysteryState } from '../story/mysteries.js';
import { sfx, ambient } from '../audio/sound.js';
import { unlockTrophy } from '../ui/achievements.js';

export function createController({ dialogue, hud, screens, promptEl, bannerEl, touch, scanBtn, camCtl, movePad, overlayBlocked = () => false, onChapterStart = () => {} }) {
  let map = null;
  let readyResolve;
  const ready = new Promise(r => { readyResolve = r; });

  // 案内をクリック（タップ）しても話しかけられる
  promptEl.addEventListener('click', () => { touch.state.action = true; });
  const promptKey = () => {
    promptEl.querySelector('.p-key').textContent = touch.dpadOn() ? '決定' : touch.enabled ? 'タップ' : 'スペース';
    const lifted = touch.dpadOn();
    promptEl.classList.toggle('lifted', lifted);   // 方向ボタンがあるときだけ、案内を上に出す
    if (scanBtn) scanBtn.classList.toggle('lifted', lifted);
    if (camCtl) camCtl.classList.toggle('lifted', lifted);
    if (movePad) movePad.classList.toggle('is-dpad', lifted);
    document.body.classList.toggle('is-touch', !!touch.enabled);
  };
  promptKey();
  window.addEventListener('opt-change', promptKey);

  let bannerTimer = null;
  let eyeOn = false;
  function banner(text) {
    bannerEl.hidden = true;
    void bannerEl.offsetWidth;   // アニメーションを最初からやり直す
    bannerEl.textContent = text;
    bannerEl.hidden = false;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { bannerEl.hidden = true; }, 1900);
  }

  const ctl = {
    state: getState,
    uiBlocked: () => screens.glossOpen() || overlayBlocked(),
    talking: () => dialogue.isOpen(),
    // 視覚スキャン用：現在の章・オブジェクトに未回収または照合可能な痕跡があるか
    traceTag(objId) {
      const ch = chapter();
      const map = ch && TRACE_MAP[ch.id];
      const mid = map && map[objId];
      if (!mid) return null;
      const st = mysteryState(mid);
      if (st.resolved) return null;
      return (st.seeded || st.pairReady) ? 'ready' : 'trace';
    },
    canScan() {
      return !!(map && !map.paused && !ctl.uiBlocked() && !ctl.talking());
    },
    isScanning: () => !!(map && map.scanOn),
    scanOff() {
      if (map && map.scanOn) map.setScan(false, true);
      if (scanBtn) {
        scanBtn.classList.remove('is-on');
        scanBtn.setAttribute('aria-pressed', 'false');
      }
    },
    toggleScan() {
      if (!ctl.canScan()) return false;
      const on = map.setScan(!map.scanOn);
      if (on) unlockTrophy('first_scan');
      if (scanBtn) {
        scanBtn.classList.toggle('is-on', on);
        scanBtn.setAttribute('aria-pressed', String(on));
      }
      return true;
    },
    rotateCamera(deltaRad) {
      if (!ctl.canScan() || !map || !map.rotateCamera) return false;
      map.rotateCamera(deltaRad);
      return true;
    },
    resetCamera() {
      if (!ctl.canScan() || !map || !map.resetCamera) return false;
      map.resetCamera();
      return true;
    },
    abortToTitle() {
      ctl.scanOff();
      if (map) map.pause();
      dialogue.abort();
      document.querySelectorAll('#ui > .aud').forEach(n => n.remove());
      hud.hide();
      screens.closeGloss();
      screens.showTitle();
    },
    touch: touch.state,
    stick: touch.stick,
    tapDialogue: () => dialogue.tap(),
    // 話しかけたり調べたりできる相手か（章の本筋の相手か、調べたときの文章がある物）
    interactive(target) {
      const ch = chapter();
      return !!(ch.main[target.id] || ch.SC['w_' + target.id]);
    },
    // 話すと時間がかかる相手なら、その分数（タップで歩いて行ったときは、話す前に一度止まって見せる）
    cost(target) {
      const ch = chapter();
      const S = getState();
      const main = ch.main[target.id];
      return main && !S.visited[main.key] && S.clock + main.cost <= ch.deadline ? main.cost : 0;
    },
    floors: () => chapter().floors,
    labelOf: id => {
      const ch = chapter();
      const raw = (ch && ch.labels && ch.labels[id]) || '';
      return raw.replace(/(と話す|に話す|を調べる|を見る)$/, '').trim();
    },
    light: () => chapter().light,
    playerLook: () => { const ch = chapter(); return (ch.lookFor ? ch.lookFor(getState()) : ch.look) || 'voss'; },
    weather: () => chapter().weather || 'rain',

    // マップが操作できる間だけ、スマホの操作ボタン・視覚スキャン・視点回転ボタンを出す
    mapActive(active) {
      touch.show(active);
      if (scanBtn) {
        scanBtn.hidden = !active;
        if (!active) {
          scanBtn.classList.remove('is-on');
          scanBtn.setAttribute('aria-pressed', 'false');
        }
      }
      if (camCtl) camCtl.hidden = !active;
      if (movePad) movePad.hidden = !active;
    },

    // 見られずに動く：章の設定の watch がある章で、監視カメラがあるときだけ
    watching() {
      const w = chapter().watch;
      const S = getState();
      return !!(w && S && !S.f.noCams && !(w.off && w.off(S)));
    },
    // カメラの視界にいるあいだ「ヴェスパーの目」がたまり（2秒あまりでいっぱい）、外では少しずつ引く。
    // いっぱいになると章の watch.onFull が呼ばれる（章ごとに max 回まで）
    seen(dt, on) {
      const S = getState();
      const w = chapter().watch;
      if (S.eye == null) { S.eye = 0; S.eyeHits = 0; }
      const spent = S.eyeHits >= (w.max || 1);
      if (on && !eyeOn) sfx('seen');
      eyeOn = on;
      S.eye = spent ? 0 : Math.max(0, Math.min(1, S.eye + (on ? 0.45 : -0.08) * dt));
      hud.eye(S.eye, on, spent);
      if (S.eye >= 1) {
        S.eye = 0;
        S.eyeHits++;
        const place = ((chapter().floors[S.floor] || {}).name || '').replace(/^本社\s*/, '').replace(/　/g, ' ');
        const msg = w.onFull(S, place);
        hud.toast(msg || '動きを見られた', false);
        hud.night();
      }
    },

    attachMap(m) {
      map = m;
      readyResolve();
    },

    // 章を始める。skip でプロローグを飛ばし、carry で前の章の結果を受け取る
    async newGame(id, { skip = false, carry = null } = {}) {
      await ready;
      const ch = useChapter(id);
      document.body.dataset.act = String(ch.act || 1);
      setState(ch.fresh(carry));
      const S = getState();
      S.floor = ch.startFloor;
      hud.configure(ch);
      map.loadFloor(ch.startFloor, ch.startArrive);
      map.pause();
      if (ch.noHud) hud.hide(); else hud.show();   // 全画面の場面だけの章（第31・32章）は、上の帯を出さない
      document.querySelectorAll('#ui > .aud').forEach(n => n.remove());   // 遊びの画面（謎解き・停止の操作など）が残っていれば片づける
      hud.eyeShow(ctl.watching(), (ch.watch || {}).label);
      hud.setPlace(ch.floors[ch.startFloor].name);
      hud.update(null);
      onChapterStart(ch);
      map.setupView();   // 帯（目的の行まで）の高さが決まってから、縦長の画面での地図の大きさを決め直す
      dialogue.start(ch.start(skip));
    },

    // 会話の 'hub'（＝マップに戻る）から呼ばれる
    backToMap() {
      const ch = chapter();
      const S = getState();
      const prev = S.clock;
      map.unfocus();
      if (S.travel) {
        const t = S.travel;
        S.travel = null;
        S.floor = t.to;
        map.loadFloor(t.to, t.arrive);
        banner(ch.floors[t.to].name);
        sfx(t.arrive === 'elevator' ? 'elevator' : 'door');
      } else {
        map.refreshNpcs();
      }
      ambient(ch.ambientFor(S.floor));
      map.updateNight();
      const next = ch.route(S);
      hud.setPlace(ch.floors[S.floor].name);
      hud.update(prev);
      if (next) dialogue.start(next);
      else map.resume();
    },

    end() {
      // 山場のあと、結末の画面の前に一度だけ、主人公の個人的な場面を挟む（story/personal.js）
      const S = getState();
      const coda = chapter().SC.coda;
      if (coda && !S.codaDone && (!coda.when || coda.when(S))) {
        S.codaDone = true;
        return dialogue.start('coda');
      }
      map.pause();
      hud.hide();
      if (chapter().watch && !S.f.noCams && (S.eyeHits || 0) === 0) unlockTrophy('unseen_ghost');
      if (!getState().tally) sfx('verdict');   // 投票のない結末でも、締めの音を鳴らす
      screens.showEnd();
    },

    interact(target) {
      const ch = chapter();
      const S = getState();
      map.pause();
      sfx('open');
      const main = ch.main[target.id];
      // 人と話すときと、章の大事な物を調べるときは、カメラが寄る（小物を調べるときは寄らない）
      if (target.npc) map.focus(target.npc.x, target.npc.y);
      else if (main && target.obj) map.focus(target.obj.x + ((target.obj.w || 1) - 1) / 2, target.obj.y + ((target.obj.h || 1) - 1) / 2);
      if (main) {
        if (S.visited[main.key]) return dialogue.start('after_' + main.who);
        if (S.clock + main.cost > ch.deadline) return dialogue.start('late_' + main.who);
        S.visited[main.key] = true;
        S.pend += main.cost;
        hud.night();
        return dialogue.start(main.scene);
      }
      const id = 'w_' + target.id;
      if (ch.SC[id]) return dialogue.start(id);
      map.resume();
    },

    // マップで向いている相手に応じて、画面下の案内を出す
    prompt(target) {
      if (!target) { promptEl.hidden = true; return; }
      const ch = chapter();
      const S = getState();
      const main = ch.main[target.id];
      const label = ch.labels[target.id] || (target.kind === 'npc' ? '話す' : '調べる');
      let time = '';
      if (main && !S.visited[main.key]) time = S.clock + main.cost > ch.deadline ? '時間が足りない' : durJ(main.cost);
      promptEl.querySelector('.p-label').textContent = label;
      promptEl.querySelector('.p-time').textContent = time;
      promptEl.querySelector('.p-time').hidden = !time;
      promptEl.hidden = false;
    },
  };
  return ctl;
}
