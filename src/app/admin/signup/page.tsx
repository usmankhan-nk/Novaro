'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, AlertTriangle, ArrowRight, CheckCircle2, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AuthService } from '@/services/auth-service';

export default function AdminSignupPage() {
  const { signup, dataMode, isLoading } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hasExistingAdmins, setHasExistingAdmins] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setHasExistingAdmins(dataMode === 'local-dev' ? AuthService.hasAdminAccount() : true);
  }, [dataMode]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters in length.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify confirmation.');
      return;
    }

    if (hasExistingAdmins) {
      setError('Public admin signup is disabled after the first local admin account.');
      return;
    }

    setIsSubmitting(true);
    const result = await signup(fullName, email, password);
    setIsSubmitting(false);

    if (result.success) {
      setSuccess('Local admin account created. Server-protected admin routes require Firebase Admin credentials.');
    } else {
      setError(result.error || 'Registration failed.');
    }
  };

  const showCloudNotice = !isLoading && dataMode !== 'local-dev';
  const devSetupEnabled = dataMode === 'local-dev' && !hasExistingAdmins;

  return (
    <div className="min-h-screen bg-novaro-black flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
        <div className="text-center space-y-2 mb-8">
          <Link href="/" className="inline-block group">
            <span className="text-3xl font-black tracking-[0.25em] text-metallic">
              NOVARO
            </span>
          </Link>
          <div className="flex items-center justify-center space-x-1.5 text-xs uppercase font-mono tracking-widest text-novaro-silver">
            <ShieldCheck className="w-3.5 h-3.5 text-white" />
            <span>{dataMode === 'local-dev' ? 'Controlled Local Dev Setup' : 'Admin Access Policy'}</span>
          </div>
        </div>

        <div className="bg-novaro-charcoal/90 border border-novaro-border rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          {isLoading ? (
            <div className="p-3.5 rounded-xl bg-novaro-black/70 border border-novaro-border/80 text-xs text-novaro-silver">
              Checking authentication configuration...
            </div>
          ) : showCloudNotice ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs space-y-2 text-amber-200">
                <div className="flex items-center space-x-2 font-bold text-amber-300">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>Public Admin Signup Disabled</span>
                </div>
                <p className="text-[11px] text-amber-200/80 leading-relaxed">
                  Create the admin user in the Firebase Console or with the Admin SDK, then set the custom claim{' '}
                  <code className="px-1.5 py-0.5 rounded bg-black/40 border border-amber-500/30 font-mono text-[11px]">
                    {'{ admin: true }'}
                  </code>
                  . Only authorized accounts can sign in to the dashboard.
                </p>
              </div>
              <Link
                href="/admin/login"
                className="w-full py-3 rounded-xl border border-novaro-border hover:border-novaro-silver text-white text-xs uppercase font-bold tracking-wider flex items-center justify-center space-x-2 transition-all"
              >
                <span>Return to Admin Login</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : !devSetupEnabled ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs space-y-2 text-amber-200">
                <div className="flex items-center space-x-2 font-bold text-amber-300">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>Local Development Setup Disabled</span>
                </div>
                <p className="text-[11px] text-amber-200/80 leading-relaxed">
                  A local admin account already exists. Public signup is disabled; manage local users from browser storage or configure Firebase for cloud admin access.
                </p>
              </div>
              <Link
                href="/admin/login"
                className="w-full py-3 rounded-xl border border-novaro-border hover:border-novaro-silver text-white text-xs uppercase font-bold tracking-wider flex items-center justify-center space-x-2 transition-all"
              >
                <span>Return to Admin Login</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <>
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs space-y-1 text-amber-200">
                <div className="flex items-center space-x-2 font-bold text-amber-300">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>Local Development Only — Not Secure for Production</span>
                </div>
                <p className="text-[11px] text-amber-200/80 leading-relaxed">
                  This dev-only flow is available only for the first local admin account. Cloud mode always requires Firebase Authentication.
                </p>
              </div>

              {error && (
                <div className="p-3.5 bg-red-950/70 border border-red-500/40 rounded-xl text-xs text-red-300 leading-relaxed flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-3.5 bg-emerald-950/70 border border-emerald-500/40 rounded-xl flex items-center space-x-2 text-xs text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5">
                    <User className="w-3.5 h-3.5 text-novaro-muted" />
                    <span>Full Name *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="e.g. Store Owner"
                    className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5">
                    <Mail className="w-3.5 h-3.5 text-novaro-muted" />
                    <span>Admin Email Address *</span>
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5">
                      <Lock className="w-3.5 h-3.5 text-novaro-muted" />
                      <span>Password *</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium flex items-center space-x-1.5">
                      <Lock className="w-3.5 h-3.5 text-novaro-muted" />
                      <span>Confirm *</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Re-enter password"
                      className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || isLoading}
                  className="w-full py-3.5 rounded-xl bg-white hover:bg-novaro-silver text-novaro-black font-bold text-xs uppercase tracking-[0.2em] transition-all shadow-glow-sm flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <span>{isSubmitting ? 'Registering Account...' : 'Complete Admin Registration'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="text-center pt-2 text-xs">
                <span className="text-novaro-muted">Already registered? </span>
                <Link
                  href="/admin/login"
                  className="text-white hover:text-novaro-silver font-medium underline underline-offset-2"
                >
                  Log in here
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
