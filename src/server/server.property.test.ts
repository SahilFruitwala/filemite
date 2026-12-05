/**
 * Property tests for the server's limits, input parsing and privacy guarantees.
 * Blocks that guard a past bug fix name its commit.
 */
import fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { runQueue } from '@/features/image/lib/api';
import { pngsToIco } from '@/lib/ico';
import { anonymousHeaders, isIdentifyingHeader } from './anonymous-headers';
import { sniffFormat } from './image';
import { InFlight, Semaphore, TokenBucket } from './rate-limit';
import { CONTENT_SECURITY_POLICY, securityHeaders } from './security-headers';
import { intField } from './upload';

const ENV_KEYS = [
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
  'RATE_LIMIT_BURST',
  'RATE_LIMIT_PER_MINUTE',
  'RATE_LIMIT_PER_HOUR',
  'RATE_LIMIT_IP_CONCURRENCY',
  'IMAGE_JOB_CONCURRENCY',
  'IMAGE_JOB_QUEUE',
  'IMAGE_JOB_QUEUE_TIMEOUT_MS',
];

describe('guardImageRequest (5bfb88b, 50743b1: only processed requests use up quota)', () => {
  beforeEach(() => {
    for (const key of ENV_KEYS) delete process.env[key];
    // Freeze the clock so buckets don't refill while a scenario runs.
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  afterEach(() => {
    for (const key of ENV_KEYS) delete process.env[key];
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** Fake Upstash pipeline endpoint, counting INCRBY/DECRBY per key. */
  function stubRedis() {
    const counts = new Map<string, number>();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: unknown, init?: RequestInit) => {
        const commands = JSON.parse(String(init?.body)) as (string | number)[][];
        return new Response(
          JSON.stringify(
            commands.map(([name, key, amount]) => {
              const current = counts.get(String(key)) ?? 0;
              if (name === 'INCRBY') counts.set(String(key), current + Number(amount));
              if (name === 'DECRBY') counts.set(String(key), current - Number(amount));
              return { result: counts.get(String(key)) ?? 0 };
            }),
          ),
        );
      }),
    );
    return counts;
  }

  const request = (ip: string) =>
    new Request('http://localhost/api/image/compress', {
      method: 'POST',
      headers: { 'content-length': '1000', 'x-vercel-forwarded-for': ip },
    });

  test('after any mix of accepted, rejected and failing requests, the quota left is the hour’s limit minus what was processed', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Waves of concurrent requests: [ip, cost, handler outcome].
        fc.array(
          fc.array(fc.tuple(fc.constantFrom('1.1.1.1', '2.2.2.2'), fc.integer({ min: 1, max: 3 }), fc.constantFrom('ok', 'slow', 'throw')), {
            minLength: 1,
            maxLength: 6,
          }),
          { maxLength: 5 },
        ),
        fc.boolean(),
        // Quota other server instances already used this hour (only counted with Redis).
        fc.integer({ min: 0, max: 45 }),
        async (waves, withRedis, elsewhere) => {
          // Each run starts clean: fresh module state, no Redis settings or fake fetch left by the last run.
          for (const key of ENV_KEYS) delete process.env[key];
          vi.unstubAllGlobals();
          vi.resetModules();
          // Start a second before Redis's hourly window ends, so the probe below can run in a fresh
          // window: the shared count resets there, which exposes what the local bucket kept.
          const hour = 3600 * 1000;
          vi.setSystemTime((Math.floor(Date.now() / hour) + 1) * hour - 1000);
          const counts = withRedis ? stubRedis() : null;
          const other = withRedis ? elsewhere : 0;
          if (counts && other) {
            const window = Math.floor(Date.now() / 1000 / 3600);
            for (const ip of ['1.1.1.1', '2.2.2.2']) counts.set(`filemite:quota:${ip}:${window}`, other);
          }
          Object.assign(process.env, {
            RATE_LIMIT_PER_HOUR: '40',
            RATE_LIMIT_BURST: '15',
            // Burst refills fast (1000/s), so stepping the clock between probes empties no hourly quota.
            RATE_LIMIT_PER_MINUTE: '60000',
            RATE_LIMIT_IP_CONCURRENCY: '2',
            IMAGE_JOB_CONCURRENCY: '1',
            IMAGE_JOB_QUEUE: '1',
            ...(withRedis ? { UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 't' } : {}),
          });
          const { guardImageRequest } = await import('./guard');

          const processed = new Map<string, number>();
          for (const wave of waves) {
            await Promise.all(
              wave.map(([ip, cost, outcome]) =>
                guardImageRequest(request(ip), { cost }, async () => {
                  processed.set(ip, (processed.get(ip) ?? 0) + cost);
                  if (outcome === 'slow') await new Promise((resolve) => setImmediate(resolve));
                  if (outcome === 'throw') throw new Error('handler failed');
                  return new Response('ok');
                }).catch(() => null),
              ),
            );
          }

          if (counts) {
            for (const ip of ['1.1.1.1', '2.2.2.2']) {
              const total = [...counts].filter(([key]) => key.includes(ip)).reduce((sum, [, n]) => sum + n, 0);
              expect(total).toBe(other + (processed.get(ip) ?? 0));
            }
          }
          // Into the next window: the shared count starts again, the local bucket gains 0.02 tokens.
          vi.setSystemTime(Date.now() + 2000);
          for (const ip of ['1.1.1.1', '2.2.2.2']) {
            const used = processed.get(ip) ?? 0;
            // Spend the rest of the hour one at a time. 20 ms between probes refills the burst bucket
            // completely but adds under 0.01 of a token to the hourly one over the whole probe.
            let left = 0;
            for (;;) {
              vi.setSystemTime(Date.now() + 20);
              const response = await guardImageRequest(request(ip), { cost: 1 }, async () => new Response('ok'));
              if (response.status !== 200) break;
              left++;
            }
            expect(left).toBe(40 - used);
          }
        },
      ),
      { numRuns: 60 },
    );
  });
});

describe('TokenBucket', () => {
  test('waiting the Retry-After it reports is always enough', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 200 }),
        fc.double({ min: 0.001, max: 50, noNaN: true }),
        fc.array(fc.tuple(fc.integer({ min: 1, max: 5 }), fc.integer({ min: 0, max: 5000 })), { maxLength: 30 }),
        (capacity, refillPerSecond, takes) => {
          let now = 0;
          const bucket = new TokenBucket({ capacity, refillPerSecond, now: () => now });
          for (const [cost, wait] of takes) {
            now += wait;
            const result = bucket.take('ip', cost);
            if (!result.ok && cost <= capacity) {
              now += result.retryAfter * 1000;
              if (!bucket.take('ip', cost).ok) return false;
            }
          }
          return true;
        },
      ),
    );
  });

  test('refunds never lift a client above the bucket’s capacity', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 50 }),
        fc.array(fc.tuple(fc.boolean(), fc.integer({ min: 1, max: 5 })), { maxLength: 40 }),
        (capacity, ops) => {
          const bucket = new TokenBucket({ capacity, refillPerSecond: 1, now: () => 0 });
          for (const [refund, cost] of ops) {
            if (refund) bucket.refund('ip', cost);
            else bucket.take('ip', cost);
            const { remaining } = bucket.take('ip', 0);
            if (remaining < 0 || remaining > capacity) return false;
          }
          return true;
        },
      ),
    );
  });
});

describe('Semaphore and InFlight', () => {
  test('never runs more than its limit or queues more than its queue, and grants in arrival order', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 4 }),
        fc.integer({ min: 0, max: 4 }),
        fc.array(fc.constantFrom('acquire', 'release'), { maxLength: 40 }),
        async (maxActive, maxQueued, ops) => {
          const semaphore = new Semaphore(maxActive, maxQueued);
          const held: (() => void)[] = [];
          const granted: number[] = [];
          let asked = 0;
          for (const op of ops) {
            if (op === 'acquire') {
              const ticket = asked++;
              semaphore.acquire({ timeoutMs: 60_000 }).then(
                (release) => {
                  granted.push(ticket);
                  held.push(release);
                },
                () => undefined,
              );
            } else {
              held.shift()?.();
            }
            await new Promise((resolve) => setImmediate(resolve));
            if (semaphore.running > maxActive || semaphore.waiting > maxQueued) return false;
            if (semaphore.running < maxActive && semaphore.waiting > 0) return false;
          }
          for (const release of held.splice(0)) release();
          return granted.every((ticket, i) => i === 0 || granted[i - 1] < ticket);
        },
      ),
    );
  });

  test('InFlight lets in at most max per key and forgets keys that drain', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 3 }), fc.array(fc.tuple(fc.boolean(), fc.constantFrom('a', 'b')), { maxLength: 40 }), (max, ops) => {
        const flight = new InFlight();
        const inside = new Map<string, number>();
        for (const [enter, key] of ops) {
          const n = inside.get(key) ?? 0;
          if (enter) {
            const ok = flight.tryEnter(key, max);
            if (ok !== n < max) return false;
            if (ok) inside.set(key, n + 1);
          } else if (n > 0) {
            flight.leave(key);
            inside.set(key, n - 1);
          }
        }
        return true;
      }),
    );
  });
});

describe('runQueue (5bfb88b: batches never exceed the per-visitor upload limit)', () => {
  test('runs every item once, at most `limit` at a time; a stop leaves exactly the unstarted items', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 15 }), fc.integer({ min: 1, max: 4 }), fc.option(fc.nat(15), { nil: undefined }), async (count, limit, stopAt) => {
        const items = Array.from({ length: count }, (_, i) => i);
        const started: number[] = [];
        let running = 0;
        let peak = 0;
        const left = await runQueue(
          items,
          async (item, index, stop) => {
            started.push(index);
            running++;
            peak = Math.max(peak, running);
            if (index === stopAt) stop();
            await new Promise((resolve) => setImmediate(resolve));
            running--;
          },
          limit,
        );
        const all = [...started, ...left].sort((a, b) => a - b);
        return (
          peak <= limit &&
          new Set(started).size === started.length &&
          JSON.stringify(all) === JSON.stringify(items) &&
          (stopAt !== undefined && stopAt < count ? true : left.length === 0)
        );
      }),
    );
  });
});

describe('form and file parsing', () => {
  test('intField accepts plain digits only (spaces, signs, hex and exponents are rejected)', () => {
    fc.assert(
      fc.property(fc.oneof(fc.string({ maxLength: 8 }), fc.stringMatching(/^\d{1,6}$/), fc.constantFrom(' ', ' 12', '0x10', '1e3', '-1', '+5', '1.0', '12 ')), (raw) => {
        const form = new FormData();
        form.set('n', raw);
        const value = intField(form, 'n', 100_000);
        if (raw === '') return value === undefined;
        if (!/^\d+$/.test(raw)) return value === null;
        return Number(raw) <= 100_000 ? value === Number(raw) : value === null;
      }),
    );
  });

  test('sniffFormat never throws, and magic bytes win over the declared type', () => {
    const magic = fc.constantFrom(
      { bytes: [0xff, 0xd8, 0xff], format: 'jpeg' },
      { bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], format: 'png' },
      { bytes: [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50], format: 'webp' },
      { bytes: [0, 0, 0, 16, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66], format: 'avif' },
    );
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 64 }), fc.option(fc.string(), { nil: undefined }), (bytes, mime) => {
        sniffFormat(Buffer.from(bytes), mime);
        return true;
      }),
    );
    fc.assert(
      fc.property(magic, fc.uint8Array({ minLength: 12, maxLength: 64 }), fc.constantFrom('image/png', 'image/jpeg', 'image/webp', 'image/avif', undefined), (m, tail, mime) => {
        const bytes = Buffer.concat([Buffer.from(m.bytes), Buffer.from(tail)]);
        return sniffFormat(bytes, mime) === m.format;
      }),
    );
  });

  test('pngsToIco writes a directory that points at each PNG byte for byte', () => {
    const png = fc.record({ width: fc.integer({ min: 1, max: 256 }), height: fc.integer({ min: 1, max: 256 }), body: fc.uint8Array({ maxLength: 40 }) }).map(({ width, height, body }) => {
      const bytes = new Uint8Array(24 + body.length);
      bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
      new DataView(bytes.buffer).setUint32(16, width);
      new DataView(bytes.buffer).setUint32(20, height);
      bytes.set(body, 24);
      return { bytes, width, height };
    });
    fc.assert(
      fc.property(fc.array(png, { minLength: 1, maxLength: 6 }), (pngs) => {
        const ico = pngsToIco(pngs.map((p) => p.bytes));
        const view = new DataView(ico.buffer);
        if (view.getUint16(2, true) !== 1 || view.getUint16(4, true) !== pngs.length) return false;
        return pngs.every((p, i) => {
          const entry = 6 + i * 16;
          const size = view.getUint32(entry + 8, true);
          const offset = view.getUint32(entry + 12, true);
          return (
            ico[entry] === p.width % 256 &&
            ico[entry + 1] === p.height % 256 &&
            size === p.bytes.length &&
            ico.slice(offset, offset + size).every((byte, k) => byte === p.bytes[k])
          );
        });
      }),
    );
  });
});

describe('privacy and security headers', () => {
  const headerName = fc.stringMatching(/^[a-z][a-z0-9-]{0,24}$/);

  test('96ec08d: the analytics proxy never forwards an address, location or cookie header', () => {
    const identifying = fc.constantFrom(
      'x-forwarded-for',
      'X-Real-IP',
      'forwarded',
      'cookie',
      'host',
      'cf-connecting-ip',
      'true-client-ip',
      'x-client-ip',
      'x-vercel-forwarded-for',
      'x-vercel-ip-city',
      'x-vercel-ip-country',
      'x-vercel-ip-country-region',
      'x-vercel-ip-continent',
      'x-vercel-ip-timezone',
      'x-vercel-ip-latitude',
      'x-vercel-ip-longitude',
      'x-vercel-ip-postal-code',
      'x-vercel-ip-as-number',
      'cf-ipcountry',
      'cf-ipcity',
    );
    fc.assert(
      fc.property(fc.array(fc.tuple(fc.oneof(identifying, headerName), fc.stringMatching(/^[\x21-\x7e]{1,20}$/)), { maxLength: 20 }), (pairs) => {
        const source = new Headers();
        for (const [name, value] of pairs) source.append(name, value);
        const out = anonymousHeaders(source);
        let ok = true;
        out.forEach((_value, name) => {
          if (isIdentifyingHeader(name)) ok = false;
        });
        // Everything that isn't identifying is passed on unchanged.
        source.forEach((value, name) => {
          if (!isIdentifyingHeader(name) && out.get(name) !== value) ok = false;
        });
        return ok;
      }),
    );
  });

  test('a7858ae: production pages never allow eval or foreign scripts', () => {
    const headers = securityHeaders(true);
    const policy = headers['Content-Security-Policy'] ?? CONTENT_SECURITY_POLICY;
    const script = policy.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src')) ?? '';
    expect(script.split(/\s+/)).not.toContain("'unsafe-eval'");
    expect(script.split(/\s+/).filter((source) => /^https?:|^\*/.test(source))).toEqual([]);
  });
});
