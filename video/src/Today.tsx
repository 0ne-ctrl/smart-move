// Riga di oggi sopra il calendario (#now nell'app, js/today.js): se oggi si va in ufficio o si è in smart, e com'è domani.
// Nel video oggi è il primo ottobre 2026 (vedi plan.ts), in ufficio, e in tutti i piani della demo domani è uno smart
import { useT } from './i18n';
import { C, R, ROUND } from './theme';
import { SIGN } from './ui';

const S = 2.15; // pixel del video per ogni px dell'app: un po' meno di K, per stare tra le scritte e il calendario

export const Today: React.FC<{ style: React.CSSProperties }> = ({ style }) => {
  const { app } = useT();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 * S, boxSizing: 'border-box', padding: `${12 * S}px ${20 * S}px`, borderRadius: R.xl, background: C.surfaceContainer, ...style }}>
      <i style={{ width: 16 * S, height: 16 * S, boxSizing: 'border-box', ...SIGN.auto }} />
      <div style={{ lineHeight: 1.3 }}>
        <div style={{ fontSize: 18 * S, fontWeight: 600, ...ROUND }}>{app.today(app.states.officeDay, false)}</div>
        <div style={{ fontSize: 14 * S, color: C.muted }}>{app.tomorrow(app.states.smartDay)}</div>
      </div>
    </div>
  );
};
