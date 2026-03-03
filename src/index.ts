/**
 * OPTYM Cloudflare Worker — AI Gateway proxy
 *
 * Routes OpenAI-compatible requests through OPTYM for cost optimization.
 * Deploy with: npx wrangler deploy
 */

interface Env {
  OPTYM_API_KEY: string;
  OPTYM_BASE_URL?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Only handle POST to /v1/chat/completions
    const url = new URL(request.url);
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (url.pathname !== "/v1/chat/completions") {
      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const body = await request.text();
    const authHeader = request.headers.get("Authorization") || "";
    const baseUrl = env.OPTYM_BASE_URL || "https://api.optym.pro/v1";

    try {
      const resp = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.OPTYM_API_KEY}`,
          "Content-Type": "application/json",
        },
        body,
      });

      // Pass through OPTYM response (including streaming)
      return new Response(resp.body, {
        status: resp.status,
        headers: {
          "Content-Type": resp.headers.get("Content-Type") || "application/json",
          "X-Optym-Routed": "true",
        },
      });
    } catch (e) {
      // Fail-open: forward to OpenAI directly using caller's key
      console.error("OPTYM routing failed, falling back to OpenAI:", e);
      const fallback = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body,
      });

      return new Response(fallback.body, {
        status: fallback.status,
        headers: {
          "Content-Type": fallback.headers.get("Content-Type") || "application/json",
          "X-Optym-Routed": "false",
        },
      });
    }
  },
} satisfies ExportedHandler<Env>;
