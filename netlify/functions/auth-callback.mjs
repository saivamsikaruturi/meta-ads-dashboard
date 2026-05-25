import { corsHeaders, errorResponse } from "./shared/meta-client.mjs";

const META_API_VERSION = process.env.META_API_VERSION || "v19.0";
const META_GRAPH_URL = process.env.META_GRAPH_URL || "https://graph.facebook.com";
const META_BASE_URL = `${META_GRAPH_URL}/${META_API_VERSION}`;

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const url = new URL(req.url);
  const code = url.searchParams.get("code");

  if (!code) {
    return new Response(JSON.stringify({ detail: "Missing code parameter" }), {
      status: 400,
      headers: corsHeaders(),
    });
  }

  try {
    const tokenUrl = new URL(`${META_BASE_URL}/oauth/access_token`);
    tokenUrl.searchParams.set("client_id", process.env.META_APP_ID);
    tokenUrl.searchParams.set("client_secret", process.env.META_APP_SECRET);
    tokenUrl.searchParams.set("redirect_uri", process.env.REDIRECT_URI);
    tokenUrl.searchParams.set("code", code);

    const tokenRes = await fetch(tokenUrl.toString());
    if (!tokenRes.ok) {
      return new Response(JSON.stringify({ detail: "Failed to exchange code for token" }), {
        status: 400,
        headers: corsHeaders(),
      });
    }

    const { access_token: shortToken } = await tokenRes.json();

    const longTokenUrl = new URL(`${META_BASE_URL}/oauth/access_token`);
    longTokenUrl.searchParams.set("grant_type", "fb_exchange_token");
    longTokenUrl.searchParams.set("client_id", process.env.META_APP_ID);
    longTokenUrl.searchParams.set("client_secret", process.env.META_APP_SECRET);
    longTokenUrl.searchParams.set("fb_exchange_token", shortToken);

    const longRes = await fetch(longTokenUrl.toString());
    if (!longRes.ok) {
      return new Response(JSON.stringify({ detail: "Failed to get long-lived token" }), {
        status: 400,
        headers: corsHeaders(),
      });
    }

    const data = await longRes.json();
    const frontendUrl = process.env.FRONTEND_URL || "";
    const redirectTarget = `${frontendUrl}/?token=${data.access_token}&expires_in=${data.expires_in || 5184000}`;

    return Response.redirect(redirectTarget, 302);
  } catch (error) {
    return new Response(JSON.stringify({ detail: error.message }), {
      status: 500,
      headers: corsHeaders(),
    });
  }
};

export const config = { path: "/api/auth/callback" };
