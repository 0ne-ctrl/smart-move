// SCENA 3 (battute 5–14): la demo. Un solo calendario, sempre nello stesso punto, per cinque momenti di 2 battute:
//   A) i limiti si scelgono con −/+ (come nell'onboarding), poi gli smart cadono uno per ottavo, dal primo all'ultimo del mese
//   B) un click segna martedì 13 come ferie e gli altri smart si risistemano da soli
//   C) il segmento passa a "Vicino al weekend" e il mese si ripianifica a ondata
//   D) click sul 19 → "Ufficio ogni lunedì": i lunedì diventano ufficio fissato e gli smart vanno a fine settimana
//   E) l'icona calendario apre l'export, "Scarica", e smart e ferie atterrano come eventi in una vista calendario
// Cambiano solo le scritte sopra, con un colpo sul primo battito di ogni momento.
import { Audio } from '@remotion/media';
import { AbsoluteFill, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Calendar, SIGN } from '../Calendar';
import { useT } from '../i18n';
import { monthPlan, QUOTA, withWeekly } from '../plan';
import { Cursor, Menu, menuRow } from '../Pointer';
import { Button, C, Count, FONT, K, mix, pressed, R, ROUND, SegIcon, SHADOW } from '../theme';
import { BAR, BEAT, punch, SPRING } from '../timing';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const DAY = '2026-10-13', FERIE = { [DAY]: 'ferie' as const };
// I quattro piani mostrati, calcolati con la vera logica dell'app
const alterni = monthPlan(2026, 9), order = alterni.filter(x => x.state === 'smart-auto').map(x => x.key);
const conFerie = monthPlan(2026, 9, FERIE), weekend = monthPlan(2026, 9, FERIE, 'weekend');
// D: ogni lunedì di ottobre in ufficio (1 = lunedì, come wd nell'app); E: gli stessi giorni senza segni, per la vista calendario
const MON = '2026-10-19', fisso = monthPlan(2026, 9, withWeekly(FERIE, { '2026-10': [1] }, 2026), 'weekend');
const plain = fisso.map(x => ({ ...x, state: x.state === 'weekend' ? x.state : 'auto' as const }));
const events = fisso.filter(x => x.state.startsWith('smart') || x.state === 'ferie');
const row = (key: string) => Math.floor((3 + +key.slice(8) - 1) / 7); // riga della griglia (ottobre 2026 parte di giovedì)

// Inizio dei tre momenti e degli eventi (fotogrammi della scena, tutti su battiti o ottavi)
const A = 0, B = 2 * BAR, CC = 4 * BAR, D = 6 * BAR, E = 8 * BAR, LEN = 10 * BAR;
const PLUS1 = A, PLUS2 = A + BEAT;           // "+" degli smart al mese (9 → 10) e del massimo a settimana (2 → 3), sul battere
const PICK0 = A + BEAT, PICK = BEAT / 2;      // primo smart al secondo battito, insieme al secondo "+", poi uno per ottavo
const CLICK1 = B + 2 * BEAT, CLICK2 = B + BAR; // click sul giorno, click su "Ferie" (battere della battuta dopo)
const SWITCH = CC + BEAT;                      // scatto dell'interruttore
const CLICK3 = D + 2 * BEAT, CLICK4 = D + BAR; // click sul 19, click su "Ufficio ogni lunedì"
const WAVE = CLICK4 + 4;                       // ondata dei lunedì: una riga per ottavo
const CLICK5 = E + BEAT, CLICK6 = E + 3 * BEAT; // click sull'icona calendario, click su "Scarica"
const SWAP = E + BAR;                          // battuta 14: il calendario diventa vista calendario
const LAND = SWAP + BEAT / 2;                  // gli eventi atterrano una riga per ottavo
const ROWS = [0, 1, 2, 3, 4];
const SEG = 460, SEG_H = 120; // un segmento dello schema: ci sta la scritta più lunga con l'icona e ~30px per lato

// Comparsa dei comandi sotto il calendario, centrati: salgono di poco mentre si accendono
const rise = (frame: number): React.CSSProperties => ({
  opacity: interpolate(frame, [0, 6], [0, 1], clamp), translate: `-50% ${interpolate(frame, [0, 8], [40, 0], clamp)}px`,
});

// Titolo e sottotitolo di un momento: le parole entrano a colpi, all'uscita salgono e spariscono
const Caption: React.FC<{ frame: number; from: number; to: number; i: number }> = ({ frame, from, to, i: n }) => {
  const [title, sub] = useT().captions[n];
  if (frame < from || frame >= to) return null;
  const out = interpolate(frame, [to - 7, to], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', top: 210, left: 40, right: 40, textAlign: 'center', whiteSpace: 'nowrap', opacity: 1 - out, translate: `0px ${-50 * out}px` }}>
      <div style={{ fontSize: 100, fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.02em', ...ROUND }}>
        {title.split(' ').map((w, i) => (
          <span key={i} style={{ display: 'inline-block', margin: '0 0.125em', ...punch(frame, from + i * 3, 1.6) }}>{w}</span>
        ))}
      </div>
      <div style={{ fontSize: 48, fontWeight: 500, color: C.muted, marginTop: 18,
        opacity: interpolate(frame, [from + 10, from + 16], [0, 1], clamp),
        translate: `0px ${interpolate(frame, [from + 10, from + 18], [24, 0], { ...clamp, easing: Easing.out(Easing.cubic) })}px` }}>{sub}</div>
    </div>
  );
};

export const DemoScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useT();
  const sp = (at: number, damping = 12) => spring({ frame: frame - at, fps, config: { damping } });

  // Quale piano mostrare e come passare dal precedente (p = avanzamento per giorno)
  let days = alterni, prevDays, p: (key: string) => number, label: React.ReactNode;
  if (frame < B) {
    p = key => { const i = order.indexOf(key); return i < 0 ? 1 : sp(PICK0 + i * PICK); };
    label = <Count n={order.filter((_, i) => frame >= PICK0 + i * PICK).length} q={QUOTA} size={30} />;
  } else if (frame < CC) {
    days = conFerie; prevDays = alterni;
    p = key => key === DAY ? sp(CLICK2 + 2, 14) : sp(CLICK2 + BEAT); // prima le ferie, poi gli smart che cambiano
    label = <Count n={QUOTA} q={QUOTA} ferie={frame < CLICK2 ? 0 : 1} size={30} />;
  } else if (frame < D) {
    days = weekend; prevDays = conFerie;
    p = key => sp(SWITCH + 6 + (+key.slice(8)) * 1.5, 13); // ondata giorno per giorno
    label = <Count n={QUOTA} q={QUOTA} ferie={1} size={30} />;
  } else if (frame < SWAP) {
    days = fisso; prevDays = weekend;
    // riga per riga: prima il lunedì diventa ufficio, 3 fotogrammi dopo si spostano gli smart della settimana
    p = key => sp(WAVE + row(key) * PICK + (fisso.find(x => x.key === key)?.state === 'office' ? 0 : 3), 13);
    label = <Count n={QUOTA} q={QUOTA} ferie={1} size={30} />;
  } else {
    days = plain; prevDays = fisso;
    p = () => sp(SWAP, 20); // i segni dell'app si spengono tutti insieme sul battere
    label = t.events(events.filter(x => frame >= LAND + row(x.key) * PICK).length);
  }

  // Telecamera: entra con un piccolo zoom, si avvicina al 13 durante il click, esce alla fine
  const enter = sp(0, 200), leave = interpolate(frame, [LEN - 8, LEN], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const push = interpolate(frame, [B, CLICK1, CLICK2 + BEAT, CC, D, CLICK3, CLICK4 + BEAT, E], [1, 1.08, 1.08, 1, 1, 1.08, 1.08, 1],
    { ...clamp, easing: Easing.inOut(Easing.cubic) });
  // Finestra dell'export: si apre dopo il click sull'icona, si chiude dopo "Scarica" (come Menu)
  const dlg = sp(CLICK5 + 2, 18) * interpolate(frame, [CLICK6 + 3, CLICK6 + 10], [1, 0], clamp);
  // Overlay sui giorni: menu e cursore in B e D, etichette degli eventi in E
  const overlay: Record<string, React.ReactNode> =
    frame >= B && frame < CC ? { [DAY]: <><Menu frame={frame} c1={CLICK1} c2={CLICK2} weekday={t.tuesday} pick={3} /><Cursor frame={frame} c1={CLICK1} c2={CLICK2} b={[110, menuRow(3)]} /></> }
    : frame >= D && frame < E ? { [MON]: <><Menu frame={frame} c1={CLICK3} c2={CLICK4} weekday={t.monday} pick={4} />
        <Cursor frame={frame} c1={CLICK3} c2={CLICK4} b={[250, menuRow(4)]} /></> }
    : frame >= SWAP ? Object.fromEntries(events.map(x => [x.key, <Chip key={x.key} ferie={x.state === 'ferie'} p={sp(LAND + row(x.key) * PICK, 14)} />]))
    : {};

  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text, colorScheme: 'light' }}>
      {/* Suoni: un pop per smart (scala che sale), clic, evidenziatore, interruttore, fruscio d'uscita */}
      {order.map((_, i) => <Audio key={i} name={`Pop smart ${i + 1}`} from={PICK0 + i * PICK} src={staticFile(`sfx/pop-${i}.wav`)} volume={0.4} />)}
      {/* il secondo "+" non ha clic: cade insieme al primo pop */}
      <Audio name="Più al mese" from={PLUS1} src={staticFile('sfx/click.wav')} volume={0.6} />
      <Audio name="Clic giorno" from={CLICK1 - 1} src={staticFile('sfx/click.wav')} volume={0.7} />
      <Audio name="Clic ferie" from={CLICK2 - 1} src={staticFile('sfx/click.wav')} volume={0.7} />
      <Audio name="Evidenziatore" from={CLICK2 + 2} src={staticFile('sfx/ferie.wav')} volume={0.4} />
      <Audio name="Pop spostato" from={CLICK2 + BEAT} src={staticFile('sfx/pop-5.wav')} volume={0.4} />
      <Audio name="Interruttore" from={SWITCH - 1} src={staticFile('sfx/switch.wav')} volume={0.5} />
      <Audio name="Clic lunedì" from={CLICK3 - 1} src={staticFile('sfx/click.wav')} volume={0.7} />
      <Audio name="Clic giorno fisso" from={CLICK4 - 1} src={staticFile('sfx/click.wav')} volume={0.7} />
      <Audio name="Scatto giorno fisso" from={CLICK4 + 1} src={staticFile('sfx/switch.wav')} volume={0.5} />
      {ROWS.map(r => <Audio key={'d' + r} name={`Pop ondata ${r + 1}`} from={WAVE + r * PICK + 3} src={staticFile(`sfx/pop-${3 + r}.wav`)} volume={0.35} />)}
      <Audio name="Clic icona" from={CLICK5 - 1} src={staticFile('sfx/click.wav')} volume={0.7} />
      <Audio name="Clic scarica" from={CLICK6 - 1} src={staticFile('sfx/click.wav')} volume={0.7} />
      <Audio name="Fruscio vista calendario" from={SWAP - 8} src={staticFile('sfx/whoosh.wav')} volume={0.3} />
      {ROWS.map(r => <Audio key={'e' + r} name={`Pop eventi ${r + 1}`} from={LAND + r * PICK} src={staticFile(`sfx/pop-${5 + r}.wav`)} volume={0.35} />)}
      <Audio name="Fruscio uscita" from={LEN - 10} src={staticFile('sfx/whoosh.wav')} volume={0.35} />

      <AbsoluteFill style={{ opacity: 1 - leave, scale: String(1 - 0.15 * leave) }}>
        <Caption frame={frame} from={A} to={B} i={0} />
        <Caption frame={frame} from={B} to={CC} i={1} />
        <Caption frame={frame} from={CC} to={D} i={2} />
        <Caption frame={frame} from={D} to={E} i={3} />
        <Caption frame={frame} from={E} to={LEN} i={4} />

        {/* Il calendario: sempre qui, cambia solo il contenuto */}
        <div style={{ position: 'absolute', top: 560, left: '50%', translate: '-50% 0px', transformOrigin: frame < CC ? '30% 50%' : '12% 62%',
          opacity: enter, scale: String(interpolate(enter, [0, 1], [0.85, 1]) * push) }}>
          <Calendar y={2026} m={9} days={days} prevDays={prevDays} p={p} label={label} overlay={overlay} />
        </div>

        {/* A: i due limiti dell'onboarding, con −/+ (solo nel primo momento): elenco a segmenti, angoli larghi solo agli estremi */}
        {frame < B && <div style={{ position: 'absolute', top: 1480, left: 83, width: 914, display: 'grid', gap: 2 * K, ...punch(frame, A, 1.3) }}>
          <Stepper frame={frame} label={t.steppers[0]} from={9} at={PLUS1} radius={`${R.xl}px ${R.xl}px ${R.xs}px ${R.xs}px`} />
          <Stepper frame={frame} label={t.steppers[1]} from={2} at={PLUS2} radius={`${R.xs}px ${R.xs}px ${R.xl}px ${R.xl}px`} />
        </div>}

        {/* B e D: la legenda dell'app, coi segni che si vedono in quel momento */}
        {frame >= B && frame < CC && <Legend frame={frame - B} states={['smart-auto', 'ferie']} />}
        {frame >= D && frame < E && <Legend frame={frame - D} states={['smart-auto', 'office', 'ferie']} />}

        {/* C: i due schemi, come .seg nell'app (solo nel terzo momento) */}
        {frame >= CC && frame < D && <div style={{ position: 'absolute', top: 1500, left: '50%', ...rise(frame - CC), display: 'flex', gap: 2 * K }}>
          {t.seg.map((x, i) => <Segment key={x} frame={frame} week={i === 1}>{x}</Segment>)}
        </div>}

        {/* E: icona calendario (la stessa di #ics nella barra dell'app), poi la finestra dell'export */}
        {frame >= E && <>
          <Button kind="tonal" h={140} icon press={pressed(frame, CLICK5)} style={{ position: 'absolute', top: 1500, left: 470, ...punch(frame, E, 1.4) }}>
            <svg viewBox="0 0 16 16" width="68" height="68" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <rect x="2" y="3" width="12" height="11" rx="2" /><path d="M2 7h12M5.5 1.5v3M10.5 1.5v3" />
            </svg>
          </Button>
          {dlg > 0.01 && <ExportDialog open={dlg} press={pressed(frame, CLICK6)} />}
          <div style={{ position: 'absolute', left: 540, top: 1570 }}>
            <Cursor frame={frame} c1={CLICK5} c2={CLICK6} b={[290, -190]} />
          </div>
        </>}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Legenda, come la barra flottante in basso nell'app: segno e nome. frame parte da 0 quando compare
type Known = keyof ReturnType<typeof useT>['legend'];
const Legend: React.FC<{ frame: number; states: Known[] }> = ({ frame, states }) => {
  const names = useT().legend;
  return (
    <div style={{ position: 'absolute', top: 1500, left: '50%', ...rise(frame), display: 'flex', alignItems: 'center', gap: 44, height: 120, padding: '0 50px',
      borderRadius: 60, background: C.surfaceHigh, boxShadow: SHADOW.dialog, whiteSpace: 'nowrap', fontSize: 36 }}>
      {states.map(s => (
        <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 18 }}><i style={{ width: 42, height: 42, flex: 'none', boxSizing: 'border-box', ...SIGN[s] }} />{names[s]}</div>
      ))}
    </div>
  );
};

// Finestra "Esporta un mese" semplificata (#icsDlg): mese, testo degli smart e delle ferie, Annulla / Scarica.
// Dietro, come nell'app, tutto si scurisce
const ExportDialog: React.FC<{ open: number; press: number }> = ({ open, press }) => {
  const t = useT();
  return (
    <>
      <AbsoluteFill style={{ background: 'rgb(0 0 0 / .4)', opacity: Math.min(1, open), scale: '1.2' /* copre anche i bordi durante l'uscita */ }} />
      <div style={{ position: 'absolute', top: 640, left: 140, width: 800, padding: 60, borderRadius: R.xl, background: C.surfaceHigh, boxShadow: SHADOW.dialog,
        opacity: Math.min(1, open), scale: String(interpolate(open, [0, 1], [0.92, 1])) }}>
        <div style={{ fontSize: 66, fontWeight: 600, marginBottom: 36, ...ROUND }}>{t.exportTitle}</div>
        {/* campi pieni: etichetta piccola, valore, linea in basso; il primo è una tendina */}
        {t.fields.map(([label, value], i) => (
          <div key={label} style={{ position: 'relative', marginTop: 8 * K, padding: '16px 40px 18px', borderRadius: `${R.sm}px ${R.sm}px 0 0`, background: C.surfaceHighest,
            boxShadow: `inset 0 ${-K}px ${C.muted}` }}>
            <div style={{ fontSize: 32, color: C.muted }}>{label}</div>
            <div style={{ fontSize: 44 }}>{value}</div>
            {i === 0 && <svg viewBox="0 0 16 16" width="52" height="52" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
              style={{ position: 'absolute', right: 34, top: 42 }}><path d="M4 6l4 4 4-4" /></svg>}
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 * K, marginTop: 48, fontSize: 42 }}>
          <Button kind="text" h={110}>{t.cancel}</Button>
          <Button kind="filled" h={110} press={press}>{t.download}</Button>
        </div>
      </div>
    </>
  );
};

// Evento di un giorno intero nella vista calendario: etichetta in basso nella casella, cade dall'alto
const Chip: React.FC<{ ferie: boolean; p: number }> = ({ ferie, p }) => {
  const [, smartText, ferieText] = useT().fields.map(([, value]) => value);
  return p <= 0 ? null : (
    <div style={{ position: 'absolute', left: 2, right: 2, bottom: -2, height: 34, lineHeight: '34px', borderRadius: R.xs,
      fontSize: 24, fontWeight: 600, textAlign: 'center', whiteSpace: 'nowrap',
      background: ferie ? C.ferie : C.primary, color: ferie ? C.onFerie : C.onPrimary,
      opacity: Math.min(1, p * 2), translate: `0px ${interpolate(p, [0, 1], [-40, 0])}px` }}>
      {ferie ? ferieText : smartText}
    </div>
  );
};

// Una riga dei limiti, come .stepper nell'onboarding: etichetta, −, numero, +.
// In "at" il + si preme (cambia forma) e il numero sale di uno con un colpo.
const Stepper: React.FC<{ frame: number; label: string; from: number; at: number; radius: string }> = ({ frame, label, from, at, radius }) => {
  const on = frame >= at;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '20px 40px', borderRadius: radius, background: C.surfaceHigh, fontSize: 42, fontWeight: 500 }}>
      <div style={{ marginRight: 'auto' }}>{label}</div>
      <Button kind="tonal" h={96} icon style={{ fontSize: 52 }}>−</Button>
      <div style={{ width: 84, textAlign: 'center', fontSize: 66, fontWeight: 700, ...ROUND, ...(on ? punch(frame, at, 1.6) : {}) }}>{on ? from + 1 : from}</div>
      <Button kind="tonal" h={96} icon press={pressed(frame, at)} style={{ fontSize: 52 }}>+</Button>
    </div>
  );
};

// Uno dei due schemi: pulsanti collegati di Material, con gli angoli stretti verso il vicino. In SWITCH la scelta passa
// dal primo al secondo: quello scelto si riempie e diventa una capsula intera, l'altro torna tenue.
const Segment: React.FC<{ frame: number; week: boolean; children: React.ReactNode }> = ({ frame, week, children }) => {
  const passed = (easing?: (x: number) => number) => interpolate(frame, [SWITCH, SWITCH + 10], week ? [0, 1] : [1, 0], { ...clamp, easing });
  const chosen = passed(), outer = SEG_H / 2, inner = interpolate(passed(SPRING), [0, 1], [R.sm, outer]);
  return (
    <div style={{ width: SEG, height: SEG_H, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, whiteSpace: 'nowrap', fontSize: 42, fontWeight: 500,
      borderRadius: week ? `${inner}px ${outer}px ${outer}px ${inner}px` : `${outer}px ${inner}px ${inner}px ${outer}px`,
      background: mix(C.surfaceHigh, C.primary, chosen), color: mix(C.muted, C.onPrimary, chosen) }}>
      <SegIcon week={week} size={46} />{children}
    </div>
  );
};
