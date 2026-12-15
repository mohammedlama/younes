'use client';

import { useEffect, useRef, useState } from 'react';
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

// Throttle simultaneous MP4 metadata loads so /work never saturates HTTP/2 streams
// and hits net::ERR_CONNECTION_CLOSED when multiple cards lack static thumbnails.
const MAX_CONCURRENT_PRELOADS = 2;
let activePreloads = 0;
const preloadQueue: Array<() => void> = [];

function scheduleMetadataLoad(startFn: () => () => void): () => void {
  let cancelled = false;
  let releaseFn: (() => void) | null = null;
  let started = false;

  const tryRun = () => {
    if (cancelled || started) return;
    if (activePreloads >= MAX_CONCURRENT_PRELOADS) {
      preloadQueue.push(tryRun);
      return;
    }
    started = true;
    activePreloads += 1;
    let released = false;
    const done = () => {
      if (released) return;
      released = true;
      activePreloads = Math.max(0, activePreloads - 1);
      const next = preloadQueue.shift();
      if (next) next();
    };
    releaseFn = done;
    const stopChild = startFn();
    const safetyTimer = window.setTimeout(done, 4500);
    const prevRelease = releaseFn;
    releaseFn = () => {
      window.clearTimeout(safetyTimer);
      stopChild();
      prevRelease();
    };
  };

  tryRun();

  return () => {
    cancelled = true;
    const idx = preloadQueue.indexOf(tryRun);
    if (idx !== -1) preloadQueue.splice(idx, 1);
    releaseFn?.();
  };
}

export function ReelVideoPlayer({ video }: { video: Video }) {
  const { dict } = useLanguage();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const releaseSlotRef = useRef<(() => void) | null>(null);
  const recoveredRef = useRef(false);

  const hasStaticThumb = Boolean(video.thumbnail_url);
  const [isActivated, setIsActivated] = useState(false);
  const [mp4SrcAttached, setMp4SrcAttached] = useState(false);
  const [activeSrc, setActiveSrc] = useState(video.video_url);

  useEffect(() => {
    recoveredRef.current = false;
    setActiveSrc(video.video_url);
  }, [video.video_url]);

  // For MP4 videos without a poster image, queue up to 2 viewport-visible metadata loads at a time
  useEffect(() => {
    if (video.provider !== 'mp4' || hasStaticThumb || mp4SrcAttached) return;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setMp4SrcAttached(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          releaseSlotRef.current = scheduleMetadataLoad(() => {
            setMp4SrcAttached(true);
            return () => { };
          });
        }
      },
      { rootMargin: '150px 0px' }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      releaseSlotRef.current?.();
      releaseSlotRef.current = null;
    };
  }, [video.provider, hasStaticThumb, mp4SrcAttached]);

  // Pause other active reels on play, and pause automatically when scrolled out of view or backgrounded
  useEffect(() => {
    const el = videoRef.current;
    const card = cardRef.current;
    if (!el || !card) return;

    const handlePlay = () => {
      document.querySelectorAll<HTMLVideoElement>('.reel-card-player video').forEach((other) => {
        if (other !== el && !other.paused) {
          other.pause();
        }
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible' && !el.paused) {
        el.pause();
      }
    };

    const offscreenObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
          (entries) => {
            if (entries[0] && !entries[0].isIntersecting && !el.paused) {
              el.pause();
            }
          },
          { threshold: 0.05 }
        )
        : null;

    el.addEventListener('play', handlePlay);
    document.addEventListener('visibilitychange', onVisibilityChange);
    offscreenObserver?.observe(card);

    return () => {
      el.removeEventListener('play', handlePlay);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      offscreenObserver?.disconnect();
    };
  }, [isActivated, mp4SrcAttached]);

  useEffect(() => {
    if (!isActivated || video.provider !== 'cloudflare_stream') return;
    const el = videoRef.current;
    if (!el || !video.video_url) return;

    let hlsInstance: { destroy: () => void } | null = null;
    let cancelled = false;

    if (el.canPlayType('application/vnd.apple.mpegurl')) {
      el.src = video.video_url;
      el.play().catch(() => { });
    } else {
      import('hls.js')
        .then(({ default: Hls }) => {
          if (cancelled) return;
          if (Hls.isSupported()) {
            const hls = new Hls({ enableWorker: true });
            hls.loadSource(video.video_url);
            hls.attachMedia(el);
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              el.play().catch(() => { });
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

  const showMp4Video = video.provider === 'mp4' && (isActivated || mp4SrcAttached);

  const handleActivate = () => {
    releaseSlotRef.current?.();
    releaseSlotRef.current = null;
    setIsActivated(true);
    setMp4SrcAttached(true);
  };

  return (
    <article className="reel-card">
      <div className="reel-card-player" ref={cardRef}>
        {video.provider === 'mp4' ? (
          showMp4Video ? (
            <video
              ref={videoRef}
              src={activeSrc}
              poster={video.thumbnail_url || undefined}
              controls
              playsInline
              preload={isActivated ? 'auto' : 'metadata'}
              controlsList="nodownload noplaybackrate"
              disablePictureInPicture
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onLoadedMetadata={() => {
                releaseSlotRef.current?.();
                releaseSlotRef.current = null;
              }}
              onError={() => {
                releaseSlotRef.current?.();
                releaseSlotRef.current = null;
                if (!recoveredRef.current && video.fallback_video_url && activeSrc !== video.fallback_video_url) {
                  recoveredRef.current = true;
                  setActiveSrc(video.fallback_video_url);
                }
              }}
            />
          ) : (
            <button
              type="button"
              onClick={handleActivate}
              aria-label={`${dict.common.playVideo}: ${video.name}`}
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                border: 0,
                padding: 0,
                background: 'linear-gradient(160deg, #16161a 0%, #09090b 100%)',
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
                  decoding="async"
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
          )
        ) : !isActivated ? (
          <button
            type="button"
            onClick={handleActivate}
            aria-label={`${dict.common.playVideo}: ${video.name}`}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              border: 0,
              padding: 0,
              background: '#000',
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
      <div className="reel-card-caption line-clamp-2" title={video.name}>
        {video.name}
      </div>
    </article>
  );
}
