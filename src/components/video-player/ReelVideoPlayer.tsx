'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import type { Video } from '@/types/database';

function getYoutubeEmbedUrl(url: string): string {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([a-zA-Z0-9_-]{6,})/);
  return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=1&rel=0` : url;
}

function getVimeoEmbedUrl(url: string): string {
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? `https://player.vimeo.com/video/${match[1]}?autoplay=1` : url;
}

export const ReelVideoPlayer = memo(function ReelVideoPlayer({ video }: { video: Video }) {
  const { dict } = useLanguage();
  const cardRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [isActivated, setIsActivated] = useState(false);

  // Lazy-activate MP4 streams only when the reel card scrolls near/into the viewport,
  // preventing 12+ simultaneous HTTP 206 video probes on initial /work load.
  useEffect(() => {
    const card = cardRef.current;
    if (!card || !window.IntersectionObserver) {
      setIsNearViewport(true);
      if (video.provider === 'mp4') setIsActivated(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsNearViewport(true);
            if (video.provider === 'mp4') {
              setIsActivated(true);
            }
          } else {
            const el = videoRef.current;
            if (el && !el.paused) {
              el.pause();
            }
          }
        });
      },
      { rootMargin: '220px 0px', threshold: 0.01 }
    );

    observer.observe(card);
    return () => observer.disconnect();
  }, [video.provider]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const handlePlay = () => {
      document.querySelectorAll<HTMLVideoElement>('.reel-card-player video').forEach((other) => {
        if (other !== el && !other.paused) {
          other.pause();
        }
      });
    };

    el.addEventListener('play', handlePlay);
    return () => el.removeEventListener('play', handlePlay);
  }, [isActivated]);

  useEffect(() => {
    if (!isActivated || video.provider !== 'cloudflare_stream') return;
    const el = videoRef.current;
    if (!el || !video.video_url) return;

    let hlsInstance: { destroy: () => void } | null = null;
    let cancelled = false;

    if (el.canPlayType('application/vnd.apple.mpegurl')) {
      el.src = video.video_url;
      el.play().catch(() => {});
    } else {
      import('hls.js')
        .then(({ default: Hls }) => {
          if (cancelled) return;
          if (Hls.isSupported()) {
            const hls = new Hls({ enableWorker: true });
            hls.loadSource(video.video_url);
            hls.attachMedia(el);
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              el.play().catch(() => {});
            });
            hlsInstance = hls;
          } else {
            el.src = video.video_url;
          }
        })
        .catch(() => {
          el.src = video.video_url;
        });
    }

    return () => {
      cancelled = true;
      hlsInstance?.destroy();
    };
  }, [isActivated, video.provider, video.video_url]);

  return (
    <article className="reel-card" ref={cardRef}>
      <div className="reel-card-player">
        {!isActivated ? (
          <button
            type="button"
            onClick={() => setIsActivated(true)}
            aria-label={`${dict.common.playVideo}: ${video.name}`}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              border: 0,
              padding: 0,
              background: '#0a0a0d',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {video.thumbnail_url ? (
              <img
                src={video.thumbnail_url}
                alt={video.name}
                loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : null}
            <span
              style={{
                position: 'absolute',
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: 'rgba(10,10,10,0.75)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid rgba(255,255,255,0.25)',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </span>
          </button>
        ) : video.provider === 'youtube' ? (
          <iframe
            src={getYoutubeEmbedUrl(video.video_url)}
            title={video.name}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : video.provider === 'vimeo' ? (
          <iframe
            src={getVimeoEmbedUrl(video.video_url)}
            title={video.name}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            ref={videoRef}
            src={video.provider === 'mp4' && isNearViewport ? video.video_url : undefined}
            poster={video.thumbnail_url || undefined}
            controls
            playsInline
            preload="metadata"
            controlsList="nodownload noplaybackrate"
            disablePictureInPicture
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
          />
        )}
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: '12px',
            right: '12px',
            fontSize: '0.68rem',
            fontWeight: 800,
            letterSpacing: '0.12em',
            color: 'rgba(255,255,255,0.42)',
            textShadow: '0 1px 4px rgba(0,0,0,0.65)',
            pointerEvents: 'none',
            userSelect: 'none',
            zIndex: 3,
          }}
        >
          YOUNES.
        </span>
      </div>
      <div className="reel-card-caption">{video.name}</div>
    </article>
  );
});
