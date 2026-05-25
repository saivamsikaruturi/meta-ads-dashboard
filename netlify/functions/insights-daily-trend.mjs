import { metaRequest, getAccountId, corsHeaders } from "./shared/meta-client.mjs";
import { transformAccountInsights } from "./shared/data-transformer.mjs";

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
  const since = url.searchParams.get("since");
  const until = url.searchParams.get("until");
  const datePreset = url.searchParams.get("date_preset") || "last_30d";
  const accessToken = url.searchParams.get("access_token") || undefined;
  const accountId = getAccountId();

  const params = {
    access_token: accessToken,
    fields: INSIGHTS_FIELDS,
    time_increment: "1",
  };

  if (since && until) {
    params.time_range = JSON.stringify({ since, until });
  } else {
    params.date_preset = datePreset;
  }

  try {
    const raw = await metaRequest(`${accountId}/insights`, params);
    const transformed = transformAccountInsights(raw);
    return new Response(JSON.stringify({ daily_trend: transformed.daily_trend }), {
      headers: corsHeaders(),
    });
  } catch (error) {
    return new Response(JSON.stringify({ detail: error.message }), {
      status: error.statusCode || 500,
      headers: corsHeaders(),
    });
  }
};

export const config = { path: "/api/insights/daily-trend" };
