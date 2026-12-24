// Riga di oggi sopra il calendario (#now nell'app, js/today.js): se oggi si va in ufficio o si è in smart, e quando cambia
import { useContext } from 'react';
import { LangContext, useT } from './i18n';
import { isSmart, type Day } from './plan';
import { C, R, ROUND } from './theme';
import { SIGN } from './ui';

const S = 2.15; // pixel del video per ogni px dell'app: un po' meno di K, per stare tra le scritte e il calendario

export const Today: React.FC<{ days: Day[]; today: number; style: React.CSSProperties }> = ({ days, today, style }) => {
  const t = useT(), lang = useContext(LangContext);
  // Nel video oggi è sempre un giorno in ufficio: interessa il primo smart
  const next = days.find(x => x.d > today && isSmart(x.state));
  if (!next) return null;
  const short = new Date(next.key).toLocaleDateString(lang, { timeZone: 'UTC', weekday: 'short', day: 'numeric' });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 * S, boxSizing: 'border-box', padding: `${12 * S}px ${20 * S}px`, borderRadius: R.xl, background: C.surfaceContainer, ...style }}>
      <i style={{ width: 16 * S, height: 16 * S, boxSizing: 'border-box', ...SIGN.auto }} />
      <div style={{ lineHeight: 1.3 }}>
        <div style={{ fontSize: 18 * S, fontWeight: 600, ...ROUND }}>{t.app.today(t.app.states.officeDay, false)}</div>
        <div style={{ fontSize: 14 * S, color: C.muted }}>{t.app.nextDay(true, short)}</div>
      </div>
    </div>
  );
};
