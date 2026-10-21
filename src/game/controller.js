// マップと物語のつなぎ役。
// 誰に話しかけると何が起き、どれだけ時間が進むか。会話のあとに割り込む電話や、締め切りの場面もここで決める。
// 章ごとの中身（本筋の会話、時間、割り込み）は src/story/chapters.js にある。
import { durJ } from '../story/common.js';
import { chapter } from '../story/registry.js';
import { useChapter } from '../story/chapters.js';
import { getState, setState } from '../story/state.js';
import { sfx, ambient } from '../audio/sound.js';

export function createController({ dialogue, hud, screens, promptEl, bannerEl, touch }) {
  let map = null;
  let readyResolve;
  const ready = new Promise(r => { readyResolve = r; });

  // 案内をクリック（タップ）しても話しかけられる
  promptEl.addEventListener('click', () => { touch.state.action = true; });
  promptEl.querySelector('.p-key').textContent = touch.enabled ? '決定' : 'スペース';
  promptEl.classList.toggle('lifted', touch.enabled);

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
    uiBlocked: () => screens.glossOpen(),
    talking: () => dialogue.isOpen(),
    touch: touch.state,
    floors: () => chapter().floors,
    light: () => chapter().light,
    playerLook: () => { const ch = chapter(); return (ch.lookFor ? ch.lookFor(getState()) : ch.look) || 'voss'; },
    weather: () => chapter().weather || 'rain',

    // マップが操作できる間だけ、スマホの操作ボタンを出す
    mapActive(active) {
      touch.show(active);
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
      setState(ch.fresh(carry));
      const S = getState();
      S.floor = ch.startFloor;
      hud.configure(ch);
      map.loadFloor(ch.startFloor, ch.startArrive);
      map.pause();
      if (ch.noHud) hud.hide(); else hud.show();   // 全画面の場面だけの章（第31・32章）は、上の帯を出さない
      hud.eyeShow(ctl.watching(), (ch.watch || {}).label);
      hud.setPlace(ch.floors[ch.startFloor].name);
      hud.update(null);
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
