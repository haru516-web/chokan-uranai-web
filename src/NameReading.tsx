import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { iconArt, traitIcons } from './art';
import { Image } from './web/image';
import typeFortunes from './typeFortunes.json';
import { content, type Profile } from './domain';
import readingText from './reading-text.json';
import { TideMarks } from './ResidentCard';
import { SEASON, STAGES, type SeaType } from './scoring';
import { useInView } from './FortuneDetail';
import { Meter } from './TideCharts';
import { C, Card, S, Section } from './ui';
import { fx } from './Visual';
import { residents } from './voyage';
import { fixedTypeCopy, type DailyTopic } from './dailyTypeCopy';

const seasonOrder = [1, 2, 3, 0];

/** 画面に入った瞬間に、ポンと弾んで現れる枠（今日の「4つの運」の枠と同じ動き）。 */
function Pop({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return <View ref={ref as never} {...(seen ? fx('pop') : {})}
    style={(seen ? { animationDelay: delay + 'ms' } : { opacity: 0 }) as unknown as ViewStyle}>{children}</View>;
}

const AREAS = [
  { id: 'love', label: '恋愛の傾向', color: '#f0a8c0', glyph: '♡' },
  { id: 'marriage', label: '結婚・暮らしの傾向', color: '#c9b6ef', glyph: '❖' },
  { id: 'money', label: 'お金の使い方', color: '#b6dfc4', glyph: '◎' },
  { id: 'work', label: '仕事の傾向', color: '#eacc8c', glyph: '⚓' },
] as const;

type FortuneArea = typeof AREAS[number]['id'];

// 冒頭が比喩や導入の場合は、相手との相性や具体的な傾向を述べる文に注目を移す。
const takeawaySentence: Record<string, Partial<Record<FortuneArea, number>>> = {
  '01': { marriage: 2 },
  '02': { love: 1, marriage: 2 },
  '03': { work: 1 },
  '04': { money: 1 },
  '05': { marriage: 2 },
  '06': { love: 1, marriage: 1 },
  '07': { marriage: 1, money: 1 },
  '09': { marriage: 1 },
  '10': { marriage: 1 },
  '11': { money: 1, work: 1 },
  '13': { marriage: 1, money: 1, work: 1 },
  '14': { marriage: 1 },
  '15': { love: 1, money: 1, work: 1 },
  '16': { marriage: 1, work: 1 },
};

export function SentenceAccent({ text, color, focus = 'last' }: {
  text: string; color: string; focus?: number | 'last';
}) {
  const sentences = text.match(/[^。]*。|[^。]+$/gu) ?? [text];
  const selected = focus === 'last' ? sentences.length - 1 : focus;
  return <Text style={S.body}>{sentences.map((sentence, index) => index === selected
    ? <Text key={index} style={{ color, fontWeight: focus === 'last' ? '600' : '800' }}>{sentence}</Text>
    : sentence)}</Text>;
}

function CardHeading({ title, subtitle, icon, glyph }: {
  title: string; subtitle?: string; icon?: string; glyph?: string;
}) {
  return <View style={styles.head}>
    <View style={styles.icon} aria-hidden>
      {icon
        ? <Image source={icon} style={styles.iconArt} contentFit="contain" accessible={false} />
        : <Text style={styles.glyph}>{glyph}</Text>}
    </View>
    <View style={styles.headText}>
      <Text accessibilityRole="header" style={S.h3}>{title}</Text>
      {subtitle && <Text style={S.tiny}>{subtitle}</Text>}
    </View>
  </View>;
}

/** 住人ごとの傾向に、160名札ごとの読みを重ねる。 */
export function TypeFortunes({ entry, type }: { entry: typeof residents[number]; type: SeaType }) {
  const data = (typeFortunes as Record<string, Record<string, string[]>>)[entry.id];
  if (!data) return null;
  return <>
    <Text accessibilityRole="header" style={S.h2}>恋愛・結婚・お金・仕事</Text>
    {AREAS.map((area, index) => {
      const [head, text, tip] = data[area.id];
      const icon = (iconArt as Record<string, string | undefined>)[area.id];
      return <Pop key={area.id} delay={index * 60}><View style={[S.card, S.pad]}>
        <CardHeading title={area.label} subtitle={head} icon={icon} glyph={area.glyph} />
        <SentenceAccent text={text} color={area.color} focus={takeawaySentence[entry.id]?.[area.id] ?? 0} />
        <SentenceAccent text={fixedTypeCopy(type, area.id)} color={area.color} />
        <View style={styles.tip}>
          <Text style={S.tiny}>ひとこと</Text>
          <Text style={styles.tipText}>{tip}</Text>
        </View>
      </View></Pop>;
    })}
  </>;
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, flexShrink: 0, borderRadius: 22, backgroundColor: C.base, alignItems: 'center', justifyContent: 'center' },
  iconArt: { width: 28, height: 28 },
  glyph: { color: C.aqua, fontSize: 19, lineHeight: 24 },
  headText: { flex: 1, minWidth: 0 },
  focus: { fontWeight: '800' },
  tip: { gap: 2, marginTop: 4, paddingTop: 9, borderTopWidth: 1, borderTopColor: C.line },
  tipText: { color: C.muted, fontSize: 15, lineHeight: 24, fontWeight: '700' },
});

export function TypeTraits({ entry, type }: { entry: typeof residents[number]; type?: SeaType }) {
  const traits = [
    { title: '人間関係', text: entry.relation, topic: 'relations' },
    { title: '長所が裏返る瞬間', text: entry.shadow, topic: 'shadow' },
    { title: 'ひとつの問い', text: entry.question, topic: 'question' },
    { title: '試せること', text: entry.action, topic: 'action' },
  ] satisfies { title: string; text: string; topic: DailyTopic & keyof typeof traitIcons }[];
  return <>{traits.map(({ title, text, topic }, index) => <Pop key={title} delay={index * 60}><Card>
    {type ? <>
      <CardHeading title={title} icon={traitIcons[topic]} />
      <SentenceAccent text={text} color={C.gold} focus={0} />
      <SentenceAccent text={fixedTypeCopy(type, topic, 4)} color={C.gold} />
    </> : <>
      <Text accessibilityRole="header" style={S.h3}>{title}</Text>
      <Text style={S.body}>{text}</Text>
    </>}
  </Card></Pop>)}</>;
}

export function NameReadingDetails({ profile }: { profile: Profile }) {
  const { t, Y, M, D, name, total, pc, mc, z, o } = profile;
  const season = SEASON[t.mod];
  const nature = readingText.SEASON_INFO[t.mod];
  const bandIndex = t.num <= 2 ? 0 : t.num <= 3.5 ? 1 : 2;
  const band = readingText.BAND[bandIndex];
  const depth = content.depths[t.ni];
  const spread = (t.num - 3.25) / 2.25;
  const strengths = [1 - 0.1 * Math.abs(spread), .55 + .2 * spread, .3, .55 - .2 * spread];
  const depthColor = '#9fd3ff';
  const markColor = '#c9b6ef';
  return <>
    <Section title="占いタイプと名札の決まり方" note="「冬の深海」などのタイプ名は季節と深さの組み合わせです。名札には、深さの数値と「−」「A」の有無も表れます。" />
    <Card>
      <Text accessibilityRole="header" style={S.h3}>季節 · {season.n}の海</Text>
      <Text style={S.body}>{nature.what}。得意なのは<Text style={[styles.focus, { color: season.col }]}>{nature.good}</Text>。<Text style={{ color: season.col }}>気をつけたいのは{nature.care}です。</Text></Text>
      <Text style={S.body}>あなたの海の時計は、{season.n}の拠点で頂点の「{STAGES[8].n}」を迎え、毎年少しずつ前倒しで進みます。{season.moon}に力が出やすく、正反対の季節は「{SEASON[(t.mod + 2) % 4].n}」です。</Text>
      <Text style={S.tiny}>生年月日　（{Y}＋{M}＋{D}）÷ 4 の余り {t.mod}</Text>
      <Text style={S.body}>{fixedTypeCopy(t, 'personality', 2)}</Text>
    </Card>
    <Card>
      <Text accessibilityRole="header" style={S.h3}>深さ · {t.num.toFixed(1)} · {band.n}の帯</Text>
      <Text style={S.body}>{band.t}</Text>
      <Text style={S.body}>{depth[1]}。<Text style={[styles.focus, { color: depthColor }]}>{depth[2]}で力を出しやすく</Text>、{depth[3]}では余白を残しておきましょう。</Text>
      <Meter title="季節の中での深さ" value={(t.num - 1) / 4.5} color={C.muted} caption={t.num.toFixed(1)} />
      <Text style={S.tiny}>「{name}」の総画数 {total}画から判定</Text>
      <SentenceAccent text={fixedTypeCopy(t, 'question', 3)} color={depthColor} />
    </Card>
    <Card>
      <Text accessibilityRole="header" style={S.h3}>向かい風と渦</Text>
      <Text style={[S.body, styles.focus, { color: markColor }]}>− 向かい風 {t.minus ? 'あり' : 'なし'} ／ A 渦 {t.A ? 'あり' : 'なし'}</Text>
      <TideMarks profile={profile} />
      {t.minus && <Text style={S.body}>占術上は向かい風がかかり、暖流・寒流との相性が同じ季節の標準の名札と逆に働きます。</Text>}
      {t.A && <Text style={S.body}>占術上は月の距離に呼応し、個人の読みの振れ幅が大きくなります。</Text>}
      <Text style={S.tiny}>生年月日の桁　プラス {pc}・マイナス {mc}（同数かつ1以上で「−」）</Text>
      <Text style={S.tiny}>生年月日と名前の画数を二進数で数えると、0が{z}個・1が{o}個（同数で「A」）</Text>
      <SentenceAccent text={fixedTypeCopy(t, 'shadow', 4)} color={markColor} />
    </Card>
    <Card>
      <Text accessibilityRole="header" style={S.h3}>あなたの四つの力</Text>
      <SentenceAccent text="誰もが四つの力を持っています。季節はどの力を使いやすいか、深さは隣り合う季節の力にどれほど近いかを表します。" color={season.col} />
      {seasonOrder.map(mod => <Meter key={mod} title={SEASON[mod].act + '力'}
        color={mod === t.mod ? season.col : C.muted} value={strengths[(mod - t.mod + 4) % 4]} />)}
      <Text style={S.body}>{fixedTypeCopy(t, 'relations', 5)}</Text>
    </Card>
  </>;
}
