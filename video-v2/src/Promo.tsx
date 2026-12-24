// ============================================================
// PROMO v2 "Un anno in 32 secondi", montato sulla musica (scripts/suoni.mjs, 120 BPM):
//   conteggio (0) → anno (120) → drop + logo (240) → il mese (300) → l'anno pianificato + chiusura (840) → fine (960)
// Dall'anno si scende al mese, alla settimana, al giorno, e alla fine si torna all'anno.
// ============================================================
import { Audio } from '@remotion/media';
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { CountScene } from './scenes/Count';
import { YearScene } from './scenes/Year';
import { MonthScene } from './scenes/Month';
import { OutroScene } from './scenes/Outro';
import { LangContext, type Lang } from './i18n';
import { Background, type Section } from '../../video/src/Background';
import { BAR, BEAT, DROP, END, MONTH, OUTRO, YEAR } from './timing';

// Fondo di ogni sezione: conteggio e anno al buio, sul drop esplode il blu, poi il mese è chiaro; il blu torna sul colpo finale.
// Le forme negli angoli si trasformano ogni 2 battute, contate dal mese
export const BACKGROUND = {
  sections: [
    { from: 0, tone: 'dark', wipe: 'cookie9' }, { from: DROP, tone: 'blue', wipe: 'softBurst' },
    { from: MONTH, tone: 'light', wipe: 'cookie9' }, { from: END - BAR, tone: 'blue', wipe: 'sunny' },
  ] satisfies Section[],
  beat: BEAT, start: MONTH, step: 2 * BAR, hit: END - BAR,
};

export const Promo: React.FC<{ lang: Lang }> = ({ lang }) => {
  const frame = useCurrentFrame();
  return (
    <LangContext.Provider value={lang}>
      <AbsoluteFill>
        <Background frame={frame} {...BACKGROUND} />
        <Audio name="Musica" src={staticFile('sfx/music.wav')} />
        <Sequence name="Conteggio" durationInFrames={YEAR}><CountScene /></Sequence>
        <Sequence name="Anno e drop" from={YEAR} durationInFrames={MONTH - YEAR}><YearScene /></Sequence>
        <Sequence name="Il mese" from={MONTH} durationInFrames={OUTRO - MONTH}><MonthScene /></Sequence>
        <Sequence name="Anno pianificato e chiusura" from={OUTRO} durationInFrames={END - OUTRO}><OutroScene /></Sequence>
      </AbsoluteFill>
    </LangContext.Provider>
  );
};
