// SCENA 4 (battute 15–16): chiusura. Sul taglio entra l'icona dell'app e la sua "S" si accende giorno per giorno,
// poi nome e frase a colpi; sul colpo finale della musica (battuta 16) arriva l'indirizzo del sito con un piccolo accordo.
import { Audio } from '@remotion/media';
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { useT } from '../i18n';
import { Shape } from '../shapes';
import { Button, C, FONT, S_DAYS, Title } from '../theme';
import { BAR, BEAT, punch, SPRING } from '../timing';

const HIT = BAR; // colpo finale = inizio della battuta 16
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Icona dell'app, copiata da icons/icon.svg (se cambi quella, aggiorna qui): un mese di giorni (7 colonne × 5 settimane),
// i 10 accesi formano la "S" (S_DAYS in theme.tsx) da martedì a venerdì. I puntini stanno su tutti i 35 giorni,
// come un calendario vuoto (sabato e domenica più tenui): ogni giorno acceso copre il suo, quindi alla fine l'icona è quella dell'app.
// Unica differenza: qui è un cerchio, che sta meglio dentro la forma ondulata (24/12/2026); è anche come la ritagliano molti telefoni Android.
const ICON = 330; // diametro in px
const DOTS = Array.from({ length: 35 }, (_, i) => [118 + (i % 7) * 46, 164 + Math.floor(i / 7) * 46]);
const AppIcon: React.FC<{ frame: number }> = ({ frame }) => (
  <svg viewBox="0 0 512 512" width={ICON} height={ICON} style={{ position: 'relative', ...punch(frame, 0, 1.8) }}>
    <rect width="512" height="512" rx="256" fill="#005ab4" />
    {DOTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" fill={i % 7 > 4 ? '#2f7ad6' : '#66a0ff'} />)}
    {/* un giorno acceso ogni sedicesimo, con il "timbro" dell'app (cresce, supera un poco la misura e torna) */}
    {S_DAYS.map(([c, r], i) => {
      const at = 4 + i * BEAT / 4;
      return <circle key={i} cx={164 + c * 46} cy={164 + r * 46} r="20.5" fill="#eff2ff"
        style={{ transformBox: 'fill-box', transformOrigin: 'center', opacity: interpolate(frame, [at, at + 2], [0, 1], clamp),
          scale: String(interpolate(frame, [at, at + 7], [0.4, 1], { ...clamp, easing: SPRING })) }} />;
    })}
  </svg>
);

export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const t = useT();
  const burst = interpolate(frame, [HIT, HIT + 12], [0, 1], { ...clamp, easing: SPRING });
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.onPrimaryContainer, colorScheme: 'light', alignItems: 'center', justifyContent: 'center', gap: 50, padding: '100px 80px' }}>
      {/* Accordo do-mi-la sul colpo finale */}
      <Audio name="Accordo do" from={HIT} src={staticFile('sfx/pop-5.wav')} volume={0.25} />
      <Audio name="Accordo mi" from={HIT} src={staticFile('sfx/pop-7.wav')} volume={0.2} />
      <Audio name="Accordo la" from={HIT} src={staticFile('sfx/pop-9.wav')} volume={0.2} />
      {/* Dietro l'icona una forma di Material che gira piano; sul colpo finale scatta da biscotto a sole */}
      <div style={{ position: 'relative', width: ICON, height: ICON, marginBottom: 115 }}>
        <div style={{ position: 'absolute', inset: 0, ...punch(frame, 0, 0.4) }}>
          <Shape name="cookie9" to="verySunny" p={burst} x={ICON / 2} y={ICON / 2} r={270 + 40 * burst} turn={frame * 0.4 + 20 * burst} color={C.tonal} />
        </div>
        <AppIcon frame={frame} />
      </div>
      <Title size={164} style={punch(frame, BEAT, 1.8)} />
      <div style={{ fontSize: 52, fontWeight: 500, textAlign: 'center', lineHeight: 1.3 }}>
        <div style={punch(frame, 2 * BEAT, 1.3)}>{t.outro[0]}</div>
        <div style={punch(frame, 3 * BEAT, 1.3)}>{t.outro[1]}</div>
      </div>
      {/* L'indirizzo è l'azione principale: pulsante pieno */}
      <Button kind="filled" h={132} style={{ fontSize: 56, marginTop: 20, ...punch(frame, HIT, 1.6) }}>smart-move.it</Button>
    </AbsoluteFill>
  );
};
