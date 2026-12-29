const ALLOWED_ORIGIN = "https://alexferrergrau.github.io";

function cors(origin) {
  const headers = {
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
  if (origin === ALLOWED_ORIGIN) {
    headers["Access-Control-Allow-Origin"] = ALLOWED_ORIGIN;
  }
  return headers;
}

function json(data, status, origin, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...cors(origin),
      ...extraHeaders
    }
  });
}

function discogsError(response, body, origin) {
  return json({
    error: body.message || "Discogs request failed",
    discogs_http_status: response.status,
    rate_limit: response.headers.get("X-Discogs-Ratelimit"),
    rate_limit_used: response.headers.get("X-Discogs-Ratelimit-Used"),
    rate_limit_remaining: response.headers.get("X-Discogs-Ratelimit-Remaining"),
    retry_after: response.headers.get("Retry-After")
  }, response.status, origin);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(origin) });
    }
    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405, origin);
    }
    if (!env.DISCOGS_TOKEN) {
      return json({ error: "Discogs token is not configured" }, 500, origin);
    }

    const headers = {
      "Authorization": "Discogs token=" + env.DISCOGS_TOKEN,
      "User-Agent": "VinylCollection/1.0 (personal collection app)",
      "Accept": "application/vnd.discogs.v2.discogs+json"
    };

    try {
      if (url.pathname === "/search") {
        const barcode = (url.searchParams.get("barcode") || "").replace(/[^0-9Xx]/g, "");
        if (!/^[0-9Xx]{8,14}$/.test(barcode)) {
          return json({ error: "Invalid barcode" }, 400, origin);
        }
        const api = new URL("https://api.discogs.com/database/search");
        api.searchParams.set("barcode", barcode);
        api.searchParams.set("type", "release");
        api.searchParams.set("format", "Vinyl");
        api.searchParams.set("per_page", "20");
        const response = await fetch(api.toString(), { headers });
        const body = await response.json();
        if (!response.ok) {
          return discogsError(response, body, origin);
        }
        return json({
          results: (body.results || []).map(item => ({
            id: item.id,
            title: item.title,
            year: item.year,
            country: item.country,
            format: item.format,
            label: item.label,
            catno: item.catno,
            thumb: item.thumb,
            cover_image: item.cover_image,
            resource_url: item.resource_url
          }))
        }, 200, origin);
      }

      const match = url.pathname.match(/^\/release\/(\d+)$/);
      if (match) {
        const response = await fetch("https://api.discogs.com/releases/" + match[1], { headers });
        const body = await response.json();
        if (!response.ok) {
          return discogsError(response, body, origin);
        }
        return json(body, 200, origin);
      }

      return json({ error: "Not found" }, 404, origin);
    } catch (error) {
      return json({ error: "Discogs request failed" }, 502, origin);
    }
  }
};
