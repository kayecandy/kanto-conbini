import type { User } from '@supabase/supabase-js';

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
}

export function validateUsername(raw: string): string | null {
  const cleaned = normalizeUsername(raw);
  if (cleaned.length < 3 || cleaned.length > 24) {
    return 'Username must be 3–24 characters (letters, numbers, ., _, -).';
  }
  if (cleaned !== raw.trim().toLowerCase()) {
    return 'Username can only use letters, numbers, dots, underscores, or hyphens.';
  }
  return null;
}

export function usernameToAuthEmail(username: string): string {
  const trimmed = username.trim().toLowerCase();
  if (trimmed.includes('@')) return trimmed;
  return `${normalizeUsername(trimmed)}@sinags100.local`;
}

export function isAdminUser(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.app_metadata?.role === 'admin';
}
