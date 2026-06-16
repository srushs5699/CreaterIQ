import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, Zap, BookOpen, BarChart3, List, TrendingUp } from 'lucide-react';

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/analyze', icon: Zap, label: 'Analyze Post' },
  { to: '/playbook', icon: BookOpen, label: 'Growth Playbook' },
  { to: '/posts', icon: List, label: 'Post History' },
  { to: '/observability', icon: BarChart3, label: 'Observability' },
];

export default function Layout() {
  return (
    <div style={styles.root}>
      <aside style={styles.sidebar}>
        <div style={styles.logo}>
          <TrendingUp size={22} color="var(--accent)" />
          <span style={styles.logoText}>Creator<span style={{ color: 'var(--accent)' }}>IQ</span></span>
        </div>
        <div style={styles.tagline}>Growth Pattern Intelligence</div>
        <nav style={styles.nav}>
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              style={({ isActive }) => ({
                ...styles.navItem,
                ...(isActive ? styles.navActive : {}),
              })}
            >
              <Icon size={16} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div style={styles.sidebarFooter}>
          <div style={styles.statusDot} />
          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>RAG Pipeline Active</span>
        </div>
      </aside>
      <main style={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}

const styles = {
  root: {
    display: 'flex',
    height: '100vh',
    background: 'var(--bg-base)',
  },
  sidebar: {
    width: 220,
    minWidth: 220,
    background: 'var(--bg-surface)',
    borderRight: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    padding: '24px 16px',
    gap: 4,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  logoText: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 20,
    color: 'var(--text-primary)',
    letterSpacing: '-0.5px',
  },
  tagline: {
    fontSize: 11,
    color: 'var(--text-muted)',
    marginBottom: 28,
    letterSpacing: '0.02em',
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    flex: 1,
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '9px 12px',
    borderRadius: 8,
    color: 'var(--text-secondary)',
    fontSize: 13,
    fontWeight: 500,
    transition: 'all 0.15s',
  },
  navActive: {
    background: 'var(--accent-dim)',
    color: 'var(--accent)',
    borderLeft: '2px solid var(--accent)',
  },
  sidebarFooter: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '12px 0 0',
    borderTop: '1px solid var(--border-subtle)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: '50%',
    background: 'var(--green)',
    boxShadow: '0 0 6px var(--green)',
  },
  main: {
    flex: 1,
    overflowY: 'auto',
    padding: 32,
    background: 'var(--bg-base)',
  },
};
