import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router';
import { sampleGuesses, type SampleGuess } from './sample-guesses';
import { AnimatedMovieTicket, type Kind, type Run } from '../shared/ui/movie-ticket/AnimatedMovieTicket';
import { localizeGuess, translator, usePreviewLanguage, type PreviewLanguage } from './preview-language';
import './ticket-preview.css';
import './ticket-animation.css';
const wrongGuess = sampleGuesses[0]!;
const correctGuess: SampleGuess = {
  ...sampleGuesses[1]!, number: '04',
  features: sampleGuesses[1]!.features.map(({ key, label, value }) => ({ key, label, value, status: 'match' as const })),
};

function AnimatedTicket({ kind, ...props }: { kind: Kind; run: Run | null; onComplete: (kind: Kind) => void; language: PreviewLanguage }) {
  const guess = localizeGuess(kind === 'wrong' ? wrongGuess : correctGuess, props.language);
  return <AnimatedMovieTicket kind={kind} {...props} guess={guess} screening="0248" />;
}

export function TicketAnimationPreview() {
  const { language, setLanguage } = usePreviewLanguage();
  const t = translator(language);
  const [wrong, setWrong] = useState<Run | null>(null);
  const [correct, setCorrect] = useState<Run | null>(null);
  const [generation, setGeneration] = useState(0);
  const [busy, setBusy] = useState<ReadonlySet<Kind>>(() => new Set());
  const [reduced, setReduced] = useState(false);
  const sequence = useRef(0);
  const completed = useCallback((kind: Kind) => setBusy((current) => { const next = new Set(current); next.delete(kind); return next; }), []);
  function play(kind: Kind) {
    setBusy((current) => new Set(current).add(kind));
    const run = { id: ++sequence.current, reducedMotion: reduced };
    if (kind === 'wrong') setWrong(run); else setCorrect(run);
  }
  return <div className="ticket-preview ta-page" lang={language}><div className="tp-preview-strip"><span>{t('MOTION WORKSHOP', 'HAREKET ATÖLYESİ')} / MOVIE TICKET</span><span>{t('DEVELOPMENT ONLY', 'YALNIZCA GELİŞTİRME')}</span></div><main className="ta-shell">
    <header className="ta-header"><Link className="tp-brand" to="/design-preview/ticket-stack">guess<span>it</span><span className="tp-brand-period">.</span></Link><div className="ta-header-actions"><nav className="tp-language" aria-label={t('Language', 'Dil')}><button aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button><button aria-pressed={language === 'tr'} onClick={() => setLanguage('tr')}>TR</button></nav><Link to="/design-preview/ticket-stack">{t('← Back to ticket designs', '← Bilet tasarımlarına dön')}</Link></div></header>
    <div className="ta-intro"><span className="tp-eyebrow">PAPER IN MOTION / STUDY 03</span><h1>{t('Every ticket has a ', 'Her biletin bir ')}<em>{t('story.', 'hikâyesi var.')}</em></h1><p>{t('Hold the paper. Feel the pull. Follow the tear.', 'Kâğıdı tut. Gerilmeyi hisset. Yırtığı takip et.')}<br />{t('A wrong turn leaves a clue. The right film gets you in.', 'Yanlış tahmin bir ipucu bırakır. Doğru film kapıyı açar.')}</p></div>
    <section className="ta-controls" aria-busy={busy.size > 0} aria-label={t('Animation tests', 'Animasyon testleri')}><div><button onClick={() => play('wrong')}>Test Wrong Guess <span aria-hidden="true">↗</span></button><button onClick={() => play('correct')}>Test Correct Guess <span aria-hidden="true">✓</span></button><button className="ta-reset" onClick={() => { setGeneration((value) => value + 1); setWrong(null); setCorrect(null); setBusy(new Set()); }}>Reset <span aria-hidden="true">↺</span></button></div><label><input type="checkbox" checked={reduced} onChange={(event) => setReduced(event.target.checked)} /> {t('Try reduced motion', 'Azaltılmış hareketi dene')}</label><p>{t('Your system preference is respected. Reset also cancels an ongoing tear.', 'Sistem tercihin uygulanır. Reset devam eden yırtılmayı da iptal eder.')}</p></section>
    <p className="tp-data-note"><span>{t('SAMPLE DATA', 'ÖRNEK VERİ')}</span> {t('Two illustrative scenes. All IMDb/Letterboxd ratings are synthetic. No live game data.', 'İki temsili senaryo. IMDb/Letterboxd puanları sentetik. Gerçek oyun verisi kullanılmaz.')}</p>
    <section className="ta-history" aria-labelledby="ta-history-title"><div className="tp-collection-heading"><h2 id="ta-history-title">{t('Your ticket history', 'Bilet geçmişin')} <span>02</span></h2><span className="tp-collection-caption">{t('EVERY TICKET STAYS WITH YOU.', 'HER BİLET SENDE KALIR.')}</span></div>
      <AnimatedTicket key={`wrong-${generation}-${wrong?.id ?? 0}`} kind="wrong" run={wrong} language={language} onComplete={completed} />
      <AnimatedTicket key={`correct-${generation}-${correct?.id ?? 0}`} kind="correct" run={correct} language={language} onComplete={completed} />
    </section><footer className="tp-footer"><span>GUESSIT / MOTION PROTOTYPE</span><span>SVG PAPER CUTS + NATIVE TIMELINES</span></footer>
  </main></div>;
}
