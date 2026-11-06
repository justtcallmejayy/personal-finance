import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const isValidUrl = supabaseUrl && supabaseUrl.startsWith("http");

  return createBrowserClient(
    isValidUrl ? supabaseUrl : "https://placeholder.supabase.co",
    supabaseKey || "placeholder-anon-key"
  );
}
