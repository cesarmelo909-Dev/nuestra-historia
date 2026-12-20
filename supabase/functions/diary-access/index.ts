import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return Response.json({ error: "Authentication required" }, { status: 401, headers: corsHeaders });
    }

    const token = authHeader.slice(7);
    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const expectedPassword = Deno.env.get("DIARY_PASSWORD");
    if (!expectedPassword) throw new Error("DIARY_PASSWORD secret is not configured");

    const authClient = createClient(url, anonKey, { auth: { persistSession: false } });
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData.user) {
      return Response.json({ error: "Invalid session" }, { status: 401, headers: corsHeaders });
    }

    const body = await req.json().catch(() => ({}));
    if (typeof body.password !== "string" || body.password !== expectedPassword) {
      return Response.json({ authorized: false }, { status: 401, headers: corsHeaders });
    }

    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const { error } = await admin.from("diary_access_grants").upsert(
      { user_id: userData.user.id, expires_at: expiresAt },
      { onConflict: "user_id" },
    );
    if (error) throw error;

    return Response.json({ authorized: true, expires_at: expiresAt }, { headers: corsHeaders });
  } catch (error) {
    console.error("diary-access error:", error);
    return Response.json({ error: "Unable to authorize diary access" }, { status: 500, headers: corsHeaders });
  }
});
