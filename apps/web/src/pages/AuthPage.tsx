import { FormEvent, useState } from 'react';
import { CognexaLogo } from '../components';
import { ThemeToggle } from '../theme/ThemeToggle';

interface AuthPageProps {
  apiUrl: string;
  onAuthSuccess: (token: string, user: { fullName: string; email: string }) => void;
}

export function AuthPage({ apiUrl, onAuthSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/auth/register' : '/auth/login';
      const body = mode === 'register' ? { email, password, fullName } : { email, password };
      const res = await fetch(`${apiUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? 'Authentication failed');
        return;
      }
      onAuthSuccess(data.accessToken, data.user);
    } catch {
      setError('Unable to reach the Cognexa API. Make sure the backend is running.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="aurora-bg" aria-hidden="true">
        <div className="aurora a1" />
        <div className="aurora a2" />
        <div className="aurora a3" />
      </div>
      <div className="auth-shell">
        <header className="auth-top">
          <a className="brand-link" href="#top" aria-label="Cognexa home">
            <CognexaLogo size={38} animated={false} />
            <div>
              <div className="brand-name">cognexa</div>
              <div className="brand-sub">Your learning companion</div>
            </div>
          </a>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ color: 'var(--color-text-secondary)', fontSize: 12 }}>
              GATE CSE preparation, made clearer.
            </span>
            <ThemeToggle />
          </div>
        </header>

        <main className="auth-layout">
          <section className="story">
            <div className="story-kicker">
              <span style={{ color: 'var(--color-ai-accent)' }}>✧</span> A calmer way to prepare for GATE
            </div>
            <h1>
              Make every
              <br />
              concept <span className="gradient-text">click.</span>
            </h1>
            <p>
              Understand deeply, practice deliberately, and find your next step with a learning companion built around
              the way you grow.
            </p>
            <div className="feature-row">
              <div className="feature-pill">
                <strong>◎</strong> Learn with clarity
              </div>
              <div className="feature-pill">
                <strong>⌁</strong> Practice with purpose
              </div>
              <div className="feature-pill">
                <strong>✧</strong> Ask without hesitation
              </div>
            </div>
          </section>

          <section className="auth-card">
            <div style={{ marginBottom: 20 }}>
              <div
                style={{
                  fontSize: 10,
                  color: 'var(--color-ai-text)',
                  fontWeight: 750,
                  letterSpacing: '1.4px',
                  textTransform: 'uppercase',
                }}
              >
                YOUR NEXT CHAPTER STARTS HERE
              </div>
              <h2 style={{ fontSize: 26, margin: '6px 0 4px' }}>
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: 13 }}>
                {mode === 'login'
                  ? 'Sign in to continue your learning journey.'
                  : 'A thoughtful study space is just a few details away.'}
              </p>
            </div>

            <div className="auth-tabs">
              <button
                type="button"
                className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
              >
                Create account
              </button>
            </div>

            {error && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  marginBottom: 14,
                  background: 'var(--color-error-bg)',
                  color: 'var(--color-error-fg)',
                  fontSize: 12,
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
              {mode === 'register' && (
                <div className="field">
                  <label htmlFor="fullName">Your name</label>
                  <input
                    id="fullName"
                    type="text"
                    placeholder="How should we call you?"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    minLength={2}
                  />
                </div>
              )}
              <div className="field">
                <label htmlFor="authEmail">Email address</label>
                <input
                  id="authEmail"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="authPassword">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="authPassword"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={mode === 'register' ? 8 : 1}
                    style={{ paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 6,
                      top: 4,
                      width: 36,
                      height: 36,
                      border: 0,
                      borderRadius: 8,
                      background: 'transparent',
                      color: 'var(--color-text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    {showPassword ? '⊘' : '◉'}
                  </button>
                </div>
              </div>
              <button className="submit-btn" type="submit" disabled={submitting}>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign in to Cognexa →'
                    : 'Create my account →'}
              </button>
            </form>
          </section>
        </main>
      </div>
    </>
  );
}
