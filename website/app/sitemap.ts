import type { MetadataRoute } from "next";

const BASE = "https://app.falqo.workers.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/radar",
    "/discover",
    "/compare",
    "/watchlists",
    "/alerts",
    "/wallet",
    "/status",
    "/methodology",
    "/sources",
    "/about",
    "/privacy",
    "/terms",
  ];
  const lastModified = new Date();
  return routes.map((path) => ({
    url: `${BASE}${path}`,
    lastModified,
    changeFrequency: path === "/discover" || path === "/status" ? "hourly" : "weekly",
    priority: path === "" ? 1.0 : path === "/radar" || path === "/discover" ? 0.9 : 0.6,
  }));
}
