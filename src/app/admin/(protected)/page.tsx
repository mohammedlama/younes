import Link from 'next/link';
import { getOverviewStats } from '@/lib/admin/resource-handler';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const stats = await getOverviewStats();

  return (
    <div>
      <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '6px' }}>
        Dashboard Overview
      </h1>
      <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginBottom: '24px' }}>
        Manage your portfolio content, Cloudflare Stream videos, and R2 media assets.
      </p>

      <div className="admin-grid-stats">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Total Videos</div>
          <div className="admin-stat-value">{stats.totalVideos}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Published Videos</div>
          <div className="admin-stat-value">{stats.publishedVideos}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Draft Videos</div>
          <div className="admin-stat-value">{stats.draftVideos}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Categories</div>
          <div className="admin-stat-value">{stats.totalCategories}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Skills</div>
          <div className="admin-stat-value">{stats.totalSkills}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Documents</div>
          <div className="admin-stat-value">{stats.totalDocuments}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">Stream Processing</div>
          <div className="admin-stat-value">{stats.processingVideos}</div>
        </div>
      </div>

      <div className="admin-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Recent Video Updates</h2>
          <Link href="/admin/videos" className="admin-btn admin-btn-secondary">
            Manage Videos
          </Link>
        </div>
        {stats.recentVideos.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>No videos yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Visibility</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentVideos.map((v) => (
                  <tr key={v.id}>
                    <td>{v.name}</td>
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
                    <td>{v.is_displayed ? 'Published' : 'Draft'}</td>
                    <td style={{ color: '#9ca3af', fontSize: '0.8rem' }}>
                      {new Date(v.updated_at).toLocaleString()}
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
