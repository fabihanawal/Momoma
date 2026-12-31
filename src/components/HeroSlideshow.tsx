import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  BookCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ASSET_HERO } from '../data/seedData';
import { COPY } from '../lib/i18n';

const AUTO_INTERVAL_MS = 5500;

export function HeroSlideshow() {
  const { lang, heroSlides, settings } = useStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const visibleSlides = useMemo(() => {
    const active = heroSlides.filter((s) => s.active !== false);
    if (active.length > 0) return active;
    return [
      {
        id: 'fallback-hero',
        titleBn: settings.heroTitleBn,
        titleEn: settings.heroTitleEn,
        subtitleBn: settings.heroSubtitleBn,
        subtitleEn: settings.heroSubtitleEn,
        imageUrl: settings.heroImageUrl || ASSET_HERO,
        ctaLabelBn: COPY.heroPrimaryCta.bn,
        ctaLabelEn: COPY.heroPrimaryCta.en,
        ctaHref: '#categories',
        secondaryLabelBn: COPY.heroSecondaryCta.bn,
        secondaryLabelEn: COPY.heroSecondaryCta.en,
        secondaryHref: '#packages',
        order: 0,
        active: true,
      },
    ];
  }, [heroSlides, settings]);

  const count = visibleSlides.length;

  useEffect(() => {
    if (activeIndex >= count) {
      setActiveIndex(0);
    }
  }, [count, activeIndex]);

  const goTo = useCallback(
    (index: number) => {
      setActiveIndex(((index % count) + count) % count);
    },
    [count]
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || count <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (count <= 1) return;
    if (e.key === 'ArrowRight') goNext();
    if (e.key === 'ArrowLeft') goPrev();
  };

  return (
    <section
      aria-label={lang === 'bn' ? 'প্রধান প্রদর্শনী স্লাইডশো' : 'Featured bookstore slideshow'}
      tabIndex={0}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="group relative min-h-[380px] overflow-hidden bg-[#0B2239] focus-visible:outline-2 focus-visible:outline-[#0A7B5C] sm:min-h-[450px] lg:min-h-[500px]"
    >
      {/* Background Crossfade + Gentle Zoom Slides */}
      {visibleSlides.map((slide, idx) => {
        const isActive = idx === activeIndex;
        const imgSrc = slide.imageUrl || settings.heroImageUrl || ASSET_HERO;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              isActive ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <img
              src={imgSrc}
              alt={lang === 'bn' ? slide.titleBn : slide.titleEn || slide.titleBn}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover transition-transform duration-[5500ms] ease-out ${
                isActive ? 'scale-[1.04] opacity-60' : 'scale-100 opacity-50'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B2239]/95 via-[#0B2239]/78 to-[#0B2239]/30" />
          </div>
        );
      })}

      {/* Foreground Slide Content */}
      <div className="relative z-10 mx-auto flex min-h-[380px] max-w-[1280px] items-center px-4 py-12 sm:min-h-[450px] sm:px-6 sm:py-16 lg:min-h-[500px] lg:px-14">
        <div className="relative w-full max-w-2xl">
          {visibleSlides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            const title =
              lang === 'bn'
                ? slide.titleBn
                : slide.titleEn || slide.titleBn;
            const subtitle =
              lang === 'bn'
                ? slide.subtitleBn || ''
                : slide.subtitleEn || slide.subtitleBn || '';
            const primaryLabel =
              lang === 'bn'
                ? slide.ctaLabelBn || COPY.heroPrimaryCta.bn
                : slide.ctaLabelEn || slide.ctaLabelBn || COPY.heroPrimaryCta.en;
            const primaryHref = slide.ctaHref || '#categories';
            const secondaryLabel =
              lang === 'bn' ? slide.secondaryLabelBn : slide.secondaryLabelEn || slide.secondaryLabelBn;
            const secondaryHref = slide.secondaryHref || '#packages';

            return (
              <div
                key={slide.id}
                aria-hidden={!isActive}
                className={`transition-all duration-600 ease-out ${
                  isActive
                    ? 'relative translate-y-0 opacity-100'
                    : 'pointer-events-none absolute inset-x-0 top-0 translate-y-3 opacity-0'
                }`}
              >
                <h1
                  className="text-[30px] font-bold leading-[1.2] tracking-tight text-white sm:text-[42px] lg:text-[50px]"
                  style={{ textWrap: 'balance' }}
                >
                  {title}
                </h1>

                {subtitle && (
                  <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-200 sm:text-[17px]">
                    {subtitle}
                  </p>
                )}

                {/* 3 Trust Highlights */}
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[13px] font-medium text-white/95 sm:text-[14px]">
                  {COPY.heroTrust.map((item, tIdx) => (
                    <span key={tIdx} className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E67E22]" />
                      <span>{item[lang]}</span>
                    </span>
                  ))}
                </div>

                {/* CTAs */}
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href={primaryHref}
                    tabIndex={isActive ? 0 : -1}
                    className="inline-flex items-center gap-2 rounded-[6px] bg-[#0A7B5C] px-6 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#08634A]"
                  >
                    <BookCheck className="h-4.5 w-4.5 shrink-0" />
                    <span>{primaryLabel}</span>
                  </a>
                  {secondaryLabel && (
                    <a
                      href={secondaryHref}
                      tabIndex={isActive ? 0 : -1}
                      className="inline-flex items-center gap-2 rounded-[6px] border border-white/30 bg-white/10 px-6 py-3 text-[15px] font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
                    >
                      <span>{secondaryLabel}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Previous / Next Arrows */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label={lang === 'bn' ? 'পূর্ববর্তী স্লাইড' : 'Previous slide'}
            className="absolute top-1/2 left-3 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0B2239]/55 text-white backdrop-blur-xs transition-all hover:bg-[#0A7B5C] sm:flex lg:left-4"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label={lang === 'bn' ? 'পরবর্তী স্লাইড' : 'Next slide'}
            className="absolute top-1/2 right-3 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0B2239]/55 text-white backdrop-blur-xs transition-all hover:bg-[#0A7B5C] sm:flex lg:right-4"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      {/* Slide Indicator Dots / Bars */}
      {count > 1 && (
        <div
          className="absolute right-0 bottom-4 left-0 z-20 flex items-center justify-center gap-2 sm:bottom-5"
          role="tablist"
          aria-label="Slide indicators"
        >
          {visibleSlides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${lang === 'bn' ? 'স্লাইড' : 'Slide'} ${idx + 1}`}
                onClick={() => goTo(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-8 bg-[#E67E22]'
                    : 'w-2 bg-white/45 hover:bg-white/75'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
