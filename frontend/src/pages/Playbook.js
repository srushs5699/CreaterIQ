import React, { useState } from 'react';
import { BookOpen, ChevronRight, TrendingUp } from 'lucide-react';
import { getPlaybook } from '../utils/api';

const PLATFORMS = ['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Twitter'];
const PLATFORM_COLORS = { Instagram: '#e1306c', TikTok: '#69c9d0', YouTube: '#ff0000', LinkedIn: '#0077b5', Twitter: '#1da1f2' };

export default function Playbook() {
  const [platform, setPlatform] = useState('Instagram');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = async (p) => {
    setPlatform(p);
    setLoading(true);
    setError(null);
    try {
      const result = await getPlaybook(p);
      setData(result);
    } catch {
      setError('Could not load playbook. Backend may not be running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div>
        <h1 style={styles.h1}>Growth Playbook</h1>
        <p style={styles.subtitle}>AI-generated strategy based on your historical post performance patterns</p>
      </div>

      <div style={styles.platformRow}>
        {PLATFORMS.map(p => (
          <button
            key={p}
            style={{
              ...styles.platformBtn,
              ...(platform === p ? { background: (PLATFORM_COLORS[p] || 'var(--accent)') + '20', color: PLATFORM_COLORS[p] || 'var(--accent)', borderColor: PLATFORM_COLORS[p] || 'var(--accent)' } : {}),
            }}
            onClick={() => load(p)}
          >
            {p}
          </button>
        ))}
      </div>

      {loading && (
        <div style={styles.loadingBox}>
          <div style={styles.spinner} />
          <span style={{ color: 'var(--text-muted)' }}>Analyzing your {platform} performance...</span>
        </div>
      )}

      {error && <div style={styles.error}>{error}</div>}

      {data && !loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Stats */}
          <div style={styles.grid3}>
            <div style={styles.statCard}>
              <div style={styles.statLabel}>Posts Analyzed</div>
              <div style={{ ...styles.statValue, color: PLATFORM_COLORS[platform] || 'var(--accent)' }}>{data.post_count_analyzed}</div>
            </div>
            <div style={styles.statCard}>
              <div style={styles.statLabel}>Avg Engagement Rate</div>
              <div style={{ ...styles.statValue, color: 'var(--green)' }}>{(data.avg_engagement_rate * 100).toFixed(2)}%</div>
            </div>
            <div style={styles.statCard}>
              <div style={styles.statLabel}>Best Performing Format</div>
              <div style={{ ...styles.statValue, color: 'var(--accent)', fontSize: 18 }}>{data.best_performing_format}</div>
            </div>
          </div>

          {/* Top post */}
          <div style={{ ...styles.card, borderLeft: `3px solid ${PLATFORM_COLORS[platform] || 'var(--accent)'}` }}>
            <div style={styles.cardTitle}><TrendingUp size={15} /> Your Best Performing Post</div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 10 }}>{data.top_post.caption}</p>
            <div style={{ display: 'flex', gap: 16 }}>
              <span style={styles.badge}>{data.top_post.likes.toLocaleString()} likes</span>
              <span style={{ ...styles.badge, background: 'var(--green-dim)', color: 'var(--green)' }}>
                {(data.top_post.engagement_rate * 100).toFixed(2)}% engagement rate
              </span>
            </div>
          </div>

          {/* Playbook steps */}
          <div style={styles.card}>
            <div style={styles.cardTitle}><BookOpen size={15} /> Your {platform} Growth Playbook</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {data.playbook.map((item, i) => (
                <div key={i} style={styles.playbookItem}>
                  <div style={{ ...styles.stepNum, background: (PLATFORM_COLORS[platform] || 'var(--accent)') + '20', color: PLATFORM_COLORS[platform] || 'var(--accent)' }}>{i + 1}</div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, flex: 1 }}>
                    <ChevronRight size={14} color="var(--text-muted)" style={{ marginTop: 3, flexShrink: 0 }} />
                    <p style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.7 }}>{item}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!data && !loading && !error && (
        <div style={styles.emptyState}>
          <BookOpen size={36} color="var(--text-muted)" />
          <p style={{ color: 'var(--text-muted)', marginTop: 12 }}>Select a platform above to generate your personalized growth playbook.</p>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { display: 'flex', flexDirection: 'column', gap: 24 },
  h1: { fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px' },
  subtitle: { color: 'var(--text-secondary)', marginTop: 4, fontSize: 14 },
  platformRow: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  platformBtn: { padding: '8px 18px', borderRadius: 20, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500 },
  grid3: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 },
  statCard: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '18px 20px' },
  statLabel: { fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 },
  statValue: { fontSize: 26, fontFamily: 'var(--font-display)', fontWeight: 700 },
  card: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 20 },
  cardTitle: { display: 'flex', alignItems: 'center', gap: 7, fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 14, marginBottom: 16 },
  badge: { fontSize: 11, fontWeight: 600, padding: '4px 10px', borderRadius: 20, background: 'var(--accent-dim)', color: 'var(--accent)' },
  playbookItem: { display: 'flex', gap: 12, alignItems: 'flex-start' },
  stepNum: { width: 26, height: 26, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 },
  emptyState: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 280, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', textAlign: 'center' },
  loadingBox: { display: 'flex', alignItems: 'center', gap: 12, padding: 24, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)' },
  spinner: { width: 20, height: 20, borderRadius: '50%', border: '2px solid var(--border)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite' },
  error: { background: 'var(--red-dim)', border: '1px solid var(--red)', borderRadius: 8, padding: '12px 16px', fontSize: 13, color: 'var(--red)' },
};
