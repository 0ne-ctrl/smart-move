// SCENA 9 (battute 14–15): si torna all'anno.
//   battuta 14 (pausa della musica): la telecamera parte da ottobre e si allarga su tutto l'anno già pianificato
//              (piano vero: ferie della settimana dell'11, ufficio ogni lunedì, schema weekend); un riflesso attraversa l'anno,
//              poi tutto viene risucchiato al centro sulla salita
//   battuta 15 (colpo finale): icona con la S che si timbra a sedicesimi, nome, frase, indirizzo
import { Audio } from '@remotion/media';
import { AbsoluteFill, Easing, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useT } from '../i18n';
import { monthSlot, useLayout } from '../layout';
import { FERIE, isSmart, OCTOBER, withWeekly, YEAR, yearPlan } from '../plan';
import { Shape } from '../../../video/src/shapes';
import { C, FONT, mix, ROUND, SPRING } from '../../../video/src/theme';
import { AppIcon, Button, land, S_DAYS, Title } from '../../../video/src/ui';
import { settle } from '../../../video/src/anim';
import { BAR, BEAT, lerp, punch } from '../timing';

// Ogni lunedì in ufficio da ottobre a dicembre, come fa l'app con "fino a dicembre"
const PLAN = yearPlan(YEAR, withWeekly(FERIE, { [OCTOBER]: [1], [`${YEAR}-11`]: [1], [`${YEAR}-12`]: [1] }, YEAR), 'weekend');
const SUCK = BAR - 12, HIT = BAR;

export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useT(), L = useLayout(), Y = { ...L.year, y0: L.year.y0 + (L.portrait ? 70 : 50) };
  // ottobre (mese 9): da lì parte la telecamera
  const october = monthSlot(Y, 9), ox = october.x + 3.5 * Y.cell, oy = october.y + Y.title + 3 * Y.cell;
  const zoomStart = (L.portrait ? 900 : 800) / (7 * Y.cell);
  const z = lerp(frame, [0, 36], [0, 1], Easing.bezier(0.6, 0, 0.1, 1));
  const s = zoomStart + (1 - zoomStart) * z;
  // la telecamera porta ottobre dal centro dello schermo alla sua posizione
  const tx = (L.W / 2 - ox) * (1 - z), ty = (L.H / 2 - oy) * (1 - z);
  const suck = lerp(frame, [SUCK, HIT], [0, 1], Easing.in(Easing.cubic));
  const shine = lerp(frame, [22, 52], [-0.3, 1.3]); // onda in diagonale: gli smart si gonfiano e schiariscono al passaggio

  const grid = PLAN.map((days, m) => {
    const { x: mx, y: my, offset } = monthSlot(Y, m);
    return (
      <div key={m}>
        <div style={{ position: 'absolute', left: mx, top: my, fontSize: Y.title * 0.62, fontWeight: 700, letterSpacing: '0.12em',
          color: m === 9 ? C.text : C.primary, textTransform: 'uppercase' }}>{t.months[m].slice(0, 3)}</div>
        {days.map((x, i) => {
          const c = (offset + i) % 7, r = Math.floor((offset + i) / 7);
          const px = mx + c * Y.cell, py = my + Y.title + r * Y.cell;
          const glow = Math.max(0, 1 - Math.abs((px / L.W + py / L.H) / 2 - shine) * 6);
          const k = Y.cell, st = x.state;
          const box: React.CSSProperties = { position: 'absolute', left: px + k * 0.12, top: py + k * 0.12, width: k * 0.76, height: k * 0.76, borderRadius: '50%' };
          // ferie: capsula, angoli dritti verso un altro giorno di ferie nella stessa riga (così di fila fanno una capsula sola)
          if (st === 'ferie') {
            const l = c > 0 && days[i - 1]?.state === 'ferie' ? 0 : k * 0.21, rr = c < 6 && days[i + 1]?.state === 'ferie' ? 0 : k * 0.21;
            return <div key={i} style={{ ...box, left: px - 1, width: k + 2, top: py + k * 0.3, height: k * 0.42, borderRadius: `${l}px ${rr}px ${rr}px ${l}px`, background: C.ferie }} />;
          }
          if (isSmart(st)) return <div key={i} style={{ ...box, background: mix(C.primary, C.primaryContainer, glow), scale: String(1 + 0.18 * glow) }} />;
          if (st === 'office') return <div key={i} style={{ ...box, borderRadius: '28%', background: C.surfaceHighest, border: `2px solid ${C.text}` }} />;
          if (st === 'holiday') return <div key={i} style={{ ...box, background: C.onHoliday, opacity: 0.85 }} />;
          return <div key={i} style={{ ...box, left: px + k * 0.38, top: py + k * 0.38, width: k * 0.24, height: k * 0.24, borderRadius: '50%',
            background: C.muted, opacity: st === 'weekend' ? 0.25 : 0.5 }} />;
        })}
      </div>
    );
  });

  const icon = L.icon.size * (L.portrait ? 0.82 : 0.62);
  const burst = lerp(frame, [HIT + 2 * BEAT, HIT + 2 * BEAT + 12], [0, 1], SPRING); // la forma dietro l'icona scatta insieme all'indirizzo, poi si ferma come lo sfondo
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: frame < HIT ? C.text : C.onPrimaryContainer, colorScheme: 'light', overflow: 'hidden' }}>
      <Audio name="Risucchio" from={SUCK - 6} src={staticFile('sfx/whoosh.wav')} volume={0.4} />
      {S_DAYS.map((_, i) => <Audio key={i} name={`S ${i + 1}`} from={Math.round(HIT + 2 + i * BEAT / 4)} src={staticFile(`sfx/pop-${i}.wav`)} volume={0.18} />)}
      {frame < HIT && (
        <AbsoluteFill style={{ opacity: 1 - suck, scale: String(1 - 0.92 * suck), rotate: `${-20 * suck}deg` }}>
          <AbsoluteFill style={{ translate: `${tx}px ${ty}px`, scale: String(s), transformOrigin: `${ox}px ${oy}px` }}>{grid}</AbsoluteFill>
          <div style={{ position: 'absolute', top: L.portrait ? 150 : 70, width: '100%', textAlign: 'center' }}>
            <div style={{ fontSize: L.portrait ? 96 : 84, fontWeight: 700, letterSpacing: '-0.025em', ...ROUND, ...punch(frame, 1.5 * BEAT, 1.5) }}>{t.year[0]}</div>
            <div style={{ fontSize: L.portrait ? 50 : 44, fontWeight: 500, color: C.muted, ...punch(frame, 2 * BEAT, 1.2) }}>{t.year[1]}</div>
          </div>
        </AbsoluteFill>
      )}
      {frame >= HIT && (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: L.portrait ? 50 : 30, padding: 60,
          scale: String(1 + 0.04 * lerp(frame, [HIT, 2 * BAR], [0, 1])) }}>
          <div style={{ position: 'relative', width: icon, height: icon, marginTop: icon * 0.3, marginBottom: icon * 0.4 }}>
            <div style={{ position: 'absolute', left: icon / 2, top: icon / 2, ...punch(frame, HIT, 0.4) }}>
              <Shape name="cookie9" to="verySunny" p={burst} x={0} y={0} r={icon * (0.82 + 0.12 * burst)} turn={(settle(frame, HIT + 2 * BEAT) - HIT) * 0.4 + 20 * burst} color={C.tonal} />
            </div>
            <AppIcon size={icon} day={i => land(frame, HIT + 2 + i * BEAT / 4)} style={{ position: 'relative', ...punch(frame, HIT, 1.8) }} />
          </div>
          <Title size={L.portrait ? 166 : 150} style={punch(frame, HIT + 2, 1.6)} />
          <div style={{ fontSize: L.portrait ? 46 : 40, fontWeight: 500, textAlign: 'center', maxWidth: 900, lineHeight: 1.3,
            ...punch(frame, HIT + BEAT, 1.2) }}>{t.outro[0]}<br />{t.outro[1]}</div>
          <Button kind="filled" h={L.portrait ? 128 : 100} style={{ fontSize: L.portrait ? 54 : 44, ...punch(frame, HIT + 2 * BEAT, 1.5),
            translate: `0px ${(1 - spring({ frame: frame - HIT - 2 * BEAT, fps, config: { damping: 12 } })) * 40}px` }}>smart-move.it</Button>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
