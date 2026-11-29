import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// F5: CORS restringit - no s'ha d'exposar aquesta funci\u00f3 a origens externs.
// Els webhooks de Supabase Database criden servidor-servidor, no des d'un navegador.
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://supabase.com",
  "Access-Control-Allow-Headers": "authorization, content-type",
};

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // F4 + P0: Validar estrictament contra WEBHOOK_SECRET o SUPABASE_SERVICE_ROLE_KEY.
  // MAI acceptar SUPABASE_ANON_KEY (clau pública) per evitar DoS de GitHub Actions.
  const webhookSecret = Deno.env.get("WEBHOOK_SECRET") || "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

  const rawAuth = (req.headers.get("Authorization") || req.headers.get("authorization") || "").trim();
  const token = rawAuth.startsWith("Bearer ") ? rawAuth.slice(7).trim() : rawAuth;

  const isAuthorized = Boolean(
    token && (
      (webhookSecret && timingSafeEqual(token, webhookSecret)) ||
      (serviceRoleKey && timingSafeEqual(token, serviceRoleKey))
    )
  );

  if (!isAuthorized) {
    console.warn("Intent d'accés no autoritzat a trigger-deploy. Auth present:", !!rawAuth);
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 401,
    });
  }

  try {
    const githubPat = Deno.env.get("GITHUB_PAT");
    if (!githubPat) {
      throw new Error("GITHUB_PAT environment variable is not set in Supabase Secrets");
    }

    const repoOwner = "agstcomi";
    const repoName = "Web_comi_ares";
    const githubUrl = `https://api.github.com/repos/${repoOwner}/${repoName}/dispatches`;

    // Disparar el evento de repository_dispatch en GitHub
    const res = await fetch(githubUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${githubPat}`,
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "Supabase-Webhook-Trigger",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        event_type: "supabase-news-update",
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`GitHub API error: HTTP ${res.status} - ${errText}`);
    }

    return new Response(JSON.stringify({ success: true, message: "GitHub workflow trigger dispatch sent successfully" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
