// マップと物語のつなぎ役。
// 誰に話しかけると何が起き、どれだけ時間が進むか。会話のあとに割り込む電話や、午前2時の委員会もここで決める。
import { SC, fresh, setState, getState } from '../story/ch14.js';
import { WORLD } from '../story/ch14-world.js';
import { DEADLINE, durJ } from '../story/common.js';
import { FLOORS } from './maps.js';
import { sfx, ambient } from '../audio/sound.js';

Object.assign(SC, WORLD);

// 本筋の会話。体験版の「行き先」ごとの時間から、移動の分を引いたもの
const MAIN = {
  ramirez: { key: 'iso', cost: 15, scene: 'iso1', who: 'ramirez' },
  okafor: { key: 'hayase', cost: 105, scene: 'hay1', who: 'okafor' },
  gideon: { key: 'gideon', cost: 50, scene: 'gid1', who: 'gideon' },
  terminal: { key: 'sion', cost: 65, scene: 'sion1', who: 'vesper' },
};

const LABELS = {
  elevator: 'エレベーターに乗る',
  desk: '机を調べる',
  boardroom: '会議室を調べる',
  annexTable: '会議机を調べる',
  toAnnex: '旧館へ',
  toLobby: '本社へ戻る',
  tv: 'テレビを見る',
  whiteboard: 'ホワイトボードを見る',
  assistant: '天井を見る',
  okaforDesk: '机を調べる',
  terminal: 'ヴェスパーと話す',
  bookshelf: '本棚を見る',
  coffee: 'コーヒーメーカー',
  cooler: 'ウォーターサーバー',
  poster: 'ポスターを見る',
  logo: 'ロゴを見る',
  printer: 'プリンター',
  labshelf: '棚を調べる',
  monitors: '監視モニター',
  umbrella: '傘立て',
  fusebox: '配電盤',
};

export function createController({ dialogue, hud, screens, promptEl, bannerEl, touch }) {
  let map = null;
  let readyResolve;
  const ready = new Promise(r => { readyResolve = r; });

  // 案内をクリック（タップ）しても話しかけられる
  promptEl.addEventListener('click', () => { touch.state.action = true; });
  promptEl.querySelector('.p-key').textContent = touch.enabled ? '決定' : 'スペース';
  promptEl.classList.toggle('lifted', touch.enabled);

  let bannerTimer = null;
  function banner(text) {
    bannerEl.hidden = true;
    void bannerEl.offsetWidth;   // アニメーションを最初からやり直す
    bannerEl.textContent = text;
    bannerEl.hidden = false;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { bannerEl.hidden = true; }, 1900);
  }

  // 会話のあと、マップに戻る前に割り込むもの（体験版の hubRoute と同じ順番）
  function route(S) {
    if (S.pend) { S.clock += S.pend; S.pend = 0; }
    if (S.visited.hayase && !S.f.ultDone && S.hayase <= -2) return 'ult1';
    if (S.clock >= DEADLINE) return 'w_deadline';
    if (S.testStart !== null && !S.testShown && S.clock >= S.testStart + 120) return 'testRes';
    if (!S.f.kaneCalled && S.clock >= 22 * 60 + 30) return 'kane1';
    return null;
  }

  const ctl = {
    state: getState,
    uiBlocked: () => screens.glossOpen(),
    touch: touch.state,

    // マップが操作できる間だけ、スマホの操作ボタンを出す
    mapActive(active) {
      touch.show(active);
    },

    attachMap(m) {
      map = m;
      readyResolve();
    },

    async newGame(skipPrologue) {
      await ready;
      setState(fresh());
      const S = getState();
      S.floor = 'f38';
      map.loadFloor('f38', 'start');
      map.pause();
      hud.show();
      hud.setPlace(FLOORS.f38.name);
      hud.update(null);
      dialogue.start(skipPrologue ? 'intro1' : 'prologue');
    },

    // 会話の 'hub'（＝マップに戻る）から呼ばれる
    backToMap() {
      const S = getState();
      const prev = S.clock;
      if (S.travel) {
        const t = S.travel;
        S.travel = null;
        S.floor = t.to;
        map.loadFloor(t.to, t.arrive);
        banner(FLOORS[t.to].name);
        sfx(t.arrive === 'elevator' ? 'elevator' : 'door');
      } else {
        map.refreshNpcs();
      }
      ambient(S.floor);
      map.updateNight();
      const next = route(S);
      hud.setPlace(FLOORS[S.floor].name);
      hud.update(prev);
      if (next) dialogue.start(next);
      else map.resume();
    },

    end() {
      map.pause();
      hud.hide();
      if (!getState().tally) sfx('verdict');   // 投票がなかった結末（解任）でも、締めの音を鳴らす
      screens.showEnd();
    },

    interact(target) {
      const S = getState();
      map.pause();
      sfx('open');
      const main = MAIN[target.id];
      if (main) {
        if (S.visited[main.key]) return dialogue.start('after_' + main.who);
        if (S.clock + main.cost > DEADLINE) return dialogue.start('late_' + main.who);
        S.visited[main.key] = true;
        S.pend += main.cost;
        hud.night();
        return dialogue.start(main.scene);
      }
      const id = 'w_' + target.id;
      if (SC[id]) return dialogue.start(id);
      map.resume();
    },

    // マップで向いている相手に応じて、画面下の案内を出す
    prompt(target) {
      if (!target) { promptEl.hidden = true; return; }
      const S = getState();
      const main = MAIN[target.id];
      let label = LABELS[target.id] || (target.kind === 'npc' ? '話す' : '調べる');
      let time = '';
      if (main && !S.visited[main.key]) time = S.clock + main.cost > DEADLINE ? '時間が足りない' : durJ(main.cost);
      promptEl.querySelector('.p-label').textContent = label;
      promptEl.querySelector('.p-time').textContent = time;
      promptEl.querySelector('.p-time').hidden = !time;
      promptEl.hidden = false;
    },
  };
  return ctl;
}
