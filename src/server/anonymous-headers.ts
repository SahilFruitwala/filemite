/**
 * Request headers for the analytics proxy with everything that identifies or
 * locates the visitor removed, so analytics stay anonymous.
 */

/** Headers that carry a client address, or a cookie. */
const IDENTIFYING = new Set([
  'host',
  'cookie',
  'forwarded',
  'x-forwarded-for',
  'x-real-ip',
  'x-client-ip',
  'x-cluster-client-ip',
  'x-original-forwarded-for',
  'true-client-ip',
  'cf-connecting-ip',
  'cf-connecting-ipv6',
  'cf-pseudo-ipv4',
  'fastly-client-ip',
  'x-vercel-forwarded-for',
  'x-vercel-proxied-for',
]);

/**
 * Whole families set by hosting platforms: Vercel's x-vercel-ip-* geolocation
 * (city, country, region, continent, timezone, postal code, coordinates, ASN)
 * and Cloudflare's cf-ip* geolocation. Matched by prefix so new ones are covered too.
 */
const IDENTIFYING_PREFIXES = ['x-vercel-ip-', 'cf-ip'];

export function isIdentifyingHeader(name: string): boolean {
  const lower = name.toLowerCase();
  return IDENTIFYING.has(lower) || IDENTIFYING_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

export function anonymousHeaders(source: Headers): Headers {
  const headers = new Headers();
  source.forEach((value, name) => {
    if (!isIdentifyingHeader(name)) headers.append(name, value);
  });
  return headers;
}
