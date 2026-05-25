import { corsHeaders } from "./shared/meta-client.mjs";

const META_API_VERSION = process.env.META_API_VERSION || "v19.0";

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const appId = process.env.META_APP_ID;
  const redirectUri = process.env.REDIRECT_URI;

  const oauthUrl =
    `https://www.facebook.com/${META_API_VERSION}/dialog/oauth` +
    `?client_id=${appId}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&scope=ads_read,ads_management` +
    `&response_type=code`;

  return Response.redirect(oauthUrl, 302);
};

export const config = { path: "/api/auth/login" };
