import type { Statistic } from '@/types/database';

function StatIcon({ name }: { name: string }) {
  switch (name) {
    case 'users':
      return (
        <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'film':
      return (
        <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <line x1="3" y1="9" x2="21" y2="9" />
          <line x1="9" y1="21" x2="9" y2="9" />
        </svg>
      );
    case 'globe':
      return (
        <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case 'award':
    default:
      return (
        <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 15l-3 4-3-4" />
          <path d="M12 15l3 4 3-4" />
          <circle cx="12" cy="8" r="4" />
        </svg>
      );
  }
}

export function StatisticsBand({ statistics }: { statistics: Statistic[] }) {
  if (!statistics.length) return null;

  return (
    <section className="stats-band">
      {statistics.map((stat, index) => (
        <div
          key={stat.id}
          className={`stat-item fade-up${index > 0 ? ` delay-${Math.min(index, 4)}` : ''}`}
        >
          <StatIcon name={stat.icon_name} />
          <h2 className="stat-number">
            {stat.prefix}
            {stat.value}
            {stat.suffix}
          </h2>
          <p className="stat-label">{stat.label}</p>
        </div>
      ))}
    </section>
  );
}
