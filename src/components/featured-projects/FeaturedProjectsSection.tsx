'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import type { FeaturedProject, PortfolioSettings } from '@/types/database';

interface FeaturedProjectsSectionProps {
  settings: PortfolioSettings;
  projects: FeaturedProject[];
}

export function FeaturedProjectsSection({
  settings,
  projects,
}: FeaturedProjectsSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { locale, dict } = useLanguage();
  const arrow = locale === 'ar' ? '←' : '→';

  useEffect(() => {
    const container = sectionRef.current;
    if (!container || !window.IntersectionObserver) return;

    const videos = container.querySelectorAll<HTMLVideoElement>('video[data-autoplay-src]');
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        videos.forEach((v) => {
          if (!v.paused) v.pause();
        });
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting && document.visibilityState === 'visible') {
            const src = video.getAttribute('data-autoplay-src');
            if (src && video.getAttribute('src') !== src) {
              video.src = src;
              video.load();
            }
            video.play().catch(() => {});
          } else if (!video.paused) {
            video.pause();
          }
        });
      },
      { rootMargin: '120px 0px', threshold: 0.15 }
    );

    videos.forEach((v) => observer.observe(v));
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer.disconnect();
    };
  }, [projects]);

  const titleLines = (settings.work_teaser_title || 'TAKE A LOOK AT\nMY WORK').split('\n');

  return (
    <section className="reels teaser" id="work-teaser" ref={sectionRef}>
      <svg
        className="film-strip film-strip-reels parallax-strip"
        data-speed="0.2"
        viewBox="0 0 100 800"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect width="100" height="800" fill="url(#film-pattern-negative)" />
      </svg>

      <div className="reels-header fade-up">
        <h2 className="section-title center">
          {titleLines.map((line, i) => (
            <span key={i}>
              {line}
              {i < titleLines.length - 1 ? (
                <>
                  {' '}
                  <br />
                </>
              ) : null}
            </span>
          ))}
        </h2>
        <p
          style={{
            textAlign: 'center',
            maxWidth: '500px',
            margin: '20px auto 40px',
            fontSize: '1.1rem',
            color: 'var(--text-gray)',
          }}
        >
          {settings.work_teaser_subtitle}
        </p>
      </div>

      <div className="reels-grid teaser-grid">
        {projects.map((project, index) => {
          const video = project.video;
          const title = project.custom_title || video?.name || dict.navigation.work;
          const category = project.custom_category || dict.home.featuredFallbackCategory;
          const thumb = project.custom_thumbnail_url || video?.thumbnail_url || '';
          const mp4Src =
            video?.provider === 'mp4' && video.video_url ? video.video_url : '';

          return (
            <Link
              key={project.id}
              href="/work"
              className={`reel-item small fade-up${index > 0 ? ` delay-${index}` : ''}`}
              aria-label={dict.accessibility.openProjectWork.replace('{title}', title)}
            >
              <div
                className="reel-thumb"
                style={{
                  backgroundColor: index === 0 ? '#111' : '#222',
                  ...(thumb && !mp4Src ? { backgroundImage: `url(${thumb})` } : {}),
                }}
              >
                {mp4Src ? (
                  <video
                    data-autoplay-src={mp4Src}
                    data-fallback-src={video?.fallback_video_url || undefined}
                    poster={thumb || undefined}
                    preload="none"
                    autoPlay
                    loop
                    muted
                    playsInline
                    controlsList="nodownload noplaybackrate"
                    disablePictureInPicture
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onError={(e) => {
                      const el = e.currentTarget;
                      const fallback = el.getAttribute('data-fallback-src');
                      if (fallback && el.dataset.recovered !== 'true' && el.src !== fallback) {
                        el.dataset.recovered = 'true';
                        el.src = fallback;
                        el.load();
                      }
                    }}
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    bottom: '10px',
                    right: '12px',
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    color: 'rgba(255,255,255,0.4)',
                    textShadow: '0 1px 4px rgba(0,0,0,0.6)',
                    pointerEvents: 'none',
                    userSelect: 'none',
                    zIndex: 2,
                  }}
                >
                  YOUNES.
                </span>
              </div>
              <div className="reel-info">
                <h3>{title}</h3>
                <span className="reel-label">{category}</span>
              </div>
            </Link>
          );
        })}
      </div>

      <div
        className="reels-cta center fade-up delay-2"
        style={{ textAlign: 'center', marginTop: '60px' }}
      >
        <Link href="/work" className="btn btn-dark">
          {settings.work_teaser_cta_text || dict.home.workTeaserCta} {arrow}
        </Link>
      </div>
    </section>
  );
}
