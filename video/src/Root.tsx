import { Composition } from 'remotion';
import { BACKGROUND, Promo } from './Promo';
import { DemoScene } from './scenes/Demo';
import { LangContext, type Lang } from './i18n';
import { Background } from './Background';
import { BAR, DEMO, END, OUTRO } from './timing';

// Solo la demo, con lo sfondo fermo (comodo per una GIF): il README ora usa la GIF del promo v2 (video-v2)
const DemoOnly: React.FC<{ lang: Lang }> = ({ lang }) => (
  <LangContext.Provider value={lang}><Background frame={DEMO + BAR} {...BACKGROUND} /><DemoScene /></LangContext.Provider>
);

// Trailer verticale 1080×1920 (Reels, TikTok, Shorts), 30 fotogrammi al secondo.
// END = 952 fotogrammi = 17 battute da 56 (vedi timing.ts) ≈ 31,7 s. Ogni composizione in italiano e, con "EN", in inglese.
const V = { fps: 30, width: 1080, height: 1920 };
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="SmartMovePromo" component={Promo} durationInFrames={END} {...V} defaultProps={{ lang: 'it' as Lang }} />
    <Composition id="SmartMovePromoEN" component={Promo} durationInFrames={END} {...V} defaultProps={{ lang: 'en' as Lang }} />
    <Composition id="SmartMoveDemo" component={DemoOnly} durationInFrames={OUTRO - DEMO} {...V} defaultProps={{ lang: 'it' as Lang }} />
    <Composition id="SmartMoveDemoEN" component={DemoOnly} durationInFrames={OUTRO - DEMO} {...V} defaultProps={{ lang: 'en' as Lang }} />
  </>
);
