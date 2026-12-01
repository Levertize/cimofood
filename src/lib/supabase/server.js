import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cleanEnvValue, normalizeSupabaseUrl } from "./config";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";

  return createServerClient(
    normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, {
                ...options,
                secure: isProd ? true : options?.secure,
              })
            );
          } catch {
            // Diabaikan saat dipanggil dari Server Component yang read-only; refresh ditangani src/proxy.js
          }
        },
      },
    }
  );
}

export function createSupabasePublicClient() {
  return createClient(
    normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

export function createSupabaseAdminClient() {
  return createClient(
    normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
