// 第4幕のまとめ（第29章の結末の画面で見せる）。AIが本当に敵だったかは、ここでも明かさない。
import { delegOf, stopKeyOf, DOMAIN_NAME } from './act4.js';

export function act4Summary(c) {
  const deleg = delegOf(c), key = stopKeyOf(c);
  return ['第4幕のまとめ', [
    ['Vesper-5', { world: '世界中に安く使わせた', allies: '同盟国にだけ使わせた', inside: '中だけで使った' }[c.use23] || '―'],
    ...['bio', 'mfg', 'infra'].map(d => [`${DOMAIN_NAME[d]}（アメリカ）`, `深さ${deleg[d]}${key[d] ? '　止める仕組みあり' : ''}`]),
    ['中国の工場', `深さ${c.delegCN || 1}${c.stopKeyCN ? '　止める鍵あり' : ''}`],
    ['電気を止める権限', { pres: '大統領ひとり', both: '大統領と議会', corp: 'AIの運営会社', none: '誰も持たない' }[c.stopHolder] || '―'],
    ['選挙', ({ rules: '全員に同じ厳しいルール', nothing: '何もしなかった', tune: '政府のAIで情報を整えた' }[c.rule27] || '―') + (c.kaneRun ? '　ケインが2036年の大統領選を目指すと宣言した' : '')],
    ['最後の監査（ヴェスパー）', c.seized28 ? '取り上げた' : '取り上げなかった'],
    ['もう一つの監査（玄鳥）', c.seized29 ? '工場を止めた' : '取り上げなかった'],
  ]];
}
