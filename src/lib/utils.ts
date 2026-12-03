import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPKR(amount: number): string {
  return `Rs. ${Number(amount || 0).toLocaleString('en-PK')}`;
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
}

export function generateSKU(category: string, name: string): string {
  const catPrefix = (category || 'NOV').slice(0, 3).toUpperCase();
  const namePrefix = (name || 'SHO').replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase();
  const random = Math.floor(100 + Math.random() * 900);
  return `${catPrefix}-${namePrefix}-${random}`;
}

const ORDER_SUBMISSION_ID_PATTERN = /^NOV-\d{8}-[A-Z0-9]{6,12}$/;

export function generateOrderSubmissionId(date: Date = new Date()): string {
  const day = date.toISOString().slice(0, 10).replace(/-/g, '');
  const cryptoApi = globalThis.crypto as Crypto | undefined;
  const random =
    cryptoApi && typeof cryptoApi.randomUUID === 'function'
      ? cryptoApi.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()
      : Math.random().toString(36).slice(2, 10).toUpperCase().padEnd(8, '0');
  return `NOV-${day}-${random}`;
}

export function isValidOrderSubmissionId(value: unknown): value is string {
  return typeof value === 'string' && ORDER_SUBMISSION_ID_PATTERN.test(value);
}

export function formatDate(dateString: string): string {

  try {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
}

export function normalizePakistanWhatsAppNumber(input: string): string {
  let digits = (input || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0092')) digits = digits.slice(2); // 92...
  if (digits.startsWith('92') && digits.length >= 12) return digits;
  if (digits.startsWith('0') && digits.length >= 10) return `92${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith('3')) return `92${digits}`;
  // Fallback: if already international-like, return digits as-is
  return digits;
}

export function isValidPakistanWhatsAppNumber(input: string): boolean {
  const normalized = normalizePakistanWhatsAppNumber(input);
  return /^923\d{9}$/.test(normalized);
}

export function formatWhatsAppDisplay(input: string): string {
  const normalized = normalizePakistanWhatsAppNumber(input);
  if (!normalized) return '';
  if (normalized.startsWith('92') && normalized.length === 12) {
    return `+92 ${normalized.slice(2, 5)} ${normalized.slice(5)}`;
  }
  return input;
}

export function extractInstagramUsername(input: string): string {
  let value = (input || '').trim();
  if (!value) return '';
  try {
    if (/^https?:\/\//i.test(value)) {
      const url = new URL(value);
      const parts = url.pathname.split('/').filter(Boolean);
      value = parts[0] || '';
    }
  } catch {
    // ignore
  }
  value = value.replace(/^@/, '').split(/[/?#]/)[0];
  return value;
}

export function buildInstagramProfileUrl(input: string): string {
  const username = extractInstagramUsername(input);
  return username ? `https://www.instagram.com/${username}/` : 'https://www.instagram.com/';
}

export function isValidInstagramInput(username: string, url: string): boolean {
  const u = extractInstagramUsername(username || url);
  if (!u || !/^[A-Za-z0-9._]{1,30}$/.test(u)) return false;
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) return false;
    if (!/instagram\.com$/i.test(parsed.hostname.replace(/^www\./i, ''))) return false;
    return true;
  } catch {
    return false;
  }
}
