'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AdminAccountPage() {
  const { user, changePassword, sendPasswordReset } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    if (user?.email) setResetEmail(user.email);
  }, [user?.email]);

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation must match.');
      return;
    }
    if (!changePassword) {
      setPasswordError('Password change is not available in this session.');
      return;
    }

    setPasswordLoading(true);
    try {
      const result = await changePassword(currentPassword, newPassword);
      if (!result.success) {
        setPasswordError(result.error || 'Unable to change password.');
        return;
      }
      setPasswordSuccess('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSendReset = async (event: React.FormEvent) => {
    event.preventDefault();
    setResetError(null);
    setResetSuccess(null);
    if (!resetEmail.trim()) {
      setResetError('Email is required.');
      return;
    }
    if (!sendPasswordReset) {
      setResetError('Password reset is not available in this session.');
      return;
    }

    setResetLoading(true);
    try {
      const result = await sendPasswordReset(resetEmail.trim());
      if (!result.success) {
        setResetError(result.error || 'Unable to send reset email.');
        return;
      }
      setResetSuccess('Password reset email sent. Check your inbox and follow the Firebase reset link.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl pb-12">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
          Account <span className="text-metallic">Settings</span>
        </h1>
        <p className="text-xs text-novaro-silver/80 mt-1">Manage your admin password and recovery options.</p>
      </div>

      <form onSubmit={handleChangePassword} className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3 flex items-center space-x-2">
          <KeyRound className="w-4 h-4 text-novaro-silver" />
          <span>Change Password</span>
        </h2>

        {passwordError && (
          <div className="p-3 bg-red-950/70 border border-red-500/40 rounded-xl flex items-center space-x-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{passwordError}</span>
          </div>
        )}
        {passwordSuccess && (
          <div className="p-3 bg-emerald-950/70 border border-emerald-500/40 rounded-xl flex items-center space-x-2 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{passwordSuccess}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Current Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
            />
          </div>
        </div>

        <p className="text-[11px] text-novaro-muted">Passwords are never stored in plaintext. Authentication is handled through Firebase Auth.</p>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={passwordLoading}
            className="px-6 py-3 rounded-xl bg-white hover:bg-novaro-silver text-black text-xs uppercase font-bold tracking-wider flex items-center space-x-2 disabled:opacity-50"
          >
            {passwordLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            <span>{passwordLoading ? 'Updating...' : 'Update Password'}</span>
          </button>
        </div>
      </form>

      <form onSubmit={handleSendReset} className="p-6 sm:p-8 rounded-3xl bg-novaro-charcoal/80 border border-novaro-border shadow-xl space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-white border-b border-novaro-border/60 pb-3 flex items-center space-x-2">
          <Mail className="w-4 h-4 text-novaro-silver" />
          <span>Password Reset Email</span>
        </h2>

        {resetError && (
          <div className="p-3 bg-red-950/70 border border-red-500/40 rounded-xl flex items-center space-x-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{resetError}</span>
          </div>
        )}
        {resetSuccess && (
          <div className="p-3 bg-emerald-950/70 border border-emerald-500/40 rounded-xl flex items-center space-x-2 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{resetSuccess}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs uppercase font-mono tracking-wider text-novaro-silver font-medium">Admin Email</label>
          <input
            type="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            required
            className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-4 py-2.5 text-xs text-white"
          />
        </div>

        <p className="text-[11px] text-novaro-muted">
          Sends a Firebase Authentication password reset email to the specified address. The recipient completes the reset through Firebase&apos;s secure email flow.
        </p>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={resetLoading}
            className="px-6 py-3 rounded-xl border border-novaro-border hover:border-novaro-silver text-white text-xs uppercase font-bold tracking-wider flex items-center space-x-2 disabled:opacity-50"
          >
            {resetLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            <span>{resetLoading ? 'Sending...' : 'Send Reset Email'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
