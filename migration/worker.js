/**
 * KSPS Gallery API Proxy
 * Cloudflare Worker: set GAS_WEBAPP_URL to the existing Apps Script /exec URL.
 */
const ALLOWED_ORIGINS = new Set([
  "https://apisak3975-dev.github.io"
]);

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const originAllowed = ALLOWED_ORIGINS.has(origin);
    const corsHeaders = {
      "Access-Control-Allow-Origin": originAllowed ? origin : "https://apisak3975-dev.github.io",
      "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method === "GET") {
      return Response.json({
        ok: true,
        service: "KSPS Gallery API Proxy",
        configured: Boolean(env.GAS_WEBAPP_URL)
      }, { headers: corsHeaders });
    }

    if (!originAllowed) {
      return Response.json({ ok: false, error: "Origin not allowed" }, {
        status: 403, headers: corsHeaders
      });
    }

    if (request.method !== "POST") {
      return Response.json({ ok: false, error: "Method not allowed" }, {
        status: 405, headers: corsHeaders
      });
    }

    if (!env.GAS_WEBAPP_URL || !env.GAS_WEBAPP_URL.endsWith("/exec")) {
      return Response.json({ ok: false, error: "GAS_WEBAPP_URL is not configured" }, {
        status: 500, headers: corsHeaders
      });
    }

    try {
      const rawBody = await request.text();
      if (rawBody.length > 30 * 1024 * 1024) {
        return Response.json({ ok: false, error: "Request too large" }, {
          status: 413, headers: corsHeaders
        });
      }

      // Apps Script ContentService redirects after handling the POST.
      // Follow the redirect server-side so the browser never contacts Google directly.
      const upstream = await fetch(env.GAS_WEBAPP_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: rawBody,
        redirect: "follow"
      });

      const rawResponse = await upstream.text();
      let payload;
      try {
        payload = JSON.parse(rawResponse);
      } catch {
        payload = {
          ok: false,
          error: "Apps Script returned a non-JSON response",
          detail: rawResponse.slice(0, 500)
        };
      }

      return Response.json(payload, {
        status: upstream.ok ? 200 : upstream.status,
        headers: { ...corsHeaders, "Cache-Control": "no-store" }
      });
    } catch (error) {
      return Response.json({
        ok: false,
        error: "Could not reach Apps Script",
        detail: String((error && error.message) || error)
      }, { status: 502, headers: corsHeaders });
    }
  }
};
