import { metaRequest, getAccountId, corsHeaders } from "./shared/meta-client.mjs";
import { transformCampaigns } from "./shared/data-transformer.mjs";

const CAMPAIGN_FIELDS = [
  "name", "status", "objective", "daily_budget", "lifetime_budget",
  "bid_strategy", "buying_type", "created_time", "updated_time",
].join(",");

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
  const datePreset = url.searchParams.get("date_preset") || "last_30d";
  const status = url.searchParams.get("status");
  const accessToken = url.searchParams.get("access_token") || undefined;
  const accountId = getAccountId();

  try {
    const campaignParams = {
      access_token: accessToken,
      fields: CAMPAIGN_FIELDS,
      limit: "100",
    };

    if (status && status !== "ALL") {
      campaignParams.filtering = JSON.stringify([
        { field: "effective_status", operator: "IN", value: [status] },
      ]);
    }

    const campaigns = await metaRequest(`${accountId}/campaigns`, campaignParams);

    const campaignInsights = [];
    for (const camp of campaigns.data || []) {
      try {
        const insightResp = await metaRequest(`${camp.id}/insights`, {
          access_token: accessToken,
          fields: INSIGHT_FIELDS,
          date_preset: datePreset,
          time_increment: "all_days",
        });
        for (const item of insightResp.data || []) {
          item.campaign_id = camp.id;
          campaignInsights.push(item);
        }
      } catch {
        // Campaign may have no data in this period
      }
    }

    return new Response(
      JSON.stringify({ campaigns: transformCampaigns(campaigns, campaignInsights) }),
      { headers: corsHeaders() }
    );
  } catch (error) {
    return new Response(JSON.stringify({ detail: error.message }), {
      status: error.statusCode || 500,
      headers: corsHeaders(),
    });
  }
};

export const config = { path: ["/api/campaigns", "/api/campaigns/"] };
