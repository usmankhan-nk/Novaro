import { AdminUser, AdminSession } from '@/types/admin';
import { StorageService } from './storage-service';

const ADMIN_USERS_KEY = 'novaro_admin_users';
const ADMIN_SESSION_KEY = 'novaro_admin_session';

export interface StoredAdminAccount extends AdminUser {
  passwordHash: string;
}

async function hashCode(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(`novaro-local-dev:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export const AuthService = {
  getAdminAccounts(): StoredAdminAccount[] {
    const accounts = StorageService.getItem<StoredAdminAccount[] | null>(ADMIN_USERS_KEY, null);
    return Array.isArray(accounts) ? accounts : [];
  },

  hasAdminAccount(): boolean {
    return this.getAdminAccounts().length > 0;
  },

  async registerAdmin(
    fullName: string,
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string; user?: AdminUser }> {
    const accounts = this.getAdminAccounts();
    const cleanEmail = email.toLowerCase().trim();

    if (accounts.some((account) => account.email.toLowerCase() === cleanEmail)) {
      return { success: false, error: 'An admin account with this email address already exists.' };
    }

    const newUser: StoredAdminAccount = {
      id: `admin-${Date.now().toString(36)}`,
      fullName: fullName.trim(),
      email: cleanEmail,
      passwordHash: await hashCode(password),
      role: accounts.length === 0 ? 'super_admin' : 'demo_admin',
      createdAt: new Date().toISOString(),
    };

    StorageService.setItem(ADMIN_USERS_KEY, [...accounts, newUser]);
    this.createSession(newUser, true);

    return {
      success: true,
      user: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
        createdAt: newUser.createdAt,
      },
    };
  },

  async login(
    email: string,
    password: string,
    rememberMe = true
  ): Promise<{ success: boolean; error?: string; session?: AdminSession }> {
    const accounts = this.getAdminAccounts();
    const cleanEmail = email.toLowerCase().trim();
    const matched = accounts.find((account) => account.email.toLowerCase() === cleanEmail);
    const passwordHash = await hashCode(password);

    if (!matched || matched.passwordHash !== passwordHash) {
      return {
        success: false,
        error: 'Invalid email address or password. Please verify credentials.',
      };
    }

    matched.lastLogin = new Date().toISOString();
    StorageService.setItem(ADMIN_USERS_KEY, accounts);

    const session = this.createSession(matched, rememberMe);
    return { success: true, session };
  },

  createSession(user: AdminUser, rememberMe: boolean): AdminSession {
    const duration = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    const session: AdminSession = {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },
      token: `nov_local_${Date.now().toString(36)}`,
      expiresAt: Date.now() + duration,
    };

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
      window.dispatchEvent(new CustomEvent('novaro-auth-changed', { detail: session }));
    }

    return session;
  },

  getSession(): AdminSession | null {
    if (typeof window === 'undefined') return null;
    try {
      const data = window.localStorage.getItem(ADMIN_SESSION_KEY);
      if (!data) return null;
      const session = JSON.parse(data) as AdminSession;

      if (Date.now() > session.expiresAt) {
        this.logout();
        return null;
      }

      return session;
    } catch {
      return null;
    }
  },

  logout(): void {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
      window.dispatchEvent(new CustomEvent('novaro-auth-changed', { detail: null }));
    }
  },

  subscribe(callback: (session: AdminSession | null) => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handler = () => callback(this.getSession());
    window.addEventListener('novaro-auth-changed', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('novaro-auth-changed', handler);
      window.removeEventListener('storage', handler);
    };
  },
};
