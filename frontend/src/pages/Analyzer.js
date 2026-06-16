import React, { useState } from 'react';
import { Zap, TrendingUp, Target, FileText, Clock, Cpu } from 'lucide-react';
import { analyzePost } from '../utils/api';

const PLATFORMS = ['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Twitter'];
const CONTENT_TYPES = ['Reel', 'Carousel', 'Static Image', 'Story', 'Video', 'Thread', 'Short'];

const SCORE_COLOR = (s) => s >= 75 ? 'var(--green)' : s >= 50 ? 'var(--accent)' : 'var(--orange)';

export default function Analyzer() {
  const [form, setForm] = useState({
    platform: 'Instagram',
    content_type: 'Reel',
    caption: '',
    likes: '',
    comments: '',
    shares: '',
    reach: '',
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.caption || !form.likes || !form.reach) {
      setError('Caption, likes, and reach are required.');
      return;
    }
    setError(null);
    setLoading(true);
    setResult(null);
    try {
      const payload = {
        ...form,
        likes: parseInt(form.likes),
        comments: parseInt(form.comments) || 0,
        shares: parseInt(form.shares) || 0,
        reach: parseInt(form.reach),
      };
      const data = await analyzePost(payload);
      setResult(data);
    } catch (e) {
      setError('Analysis failed. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.h1}>Analyze Post</h1>
        <p style={styles.subtitle}>Submit any post — get a personalized AI growth playbook in seconds</p>
      </div>

      <div style={styles.twoCol}>
        {/* Form */}
        <div style={styles.card}>
          <div style={styles.cardTitle}><FileText size={16} /> Post Details</div>

          <div style={styles.row2}>
            <div style={styles.field}>
              <label style={styles.label}>Platform</label>
              <select style={styles.select} value={form.platform} onChange={e => set('platform', e.target.value)}>
                {PLATFORMS.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Content Type</label>
              <select style={styles.select} value={form.content_type} onChange={e => set('content_type', e.target.value)}>
                {CONTENT_TYPES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Caption</label>
            <textarea
              style={styles.textarea}
              placeholder="Paste your post caption here..."
              value={form.caption}
              onChange={e => set('caption', e.target.value)}
              rows={4}
            />
          </div>

          <div style={styles.row4}>
            {['likes', 'comments', 'shares', 'reach'].map(k => (
              <div key={k} style={styles.field}>
                <label style={styles.label}>{k.charAt(0).toUpperCase() + k.slice(1)}</label>
                <input
                  type="number"
                  style={styles.input}
                  placeholder="0"
                  value={form[k]}
                  onChange={e => set(k, e.target.value)}
                  min={0}
                />
              </div>
            ))}
          </div>

          {error && <div style={styles.error}>{error}</div>}

          <button style={styles.btn} onClick={submit} disabled={loading}>
            {loading ? <><span style={styles.spinnerSm} /> Analyzing with RAG Pipeline...</> : <><Zap size={15} /> Generate Growth Insights</>}
          </button>
        </div>

        {/* Result */}
        {result ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Score */}
            <div style={{ ...styles.card, textAlign: 'center' }}>
              <div style={styles.cardTitle}>Engagement Score</div>
              <div style={{ fontSize: 64, fontFamily: 'var(--font-display)', fontWeight: 700, color: SCORE_COLOR(result.score), lineHeight: 1, margin: '12px 0' }}>
                {result.score}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>out of 100 — based on platform benchmarks</div>
              <div style={styles.metaRow}>
                <span style={styles.metaChip}><Clock size={11} /> {result.latency_ms}ms</span>
                <span style={styles.metaChip}><Cpu size={11} /> {result.tokens_used} tokens</span>
              </div>
            </div>

            {/* Assessment */}
            <div style={styles.card}>
              <div style={styles.cardTitle}><TrendingUp size={15} /> Performance Assessment</div>
              <p style={styles.assessmentText}>{result.assessment}</p>
            </div>

            {/* Actions */}
            <div style={styles.card}>
              <div style={styles.cardTitle}><Target size={15} /> Top 3 Growth Actions</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
                {result.actions.map((action, i) => (
                  <div key={i} style={styles.actionRow}>
                    <div style={styles.actionNum}>{i + 1}</div>
                    <p style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6 }}>{action}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Next post */}
            <div style={{ ...styles.card, borderLeft: '3px solid var(--accent)' }}>
              <div style={styles.cardTitle}>📍 Predicted Next Post</div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{result.next_post}</p>
            </div>

            {/* RAG context */}
            {result.strategy_context?.length > 0 && (
              <div style={styles.card}>
                <div style={styles.cardTitle}>🧠 RAG Strategy Context Retrieved</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                  {result.strategy_context.map((c, i) => (
                    <div key={i} style={styles.contextChunk}>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{c.content}</p>
                      <span style={styles.sourceTag}>{c.source}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={styles.emptyResult}>
            <Zap size={32} color="var(--text-muted)" />
            <p style={{ color: 'var(--text-muted)', marginTop: 12 }}>Fill in your post details and hit analyze to get your growth playbook.</p>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: { display: 'flex', flexDirection: 'column', gap: 24 },
  header: {},
  h1: { fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px' },
  subtitle: { color: 'var(--text-secondary)', marginTop: 4, fontSize: 14 },
  twoCol: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' },
  card: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 20 },
  cardTitle: { display: 'flex', alignItems: 'center', gap: 7, fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 14, marginBottom: 16, color: 'var(--text-primary)' },
  row2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 },
  row4: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10, marginBottom: 16 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' },
  select: { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', padding: '8px 10px', fontSize: 13 },
  input: { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', padding: '8px 10px', fontSize: 13 },
  textarea: { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', padding: '10px 12px', fontSize: 13, resize: 'vertical', marginBottom: 12 },
  btn: { width: '100%', padding: '11px', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 },
  error: { background: 'var(--red-dim)', border: '1px solid var(--red)', borderRadius: 8, padding: '10px 12px', fontSize: 12, color: 'var(--red)', marginBottom: 12 },
  emptyResult: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 32, textAlign: 'center' },
  metaRow: { display: 'flex', justifyContent: 'center', gap: 10, marginTop: 14 },
  metaChip: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-surface)', padding: '4px 10px', borderRadius: 20, border: '1px solid var(--border)' },
  assessmentText: { fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 },
  actionRow: { display: 'flex', gap: 12, alignItems: 'flex-start' },
  actionNum: { width: 26, height: 26, borderRadius: 6, background: 'var(--accent-dim)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 },
  contextChunk: { background: 'var(--bg-surface)', borderRadius: 8, padding: '10px 12px', border: '1px solid var(--border-subtle)' },
  sourceTag: { fontSize: 10, color: 'var(--text-muted)', marginTop: 4, display: 'block' },
  spinnerSm: { width: 14, height: 14, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', display: 'inline-block' },
};
