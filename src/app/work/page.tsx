import type { Metadata } from 'next';
import { getDictionary } from '@/lib/i18n';
import { getRequestLocale } from '@/lib/i18n/server';
import { getPublicPortfolioData } from '@/lib/data/portfolio';
import { FilmStripDefs } from '@/components/layout/FilmStripDefs';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CameraBackground } from '@/components/hero/CameraBackground';
import { ReelVideoPlayer } from '@/components/video-player/ReelVideoPlayer';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const dict = getDictionary(locale);
  return {
    title: dict.work.pageTitle,
    description: dict.work.intro,
  };
}

export default async function WorkPage() {
  const locale = await getRequestLocale();
  const dict = getDictionary(locale);
  const data = await getPublicPortfolioData(locale);
  const { settings, siteSettings, socialLinks, categories, videos } = data;

  const grouped = categories
    .map((category) => ({
      category,
      videos: videos.filter((video) => video.category_id === category.id),
    }))
    .filter((group) => group.videos.length > 0);

  const titleLines = dict.work.title.split('\n');

  return (
    <>
      <CameraBackground enable3D={false} />
      <FilmStripDefs />
      <Navbar ownerName={settings.owner_name} />

      <div className="mobile-scrim" />

      <section className="reels full-page work-reels" id="work">
        <svg
          className="film-strip film-strip-reels parallax-strip"
          data-speed="0.1"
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
                {i < titleLines.length - 1 ? <br /> : null}
              </span>
            ))}
          </h2>
          <p className="reels-intro">{dict.work.intro}</p>
        </div>

        <div className="reel-groups">
          {grouped.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '60px 0' }}>{dict.work.empty}</p>
          ) : (
            grouped.map(({ category, videos: categoryVideos }, index) => (
              <section
                key={category.id}
                className={`reel-group fade-up${index > 0 ? ` delay-${Math.min(index, 4)}` : ''}`}
              >
                <div className="reel-group-header">
                  <h3>{category.name}</h3>
                  <span>
                    {category.description && !/^v\d+/i.test(category.description.trim())
                      ? category.description
                      : dict.work.reelsCount.replace('{count}', String(categoryVideos.length))}
                  </span>
                </div>
                <div className="reel-row">
                  {categoryVideos.map((video) => (
                    <ReelVideoPlayer key={video.id} video={video} />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </section>

      <Footer
        ownerName={settings.owner_name}
        footerYear={siteSettings.footer_year}
        socialLinks={socialLinks}
      />
    </>
  );
}
