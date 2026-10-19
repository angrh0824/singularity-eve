// 第4幕（第23〜29章）で共有する決まり。設計は docs/act4.md。
// 任せた深さ（deleg、0〜3）と、人間が止める仕組み（stopKey）は、領域ごと（bio 生命科学・mfg 製造・infra インフラ）に持つ。
// deleg / stopKey はアメリカ側（ハルシオンと政府）の値。中国の工場は別に delegCN / stopKeyCN で持つ（第25章・第29章）。

// 第21章で戦争になったか、第22章で Plan S を選んでいれば、第4幕は来ない
export const act4Gone = c => !!c.war || c.plan === 'S';
export const vossOut = c => !!(c.vossFired || c.ending === 'e_fired' || c.vossState === 'fired');
export const kaneOut = c => !!c.kaneOut;
export const chenOut = c => c.chenState === 'purged' || c.chenState === 'exiled';

// 決めていない領域は1（AIが提案し、人間が承認する）
export const delegOf = c => ({ bio: 1, mfg: 1, infra: 1, ...(c.deleg || {}) });
// 第8章で「止める仕組みを先に作る」を条件にしていれば、その領域には最初から止める仕組みがある
export const stopKeyOf = c => ({ bio: false, mfg: false, infra: false, ...(c.domain && c.stopFirst ? { [c.domain]: true } : {}), ...(c.stopKey || {}) });

export const DOMAIN_NAME = { bio: '生命科学', mfg: '製造', infra: 'インフラ' };
export const DEPTH_NAME = ['助言だけ', 'AIが提案し、人間が承認する', 'AIが動かし、人間はあとから確かめる', 'すべてAIに任せる'];

// 第4幕が来ないときの画面（どの章から始めても同じもの）
export function act4GoneScreen(c) {
  return {
    title: '第4幕は来ない',
    why: c.war ? '第21章で米中の戦争が始まったので、第4幕は来ません' : '第22章で、世界は止まることを選んだので、第4幕は来ません',
    lines: c.war ? [
      '海峡の戦争が続く世界では、人間を超えるAIが人々の暮らしを変える年月は来なかった。',
      'どちらの国でも、AIは軍のものになった。',
    ] : [
      '世界中の研究所の扉が閉じられ、検査役たちが世界を回った。',
      '人間を超えるAIが、病気や仕事や電気の運用を引き受ける年月は、来なかった。少なくとも、まだ。',
    ],
    summary: [c.war ? '戦争のまま、物語は終幕へ向かう' : '大停止のまま、物語は終幕へ向かう', '第30章「引き渡し」も来ないので、第31章「それぞれの結末」へ進みます'],
    jump: 'ch31',
    carry: { ...c },
  };
}
