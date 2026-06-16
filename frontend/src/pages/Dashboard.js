import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { TrendingUp, Eye, Heart, Share2, Zap } from 'lucide-react';
import { getStats } from '../utils/api';
import { useNavigate } from 'react-router-dom';

const PLATFORM_COLORS = {
  Instagram: '#e1306c',
  TikTok: '#69c9d0',
  YouTube: '#ff0000',
  LinkedIn: '#0077b5',
  Twitter: '#1da1f2',
};

function StatCard({ label, value, icon: Icon, color, sub }) {
  return (
    <div style={{ ...styles.card, borderTop: `2px solid ${color}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={styles.cardLabel}>{label}</div>
          <div style={{ ...styles.cardValue, color }}>{value}</div>
          {sub && <div style={styles.cardSub}>{sub}</div>}
        </div>
        <div style={{ ...styles.iconBox, background: color + '18' }}>
          <Icon size={18} color={color} />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    getStats().then(setStats).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;
  if (!stats) return <ErrorState />;

  const chartData = stats.platform_breakdown.map(p => ({
    name: p.platform,
    engagement: parseFloat((p.avg_engagement_rate * 100).toFixed(2)),
    posts: p.post_count,
  }));

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.h1}>Dashboard</h1>
          <p style={styles.subtitle}>Your content performance at a glance</p>
        </div>
        <button style={styles.ctaBtn} onClick={() => navigate('/analyze')}>
          <Zap size={15} /> Analyze a Post
        </button>
      </div>

      <div style={styles.grid4}>
        <StatCard label="Total Posts Tracked" value={stats.total_posts.toLocaleString()} icon={TrendingUp} color="var(--accent)" />
        <StatCard label="Avg Engagement Rate" value={`${(stats.avg_engagement_rate * 100).toFixed(2)}%`} icon={Heart} color="var(--green)" sub="across all platforms" />
        <StatCard label="Total Reach" value={stats.total_reach.toLocaleString()} icon={Eye} color="var(--orange)" />
        <StatCard label="Total Likes" value={stats.total_likes.toLocaleString()} icon={Share2} color="#a78bfa" />
      </div>

      <div style={styles.grid2}>
        <div style={styles.card}>
          <div style={styles.cardTitle}>Engagement Rate by Platform</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barSize={32}>
              <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                formatter={v => [`${v}%`, 'Engagement']}
              />
              <Bar dataKey="engagement" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={PLATFORM_COLORS[entry.name] || 'var(--accent)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={styles.card}>
          <div style={styles.cardTitle}>Top Performing Posts</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
            {stats.top_posts.map((post, i) => (
              <div key={post.id} style={styles.postRow}>
                <div style={{ ...styles.rank, background: i === 0 ? 'var(--accent-dim)' : 'var(--bg-base)' }}>
                  <span style={{ color: i === 0 ? 'var(--accent)' : 'var(--text-muted)', fontSize: 11, fontWeight: 600 }}>#{i + 1}</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={styles.postCaption}>{post.caption}</div>
                  <div style={styles.postMeta}>
                    <span style={{ ...styles.platformBadge, background: (PLATFORM_COLORS[post.platform] || '#7c6dfa') + '20', color: PLATFORM_COLORS[post.platform] || 'var(--accent)' }}>{post.platform}</span>
                    <span style={styles.postMetaText}>{post.content_type}</span>
                    <span style={{ color: 'var(--green)', fontWeight: 600 }}>{(post.engagement_rate * 100).toFixed(2)}% ER</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 16 }}>
      <div style={styles.spinner} />
      <span style={{ color: 'var(--text-muted)' }}>Loading your dashboard...</span>
    </div>
  );
}

function ErrorState() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--text-muted)' }}>
      Could not load stats. Make sure the backend is running.
    </div>
  );
}

const styles = {
  page: { display: 'flex', flexDirection: 'column', gap: 24 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' },
  h1: { fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.5px' },
  subtitle: { color: 'var(--text-secondary)', marginTop: 4, fontSize: 14 },
  ctaBtn: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '9px 18px', borderRadius: 8,
    background: 'var(--accent)', color: '#fff',
    border: 'none', fontSize: 13, fontWeight: 600,
  },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
  card: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: 20,
  },
  cardLabel: { fontSize: 12, color: 'var(--text-muted)', fontWeight: 500, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' },
  cardValue: { fontSize: 28, fontFamily: 'var(--font-display)', fontWeight: 700, lineHeight: 1 },
  cardSub: { fontSize: 11, color: 'var(--text-muted)', marginTop: 6 },
  cardTitle: { fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15, marginBottom: 16, color: 'var(--text-primary)' },
  iconBox: { width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  postRow: { display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' },
  rank: { width: 28, height: 28, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  postCaption: { fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  postMeta: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 },
  platformBadge: { fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 20 },
  postMetaText: { fontSize: 11, color: 'var(--text-muted)' },
  spinner: {
    width: 32, height: 32, borderRadius: '50%',
    border: '3px solid var(--border)',
    borderTopColor: 'var(--accent)',
    animation: 'spin 0.8s linear infinite',
  },
};
