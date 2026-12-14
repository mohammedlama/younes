import Link from 'next/link';
import { ArrowUpRight, Film, FolderKanban, Sparkles, UploadCloud } from 'lucide-react';
import { getDictionary } from '@/lib/i18n';
import { getRequestLocale } from '@/lib/i18n/server';
import { getOverviewStats } from '@/lib/admin/resource-handler';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const [locale, stats] = await Promise.all([getRequestLocale(), getOverviewStats()]);
  const dict = getDictionary(locale);
  const t = dict.admin.overview;

  return (
    <div className="admin-overview">
      <div className="admin-overview-head">
        <div>
          <div className="vm-eyebrow">{t.eyebrow}</div>
          <h1 className="vm-title">{t.title}</h1>
          <p className="vm-subtitle">{t.subtitle}</p>
        </div>
        <div className="vm-header-actions">
          <Link href="/admin/videos" className="admin-btn admin-btn-primary">
            <UploadCloud size={16} />
            <span>{t.uploadVideo}</span>
          </Link>
          <Link href="/" className="admin-btn admin-btn-secondary">
            <span>{t.viewPortfolio}</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>

      <div className="admin-grid-stats">
        <div className="admin-stat-card">
          <div className="admin-stat-label">{t.publishedVideos}</div>
          <div className="admin-stat-value">{stats.publishedVideos}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">{t.totalVideos}</div>
          <div className="admin-stat-value">{stats.totalVideos}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">{t.hiddenDrafts}</div>
          <div className="admin-stat-value">{stats.draftVideos}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">{t.categories}</div>
          <div className="admin-stat-value">{stats.totalCategories}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">{t.featuredProjects}</div>
          <div className="admin-stat-value">{stats.totalFeatured}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">{t.uploadedMedia}</div>
          <div className="admin-stat-value">{stats.totalUploadedMedia}</div>
        </div>
      </div>

      <div className="admin-quick-grid">
        <Link href="/admin/videos" className="admin-quick-card">
          <Film size={20} />
          <div>
            <strong>{dict.admin.nav.videos}</strong>
            <span>{t.quickVideosDesc}</span>
          </div>
        </Link>
        <Link href="/admin/hero" className="admin-quick-card">
          <Sparkles size={20} />
          <div>
            <strong>{t.quickHeroTitle}</strong>
            <span>{t.quickHeroDesc}</span>
          </div>
        </Link>
        <Link href="/admin/categories" className="admin-quick-card">
          <FolderKanban size={20} />
          <div>
            <strong>{t.categories}</strong>
            <span>{t.quickCategoriesDesc}</span>
          </div>
        </Link>
      </div>

      <div className="admin-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{t.recentTitle}</h2>
          <Link href="/admin/videos" className="admin-btn admin-btn-secondary">
            {t.manageVideos}
          </Link>
        </div>
        {stats.recentVideos.length === 0 ? (
          <p style={{ color: '#9ca3af', padding: '16px 0' }}>{t.noVideosYet}</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{t.colVideo}</th>
                  <th>{t.colStatus}</th>
                  <th>{t.colVisibility}</th>
                  <th>{t.colUpdated}</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentVideos.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {v.thumbnail_url ? (
                          <img
                            src={v.thumbnail_url}
                            alt=""
                            style={{
                              width: 34,
                              height: 46,
                              objectFit: 'cover',
                              borderRadius: 6,
                              background: '#18181b',
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 34,
                              height: 46,
                              borderRadius: 6,
                              background: '#18181b',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#6b7280',
                            }}
                          >
                            <Film size={14} />
                          </div>
                        )}
                        <span style={{ fontWeight: 600 }}>{v.name}</span>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`admin-pill ${
                          v.status === 'ready'
                            ? 'green'
                            : v.status === 'failed'
                              ? 'red'
                              : 'amber'
                        }`}
                      >
                        {v.status}
                      </span>
                    </td>
                    <td>{v.is_displayed ? dict.common.live : dict.common.hidden}</td>
                    <td style={{ color: '#9ca3af', fontSize: '0.8rem' }}>
                      {new Date(v.updated_at).toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'en-US')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
