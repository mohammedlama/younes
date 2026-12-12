import Link from 'next/link';
import { ArrowUpRight, Film, FolderKanban, Sparkles, UploadCloud } from 'lucide-react';
import { getOverviewStats } from '@/lib/admin/resource-handler';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const stats = await getOverviewStats();

  return (
    <div className="admin-overview">
      <div className="admin-overview-head">
        <div>
          <div className="vm-eyebrow">CONTROL ROOM</div>
          <h1 className="vm-title">Studio Overview</h1>
          <p className="vm-subtitle">
            Manage your vertical reels, homepage story, and portfolio settings in one place.
          </p>
        </div>
        <div className="vm-header-actions">
          <Link href="/admin/videos" className="admin-btn admin-btn-primary">
            <UploadCloud size={16} />
            <span>Upload Video</span>
          </Link>
          <Link href="/" className="admin-btn admin-btn-secondary">
            <span>View Portfolio</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>

      <div className="admin-grid-stats">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Published Videos</div>
          <div className="admin-stat-value">{stats.publishedVideos}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Videos</div>
          <div className="admin-stat-value">{stats.totalVideos}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Hidden Drafts</div>
          <div className="admin-stat-value">{stats.draftVideos}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Categories</div>
          <div className="admin-stat-value">{stats.totalCategories}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Featured Projects</div>
          <div className="admin-stat-value">{stats.totalFeatured}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Uploaded Media</div>
          <div className="admin-stat-value">{stats.totalUploadedMedia}</div>
        </div>
      </div>

      <div className="admin-quick-grid">
        <Link href="/admin/videos" className="admin-quick-card">
          <Film size={20} />
          <div>
            <strong>Videos &amp; Reels</strong>
            <span>Preview, upload, and organize your 9:16 portfolio videos.</span>
          </div>
        </Link>
        <Link href="/admin/hero" className="admin-quick-card">
          <Sparkles size={20} />
          <div>
            <strong>Hero &amp; Narrative</strong>
            <span>Update your headline, bio, portrait, CV, and story section.</span>
          </div>
        </Link>
        <Link href="/admin/categories" className="admin-quick-card">
          <FolderKanban size={20} />
          <div>
            <strong>Categories</strong>
            <span>Add, rename, reorder, or hide video sets on the Work page.</span>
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
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Recent Video Updates</h2>
          <Link href="/admin/videos" className="admin-btn admin-btn-secondary">
            Manage Videos
          </Link>
        </div>
        {stats.recentVideos.length === 0 ? (
          <p style={{ color: '#9ca3af', padding: '16px 0' }}>
            No videos uploaded yet. Head to Videos to add your first reel.
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Video</th>
                  <th>Status</th>
                  <th>Visibility</th>
                  <th>Updated</th>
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
                    <td>{v.is_displayed ? 'Live' : 'Hidden'}</td>
                    <td style={{ color: '#9ca3af', fontSize: '0.8rem' }}>
                      {new Date(v.updated_at).toLocaleDateString()}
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
