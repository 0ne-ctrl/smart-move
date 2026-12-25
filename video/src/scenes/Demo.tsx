// SCENA 3 (battute 5–14): la demo. Un solo calendario, sempre nello stesso punto, per cinque momenti di 2 battute:
//   A) i limiti si scelgono con −/+ (come nell'onboarding), poi gli smart cadono uno per ottavo, dal primo all'ultimo del mese
//   B) un tocco su martedì 13 apre il pannello del giorno: "ferie", gli altri smart si risistemano, segnati, e l'avviso dice quanti
//   C) il segmento passa a "Vicino al weekend" e il mese si ripianifica a ondata
//   D) tocco sul 19 → ufficio ogni lunedì, "solo ottobre": i lunedì diventano ufficio fissato e gli smart vanno a fine settimana
//   E) l'icona dell'export ne apre la finestra, "Scarica", e smart e ferie atterrano come eventi in una vista calendario
// Cambiano solo le scritte sopra, con un colpo sul primo battito di ogni momento. È l'app su telefono, il primo ottobre 2026.
import { Audio } from '@remotion/media';
import { AbsoluteFill, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { lerp } from '../anim';
import { Calendar, dayCenter, row } from '../Calendar';
import { cap, useT } from '../i18n';
import { changes, isSmart, QUOTA } from '../plan';
import { Finger, Sheet, STATE_Y, WEEKLY_Y } from '../Sheet';
import { C, FONT, K, R, ROUND, SHADOW } from '../theme';
import { Today } from '../Today';
import { Button, Count, pressed, Schemes, Snack } from '../ui';
import { BAR, BEAT, punch } from '../timing';

const DAY = '2026-10-13', MON = '2026-10-19', TODAY = 1;
// I quattro piani mostrati, calcolati con la vera logica dell'app: le modifiche di B, C e D, una dopo l'altra
const [stepB, stepC, stepD] = changes([s => s.setDay(DAY, 'ferie'), s => s.setMode('weekend'), s => s.toggleWeekly(MON, 'office')]);
const alterni = stepB.before, conFerie = stepB.after, weekend = stepC.after, fisso = stepD.after;
const order = alterni.filter(x => x.state === 'smart-auto').map(x => x.key);
// E: gli stessi giorni di D senza segni, per la vista calendario
const plain = fisso.map(x => ({ ...x, state: x.state === 'weekend' ? x.state : 'auto' as const }));
const events = fisso.filter(x => isSmart(x.state) || x.state === 'ferie');

// Inizio dei tre momenti e degli eventi (fotogrammi della scena, tutti su battiti o ottavi)
const A = 0, B = 2 * BAR, CC = 4 * BAR, D = 6 * BAR, E = 8 * BAR, LEN = 10 * BAR;
const PLUS1 = A, PLUS2 = A + BEAT;           // "+" degli smart al mese (9 → 10) e del massimo a settimana (2 → 3), sul battere
const PICK0 = A + BEAT, PICK = BEAT / 2;      // primo smart al secondo battito, insieme al secondo "+", poi uno per ottavo
const CLICK1 = B + 2 * BEAT, CLICK2 = B + BAR; // tocco sul giorno, tocco su "ferie" (battere della battuta dopo)
const SWITCH = CC + BEAT;                      // scatto dell'interruttore
const CLICK3 = D + 2 * BEAT, CLICK4 = D + BAR; // tocco sul 19, tocco su "solo ottobre"
const WAVE = CLICK4 + 4;                       // ondata dei lunedì: una riga per ottavo
const CLICK5 = E + BEAT, CLICK6 = E + 3 * BEAT; // tocco sull'icona dell'export, tocco su "Scarica"
const SWAP = E + BAR;                          // battuta 14: il calendario diventa vista calendario
const LAND = SWAP + BEAT / 2;                  // gli eventi atterrano una riga per ottavo
const ROWS = [0, 1, 2, 3, 4];
// Posizioni sullo schermo: angolo del calendario, bordo alto del pannello del giorno (in D più su, fino ai pulsanti del giorno fisso),
// quanto scorre la pagina in D per lasciare il 19 sopra il pannello (nell'app lo fa openMenu)
const LEFT = 83, TOP = 600, SHEET_B = 1400, SHEET_D = 1165, SCROLL = 130;
const at = (d: number, scroll = 0): [number, number] => [LEFT + dayCenter(d)[0], TOP + dayCenter(d)[1] - scroll];
const SEG = 460, SEG_H = 120; // un segmento dello schema: ci sta la scritta più lunga con l'icona e ~30px per lato

// Comparsa dei comandi sotto il calendario, centrati: salgono di poco mentre si accendono
const rise = (frame: number): React.CSSProperties => ({
  opacity: lerp(frame, [0, 6], [0, 1]), translate: `-50% ${lerp(frame, [0, 8], [40, 0])}px`,
});

// Titolo e sottotitolo di un momento: le parole entrano a colpi, all'uscita salgono e spariscono
const Caption: React.FC<{ frame: number; from: number; to: number; i: number }> = ({ frame, from, to, i: n }) => {
  const [title, sub] = useT().captions[n];
  if (frame < from || frame >= to) return null;
  const out = lerp(frame, [to - 7, to], [0, 1]);
  return (
    <div style={{ position: 'absolute', top: 196, left: 40, right: 40, textAlign: 'center', whiteSpace: 'nowrap', opacity: 1 - out, translate: `0px ${-50 * out}px` }}>
      <div style={{ fontSize: 100, fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.02em', ...ROUND }}>
        {title.split(' ').map((w, i) => (
          <span key={i} style={{ display: 'inline-block', margin: '0 0.125em', ...punch(frame, from + i * 3, 1.6) }}>{w}</span>
        ))}
      </div>
      <div style={{ fontSize: 48, fontWeight: 500, color: C.muted, marginTop: 18,
        opacity: lerp(frame, [from + 10, from + 16], [0, 1]),
        translate: `0px ${lerp(frame, [from + 10, from + 18], [24, 0], Easing.out(Easing.cubic))}px` }}>{sub}</div>
    </div>
  );
};

export const DemoScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useT();
  const sp = (at: number, damping = 12) => spring({ frame: frame - at, fps, config: { damping } });

  // Quale piano mostrare e come passare dal precedente (p = avanzamento per giorno)
  // marks = giorni toccati dalla modifica, segnati finché si vede l'avviso
  let days = alterni, prevDays, marks, p: (key: string) => number, label: React.ReactNode;
  if (frame < B) {
    p = key => { const i = order.indexOf(key); return i < 0 ? 1 : sp(PICK0 + i * PICK); };
    label = <Count n={order.filter((_, i) => frame >= PICK0 + i * PICK).length} q={QUOTA} size={30} />;
  } else if (frame < CC) {
    days = conFerie; prevDays = alterni; marks = stepB.marks;
    p = key => key === DAY ? sp(CLICK2 + 2, 14) : sp(CLICK2 + BEAT); // prima le ferie, poi gli smart che cambiano
    label = <Count n={QUOTA} q={QUOTA} ferie={frame < CLICK2 ? 0 : 1} size={30} />;
  } else if (frame < D) {
    days = weekend; prevDays = conFerie;
    p = key => sp(SWITCH + 6 + (+key.slice(8)) * 1.5, 13); // ondata giorno per giorno
    label = <Count n={QUOTA} q={QUOTA} ferie={1} size={30} />;
  } else if (frame < SWAP) {
    days = fisso; prevDays = weekend; marks = frame < E ? stepD.marks : undefined;
    // riga per riga: prima il lunedì diventa ufficio, 3 fotogrammi dopo si spostano gli smart della settimana
    p = key => sp(WAVE + row(+key.slice(8)) * PICK + (fisso.find(x => x.key === key)?.state === 'office' ? 0 : 3), 13);
    label = <Count n={QUOTA} q={QUOTA} ferie={1} size={30} />;
  } else {
    days = plain; prevDays = fisso;
    p = () => sp(SWAP, 20); // i segni dell'app si spengono tutti insieme sul battere
    label = t.events(events.filter(x => frame >= LAND + row(x.d) * PICK).length);
  }

  // Telecamera: entra con un piccolo zoom, si avvicina al giorno toccato, esce alla fine. In D la pagina scorre in su finché il pannello è aperto
  const enter = sp(0, 200), leave = lerp(frame, [LEN - 8, LEN], [0, 1], Easing.in(Easing.quad));
  const push = lerp(frame, [B, CLICK1, CLICK2 + BEAT, CC, D, CLICK3, CLICK4 + BEAT, E], [1, 1.05, 1.05, 1, 1, 1.05, 1.05, 1], Easing.inOut(Easing.cubic));
  const zoomed = dayCenter(frame < CC ? 13 : 19), scroll = lerp(frame, [CLICK3, CLICK3 + 12, CLICK4 + 3, CLICK4 + 15], [0, SCROLL, SCROLL, 0], Easing.inOut(Easing.cubic));
  // Finestra dell'export: si apre dopo il click sull'icona, si chiude dopo "Scarica" (come Sheet)
  const dlg = sp(CLICK5 + 2, 18) * lerp(frame, [CLICK6 + 3, CLICK6 + 10], [1, 0]);
  // Giorno col pannello aperto (13 in B, 19 in D); in E, sopra i giorni, le etichette degli eventi
  const open = frame >= CLICK1 && frame < CLICK2 ? 13 : frame >= CLICK3 && frame < CLICK4 ? 19 : undefined;
  const overlay = frame < SWAP ? {} : Object.fromEntries(events.map(x => [x.key, <Chip key={x.key} ferie={x.state === 'ferie'} p={sp(LAND + row(x.d) * PICK, 14)} />]));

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
        <div style={{ position: 'absolute', top: TOP, left: LEFT, translate: `0px ${-scroll}px`, transformOrigin: frame < B ? '50% 50%' : `${zoomed[0]}px ${zoomed[1]}px`,
          opacity: enter, scale: String(interpolate(enter, [0, 1], [0.85, 1]) * push) }}>
          <Calendar days={days} prevDays={prevDays} marks={marks} p={p} label={label} overlay={overlay} today={frame < SWAP ? TODAY : undefined} open={open} />
        </div>
        {/* La riga di oggi, dal primo smart in poi; se ne va mentre la pagina scorre e quando il mese diventa vista calendario */}
        <Today style={{ position: 'absolute', left: LEFT, width: 914, top: 416,
          opacity: lerp(frame, [PICK0, PICK0 + 6, SWAP, SWAP + 6], [0, 1, 1, 0]) * lerp(scroll, [0, SCROLL * 0.3], [1, 0]), translate: `0px ${-scroll}px` }} />

        {/* A: i due limiti dell'onboarding, con −/+ (solo nel primo momento): elenco a segmenti, angoli larghi solo agli estremi */}
        {frame < B && <div style={{ position: 'absolute', top: 1490, left: LEFT, width: 914, display: 'grid', gap: 2 * K, ...punch(frame, A, 1.3) }}>
          <Stepper frame={frame} label={t.steppers[0]} from={9} at={PLUS1} radius={`${R.xl}px ${R.xl}px ${R.xs}px ${R.xs}px`} />
          <Stepper frame={frame} label={t.steppers[1]} from={2} at={PLUS2} radius={`${R.xs}px ${R.xs}px ${R.xl}px ${R.xl}px`} />
        </div>}

        {/* B e D: tocco sul giorno, pannello dal basso, scelta; chiuso il pannello, l'avviso con "Annulla" */}
        {frame >= B && frame < CC && <>
          <Notice frame={frame} at={CLICK2 + 13} what={t.app.set(t.app.day(t.tuesday, 13, t.october), t.states[3])} n={stepB.n} />
          <Sheet frame={frame} c1={CLICK1} c2={CLICK2} top={SHEET_B} day={13} weekday={t.tuesday} state={3} />
          <Finger frame={frame} c1={CLICK1} c2={CLICK2} a={at(13)} b={[905, SHEET_B + STATE_Y]} />
        </>}
        {frame >= D && frame < E && <>
          <Notice frame={frame} at={CLICK4 + 13} what={cap(t.app.weekly(false, t.monday, t.october, false))} n={stepD.n} />
          <Sheet frame={frame} c1={CLICK3} c2={CLICK4} top={SHEET_D} day={19} weekday={t.monday} office />
          <Finger frame={frame} c1={CLICK3} c2={CLICK4} a={at(19)} b={[290, SHEET_D + WEEKLY_Y]} scroll={scroll} />
        </>}

        {/* C: i due schemi, come .seg nell'app (solo nel terzo momento) */}
        {frame >= CC && frame < D && <Schemes labels={t.seg} frame={frame} at={SWITCH} w={SEG} h={SEG_H} font={42}
          style={{ position: 'absolute', top: 1500, left: '50%', ...rise(frame - CC) }} />}

        {/* E: icona dell'export (#i-export in index.html), poi la sua finestra */}
        {frame >= E && <>
          <Button kind="tonal" h={140} icon press={pressed(frame, CLICK5)} style={{ position: 'absolute', top: 1500, left: 470, ...punch(frame, E, 1.4) }}>
            <svg viewBox="0 0 16 16" width="68" height="68" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 9.5v-8M5.2 4.3L8 1.5l2.8 2.8" /><path d="M5 6.5H4A1.5 1.5 0 0 0 2.5 8v5A1.5 1.5 0 0 0 4 14.5h8a1.5 1.5 0 0 0 1.5-1.5V8A1.5 1.5 0 0 0 12 6.5h-1" />
            </svg>
          </Button>
          {dlg > 0.01 && <ExportDialog open={dlg} press={pressed(frame, CLICK6)} />}
          <Finger frame={frame} c1={CLICK5} c2={CLICK6} a={[540, 1570]} b={[790, 1486]} />
        </>}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Avviso dopo una modifica: cosa hai scelto e quanti altri smart si sono spostati (renderChange nell'app). Nel video sono tutti a ottobre
const Notice: React.FC<{ frame: number; at: number; what: string; n: number }> = ({ frame, at, what, n }) => {
  const t = useT();
  return <Snack frame={frame} at={at} text={`${what}. ${t.app.moved(n, t.app.inMonth(t.october))}`} undo={t.undo} k={K} style={{ position: 'absolute', left: 16 * K, right: 16 * K, top: 1540 }} />;
};

// Finestra "Esporta un mese" semplificata (#icsDlg): mese, testo degli smart e delle ferie, Condividi / Copia come testo, Annulla / Scarica.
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
        <div style={{ display: 'flex', gap: 8 * K, marginTop: 8 * K, fontSize: 34, whiteSpace: 'nowrap' }}>
          {[t.share, t.copy].map(x => <Button key={x} kind="tonal" h={110} style={{ flex: '1 1 0', padding: 0 }}>{x}</Button>)}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 * K, marginTop: 40, fontSize: 42 }}>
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
