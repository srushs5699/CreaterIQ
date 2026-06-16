import React, { useEffect, useState } from 'react';
import { List, Filter } from 'lucide-react';
import { getPosts } from '../utils/api';

const PLATFORMS = ['All', 'Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Twitter'];
const PLATFORM_COLORS = { Instagram: '#e1306c', TikTok: '#69c9d0', YouTube: '#ff0000', LinkedIn: '#0077b5', Twitter: '#1da1f2' };

const erColor = (er) => er >= 0.05 ? 'var(--green)' : er >= 0.03 ? 'var(--accent)' : 'var(--orange)';

export default function Posts() {
  const [posts, setPosts] = useState([]);
  const [platform, setPlatform] = useState('All');
  const [loading, setLoading] = useState(true);

  const load = async (p) => {
    setPlatform(p);
    setLoading(true);
    try {
      const data = await getPosts(p === 'All' ? null : p);
      setPosts(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load('All'); }, []);

  return (
    <div style={styles.page}>
      <div>
        <h1 style={styles.h1}>Post History</h1>
        <p style={styles.subtitle}>All tracked posts ranked by engagement rate</p>
      </div>

      <div style={styles.filterRow}>
        <Filter size={14} color="var(--text-muted)" />
        {PLATFORMS.map(p => (
          <button
            key={p}
            style={{ ...styles.filterBtn, ...(platform === p ? styles.filterActive : {}) }}
            onClick={() => load(p)}
          >
            {p}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={styles.loading}>Loading posts...</div>
      ) : (
        <div style={styles.card}>
          <table style={styles.table}>
            <thead>
              <tr>
                {['Platform', 'Type', 'Caption', 'Likes', 'Comments', 'Shares', 'Reach', 'Eng. Rate'].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {posts.map((post, i) => (
                <tr key={post.id} style={{ ...styles.tr, background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                  <td style={styles.td}>
                    <span style={{ ...styles.platformBadge, background: (PLATFORM_COLORS[post.platform] || '#7c6dfa') + '20', color: PLATFORM_COLORS[post.platform] || 'var(--accent)' }}>
                      {post.platform}
                    </span>
                  </td>
                  <td style={styles.td}><span style={styles.typeBadge}>{post.content_type}</span></td>
                  <td style={{ ...styles.td, maxWidth: 260 }}>
                    <span style={styles.caption}>{post.caption}</span>
                  </td>
                  <td style={styles.tdNum}>{post.likes.toLocaleString()}</td>
                  <td style={styles.tdNum}>{post.comments.toLocaleString()}</td>
                  <td style={styles.tdNum}>{post.shares.toLocaleString()}</td>
                  <td style={styles.tdNum}>{post.reach.toLocaleString()}</td>
                  <td style={{ ...styles.tdNum, color: erColor(post.engagement_rate), fontWeight: 600 }}>
                    {(post.engagement_rate * 100).toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {posts.length === 0 && (
            <div style={styles.empty}>No posts found for this platform.</div>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { display: 'flex', flexDirection: 'column', gap: 24 },
  h1: { fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px' },
  subtitle: { color: 'var(--text-secondary)', marginTop: 4, fontSize: 14 },
  filterRow: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  filterBtn: { padding: '6px 14px', borderRadius: 20, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-secondary)', fontSize: 12, fontWeight: 500 },
  filterActive: { background: 'var(--accent-dim)', color: 'var(--accent)', borderColor: 'var(--accent)' },
  card: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '12px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid var(--border)', background: 'var(--bg-surface)' },
  tr: { borderBottom: '1px solid var(--border-subtle)' },
  td: { padding: '11px 14px', fontSize: 13, color: 'var(--text-primary)', verticalAlign: 'middle' },
  tdNum: { padding: '11px 14px', fontSize: 13, color: 'var(--text-secondary)', textAlign: 'right', verticalAlign: 'middle' },
  platformBadge: { fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 20 },
  typeBadge: { fontSize: 11, padding: '3px 8px', borderRadius: 6, background: 'var(--bg-surface)', color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' },
  caption: { display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 260, fontSize: 12, color: 'var(--text-secondary)' },
  loading: { color: 'var(--text-muted)', padding: 24 },
  empty: { padding: 32, textAlign: 'center', color: 'var(--text-muted)' },
};
