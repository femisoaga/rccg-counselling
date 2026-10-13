import type { RefObject } from 'react';
import { ArrowRight, BookOpen, Church, Cross, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import { message, translate, type Language } from '../i18n';

export type PastoralTrack = 'salvation' | 'prayer' | 'jesus';

const tracks = [
  { id: 'salvation', title: 'salvationTitle', description: 'salvationDescription', Icon: Cross },
  { id: 'prayer', title: 'prayerTitle', description: 'prayerDescription', Icon: HeartHandshake },
  { id: 'jesus', title: 'jesusTitle', description: 'jesusDescription', Icon: BookOpen },
] as const;
const values = [
  { title: 'privacyTitle', description: 'privacyDescription', Icon: ShieldCheck },
  { title: 'intercessionTitle', description: 'intercessionDescription', Icon: Sparkles },
  { title: 'networkTitle', description: 'networkDescription', Icon: Church },
] as const;

export function SanctuaryWelcome({ language, headingRef, onBegin, hasSession, onResume }: {
  language: Language;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onBegin: (track: PastoralTrack | null) => void;
  hasSession: boolean;
  onResume: () => void;
}) {
  const t = (key: Parameters<typeof message>[0]) => translate(language, message(key));
  return <main className="sanctuary-home view-enter">
    <section className="altar-welcome" aria-labelledby="welcome-heading">
      <div className="oversight-badge"><span aria-hidden="true" />{t('underOversight')} <strong>Pastor E.A. Adeboye (Daddy G.O.)</strong></div>
      <div className="altar-arch" aria-hidden="true"><Cross strokeWidth={1} /></div>
      <p className="sanctuary-eyebrow">{t('welcomeEyebrow')}</p>
      <h2 id="welcome-heading" ref={headingRef} tabIndex={-1}>{t('welcomeHeadline')}</h2>
      <p className="welcome-verse">{t('welcomeVerse')}</p>
      <p className="welcome-description">{t('welcomeDescription')}</p>
      <button type="button" className="welcome-cta" onClick={() => hasSession ? onResume() : onBegin(null)}>
        {t(hasSession ? 'resume' : 'begin')}<ArrowRight size={19} aria-hidden="true" />
      </button>
      <p className="welcome-note"><ShieldCheck size={16} aria-hidden="true" />{t('privacyTitle')}</p>
    </section>

    <section className="pastoral-paths" aria-labelledby="paths-heading">
      <div className="paths-heading"><h2 id="paths-heading">{t('choosePath')}</h2><p>{t('chooseDescription')}</p></div>
      <div className="track-grid">
        {tracks.map(({ id, title, description, Icon }, index) => <button type="button" key={id}
          className="track-card" data-track={id} onClick={() => onBegin(id)}>
          <span className="track-top"><span className="track-icon"><Icon size={25} strokeWidth={1.5} aria-hidden="true" /></span><span className="track-number" aria-hidden="true">0{index + 1}</span></span>
          <span className="track-title">{t(title)}</span>
          <span className="track-description">{t(description)}</span>
          <span className="track-arrow" aria-hidden="true"><ArrowRight size={20} /></span>
        </button>)}
      </div>
    </section>

    <section className="trust-grid" aria-label={t('privacyTitle')}>
      {values.map(({ title, description, Icon }) => <div key={title} className="trust-item">
        <Icon size={23} strokeWidth={1.5} aria-hidden="true" /><div><h3>{t(title)}</h3><p>{t(description)}</p></div>
      </div>)}
    </section>
    <footer className="sanctuary-footer"><p>{t('footerBlessing')}</p><small>{t('sessionNotice')}</small></footer>
  </main>;
}
