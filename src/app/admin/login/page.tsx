'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, AlertTriangle, ArrowRight, CheckCircle2, Eye, EyeOff, Info, Lock, Mail, Shield } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

function getSafeNextPath(): string {
  if (typeof window === 'undefined') return '/admin';

  const next = new URLSearchParams(window.location.search).get('next');
  if (!next || !next.startsWith('/admin')) return '/admin';
  if (next.startsWith('/admin/login') || next.startsWith('/admin/signup')) return '/admin';

  return next;
}

export default function AdminLoginPage() {
  const router = useRouter();
  const {
    login,
    logout,
    sendPasswordReset,
    sendVerificationEmail,
    refreshVerificationStatus,
    pendingVerificationEmail,
    isLoading,
    dataMode,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  let statusTitle = 'Checking authentication configuration';
  let statusMessage = 'Verifying server capabilities...';
  let statusClass = 'bg-novaro-black/70 border border-novaro-border/80 text-novaro-silver';
  let StatusIcon = Info;

  if (!isLoading) {
    if (dataMode === 'cloud') {
      statusTitle = 'Firebase Authentication enabled';
      statusMessage = 'Sign in with your authorized Firebase admin account.';
      statusClass = 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-200';
      StatusIcon = Shield;
    } else if (dataMode === 'local-dev') {
      statusTitle = 'Local development mode only — not secure for production';
      statusMessage = 'Local sign-in is available for development only. Server-protected admin routes still require Firebase Admin credentials.';
      statusClass = 'bg-amber-950/40 border border-amber-500/30 text-amber-200';
      StatusIcon = AlertTriangle;
    } else {
      statusTitle = 'Firebase credentials are required before admin login can work';
      statusMessage = 'Configure Firebase client and Admin credentials to enable production sign-in.';
      statusClass = 'bg-red-950/40 border border-red-500/30 text-red-200';
      StatusIcon = AlertCircle;
    }
  }

  const handleReset = async () => {
    setError(null);
    setResetError(null);
    setResetMessage(null);

    if (!email.trim()) {
      setResetError('Enter your admin email above before requesting a reset.');
      return;
    }

    setIsResetting(true);
    const result = await sendPasswordReset(email.trim());
    setIsResetting(false);

    if (result.success) {
      setResetMessage('Password reset email sent. Check your inbox for the secure reset link.');
    } else {
      setResetError(result.error || 'Unable to send the password reset email.');
    }
  };

  const handleResendVerification = async () => {
    setVerificationError(null);
    setVerificationMessage(null);
    setIsResending(true);
    const result = await sendVerificationEmail();
    setIsResending(false);

    if (result.success) {
      setVerificationMessage('Verification email sent. Check your inbox and spam folder.');
    } else {
      setVerificationError(result.error || 'Unable to send the verification email.');
    }
  };

  const handleRefreshVerification = async () => {
    setVerificationError(null);
    setVerificationMessage(null);
    setIsRefreshing(true);
    const result = await refreshVerificationStatus();
    setIsRefreshing(false);

    if (!result.success) {
      setVerificationError(result.error || 'Your email is not verified yet.');
      return;
    }

    router.replace(getSafeNextPath());
  };

  const togglePasswordVisibility = () => {
    setShowPassword((current) => !current);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || isLoading) return;

    setError(null);
    setResetError(null);
    setResetMessage(null);

    if (!email.trim() || !password) {
      setError('Please provide both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await login(email, password, rememberMe);

      if (result.requiresVerification) {
        setPassword('');
        return;
      }

      if (result.success) {
        if (dataMode === 'cloud') {
          router.replace(getSafeNextPath());
        } else {
          setResetMessage('Local development sign-in succeeded. Server-protected admin routes require Firebase Admin credentials.');
        }
      } else {
        setError(result.error || 'Authentication failed. Please verify credentials.');
      }
    } catch {
      setError('Authentication is temporarily unavailable.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-novaro-black flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-novaro-silver/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
        <div className="text-center space-y-2 mb-8">
          <Link href="/" className="inline-block group">
            <span className="text-3xl font-black tracking-[0.25em] text-metallic">
              NOVARO
            </span>
          </Link>
          <div className="flex items-center justify-center space-x-1.5 text-xs uppercase font-mono tracking-widest text-novaro-silver">
            <Shield className="w-3.5 h-3.5 text-white" />
            <span>Admin Management Portal</span>
          </div>
        </div>

        {pendingVerificationEmail && (
          <div className="bg-novaro-charcoal/90 border border-novaro-border rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 space-y-2">
              <div className="flex items-center space-x-2 font-semibold">
                <Mail className="w-4 h-4 flex-shrink-0" />
                <span>Verify your email address</span>
              </div>
              <p className="text-[11px] opacity-80 leading-relaxed">
                Sign-in succeeded, but this account is not verified yet. Verify it before continuing to the dashboard.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-novaro-black/70 border border-novaro-border/80 text-xs text-novaro-silver space-y-1.5">
              <p className="uppercase font-mono tracking-wider text-novaro-muted">Signed in as</p>
              <p className="text-white break-all">{pendingVerificationEmail}</p>
            </div>

            {verificationError && (
              <div className="p-3.5 bg-red-950/70 border border-red-500/40 rounded-xl flex items-center space-x-2.5 text-xs text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{verificationError}</span>
              </div>
            )}

            {verificationMessage && (
              <div className="p-3.5 bg-emerald-950/70 border border-emerald-500/40 rounded-xl flex items-center space-x-2.5 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{verificationMessage}</span>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={isResending || isRefreshing || isLoading}
                className="w-full py-3.5 rounded-xl bg-white hover:bg-novaro-silver text-novaro-black font-bold text-xs uppercase tracking-[0.2em] transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <span>{isResending ? 'Sending...' : 'Resend verification email'}</span>
              </button>

              <button
                type="button"
                onClick={handleRefreshVerification}
                disabled={isResending || isRefreshing || isLoading}
                className="w-full py-3 rounded-xl border border-novaro-border hover:border-novaro-silver text-white text-xs uppercase font-bold tracking-wider flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
              >
                <span>{isRefreshing ? 'Checking...' : 'I verified - refresh status'}</span>
              </button>

              <button
                type="button"
                onClick={logout}
                disabled={isResending || isRefreshing}
                className="w-full py-2.5 text-xs text-novaro-muted hover:text-white transition-colors disabled:opacity-50"
              >
                Sign out
              </button>
            </div>
          </div>
        )}

        {!pendingVerificationEmail && (
        <div className="bg-novaro-charcoal/90 border border-novaro-border rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className={`p-3.5 rounded-xl text-xs space-y-2 ${statusClass}`}>
            <div className="flex items-center space-x-2 font-semibold">
              <StatusIcon className="w-4 h-4 flex-shrink-0" />
              <span>{statusTitle}</span>
            </div>
            <p className="text-[11px] opacity-80 leading-relaxed">{statusMessage}</p>
          </div>

          {error && (
            <div className="p-3.5 bg-red-950/70 border border-red-500/40 rounded-xl flex items-center space-x-2.5 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {resetError && (
            <div className="p-3.5 bg-red-950/70 border border-red-500/40 rounded-xl flex items-center space-x-2.5 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{resetError}</span>
            </div>
          )}

          {resetMessage && (
            <div className="p-3.5 bg-emerald-950/70 border border-emerald-500/40 rounded-xl flex items-center space-x-2.5 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{resetMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5">
                <Mail className="w-3.5 h-3.5 text-novaro-muted" />
                <span>Admin Email</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@yourdomain.com"
                className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5">
                <Lock className="w-3.5 h-3.5 text-novaro-muted" />
                <span>Password</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter admin password"
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl pl-4 pr-10 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-novaro-muted hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center space-x-2 text-novaro-silver cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="w-4 h-4 rounded border-novaro-border bg-novaro-black accent-white cursor-pointer"
                />
                <span>Remember session</span>
              </label>

              <div className="flex items-center space-x-3">
                {dataMode === 'local-dev' && (
                  <Link
                    href="/admin/signup"
                    className="text-[11px] text-novaro-silver/80 hover:text-white underline underline-offset-2"
                  >
                    First-time setup?
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isResetting || isLoading}
                  className="text-[11px] text-novaro-silver/80 hover:text-white underline underline-offset-2 disabled:opacity-50"
                >
                  {isResetting ? 'Sending reset...' : 'Reset password'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isLoading}
              aria-busy={isSubmitting || isLoading}
              className="w-full py-3.5 rounded-xl bg-white hover:bg-novaro-silver text-novaro-black font-bold text-xs uppercase tracking-[0.2em] transition-all shadow-glow-sm flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <span>Signin</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="text-center pt-2">
            <Link
              href="/"
              className="text-xs text-novaro-muted hover:text-novaro-silver transition-colors"
            >
              &larr; Return to Storefront
            </Link>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
