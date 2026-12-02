import { Link } from 'react-router';
import { sampleGuesses, type SampleFeature, type SampleGuess } from './sample-guesses';
import { localizeGuess, translator, usePreviewLanguage, type PreviewLanguage } from './preview-language';
import './ticket-preview.css';

function Arrow({ direction = 'right' }: { direction?: 'up' | 'down' | 'right' }) {
  return <svg className={`tp-arrow tp-arrow-${direction}`} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.6" /></svg>;
}

function StatusMark({ feature }: { feature: SampleFeature }) {
  return <span className={`tp-status-mark tp-${feature.status}`} aria-hidden="true">{feature.direction ? <Arrow direction={feature.direction} /> : feature.status === 'match' ? '✓' : feature.status === 'partial' ? '≈' : '×'}</span>;
}

function Barcode({ compact = false, language }: { compact?: boolean; language: PreviewLanguage }) {
  return <svg className={`tp-barcode${compact ? ' tp-barcode-compact' : ''}`} viewBox="0 0 160 32" role="img" aria-label={translator(language)('Decorative ticket barcode', 'Dekoratif bilet barkodu')}>
    <path d="M1 0v32m4-32v32m7-32v32m3-32v32m6-32v32m7-32v32m4-32v32m3-32v32m8-32v32m5-32v32m4-32v32m6-32v32m3-32v32m7-32v32m5-32v32m3-32v32m9-32v32m4-32v32m6-32v32m3-32v32m7-32v32m4-32v32m3-32v32m8-32v32m5-32v32m4-32v32m7-32v32m4-32v32" stroke="currentColor" strokeWidth="2" />
  </svg>;
}

function FilmReel() {
  return <svg viewBox="0 0 44 44" width="36" height="36" fill="none" aria-hidden="true"><circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="1.5" /><circle cx="20" cy="20" r="2" fill="currentColor" />{[[20, 11], [11, 20], [29, 20], [20, 29]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="4" stroke="currentColor" strokeWidth="1.5" />)}<path d="M25 35h13l-5-7" stroke="currentColor" strokeWidth="1.5" /></svg>;
}

function Feature({ feature, hideLabel = false, language }: { feature: SampleFeature; hideLabel?: boolean; language: PreviewLanguage }) {
  const t = translator(language);
  const statusNames = { match: t('Match', 'Eşleşiyor'), partial: t('Partial match', 'Kısmi eşleşme'), miss: t('Mismatch', 'Eşleşmiyor') };
  return <div className={`tp-feature tp-${feature.status}`}>
    <dt className={hideLabel ? 'tp-sr-only' : ''}>{feature.label}</dt>
    <dd><span className="tp-feature-value">{feature.value}</span><StatusMark feature={feature} /><span className="tp-sr-only">{statusNames[feature.status]}{feature.direction ? feature.direction === 'up' ? t('; hidden value is higher', '; gizli değer daha yüksek') : t('; hidden value is lower', '; gizli değer daha düşük') : ''}</span></dd>
  </div>;
}

function StackTicket({ guess, language }: { guess: SampleGuess; language: PreviewLanguage }) {
  const t = translator(language);
  return <article className="tp-ticket" aria-labelledby={`${guess.id}-title`}>
    <div className="tp-ticket-main">
      <div className="tp-ticket-topline"><span>GUESSIT CINEMA CLUB</span><span>{t('GUESS', 'TAHMİN')} / {guess.number}</span></div>
      <div className="tp-ticket-title"><div><h3 id={`${guess.id}-title`}>{guess.title}</h3><p>{guess.subtitle}</p></div><span className="tp-ticket-year">{guess.features[0]?.value}</span></div>
      <dl className="tp-ticket-features">{guess.features.map((feature) => <Feature key={feature.key} feature={feature} language={language} />)}</dl>
      <div className="tp-ticket-fineprint"><span>{t('DAILY SCREENING', 'GÜNLÜK GÖSTERİM')} · NO. 0248</span><span>{t('EVERY GUESS, A NEW CLUE.', 'HER TAHMİN BİR İPUCU.')}</span></div>
    </div>
    <aside className="tp-ticket-stub" aria-label={`${t('Ticket serial', 'Bilet seri numarası')} 0248-${guess.number}`}>
      <span className="tp-stub-admit">ADMIT ONE</span><span className="tp-stub-number">{guess.number}</span>
      <div className="tp-stub-bottom"><Barcode language={language} /><span>GI—0248—{guess.number}</span></div>
      <span className="tp-stub-caption">KEEP YOUR TICKET</span>
    </aside>
  </article>;
}

function Ledger({ language, guesses }: { language: PreviewLanguage; guesses: readonly SampleGuess[] }) {
  const t = translator(language);
  return <section className="tp-ledger" aria-labelledby="tp-ledger-title">
    <div className="tp-ledger-masthead"><div><span className="tp-overline">GUESSIT CINEMA CLUB / {t('DAILY SCREENING', 'GÜNLÜK GÖSTERİM')}</span><h2 id="tp-ledger-title">{t('One film. Every possibility.', 'Bir film. Bir sürü ihtimal.')}</h2></div><div className="tp-ledger-edition"><span>{t('SCREENING', 'SEANS')}</span><strong>0248</strong><span>{t('ADMIT ONE', 'TEK KİŞİLİK')}</span></div></div>
    <div className="tp-ledger-meta"><span>{t('GUESS LEDGER', 'TAHMİN DEFTERİ')}</span><span>{t('03 ENTRIES / NEWEST FIRST', '03 KAYIT / EN YENİ İLK SIRADA')}</span></div>
    <div className="tp-ledger-columns" aria-hidden="true"><span>{t('FILM / GUESS', 'FİLM / TAHMİN')}</span>{guesses[0]?.features.map((feature) => <span key={feature.key}>{feature.label}</span>)}</div>
    <ol className="tp-ledger-rows">{guesses.map((guess) => <li key={guess.id} className="tp-ledger-row"><div className="tp-ledger-film"><span className="tp-ledger-index">{guess.number}</span><div><h3>{guess.title}</h3><span>GI—0248—{guess.number}</span></div></div><dl className="tp-ledger-features">{guess.features.map((feature) => <Feature key={feature.key} feature={feature} hideLabel language={language} />)}</dl></li>)}</ol>
    <div className="tp-ledger-end"><FilmReel /><p>{t('The credits haven’t rolled yet.', 'Henüz jenerik akmadı.')}<br /><strong>{t('Your next guess awaits.', 'Bir sonraki tahmin senin.')}</strong></p><span className="tp-stamp">KEEP<br />GUESSING</span></div>
    <div className="tp-ledger-stub"><div><span className="tp-overline">{t('KEEP THIS TICKET', 'BU BİLETİ SAKLAYIN')}</span><p>{t('Every line, a little closer.', 'Her satır, filme biraz daha yakın.')}</p></div><Barcode compact language={language} /><span className="tp-ledger-serial">GI / 0248 / 000003</span></div>
  </section>;
}

function Preview({ variant }: { variant: 'stack' | 'ledger' }) {
  const stack = variant === 'stack';
  const { language, setLanguage } = usePreviewLanguage();
  const t = translator(language);
  const guesses = sampleGuesses.map((guess) => localizeGuess(guess, language));
  return <div className={`ticket-preview tp-view-${variant}`} lang={language}>
    <div className="tp-preview-strip"><span><i />{t('DESIGN WORKSHOP', 'TASARIM ATÖLYESİ')} <span className="tp-strip-detail">/ MOVIEDLE</span></span><span>{t('PREVIEW', 'ÖNİZLEME')} {stack ? 'A' : 'B'}<span className="tp-strip-detail"> · {t('DEVELOPMENT ONLY', 'ÜRETİMDEN BAĞIMSIZ')}</span></span></div>
    <div className="tp-shell">
      <header className="tp-header"><Link className="tp-brand" to="/moviedle" aria-label={t('GuessIt live game', 'GuessIt gerçek oyun ekranı')}>guess<span>it</span><span className="tp-brand-period">.</span></Link><nav aria-label={t('Design alternatives', 'Tasarım alternatifleri')}><Link to="/design-preview/ticket-stack" aria-current={stack ? 'page' : undefined}><span>A</span> Ticket Stack</Link><Link to="/design-preview/ticket-ledger" aria-current={!stack ? 'page' : undefined}><span>B</span> Ticket Ledger</Link></nav><div className="tp-header-tools"><div className="tp-language" role="group" aria-label={t('Language', 'Dil')}><button aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button><button aria-pressed={language === 'tr'} onClick={() => setLanguage('tr')}>TR</button></div><span className="tp-header-caption">FOR THE LOVE<br />OF CINEMA.</span></div></header>
      <main>
        <section className="tp-intro" aria-labelledby="tp-page-title"><div><span className="tp-eyebrow"><span />{t('THE DAILY FILM PUZZLE', 'GÜNLÜK FİLM BULMACASI')} <span className="tp-intro-issue">NO. 0248</span></span><h1 id="tp-page-title">{t('Your next ', 'Bir sonraki ')}<em>{t('scene.', 'sahneyi')}</em><br />{t('Your best guess.', 'sen tahmin et.')}</h1><p className="tp-intro-copy">{t('One film in mind. The clues are on your ticket.', 'Bir film aklımızda. İpuçları biletinde.')}<br />{t('Trust your cinema memory. Take a guess.', 'Sinema hafızana güven, tahminini yap.')}</p></div><div className="tp-session"><FilmReel /><span>{t('TODAY’S SCREENING', 'BUGÜNÜN SEANSI')}</span><strong>MOVIEDLE</strong><div><span>{t('NEXT SCREENING IN', 'YENİ SEANSA')}</span><span>08:42:16 <small>{t('SAMPLE', 'ÖRNEK')}</small></span></div></div></section>
        <section className="tp-search-section" aria-label={t('Visual search example', 'Arama alanının görsel örneği')}><div className="tp-search-label"><span>{t('WHICH FILM IS ON YOUR MIND?', 'AKLINDA HANGİ FİLM VAR?')}</span><span>{t('VISUAL EXAMPLE · NOT INTERACTIVE', 'GÖRSEL ÖRNEK · ETKİLEŞİMSİZ')}</span></div><div className="tp-search"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.5" /><path d="m16 16 5 5" stroke="currentColor" strokeWidth="1.5" /></svg><input aria-label={t('Film search visual example', 'Film arama görsel örneği')} disabled placeholder={t('Type a film title…', 'Bir film adı yaz…')} /><button disabled>{t('Guess', 'Tahmin et')} <Arrow /></button></div><p className="tp-data-note"><span>{t('SAMPLE DATA', 'ÖRNEK VERİ')}</span> {t('Both designs use the same 3 illustrative guesses. All IMDb and Letterboxd ratings are synthetic.', 'Her iki tasarım aynı 3 temsili tahmini kullanır. IMDb ve Letterboxd puanlarının tamamı sentetiktir.')}</p></section>
        <section className="tp-collection" aria-labelledby="tp-collection-title"><div className="tp-collection-heading"><h2 id="tp-collection-title">{stack ? t('Your ticket collection', 'Bilet koleksiyonun') : t('Your guess ledger', 'Tahmin defterin')}<span>03</span></h2><span className="tp-collection-caption">{stack ? t('EVERY TICKET, A NEW POSSIBILITY.', 'HER BİLET, YENİ BİR İHTİMAL.') : t('EVERY CLUE ON ONE PAGE.', 'TÜM İPUÇLARI AYNI SAYFADA.')}</span></div><div className="tp-legend" aria-label={t('Comparison legend', 'Karşılaştırma renkleri')}><span><i className="tp-match" />{t('Match', 'Eşleşiyor')}</span><span><i className="tp-partial" />{t('Partial match', 'Kısmi eşleşme')}</span><span><i className="tp-miss" />{t('Mismatch', 'Eşleşmiyor')}</span><span className="tp-legend-arrows">↑ ↓ {t('Towards the hidden film', 'Gizli filme yönel')}</span></div>{stack ? <div className="tp-ticket-stack">{guesses.map((guess) => <StackTicket key={guess.id} guess={guess} language={language} />)}</div> : <Ledger language={language} guesses={guesses} />}</section>
      </main>
      <footer className="tp-footer"><span>GUESSIT® <span>—</span> {t('A TICKET TO YOUR CINEMA MEMORY.', 'SİNEMA HAFIZANA BİR BİLET.')}</span><span>{t('DESIGN', 'TASARIM')} {stack ? 'A / TICKET STACK' : 'B / TICKET LEDGER'}<span className="tp-footer-issue"> · STUDY NO. 01</span></span></footer>
    </div>
  </div>;
}

export function TicketStackPreview() { return <Preview variant="stack" />; }
export function TicketLedgerPreview() { return <Preview variant="ledger" />; }
