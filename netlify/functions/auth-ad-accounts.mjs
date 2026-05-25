import { metaRequest, corsHeaders, errorResponse } from "./shared/meta-client.mjs";

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const url = new URL(req.url);
  const accessToken = url.searchParams.get("access_token");

  if (!accessToken) {
    return new Response(JSON.stringify({ detail: "Missing access_token" }), {
      status: 400,
      headers: corsHeaders(),
    });
  }

  try {
    const data = await metaRequest("me/adaccounts", {
      access_token: accessToken,
      fields: "name,account_id,account_status,currency,timezone_name",
      limit: "50",
    });

    return new Response(JSON.stringify(data), { headers: corsHeaders() });
  } catch (error) {
    return new Response(JSON.stringify({ detail: error.message }), {
      status: error.statusCode || 500,
      headers: corsHeaders(),
    });
  }
};

export const config = { path: "/api/auth/ad-accounts" };
