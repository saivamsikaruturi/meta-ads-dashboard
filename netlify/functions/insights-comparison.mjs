import { metaRequest, getAccountId, corsHeaders } from "./shared/meta-client.mjs";
import { transformAccountInsights } from "./shared/data-transformer.mjs";

const INSIGHTS_FIELDS = [
  "spend", "impressions", "clicks", "ctr", "cpc", "cpm",
  "actions", "action_values", "cost_per_action_type",
  "reach", "frequency", "conversions", "conversion_values",
  "purchase_roas", "website_ctr",
].join(",");

const DAYS_MAP = {
  today: 1, yesterday: 1, last_3d: 3, last_7d: 7,
  last_14d: 14, last_28d: 28, last_30d: 30, last_90d: 90,
};

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const url = new URL(req.url);
  const datePreset = url.searchParams.get("date_preset") || "last_7d";
  const accessToken = url.searchParams.get("access_token") || undefined;
  const accountId = getAccountId();
  const periodDays = DAYS_MAP[datePreset] || 7;

  const today = new Date();
  const currentEnd = new Date(today);
  currentEnd.setDate(currentEnd.getDate() - 1);
  const currentStart = new Date(currentEnd);
  currentStart.setDate(currentStart.getDate() - (periodDays - 1));
  const prevEnd = new Date(currentStart);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - (periodDays - 1));

  const fmt = (d) => d.toISOString().split("T")[0];

  try {
    const [currentRaw, prevRaw] = await Promise.all([
      metaRequest(`${accountId}/insights`, {
        access_token: accessToken,
        fields: INSIGHTS_FIELDS,
        time_range: JSON.stringify({ since: fmt(currentStart), until: fmt(currentEnd) }),
        time_increment: "all_days",
      }),
      metaRequest(`${accountId}/insights`, {
        access_token: accessToken,
        fields: INSIGHTS_FIELDS,
        time_range: JSON.stringify({ since: fmt(prevStart), until: fmt(prevEnd) }),
        time_increment: "all_days",
      }),
    ]);

    const current = transformAccountInsights(currentRaw);
    const previous = transformAccountInsights(prevRaw);

    const comparison = {};
    for (const key of Object.keys(current.kpis)) {
      const currVal = current.kpis[key] || 0;
      const prevVal = previous.kpis[key] || 0;
      const delta = prevVal !== 0 ? Math.round(((currVal - prevVal) / prevVal) * 1000) / 10 : 0;
      comparison[key] = { current: currVal, previous: prevVal, delta_percent: delta };
    }

    return new Response(JSON.stringify({ comparison, period_days: periodDays }), {
      headers: corsHeaders(),
    });
  } catch (error) {
    return new Response(JSON.stringify({ detail: error.message }), {
      status: error.statusCode || 500,
      headers: corsHeaders(),
    });
  }
};

export const config = { path: "/api/insights/comparison" };
