const ALLOWED_EXACT_ORIGINS = new Set([
  "https://hanshou101.github.io",
]);

const LOCAL_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const SPAM_PATTERNS = [
  /(?:https?:\/\/[^\s]+.*){3,}/i,
  /(?:博彩|赌博|彩票|威尼斯人|澳门新葡京|代开发票|刷单兼职|裸聊|约炮|加微\s*[a-z0-9_-]{5,}|vx[:：]\s*[a-z0-9_-]{5,})/i,
  /(?:viagra|cialis|casino|crypto\s*giveaway|porn|xxx)/i,
  /<\s*script\b/i,
];

function isAllowedOrigin(origin) {
  if (!origin) return false;
  return ALLOWED_EXACT_ORIGINS.has(origin) || LOCAL_ORIGIN_RE.test(origin);
}

function corsHeaders(origin) {
  const headers = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Admin-Token",
    "Access-Control-Max-Age": "86400",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  };
  if (origin && isAllowedOrigin(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  } else {
    headers["Access-Control-Allow-Origin"] = "https://hanshou101.github.io";
  }
  return headers;
}

function jsonResponse(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(origin),
    },
  });
}

function bjtNow() {
  return new Date(Date.now() + 8 * 3600 * 1000);
}

function bjtDayBucket() {
  return bjtNow().toISOString().slice(0, 10);
}

function bjtHourBucket() {
  return bjtNow().toISOString().slice(0, 13);
}

function bjtHalfHourBucket() {
  const d = bjtNow();
  const half = d.getUTCMinutes() < 30 ? "00" : "30";
  return `${d.toISOString().slice(0, 13)}:${half}`;
}

async function hashVisitor(request, salt) {
  const ip =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "0.0.0.0";
  const ua = (request.headers.get("User-Agent") || "").slice(0, 200);
  const raw = `${salt || "default-salt"}|${ip}|${ua}`;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(raw)
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

function cleanText(value, maxChars) {
  if (typeof value !== "string") return "";
  const stripped = value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .trim();
  const chars = [...stripped];
  return chars.slice(0, maxChars).join("");
}

function cleanWebsite(value) {
  const s = cleanText(value, 160);
  if (!s) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

async function readMetrics(env, ipHash) {
  const day = bjtDayBucket();
  const [metricsRes, gbRes, likeRes] = await env.DB.batch([
    env.DB.prepare("SELECT key, value FROM site_metrics"),
    env.DB.prepare("SELECT COUNT(*) AS cnt FROM guestbook WHERE deleted = 0"),
    env.DB.prepare(
      "SELECT count FROM rate_limits WHERE ip_hash = ? AND action = 'like' AND bucket = ?"
    ).bind(ipHash, day),
  ]);

  const map = Object.create(null);
  for (const row of metricsRes.results || []) {
    map[row.key] = Number(row.value) || 0;
  }
  const views = map.views || 0;
  const likes = map.likes || 0;
  const stayTotal = map.stay_total_sec || 0;
  const staySamples = map.stay_samples || 0;
  const avgStaySec = staySamples > 0 ? Math.round(stayTotal / staySamples) : 0;
  const guestbookCount = Number(gbRes.results?.[0]?.cnt) || 0;
  const myLikesToday = Number(likeRes.results?.[0]?.count) || 0;

  return {
    views,
    likes,
    avgStaySec,
    likedByMe: myLikesToday > 0,
    myLikesToday,
    remainingLikesToday: Math.max(0, 3 - myLikesToday),
    guestbookCount,
  };
}

async function parseJsonBody(request) {
  const text = await request.text();
  if (!text) return {};
  if (text.length > 16384) {
    throw new Error("PAYLOAD_TOO_LARGE");
  }
  return JSON.parse(text);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const method = request.method.toUpperCase();

    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (
      (method === "POST" || method === "DELETE") &&
      origin &&
      !isAllowedOrigin(origin)
    ) {
      return jsonResponse({ ok: false, error: "Origin not allowed" }, 403, origin);
    }

    try {
      if (url.pathname === "/" && method === "GET") {
        return jsonResponse(
          {
            ok: true,
            service: "ycw-site-api",
            endpoints: [
              "GET /api/stats",
              "POST /api/like",
              "POST /api/stay",
              "GET /api/guestbook",
              "POST /api/guestbook",
              "DELETE /api/guestbook/:id",
            ],
          },
          200,
          origin
        );
      }

      if (url.pathname === "/api/stats" && method === "GET") {
        const ipHash = await hashVisitor(request, env.HASH_SALT);
        const visitFlag = url.searchParams.get("visit");
        if (visitFlag === "1" || visitFlag === "true") {
          const bucket = bjtHalfHourBucket();
          const existing = await env.DB.prepare(
            "SELECT count FROM rate_limits WHERE ip_hash = ? AND action = 'view' AND bucket = ?"
          )
            .bind(ipHash, bucket)
            .first();
          if (!existing) {
            await env.DB.batch([
              env.DB.prepare(
                "INSERT INTO rate_limits (ip_hash, action, bucket, count) VALUES (?, 'view', ?, 1) ON CONFLICT(ip_hash, action, bucket) DO UPDATE SET count = count + 1"
              ).bind(ipHash, bucket),
              env.DB.prepare(
                "UPDATE site_metrics SET value = value + 1 WHERE key = 'views'"
              ),
            ]);
          }
        }
        const stats = await readMetrics(env, ipHash);
        return jsonResponse(stats, 200, origin);
      }

      if (url.pathname === "/api/stay" && method === "POST") {
        const ipHash = await hashVisitor(request, env.HASH_SALT);
        let body;
        try {
          body = await parseJsonBody(request);
        } catch {
          return jsonResponse({ ok: false, error: "Invalid JSON" }, 400, origin);
        }
        const sec = Math.round(Number(body.seconds));
        if (!Number.isFinite(sec) || sec < 3 || sec > 3600) {
          return jsonResponse({ ok: false, error: "Invalid stay seconds" }, 400, origin);
        }
        const hour = bjtHourBucket();
        const existing = await env.DB.prepare(
          "SELECT count FROM rate_limits WHERE ip_hash = ? AND action = 'stay' AND bucket = ?"
        )
          .bind(ipHash, hour)
          .first();
        if ((existing?.count || 0) >= 12) {
          return jsonResponse({ ok: true, throttled: true }, 200, origin);
        }
        await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO rate_limits (ip_hash, action, bucket, count) VALUES (?, 'stay', ?, 1) ON CONFLICT(ip_hash, action, bucket) DO UPDATE SET count = count + 1"
          ).bind(ipHash, hour),
          env.DB.prepare(
            "UPDATE site_metrics SET value = value + ? WHERE key = 'stay_total_sec'"
          ).bind(sec),
          env.DB.prepare(
            "UPDATE site_metrics SET value = value + 1 WHERE key = 'stay_samples'"
          ),
        ]);
        const stats = await readMetrics(env, ipHash);
        return jsonResponse({ ok: true, avgStaySec: stats.avgStaySec }, 200, origin);
      }

      if (url.pathname === "/api/like" && method === "POST") {
        const ipHash = await hashVisitor(request, env.HASH_SALT);
        const day = bjtDayBucket();
        const existing = await env.DB.prepare(
          "SELECT count FROM rate_limits WHERE ip_hash = ? AND action = 'like' AND bucket = ?"
        )
          .bind(ipHash, day)
          .first();
        const used = Number(existing?.count) || 0;
        if (used >= 3) {
          const stats = await readMetrics(env, ipHash);
          return jsonResponse(
            {
              ok: false,
              error: "今日点赞已达上限（每天最多 3 次）",
              ...stats,
            },
            429,
            origin
          );
        }
        await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO rate_limits (ip_hash, action, bucket, count) VALUES (?, 'like', ?, 1) ON CONFLICT(ip_hash, action, bucket) DO UPDATE SET count = count + 1"
          ).bind(ipHash, day),
          env.DB.prepare(
            "UPDATE site_metrics SET value = value + 1 WHERE key = 'likes'"
          ),
        ]);
        const stats = await readMetrics(env, ipHash);
        return jsonResponse({ ok: true, ...stats }, 200, origin);
      }

      if (url.pathname === "/api/guestbook" && method === "GET") {
        const rawLimit = Number(url.searchParams.get("limit") || 30);
        const limit = Math.max(1, Math.min(100, Number.isFinite(rawLimit) ? rawLimit : 30));
        const rawOffset = Number(url.searchParams.get("offset") || 0);
        const offset = Math.max(0, Number.isFinite(rawOffset) ? rawOffset : 0);

        const [rowsRes, countRes] = await env.DB.batch([
          env.DB.prepare(
            "SELECT id, nickname, message, website, tag, created_at FROM guestbook WHERE deleted = 0 ORDER BY created_at DESC LIMIT ? OFFSET ?"
          ).bind(limit, offset),
          env.DB.prepare("SELECT COUNT(*) AS cnt FROM guestbook WHERE deleted = 0"),
        ]);

        const items = (rowsRes.results || []).map((r) => ({
          id: r.id,
          nickname: r.nickname,
          message: r.message,
          website: r.website || null,
          tag: r.tag || null,
          createdAt: r.created_at,
        }));
        const total = Number(countRes.results?.[0]?.cnt) || 0;
        return jsonResponse({ items, total }, 200, origin);
      }

      if (url.pathname === "/api/guestbook" && method === "POST") {
        const ipHash = await hashVisitor(request, env.HASH_SALT);
        let body;
        try {
          body = await parseJsonBody(request);
        } catch {
          return jsonResponse({ ok: false, error: "请求体格式无效" }, 400, origin);
        }

        // Honeypot check: bots filling hidden fields get a silent 200 without persisting
        if (
          (typeof body.hp === "string" && body.hp.trim().length > 0) ||
          (typeof body.company === "string" && body.company.trim().length > 0) ||
          (typeof body.trap === "string" && body.trap.trim().length > 0)
        ) {
          return jsonResponse({ ok: true, accepted: true }, 200, origin);
        }

        const message = cleanText(body.message, 300);
        const msgLen = [...message].length;
        if (msgLen < 2 || msgLen > 280) {
          return jsonResponse(
            { ok: false, error: "留言内容需在 2 到 280 字之间" },
            400,
            origin
          );
        }

        const nickname = cleanText(body.nickname, 24) || "匿名访客";
        const tag = cleanText(body.tag, 16) || null;
        const rawWebsite = typeof body.website === "string" ? body.website.trim() : "";
        let website = null;
        if (rawWebsite) {
          website = cleanWebsite(rawWebsite);
          if (!website) {
            return jsonResponse(
              { ok: false, error: "网址请以 http:// 或 https:// 开头" },
              400,
              origin
            );
          }
        }

        const combined = `${nickname}\n${message}`;
        if (SPAM_PATTERNS.some((re) => re.test(combined))) {
          return jsonResponse(
            { ok: false, error: "内容触发基础防垃圾拦截，请修改后重试" },
            400,
            origin
          );
        }

        const hour = bjtHourBucket();
        const existing = await env.DB.prepare(
          "SELECT count FROM rate_limits WHERE ip_hash = ? AND action = 'guestbook' AND bucket = ?"
        )
          .bind(ipHash, hour)
          .first();
        if ((Number(existing?.count) || 0) >= 3) {
          return jsonResponse(
            { ok: false, error: "每小时最多留言 3 条，请稍后再来" },
            429,
            origin
          );
        }

        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();

        await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO guestbook (id, nickname, message, website, tag, ip_hash, created_at, deleted) VALUES (?, ?, ?, ?, ?, ?, ?, 0)"
          ).bind(id, nickname, message, website, tag, ipHash, createdAt),
          env.DB.prepare(
            "INSERT INTO rate_limits (ip_hash, action, bucket, count) VALUES (?, 'guestbook', ?, 1) ON CONFLICT(ip_hash, action, bucket) DO UPDATE SET count = count + 1"
          ).bind(ipHash, hour),
        ]);

        const countRow = await env.DB.prepare(
          "SELECT COUNT(*) AS cnt FROM guestbook WHERE deleted = 0"
        ).first();

        return jsonResponse(
          {
            ok: true,
            item: { id, nickname, message, website, tag, createdAt },
            guestbookCount: Number(countRow?.cnt) || 0,
          },
          201,
          origin
        );
      }

      if (url.pathname.startsWith("/api/guestbook/") && method === "DELETE") {
        const id = decodeURIComponent(url.pathname.slice("/api/guestbook/".length)).trim();
        if (!id) {
          return jsonResponse({ ok: false, error: "Missing id" }, 400, origin);
        }
        const authHeader = request.headers.get("Authorization") || "";
        const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
        const headerToken = request.headers.get("X-Admin-Token")?.trim() || bearer;
        if (!env.ADMIN_TOKEN || !timingSafeEqual(headerToken, env.ADMIN_TOKEN)) {
          return jsonResponse({ ok: false, error: "Unauthorized" }, 401, origin);
        }

        const hard = url.searchParams.get("hard") === "1";
        const stmt = hard
          ? env.DB.prepare("DELETE FROM guestbook WHERE id = ?").bind(id)
          : env.DB.prepare("UPDATE guestbook SET deleted = 1 WHERE id = ?").bind(id);
        const res = await stmt.run();
        return jsonResponse(
          { ok: true, id, changes: res.meta?.changes ?? 0 },
          200,
          origin
        );
      }

      return jsonResponse({ ok: false, error: "Not found" }, 404, origin);
    } catch (err) {
      return jsonResponse(
        { ok: false, error: "Internal server error" },
        500,
        origin
      );
    }
  },
};
