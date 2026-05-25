export function extractActionValue(actions, actionType) {
  if (!actions) return 0;
  const action = actions.find((a) => a.action_type === actionType);
  return action ? parseFloat(action.value || 0) : 0;
}

export function transformAccountInsights(rawData) {
  const dataPoints = rawData.data || [];
  if (!dataPoints.length) return { kpis: {}, daily_trend: [] };

  const totals = { spend: 0, impressions: 0, clicks: 0, reach: 0, conversions: 0, revenue: 0 };
  const dailyTrend = [];

  for (const point of dataPoints) {
    const spend = parseFloat(point.spend || 0);
    const impressions = parseInt(point.impressions || 0);
    const clicks = parseInt(point.clicks || 0);
    const reach = parseInt(point.reach || 0);

    let purchases = extractActionValue(point.actions, "omni_purchase");
    if (purchases === 0) purchases = extractActionValue(point.actions, "purchase");

    let revenue = extractActionValue(point.action_values, "omni_purchase");
    if (revenue === 0) revenue = extractActionValue(point.action_values, "purchase");

    totals.spend += spend;
    totals.impressions += impressions;
    totals.clicks += clicks;
    totals.reach += reach;
    totals.conversions += Math.floor(purchases);
    totals.revenue += revenue;

    dailyTrend.push({
      date: point.date_start,
      spend,
      revenue,
      impressions,
      clicks,
      conversions: Math.floor(purchases),
    });
  }

  const ctr = totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;
  const cpc = totals.clicks > 0 ? totals.spend / totals.clicks : 0;
  const cpa = totals.conversions > 0 ? totals.spend / totals.conversions : 0;
  const roas = totals.spend > 0 ? totals.revenue / totals.spend : 0;

  return {
    kpis: {
      spend: Math.round(totals.spend * 100) / 100,
      revenue: Math.round(totals.revenue * 100) / 100,
      roas: Math.round(roas * 100) / 100,
      cpa: Math.round(cpa * 100) / 100,
      clicks: totals.clicks,
      ctr: Math.round(ctr * 100) / 100,
      impressions: totals.impressions,
      conversions: totals.conversions,
      reach: totals.reach,
      cpc: Math.round(cpc * 100) / 100,
    },
    daily_trend: dailyTrend,
  };
}

export function transformCampaigns(campaignsData, insightsData) {
  const insightsMap = {};
  for (const insight of insightsData) {
    const cid = insight.campaign_id || insight.id;
    if (cid) insightsMap[cid] = insight;
  }

  const results = [];
  for (const camp of campaignsData.data || []) {
    const campId = camp.id;
    const insight = insightsMap[campId] || {};

    const spend = parseFloat(insight.spend || 0);
    const impressions = parseInt(insight.impressions || 0);
    const clicks = parseInt(insight.clicks || 0);
    let purchases = extractActionValue(insight.actions, "omni_purchase");
    if (purchases === 0) purchases = extractActionValue(insight.actions, "purchase");
    let revenue = extractActionValue(insight.action_values, "omni_purchase");
    if (revenue === 0) revenue = extractActionValue(insight.action_values, "purchase");

    const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
    const cpc = clicks > 0 ? spend / clicks : 0;
    const cpa = purchases > 0 ? spend / purchases : 0;
    const roas = spend > 0 ? revenue / spend : 0;

    const dailyBudget = parseFloat(camp.daily_budget || 0) / 100;
    const lifetimeBudget = parseFloat(camp.lifetime_budget || 0) / 100;

    results.push({
      id: campId,
      name: camp.name || "",
      status: camp.effective_status || camp.status || "UNKNOWN",
      objective: camp.objective || "",
      daily_budget: dailyBudget,
      lifetime_budget: lifetimeBudget,
      spend: Math.round(spend * 100) / 100,
      impressions,
      clicks,
      ctr: Math.round(ctr * 100) / 100,
      cpc: Math.round(cpc * 100) / 100,
      cpa: Math.round(cpa * 100) / 100,
      conversions: Math.floor(purchases),
      revenue: Math.round(revenue * 100) / 100,
      roas: Math.round(roas * 100) / 100,
      reach: parseInt(insight.reach || 0),
      frequency: parseFloat(insight.frequency || 0),
    });
  }

  return results.sort((a, b) => b.spend - a.spend);
}

export function transformBreakdowns(rawData, breakdownField) {
  const dataPoints = rawData.data || [];
  if (!dataPoints.length) return [];

  const segments = {};
  let totalSpend = 0;

  for (const point of dataPoints) {
    const key = point[breakdownField] || "Unknown";
    const spend = parseFloat(point.spend || 0);
    segments[key] = (segments[key] || 0) + spend;
    totalSpend += spend;
  }

  return Object.entries(segments)
    .sort(([, a], [, b]) => b - a)
    .map(([name, spend]) => ({
      name,
      spend: Math.round(spend * 100) / 100,
      percentage: totalSpend > 0 ? Math.round((spend / totalSpend) * 1000) / 10 : 0,
    }));
}

export function buildFunnel(insightsData) {
  const dataPoints = insightsData.data || [];
  const totals = { impressions: 0, clicks: 0, add_to_cart: 0, checkout: 0, purchases: 0 };

  for (const point of dataPoints) {
    totals.impressions += parseInt(point.impressions || 0);
    totals.clicks += parseInt(point.clicks || 0);
    totals.add_to_cart += Math.floor(extractActionValue(point.actions, "omni_add_to_cart"));
    totals.checkout += Math.floor(extractActionValue(point.actions, "omni_initiated_checkout"));
    totals.purchases += Math.floor(extractActionValue(point.actions, "omni_purchase"));
  }

  const base = totals.impressions || 1;
  return [
    { stage: "Impressions", value: totals.impressions, rate: 100.0 },
    { stage: "Link Clicks", value: totals.clicks, rate: Math.round((totals.clicks / base) * 100000) / 1000 },
    { stage: "Add to Cart", value: totals.add_to_cart, rate: Math.round((totals.add_to_cart / base) * 100000) / 1000 },
    { stage: "Initiate Checkout", value: totals.checkout, rate: Math.round((totals.checkout / base) * 100000) / 1000 },
    { stage: "Purchases", value: totals.purchases, rate: Math.round((totals.purchases / base) * 100000) / 1000 },
  ];
}
