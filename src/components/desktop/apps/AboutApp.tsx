import { useState } from 'react';
import { motion } from 'framer-motion';
import { CartoonAvatar } from '../../CartoonAvatar';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useSettings } from '../../../contexts/SettingsContext';
import { useData } from '../../../contexts/DataContext';
import { GROWTH_TIMELINE, SKILLS_DATA } from '../../../data/skills';
import { PHOTO_URL } from '../../../config/profile';
import { sanitizeUrl } from '../../../utils/url';

export default function AboutApp() {
  const { t, language } = useLanguage();
  const { shouldAnimate } = useSettings();
  const { siteSettings } = useData();
  const content = t.desktop.appsContent.about;
  const fullPhotoSrc = sanitizeUrl(siteSettings.photoUrl || PHOTO_URL);
  const [portraitFailed, setPortraitFailed] = useState(false);

  return (
    <div className="space-y-7 p-5 sm:p-6">
      {/* Intro Section */}
      <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
        <div className="shrink-0">
          <CartoonAvatar
            alt={t.home.avatarAlt}
            photoUrl={fullPhotoSrc}
            sizeClass="w-32 sm:w-36"
          />
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {t.home.name}
          </h2>
          <p className="mt-1 font-mono text-xs font-medium text-[var(--accent-secondary)]">
            Frontend Developer · {t.home.motto}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {content.intro}
          </p>
        </div>
      </div>

      {/* Full Crisp PNG Portrait Card */}
      {fullPhotoSrc && !portraitFailed && (
        <motion.div
          initial={shouldAnimate ? { opacity: 0, y: 10 } : { opacity: 1, y: 0 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldAnimate ? 0.35 : 0.01, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-[#080B14] shadow-xl shadow-[#7667FF]/10"
        >
          <img
            src={fullPhotoSrc}
            alt={t.home.name}
            referrerPolicy="no-referrer"
            onError={() => setPortraitFailed(true)}
            className="mx-auto block aspect-square w-full max-w-[420px] object-contain"
          />
        </motion.div>
      )}

      {/* Animated Skill Cards */}
      <section aria-labelledby="about-skills-heading" className="space-y-3">
        <h3
          id="about-skills-heading"
          className="font-display text-base font-semibold text-[var(--text-primary)]"
        >
          {content.skillsTitle}
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SKILLS_DATA.map((skill, idx) => (
            <motion.article
              key={skill.id}
              initial={shouldAnimate ? { opacity: 0, y: 12 } : { opacity: 1, y: 0 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: shouldAnimate ? 0.3 : 0.01,
                delay: shouldAnimate ? idx * 0.06 : 0,
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={shouldAnimate ? { y: -2 } : undefined}
              className="rounded-2xl border border-[var(--surface-border)] bg-slate-900/5 p-4 dark:bg-white/[0.03]"
            >
              <div className="flex items-center justify-between gap-2">
                <h4
                  className="font-display text-base font-bold"
                  style={{ color: skill.accent }}
                >
                  {skill.name}
                </h4>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {skill.description[language]}
              </p>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Growth Timeline */}
      <section aria-labelledby="about-timeline-heading" className="space-y-3">
        <h3
          id="about-timeline-heading"
          className="font-display text-base font-semibold text-[var(--text-primary)]"
        >
          {content.timelineTitle}
        </h3>
        <ol className="relative space-y-4 border-l border-[var(--surface-border)] pl-5">
          {GROWTH_TIMELINE.map((item, idx) => (
            <motion.li
              key={item.id}
              initial={shouldAnimate ? { opacity: 0, x: -8 } : { opacity: 1, x: 0 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: shouldAnimate ? 0.28 : 0.01,
                delay: shouldAnimate ? idx * 0.08 : 0,
              }}
              className="relative"
            >
              <span
                aria-hidden="true"
                className="absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full bg-[var(--accent-secondary)] ring-4 ring-[var(--surface-canvas)]"
              />
              <h4 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                {String(idx + 1).padStart(2, '0')}. {item.title[language]}
              </h4>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {item.note[language]}
              </p>
            </motion.li>
          ))}
        </ol>
      </section>
    </div>
  );
}
