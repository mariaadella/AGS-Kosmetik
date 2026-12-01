import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
  }
}

const supabaseUrl = normalizeSupabaseUrl(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
);
const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

export const isSupabaseServerConfigured = Boolean(supabaseUrl && serviceRoleKey);

export const supabaseAdmin: SupabaseClient | null =
  supabaseUrl && serviceRoleKey
    ? createClient(supabaseUrl, serviceRoleKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

export interface SupabaseConnectionCheckResult {
  configured: boolean;
  connected: boolean;
  projectUrl: string | null;
  error?: string;
}

export async function checkSupabaseConnection(): Promise<SupabaseConnectionCheckResult> {
  if (!supabaseUrl || !serviceRoleKey || !supabaseAdmin) {
    return {
      configured: false,
      connected: false,
      projectUrl: supabaseUrl || null,
      error:
        'SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di environment variables.',
    };
  }

  try {
    const { error } = await supabaseAdmin.from('products').select('id').limit(1);
    if (error) {
      return {
        configured: true,
        connected: false,
        projectUrl: supabaseUrl,
        error: error.message,
      };
    }
    return {
      configured: true,
      connected: true,
      projectUrl: supabaseUrl,
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      projectUrl: supabaseUrl,
      error: err instanceof Error ? err.message : 'Gagal menghubungi API Supabase.',
    };
  }
}
