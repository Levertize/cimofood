import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  cleanEnvValue,
  isPreviewAuthAllowed,
  isSupabaseConfigured,
  normalizeSupabaseUrl,
} from "@/lib/supabase/config";

const PREVIEW_COOKIE = "cimofood_preview_admin";

export async function proxy(request) {
  const isProd = process.env.NODE_ENV === "production";

  if (!isSupabaseConfigured()) {
    const response = NextResponse.next({ request });
    if (!isPreviewAuthAllowed() && request.cookies.has(PREVIEW_COOKIE)) {
      response.cookies.delete(PREVIEW_COOKIE);
    }
    return response;
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, {
              ...options,
              secure: isProd ? true : options?.secure,
            })
          );
        },
      },
    }
  );

  await supabase.auth.getUser();

  if (request.cookies.has(PREVIEW_COOKIE)) {
    supabaseResponse.cookies.delete(PREVIEW_COOKIE);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
