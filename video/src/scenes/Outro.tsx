// SCENA 4 (battute 15–16): chiusura. Sul taglio entra l'icona dell'app e la sua "S" si accende giorno per giorno,
// poi nome e frase a colpi; sul colpo finale della musica (battuta 16) arriva l'indirizzo del sito con un piccolo accordo.
import { Audio } from '@remotion/media';
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { useT } from '../i18n';
import { Shape } from '../shapes';
import { C, FONT, SPRING } from '../theme';
import { BAR, BEAT, punch } from '../timing';
import { AppIcon, Button, land, Title } from '../ui';

const HIT = BAR; // colpo finale = inizio della battuta 16
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const ICON = 330; // diametro dell'icona in px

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
        {/* un giorno della S acceso ogni sedicesimo */}
        <AppIcon size={ICON} day={i => land(frame, 4 + i * BEAT / 4)} style={{ position: 'relative', ...punch(frame, 0, 1.8) }} />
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
