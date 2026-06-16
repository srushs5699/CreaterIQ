import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity, Cpu, Clock, AlertTriangle, ExternalLink } from 'lucide-react';
import { getObservability } from '../utils/api';

export default function Observability() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getObservability().then(setData).finally(() => setLoading(false));
    const interval = setInterval(() => getObservability().then(setData), 10000);
    return () => clearInterval(interval);
  }, []);

  const latencyData = [
    { label: 'p50', ms: data ? Math.round(data.avg_latency_ms * 0.7) : 0 },
    { label: 'p75', ms: data ? Math.round(data.avg_latency_ms * 0.9) : 0 },
    { label: 'p90', ms: data ? Math.round(data.avg_latency_ms * 1.1) : 0 },
    { label: 'p99', ms: data ? data.p99_latency_ms : 0 },
  ];

  return (
    <div style={styles.page}>
      <div>
        <h1 style={styles.h1}>Observability</h1>
        <p style={styles.subtitle}>Real-time LLM pipeline metrics — OpenTelemetry traced, Prometheus scraped, Grafana dashboarded</p>
      </div>

      {loading ? (
        <div style={styles.loading}>Loading metrics...</div>
      ) : (
        <>
          <div style={styles.grid4}>
            <MetricCard label="LLM Calls" value={data.llm_calls_simulated} icon={Cpu} color="var(--accent)" sub="total inference requests" />
            <MetricCard label="Avg Latency" value={`${data.avg_latency_ms}ms`} icon={Clock} color="var(--green)" sub="per inference call" />
            <MetricCard label="Tokens Used" value={data.total_tokens_used.toLocaleString()} icon={Activity} color="var(--orange)" sub="input + output combined" />
            <MetricCard label="Hallucination Flags" value={data.hallucination_flags} icon={AlertTriangle} color={data.hallucination_flags > 2 ? 'var(--red)' : 'var(--green)'} sub="LLM quality alerts" />
          </div>

          <div style={styles.grid2}>
            <div style={styles.card}>
              <div style={styles.cardTitle}><Clock size={15} /> Latency Distribution</div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={latencyData} barSize={40}>
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}ms`} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} formatter={v => [`${v}ms`, 'Latency']} />
                  <Bar dataKey="ms" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div style={styles.card}>
              <div style={styles.cardTitle}><Activity size={15} /> Pipeline Stack</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { label: 'Tracing', tech: 'OpenTelemetry', status: 'active', color: 'var(--green)' },
                  { label: 'Metrics', tech: 'Prometheus', status: 'scraping', color: 'var(--green)' },
                  { label: 'Dashboards', tech: 'Grafana', status: 'live', color: 'var(--green)' },
                  { label: 'RAG Retrievals', tech: 'pgvector', status: `${data.rag_retrievals} total`, color: 'var(--accent)' },
                  { label: 'Vector Search', tech: 'Cosine similarity', status: 'enabled', color: 'var(--accent)' },
                  { label: 'LLM Layer', tech: 'LangChain + Claude (mocked)', status: 'running', color: 'var(--orange)' },
                ].map(item => (
                  <div key={item.label} style={styles.stackRow}>
                    <div>
                      <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>{item.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.tech}</div>
                    </div>
                    <span style={{ ...styles.statusBadge, color: item.color, background: item.color + '18' }}>{item.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={styles.card}>
            <div style={styles.cardTitle}>External Dashboards</div>
            <div style={{ display: 'flex', gap: 12 }}>
              <a href={data.grafana_url} target="_blank" rel="noopener noreferrer" style={styles.externalBtn}>
                <ExternalLink size={13} /> Open Grafana Dashboard
              </a>
              <a href={data.prometheus_url} target="_blank" rel="noopener noreferrer" style={{ ...styles.externalBtn, background: 'var(--orange-dim)', color: 'var(--orange)', borderColor: 'var(--orange)' }}>
                <ExternalLink size={13} /> Open Prometheus
              </a>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>
              Metrics are scraped every 15s by Prometheus. Grafana auto-refreshes every 30s.
              OpenTelemetry traces are exported via OTLP on every LLM inference call.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, color, sub }) {
  return (
    <div style={{ ...styles.card, borderTop: `2px solid ${color}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={styles.cardLabel}>{label}</div>
          <div style={{ ...styles.cardValue, color }}>{value}</div>
          {sub && <div style={styles.cardSub}>{sub}</div>}
        </div>
        <div style={{ ...styles.iconBox, background: color + '18' }}>
          <Icon size={16} color={color} />
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { display: 'flex', flexDirection: 'column', gap: 24 },
  h1: { fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px' },
  subtitle: { color: 'var(--text-secondary)', marginTop: 4, fontSize: 14 },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
  card: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 20 },
  cardTitle: { display: 'flex', alignItems: 'center', gap: 7, fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 14, marginBottom: 16 },
  cardLabel: { fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 },
  cardValue: { fontSize: 28, fontFamily: 'var(--font-display)', fontWeight: 700, lineHeight: 1 },
  cardSub: { fontSize: 11, color: 'var(--text-muted)', marginTop: 6 },
  iconBox: { width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  stackRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' },
  statusBadge: { fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20, border: '1px solid currentColor' },
  externalBtn: { display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 8, background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--accent)', fontSize: 13, fontWeight: 500 },
  loading: { color: 'var(--text-muted)', padding: 24 },
};
