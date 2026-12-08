export function getNeonAuthBaseUrl(value: string | undefined): string {
  const message = "NEON_AUTH_BASE_URL must be the HTTPS Auth URL copied from Neon, ending in /<database>/auth (not /aut).";
  if (!value?.trim()) throw new Error(message);
  let url: URL;
  try { url = new URL(value.trim()); }
  catch { throw new Error(message); }
  if (url.protocol !== "https:" || !/\/[^/]+\/auth\/?$/.test(url.pathname) || url.username || url.password || url.search || url.hash) {
    throw new Error(message);
  }
  return url.toString().replace(/\/$/, "");
}
