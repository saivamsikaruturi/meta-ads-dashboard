import { metaRequest, corsHeaders } from "./shared/meta-client.mjs";
import { transformAccountInsights } from "./shared/data-transformer.mjs";

const INSIGHT_FIELDS = [
  "campaign_name", "spend", "impressions", "clicks", "ctr", "cpc",
  "actions", "action_values", "cost_per_action_type",
  "reach", "frequency", "purchase_roas",
].join(",");

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const url = new URL(req.url);
  const pathParts = url.pathname.split("/");
  const campaignId = pathParts[pathParts.length - 1];
  const datePreset = url.searchParams.get("date_preset") || "last_30d";
  const accessToken = url.searchParams.get("access_token") || undefined;

  try {
    const raw = await metaRequest(`${campaignId}/insights`, {
      access_token: accessToken,
      fields: INSIGHT_FIELDS,
      date_preset: datePreset,
      time_increment: "1",
    });

    const transformed = transformAccountInsights(raw);
    transformed.campaign_id = campaignId;

    return new Response(JSON.stringify(transformed), { headers: corsHeaders() });
  } catch (error) {
    return new Response(JSON.stringify({ detail: error.message }), {
      status: error.statusCode || 500,
      headers: corsHeaders(),
    });
  }
};

export const config = { path: "/api/campaigns/:campaign_id" };
