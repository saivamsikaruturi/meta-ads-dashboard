import { metaRequest, getAccountId, corsHeaders } from "./shared/meta-client.mjs";
import { transformAccountInsights, buildFunnel } from "./shared/data-transformer.mjs";

const INSIGHTS_FIELDS = [
  "spend", "impressions", "clicks", "ctr", "cpc", "cpm",
  "actions", "action_values", "cost_per_action_type",
  "reach", "frequency", "conversions", "conversion_values",
  "purchase_roas", "website_ctr",
].join(",");

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const url = new URL(req.url);
  const datePreset = url.searchParams.get("date_preset") || "last_7d";
  const accessToken = url.searchParams.get("access_token") || undefined;
  const accountId = getAccountId();

  try {
    const raw = await metaRequest(`${accountId}/insights`, {
      access_token: accessToken,
      fields: INSIGHTS_FIELDS,
      date_preset: datePreset,
      time_increment: "1",
    });

    const result = transformAccountInsights(raw);
    result.funnel = buildFunnel(raw);

    return new Response(JSON.stringify(result), { headers: corsHeaders() });
  } catch (error) {
    return new Response(JSON.stringify({ detail: error.message }), {
      status: error.statusCode || 500,
      headers: corsHeaders(),
    });
  }
};

export const config = { path: "/api/insights/overview" };
