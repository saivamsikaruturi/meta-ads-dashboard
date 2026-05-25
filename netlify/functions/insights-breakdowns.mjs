import { metaRequest, getAccountId, corsHeaders } from "./shared/meta-client.mjs";
import { transformBreakdowns } from "./shared/data-transformer.mjs";

const INSIGHTS_FIELDS = [
  "spend", "impressions", "clicks", "ctr", "cpc", "cpm",
  "actions", "action_values", "cost_per_action_type",
  "reach", "frequency", "conversions", "conversion_values",
  "purchase_roas", "website_ctr",
].join(",");

const VALID_BREAKDOWNS = [
  "publisher_platform", "platform_position", "age",
  "gender", "country", "region", "device_platform", "impression_device",
];

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const url = new URL(req.url);
  const pathParts = url.pathname.split("/");
  const breakdownType = pathParts[pathParts.length - 1];

  if (!VALID_BREAKDOWNS.includes(breakdownType)) {
    return new Response(
      JSON.stringify({ detail: `Invalid breakdown. Must be one of: ${VALID_BREAKDOWNS.join(", ")}` }),
      { status: 400, headers: corsHeaders() }
    );
  }

  const datePreset = url.searchParams.get("date_preset") || "last_30d";
  const accessToken = url.searchParams.get("access_token") || undefined;
  const accountId = getAccountId();

  try {
    const raw = await metaRequest(`${accountId}/insights`, {
      access_token: accessToken,
      fields: INSIGHTS_FIELDS,
      date_preset: datePreset,
      time_increment: "all_days",
      breakdowns: breakdownType,
    });

    return new Response(
      JSON.stringify({ breakdown: breakdownType, data: transformBreakdowns(raw, breakdownType) }),
      { headers: corsHeaders() }
    );
  } catch (error) {
    return new Response(JSON.stringify({ detail: error.message }), {
      status: error.statusCode || 500,
      headers: corsHeaders(),
    });
  }
};

export const config = { path: "/api/insights/breakdowns/:breakdown_type" };
