export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: 'super_admin' | 'demo_admin';
  createdAt: string;
  lastLogin?: string;
}

export interface AdminSession {
  user: AdminUser;
  token: string;
  expiresAt: number;
}
