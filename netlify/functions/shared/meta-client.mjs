const META_API_VERSION = process.env.META_API_VERSION || "v19.0";
const META_GRAPH_URL = process.env.META_GRAPH_URL || "https://graph.facebook.com";
const META_BASE_URL = `${META_GRAPH_URL}/${META_API_VERSION}`;

export class MetaAPIError extends Error {
  constructor(statusCode, message) {
    super(`Meta API Error (${statusCode}): ${message}`);
    this.statusCode = statusCode;
  }
}

export async function metaRequest(endpoint, params = {}) {
  params.access_token = params.access_token || process.env.META_ACCESS_TOKEN;
  const url = new URL(`${META_BASE_URL}/${endpoint}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v != null) url.searchParams.set(k, v);
  });

  const response = await fetch(url.toString());
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMsg = errorData?.error?.message || "Unknown Meta API error";
    throw new MetaAPIError(response.status, errorMsg);
  }
  return response.json();
}

export function getAccountId() {
  return process.env.META_AD_ACCOUNT_ID;
}

export function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Content-Type": "application/json",
  };
}

export function errorResponse(error) {
  const statusCode = error.statusCode || 500;
  return {
    statusCode,
    headers: corsHeaders(),
    body: JSON.stringify({ detail: error.message }),
  };
}
