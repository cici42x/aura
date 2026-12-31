// src/lib/constants.js
var API_BASE = "https://aura.x2-agents.com";
var AUTH_LOGIN_NEXT = "/?ext_auth=1";
var DEFAULT_MAX_CHARS = 2e4;
var FETCH_TIMEOUT_MS = 2e4;
var DRAFT_TTL_MS = 30 * 60 * 1e3;
var PANEL_POLL_INTERVAL_MS = 2e4;
var ACTIVE_STATUSES = /* @__PURE__ */ new Set(["queued", "staging", "running"]);
var PACK_CATALOG_FALLBACK = Object.freeze({
  pack_intro: {
    pack_id: "pack_intro",
    label: "\u4F53\u9A8C\u5305 \xB7 3 \u6B21\u6DF1\u5EA6\u5BA1\u9605",
    priceLabel: "$4.99",
    unitLabel: "$1.66 / \u6B21",
    credits: 3,
    limitOnce: true,
    guarantee: "\u62D2\u6536 0 \u6263\u70B9 \xB7 \u5F02\u5E38\u81EA\u52A8\u8FD4\u70B9"
  },
  pack_50: {
    pack_id: "pack_50",
    label: "\u6807\u51C6\u5305 \xB7 15 \u6B21\u6DF1\u5EA6\u5BA1\u9605",
    priceLabel: "$19.99",
    unitLabel: "$1.33 / \u6B21",
    credits: 15,
    limitOnce: false,
    guarantee: "\u62D2\u6536 0 \u6263\u70B9 \xB7 \u5F02\u5E38\u81EA\u52A8\u8FD4\u70B9"
  }
});
var DECISION_TEMPLATES = Object.freeze([
  {
    id: "stress_test_prd",
    label: "\u538B\u6D4B\u65B9\u6848 / PRD",
    question: "\u8BF7\u5BF9\u8FD9\u4EFD\u65B9\u6848/PRD \u505A\u4E25\u683C\u538B\u6D4B\uFF1A\u627E\u51FA\u6700\u8106\u5F31\u7684 3 \u4E2A\u5173\u952E\u5047\u8BBE\u3001\u6700\u53EF\u80FD\u53D1\u751F\u7684\u9996\u8981\u5931\u8D25\u8DEF\u5F84\u3001\u88AB\u4F4E\u4F30\u7684\u6267\u884C\u6210\u672C\uFF0C\u4EE5\u53CA\u5F00\u5DE5\u524D\u5FC5\u987B\u9A8C\u8BC1\u7684\u6700\u5C0F\u5B9E\u9A8C\u4E0E\u6B62\u635F\u95E8\u7981\u3002"
  },
  {
    id: "evaluate_competitor",
    label: "\u8BC4\u4F30\u5DE5\u5177 / \u7ADE\u54C1\u9875",
    question: "\u8BF7\u8BC4\u4F30\u8BE5\u5DE5\u5177/\u7ADE\u54C1\u7684\u771F\u5B9E\u58C1\u5792\u4E0E\u9002\u7528\u8FB9\u754C\uFF1A\u62A4\u57CE\u6CB3\u662F\u771F\u5B9E\u7684\u8FD8\u662F\u8868\u9762\u529F\u80FD\uFF1F\u6709\u54EA\u4E9B\u9690\u85CF\u6210\u672C\u3001\u5B9A\u4EF7\u9677\u9631\u4E0E\u8FC1\u79FB\u963B\u529B\uFF1F\u9002\u5408\u54EA\u7C7B\u56E2\u961F\u3001\u4E0D\u9002\u5408\u54EA\u7C7B\u573A\u666F\uFF1F"
  },
  {
    id: "business_judgment",
    label: "\u6295\u8D44 / \u5546\u4E1A\u5224\u65AD",
    question: "\u8BF7\u4ECE\u5546\u4E1A\u4E0E\u5355\u4F4D\u7ECF\u6D4E\u6A21\u578B\u89D2\u5EA6\u5BA1\u9605\u8FD9\u4EFD\u6750\u6599\uFF1A\u6838\u5FC3\u76C8\u5229\u516C\u5F0F\u662F\u4EC0\u4E48\uFF1F\u54EA\u4E2A\u53D8\u91CF\u6700\u654F\u611F\uFF1F\u7ED9\u51FA\u53EF\u8BC1\u4F2A\u7684\u53CD\u8BC1\u4FE1\u53F7\u3001\u5148\u9A8C\u80DC\u7387\u98CE\u9669\u4EE5\u53CA\u4E0B\u4E00\u6B65\u6700\u4F4E\u6210\u672C\u6838\u9A8C\u6E05\u5355\u3002"
  },
  {
    id: "custom",
    label: "\u81EA\u5B9A\u4E49\u88C1\u51B3\u95EE\u9898",
    question: ""
  }
]);

// src/lib/api.js
var AuraApiError = class extends Error {
  constructor(message, { status = 0, code = "NETWORK_ERROR", payload = null, isTimeout = false } = {}) {
    super(message);
    this.name = "AuraApiError";
    this.status = status;
    this.code = code;
    this.payload = payload;
    this.isTimeout = isTimeout;
  }
};
async function auraFetch(path, options = {}, { fetchImpl = globalThis.fetch, timeoutMs = FETCH_TIMEOUT_MS } = {}) {
  const url = path.startsWith("https://aura.x2-agents.com") ? path : `${API_BASE}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      ...options,
      credentials: "include",
      signal: controller.signal
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { raw: text };
    }
    return { ok: res.ok, status: res.status, data, headers: res.headers };
  } catch (err) {
    if (err && err.name === "AbortError") {
      throw new AuraApiError("Request timed out (>20s). Please try again.", {
        status: 0,
        code: "TIMEOUT",
        isTimeout: true
      });
    }
    throw new AuraApiError(err?.message || "Network connection failed", {
      status: 0,
      code: "NETWORK_ERROR"
    });
  } finally {
    clearTimeout(timer);
  }
}
async function fetchHealth(ctx) {
  const res = await auraFetch("/api/health", { method: "GET" }, ctx);
  if (!res.ok || !res.data) {
    return {
      ok: false,
      maxIdeaChars: DEFAULT_MAX_CHARS,
      fullExtractMaxChars: DEFAULT_MAX_CHARS,
      freeExtractMaxChars: 3600,
      effectiveMaxChars: DEFAULT_MAX_CHARS,
      tier2Enabled: true,
      tier2Exts: [".pdf", ".png", ".jpg", ".jpeg", ".webp"],
      maxBytesByExt: {
        ".pdf": 15728640,
        ".png": 5242880,
        ".jpg": 5242880,
        ".jpeg": 5242880,
        ".webp": 5242880
      },
      supportEmail: "support@x2-agents.com"
    };
  }
  const policy = res.data.upload_policy || {};
  const maxIdea = Number(policy.max_idea_chars) > 0 ? Number(policy.max_idea_chars) : DEFAULT_MAX_CHARS;
  const fullExtract = Number(policy.full_extract_max_chars) > 0 ? Number(policy.full_extract_max_chars) : DEFAULT_MAX_CHARS;
  return {
    ok: true,
    maxIdeaChars: maxIdea,
    fullExtractMaxChars: fullExtract,
    freeExtractMaxChars: Number(policy.free_extract_max_chars) || 3600,
    effectiveMaxChars: Math.min(maxIdea, fullExtract),
    tier2Enabled: policy.tier2_enabled !== false,
    tier2Exts: Array.isArray(policy.tier2_exts) && policy.tier2_exts.length > 0 ? policy.tier2_exts : [".pdf", ".png", ".jpg", ".jpeg", ".webp"],
    maxBytesByExt: policy.max_bytes_by_ext || {
      ".pdf": 15728640,
      ".png": 5242880,
      ".jpg": 5242880,
      ".jpeg": 5242880,
      ".webp": 5242880
    },
    supportEmail: res.data.support_email || "support@x2-agents.com"
  };
}
async function fetchAuthMe(ctx) {
  const res = await auraFetch("/api/auth/me", { method: "GET" }, ctx);
  if (res.status === 401) {
    return {
      ok: true,
      authenticated: false,
      user: null,
      creditsBalance: 0,
      introPackUsed: false,
      freeTrialEligible: true,
      freeTrialDrawnToday: false,
      paymentsConfigured: true,
      packs: null
    };
  }
  if (!res.ok || !res.data) {
    throw new AuraApiError(res.data?.error || `Auth check failed (HTTP ${res.status})`, {
      status: res.status,
      code: res.data?.code || "AUTH_CHECK_FAILED",
      payload: res.data
    });
  }
  const d = res.data;
  const user = d.user || null;
  return {
    ok: true,
    authenticated: Boolean(user),
    user,
    creditsBalance: Number(d.credits_balance || 0),
    dailyFreeRemaining: Number(d.daily_free_remaining || 0),
    introPackUsed: Boolean(d.intro_pack_used || d.has_used_intro_pack),
    freeTrialEligible: d.free_trial_eligible !== false,
    freeTrialDrawnToday: Boolean(d.free_trial_drawn_today),
    paymentsConfigured: d.payments_configured !== false && d.waffo_configured !== false,
    packs: d.packs || null
  };
}
async function uploadMarkdownAttachment({ filename, content, remainingBudget }, ctx) {
  const safeName = String(filename || "webpage-capture.md").replace(/[^\w.\-\u4e00-\u9fa5]/g, "_");
  const res = await auraFetch(
    "/api/attachments/extract",
    {
      method: "POST",
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "X-File-Name": encodeURIComponent(safeName),
        "X-Remaining-Budget": String(Math.max(0, Number(remainingBudget) || DEFAULT_MAX_CHARS))
      },
      body: content
    },
    ctx
  );
  if (!res.ok) {
    throw new AuraApiError(res.data?.message || res.data?.error || `Attachment upload failed (HTTP ${res.status})`, {
      status: res.status,
      code: res.data?.code || "UPLOAD_FAILED",
      payload: res.data
    });
  }
  return res.data;
}
async function uploadBinaryAttachment({ filename, blob, contentType, remainingBudget = DEFAULT_MAX_CHARS }, ctx) {
  const safeName = String(filename || "attachment").replace(/[^\w.\-\u4e00-\u9fa5]/g, "_");
  const mime = contentType || blob?.type || "application/octet-stream";
  const res = await auraFetch(
    "/api/attachments/extract",
    {
      method: "POST",
      headers: {
        "Content-Type": mime,
        "X-File-Name": encodeURIComponent(safeName),
        "X-Remaining-Budget": String(Math.max(0, Number(remainingBudget) || DEFAULT_MAX_CHARS))
      },
      body: blob
    },
    ctx
  );
  if (!res.ok) {
    throw new AuraApiError(res.data?.message || res.data?.error || `Attachment upload failed (HTTP ${res.status})`, {
      status: res.status,
      code: res.data?.code || "UPLOAD_FAILED",
      payload: res.data
    });
  }
  return res.data;
}
var INTAKE_CHECK_TIMEOUT_MS = 8e3;
async function checkIntake({ lang = "en", idea = "", question = "", hasUrlPreview = true, urlPreviewChars }, ctx = {}) {
  const timeoutMs = ctx.timeoutMs ?? INTAKE_CHECK_TIMEOUT_MS;
  try {
    const res = await auraFetch(
      "/api/intake/check",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang: lang === "zh" ? "zh" : "en",
          idea,
          question,
          has_url_preview: Boolean(hasUrlPreview),
          url_preview_chars: typeof urlPreviewChars === "number" ? urlPreviewChars : String(idea || "").length
        })
      },
      { ...ctx, timeoutMs }
    );
    if (res.status === 401 || res.status === 403) {
      throw new AuraApiError(res.data?.error || `Authentication required (HTTP ${res.status})`, {
        status: res.status,
        code: res.data?.code || "AUTH_REQUIRED",
        payload: res.data
      });
    }
    if (res.status >= 500 || !res.ok || !res.data) {
      return { ok: true, verdict: "pass", reason: "", missing: [], failOpen: true };
    }
    const verdict = String(res.data.verdict || "pass").toLowerCase();
    if (verdict !== "pass" && verdict !== "incomplete" && verdict !== "reject") {
      return { ok: true, verdict: "pass", reason: "", missing: [], failOpen: true };
    }
    return {
      ok: true,
      verdict,
      code: res.data.code || "",
      reason: String(res.data.reason || "").trim(),
      missing: Array.isArray(res.data.missing) ? res.data.missing.map((x) => String(x || "").trim()).filter(Boolean) : [],
      failOpen: false
    };
  } catch (err) {
    if (err instanceof AuraApiError && (err.status === 401 || err.status === 403)) {
      throw err;
    }
    return { ok: true, verdict: "pass", reason: "", missing: [], failOpen: true };
  }
}
async function submitExplore({ lang = "en", idea = "", question = "", attachmentIds = [], emailNotify = true }, ctx) {
  const body = {
    mode: "deep",
    lang: lang === "zh" ? "zh" : "en",
    idea,
    question,
    attachment_ids: attachmentIds,
    email_notify: Boolean(emailNotify)
  };
  const res = await auraFetch(
    "/api/explore",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    },
    ctx
  );
  if (!res.ok) {
    throw new AuraApiError(
      res.data?.message_zh || res.data?.message || res.data?.error || `Submit failed (HTTP ${res.status})`,
      {
        status: res.status,
        code: res.data?.code || res.data?.rejection_code || "SUBMIT_FAILED",
        payload: res.data
      }
    );
  }
  return res.data;
}
async function pollJob(jobId, ctx) {
  const res = await auraFetch(`/api/explore/${encodeURIComponent(jobId)}`, { method: "GET" }, ctx);
  if (!res.ok) {
    throw new AuraApiError(res.data?.error || `Failed to poll job (HTTP ${res.status})`, {
      status: res.status,
      code: res.data?.code || "POLL_FAILED",
      payload: res.data
    });
  }
  return res.data;
}
async function submitFollowup(jobId, { question, extraText = "" }, ctx) {
  const res = await auraFetch(
    `/api/jobs/${encodeURIComponent(jobId)}/followup`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, extra_text: extraText })
    },
    ctx
  );
  if (!res.ok) {
    throw new AuraApiError(
      res.data?.message_zh || res.data?.message || res.data?.error || `Follow-up failed (HTTP ${res.status})`,
      {
        status: res.status,
        code: res.data?.code || "FOLLOWUP_FAILED",
        payload: res.data
      }
    );
  }
  return res.data;
}
async function cancelJob(jobId, ctx) {
  const res = await auraFetch(
    `/api/explore/${encodeURIComponent(jobId)}/cancel`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    },
    ctx
  );
  if (!res.ok) {
    throw new AuraApiError(res.data?.error || `Cancel failed (HTTP ${res.status})`, {
      status: res.status,
      code: res.data?.code || "CANCEL_FAILED",
      payload: res.data
    });
  }
  return res.data;
}
async function purgeJob(jobId, scope = "all", ctx) {
  const res = await auraFetch(
    `/api/explore/${encodeURIComponent(jobId)}/purge`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope })
    },
    ctx
  );
  if (!res.ok) {
    throw new AuraApiError(res.data?.error || `Purge failed (HTTP ${res.status})`, {
      status: res.status,
      code: res.data?.code || "PURGE_FAILED",
      payload: res.data
    });
  }
  return res.data;
}
async function createCheckout(packId, ctx) {
  const res = await auraFetch(
    "/api/checkout",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pack_id: packId })
    },
    ctx
  );
  if (!res.ok) {
    throw new AuraApiError(res.data?.message || res.data?.error || `Checkout failed (HTTP ${res.status})`, {
      status: res.status,
      code: res.data?.code || "CHECKOUT_FAILED",
      payload: res.data
    });
  }
  return res.data;
}
async function drawFreeTrial(ctx) {
  const res = await auraFetch(
    "/api/free-trial/draw",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    },
    ctx
  );
  if (!res.ok) {
    throw new AuraApiError(res.data?.message || res.data?.error || `Draw request failed (HTTP ${res.status})`, {
      status: res.status,
      code: res.data?.code || "DRAW_FAILED",
      payload: res.data
    });
  }
  return res.data;
}

// src/lib/attachments.js
var DEFAULT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
var DEFAULT_MAX_PDF_BYTES = 15 * 1024 * 1024;
var ALLOWED_ATTACHMENT_EXTS = Object.freeze([".pdf", ".png", ".jpg", ".jpeg", ".webp"]);
var MIME_BY_EXT = Object.freeze({
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
});
var EXT_BY_MIME = Object.freeze({
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp"
});
function extFromNameOrUrl(input) {
  if (!input || typeof input !== "string") return "";
  let pathPart = input;
  try {
    pathPart = new URL(input).pathname;
  } catch {
    pathPart = input.split("?")[0].split("#")[0];
  }
  const idx = pathPart.lastIndexOf(".");
  if (idx < 0) return "";
  return pathPart.slice(idx).toLowerCase();
}
function extFromMime(mime) {
  if (!mime || typeof mime !== "string") return "";
  const clean = mime.split(";")[0].trim().toLowerCase();
  return EXT_BY_MIME[clean] || "";
}
function isOnlinePdfUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    return parsed.pathname.toLowerCase().endsWith(".pdf");
  } catch {
    return false;
  }
}
function isLocalPdfUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const lower = rawUrl.trim().toLowerCase();
  if (!lower.startsWith("file://")) return false;
  try {
    return new URL(rawUrl).pathname.toLowerCase().endsWith(".pdf");
  } catch {
    return lower.split("?")[0].split("#")[0].endsWith(".pdf");
  }
}
function getMaxBytesForExt(ext, policy = null) {
  const fromServer = Number(policy?.maxBytesByExt?.[ext] || 0);
  if (fromServer > 0) return fromServer;
  return ext === ".pdf" ? DEFAULT_MAX_PDF_BYTES : DEFAULT_MAX_IMAGE_BYTES;
}
function validateAttachment({ filename = "", mime = "", size = 0, policy = null } = {}) {
  const allowedExts = Array.isArray(policy?.tier2Exts) && policy.tier2Exts.length > 0 ? policy.tier2Exts.map((e) => String(e).toLowerCase()) : ALLOWED_ATTACHMENT_EXTS;
  const byMime = extFromMime(mime);
  const byName = extFromNameOrUrl(filename);
  const ext = allowedExts.includes(byMime) ? byMime : allowedExts.includes(byName) ? byName : "";
  if (!ext) {
    return { ok: false, error: "UNSUPPORTED_TYPE", allowedExts };
  }
  const maxBytes = getMaxBytesForExt(ext, policy);
  const numSize = Math.max(0, Number(size) || 0);
  if (numSize <= 0) {
    return { ok: false, error: "EMPTY_FILE", ext, maxBytes };
  }
  if (numSize > maxBytes) {
    return { ok: false, error: "FILE_TOO_LARGE", ext, size: numSize, maxBytes };
  }
  const kind = ext === ".pdf" ? "pdf" : "image";
  const resolvedMime = MIME_BY_EXT[ext] || mime || "application/octet-stream";
  return { ok: true, ext, kind, mime: resolvedMime, size: numSize, maxBytes };
}
function formatBytes(bytes) {
  const n = Math.max(0, Number(bytes) || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
function safeFilenameFromUrl(rawUrl, ext = ".bin") {
  try {
    const seg = new URL(rawUrl).pathname.split("/").filter(Boolean).pop() || "";
    const cleaned = decodeURIComponent(seg).replace(/[^\w.\-\u4e00-\u9fa5]/g, "_").slice(0, 64);
    if (cleaned) {
      return cleaned.toLowerCase().endsWith(ext) ? cleaned : `${cleaned}${ext}`;
    }
  } catch {
  }
  return ext === ".pdf" ? "document.pdf" : `image${ext}`;
}
function base64ToUint8Array(b64) {
  const bin = atob(String(b64 || ""));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

// src/lib/budget.js
var DEFAULT_MAX_CHARS2 = 2e4;
var CHUNK_THRESHOLD_BYTES = 512 * 1024;
var CHUNK_SIZE_BYTES = 256 * 1024;
var encoder = new TextEncoder();
function splitMarkdownSections(markdown, { introHeading = "Opening" } = {}) {
  const text = String(markdown || "");
  if (!text.trim()) return [];
  const lines = text.split(/\r?\n/);
  const sections = [];
  let currentHeading = introHeading;
  let currentLevel = 0;
  let buf = [];
  let inCode = false;
  const flush = () => {
    const body = buf.join("\n").trim();
    if (!body) return;
    sections.push({
      id: sections.length,
      level: currentLevel,
      heading: currentHeading,
      text: body,
      charCount: body.length
    });
  };
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inCode = !inCode;
      buf.push(line);
      continue;
    }
    const m = !inCode ? line.match(/^(#{1,3})\s+(.+?)\s*#*$/) : null;
    if (m) {
      flush();
      currentLevel = m[1].length;
      currentHeading = m[2].trim();
      buf = [line];
    } else {
      buf.push(line);
    }
  }
  flush();
  return sections;
}
function trimToHead(markdown, limit = DEFAULT_MAX_CHARS2) {
  const text = String(markdown || "");
  const max = Math.max(1, Number(limit) || DEFAULT_MAX_CHARS2);
  if (text.length <= max) {
    return {
      text,
      originalChars: text.length,
      keptChars: text.length,
      trimmed: false,
      mode: "full"
    };
  }
  let cut = max;
  const floor = Math.floor(max * 0.9);
  const paraIdx = text.lastIndexOf("\n\n", max);
  if (paraIdx >= floor) {
    cut = paraIdx;
  } else {
    const lineIdx = text.lastIndexOf("\n", max);
    if (lineIdx >= floor) {
      cut = lineIdx;
    }
  }
  const out = text.slice(0, cut).trimEnd();
  return {
    text: out,
    originalChars: text.length,
    keptChars: out.length,
    trimmed: true,
    mode: "head"
  };
}
function assembleSelectedSections(sections, selectedIndices, limit = DEFAULT_MAX_CHARS2) {
  const max = Math.max(1, Number(limit) || DEFAULT_MAX_CHARS2);
  const allowed = new Set(selectedIndices);
  const originalChars = sections.reduce((sum, s) => sum + s.charCount + 2, 0);
  const joined = sections.filter((s) => allowed.has(s.id)).map((s) => s.text).join("\n\n").trim();
  return {
    text: joined,
    originalChars: Math.max(originalChars - (sections.length ? 2 : 0), joined.length),
    keptChars: joined.length,
    overBy: Math.max(0, joined.length - max),
    exceedsLimit: joined.length > max,
    mode: "sections"
  };
}
function buildExtractionMarkdownFile(extraction, bodyText) {
  const lines = [
    `# ${extraction.title || "Untitled Page"}`,
    "",
    `- Source URL: ${extraction.url || "N/A"}`,
    `- Domain: ${extraction.domain || "N/A"}`,
    extraction.author ? `- Author: ${extraction.author}` : null,
    extraction.published ? `- Published: ${extraction.published}` : null,
    `- Captured chars: ${bodyText.length} / Original: ${extraction.charCount || bodyText.length}`,
    "",
    "---",
    "",
    bodyText
  ].filter((l) => l !== null);
  return lines.join("\n");
}

// src/lib/i18n.js
var CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
var JAPANESE_KANA_RE = /[\u3040-\u30ff]/;
function detectInitialLang(localeHint) {
  const raw = localeHint || typeof globalThis.chrome !== "undefined" && globalThis.chrome?.i18n?.getUILanguage?.() || globalThis.navigator?.language || "en";
  return String(raw).toLowerCase().startsWith("zh") ? "zh" : "en";
}
function resolveReportLang({ uiLang = "en", question = "" } = {}) {
  const q = String(question || "").trim();
  if (JAPANESE_KANA_RE.test(q)) {
    return "en";
  }
  if (CJK_RE.test(q)) {
    return "zh";
  }
  if (q.length > 0 && uiLang === "zh" && /[A-Za-z]{3,}/.test(q)) {
    return "en";
  }
  return uiLang === "zh" ? "zh" : "en";
}
function canCancelJobStatus(status) {
  return String(status || "").toLowerCase() === "queued";
}
function resolveTimelineStageIndex(status, elapsedSec = 0) {
  const s = String(status || "").toLowerCase();
  if (s === "done") return 4;
  if (s === "staging") return 1;
  if (s === "queued") return 0;
  if (s === "running") {
    const mins = Math.max(0, Number(elapsedSec) || 0) / 60;
    if (mins < 5) return 1;
    if (mins <= 12) return 2;
    return 3;
  }
  return 0;
}
var LENSES_BY_LANG = Object.freeze({
  zh: Object.freeze([
    {
      id: "risk",
      name: "\u627E\u6F0F\u6D1E / \u770B\u98CE\u9669",
      hint: "\u9690\u542B\u5047\u8BBE \xB7 \u6D41\u5931\u62D0\u70B9 \xB7 \u6B62\u635F\u9608\u503C",
      question: "\u8BF7\u5BF9\u8FD9\u4EFD\u6750\u6599\u505A\u4E25\u683C\u98CE\u9669\u5BA1\u8BA1\uFF1A\u627E\u51FA\u6700\u8106\u5F31\u7684 3 \u4E2A\u9690\u542B\u5047\u8BBE\u3001\u6700\u53EF\u80FD\u53D1\u751F\u7684\u6D41\u5931\u6216\u5931\u8D25\u62D0\u70B9\u3001\u53CD\u8BC1\u4FE1\u53F7\uFF0C\u4EE5\u53CA\u4E0A\u7EBF\u524D\u5FC5\u987B\u8BBE\u7ACB\u7684\u7070\u5EA6\u9608\u503C\u4E0E\u6B62\u635F\u6761\u4EF6\u3002"
    },
    {
      id: "comp",
      name: "\u62C6\u89E3\u8FD9\u5BB6\u7ADE\u54C1",
      hint: "\u5B9A\u4F4D\u5DEE\u5F02 \xB7 \u62A4\u57CE\u6CB3\u7F3A\u53E3 \xB7 \u5207\u5165\u673A\u4F1A",
      question: "\u8BF7\u6DF1\u5EA6\u62C6\u89E3\u8BE5\u4EA7\u54C1\u6216\u7ADE\u54C1\uFF1A\u5B83\u7684\u6838\u5FC3\u5B9A\u4F4D\u5DEE\u5F02\u4E0E\u771F\u5B9E\u62A4\u57CE\u6CB3\u662F\u4EC0\u4E48\uFF1F\u54EA\u4E9B\u58C1\u5792\u53EA\u662F\u8868\u9762\u4F53\u9A8C\uFF1F\u9690\u85CF\u6210\u672C\u3001\u8FC1\u79FB\u963B\u529B\u4E0E\u53EF\u5207\u5165\u7684\u5DEE\u5F02\u5316\u673A\u4F1A\u7A97\u53E3\u5728\u54EA\u91CC\uFF1F"
    },
    {
      id: "biz",
      name: "\u503C\u4E0D\u503C\u5F97\u6295\u5165",
      hint: "\u56DE\u62A5\u6D4B\u7B97 \xB7 \u66FF\u4EE3\u65B9\u6848 \xB7 \u6B62\u635F\u6761\u4EF6",
      question: "\u8BF7\u4ECE\u5546\u4E1A\u4E0E\u8D44\u6E90\u56DE\u62A5\u89D2\u5EA6\u8BC4\u4F30\u662F\u5426\u503C\u5F97\u6295\u5165\uFF1A\u6838\u5FC3\u76C8\u5229\u6216 ROI \u516C\u5F0F\u662F\u4EC0\u4E48\uFF1F\u54EA\u4E2A\u5047\u8BBE\u53D8\u91CF\u6700\u654F\u611F\uFF1F\u6709\u54EA\u4E9B\u66F4\u4F4E\u6210\u672C\u7684\u66FF\u4EE3\u65B9\u6848\u4E0E\u660E\u786E\u7684\u6B62\u635F\u51B3\u7B56\u6761\u4EF6\uFF1F"
    },
    {
      id: "custom",
      name: "\u81EA\u5DF1\u63D0\u95EE\u9898",
      hint: "",
      question: ""
    }
  ]),
  en: Object.freeze([
    {
      id: "risk",
      name: "Find flaws & risks",
      hint: "Assumptions \xB7 Failure cliffs \xB7 Guardrails",
      question: "Stress-test this material for flaws and risks: surface the 3 most fragile hidden assumptions, highest-probability churn or failure cliffs, counter-evidence, and rollout/rollback thresholds before committing."
    },
    {
      id: "comp",
      name: "Competitor teardown",
      hint: "Gaps \xB7 Moat decay \xB7 Entry wedges",
      question: "Run a competitor teardown on this page: separate real moats from surface polish, identify hidden costs and switching friction, and highlight realistic entry wedges for a challenger."
    },
    {
      id: "biz",
      name: "Is it worth investing?",
      hint: "ROI \xB7 Alternatives \xB7 Kill criteria",
      question: "Evaluate whether this is worth investing in: map the unit-economics or ROI equation, pinpoint the most sensitive variable, compare lower-cost alternatives, and define clear kill criteria."
    },
    {
      id: "custom",
      name: "Custom question",
      hint: "",
      question: ""
    }
  ])
});
var UI_STRINGS = Object.freeze({
  zh: {
    langToggle: "EN",
    themeToDark: "\u5207\u6362\u6DF1\u58A8\u4E3B\u9898",
    themeToLight: "\u5207\u6362\u6D45\u7EB8\u4E3B\u9898",
    jobsBtn: "\u8BB0\u5F55",
    statusPillReady: "\u5C31\u7EEA",
    statusPillRunning: "\u7814\u7A76\u4E2D \xB7 {n}",
    s1Eyebrow: "",
    s1Kicker: "\u5F53\u524D\u9875\u9762",
    heroBigNum: "10\u201320 \u5206\u949F",
    heroConnector: "\u540E",
    heroBigMain: "\u4EA4\u4ED8\u4E00\u4EFD\u524D\u6CBF\u7B80\u62A5",
    s1Note: "\u540E\u53F0\u5F02\u6B65\u5B8C\u6210 \xB7 \u5173\u95ED\u9762\u677F\u4E5F\u4E0D\u4E2D\u65AD",
    s1Punch: "\u4E0D\u53EA\u662F\u5185\u5BB9\u6458\u8981",
    s1Pillars: ["\u6DF1\u5EA6\u7406\u89E3", "\u601D\u7EF4\u6269\u6563", "\u98CE\u9669\u4E0E\u76F2\u70B9"],
    restrictedTxt: "\u6B64\u9875\u9762\u53D7\u6D4F\u89C8\u5668\u4FDD\u62A4\uFF0C\u65E0\u6CD5\u76F4\u63A5\u8BFB\u53D6\uFF0C\u8BF7\u6539\u7528\u300C\u7C98\u8D34\u6587\u5B57\u5206\u6790\u300D\u3002",
    localPdfHint: "\u672C\u5730 PDF \u53EF\u76F4\u63A5\u70B9\u51FB\u4E0B\u65B9\u5BFC\u5165\u6587\u4EF6",
    notAuthTxt: "\u5F53\u524D\u6807\u7B7E\u9875\u5C1A\u672A\u6388\u6743\u3002\u8BF7\u518D\u70B9\u53F3\u4E0A\u89D2 Aura \u56FE\u6807\uFF0C\u6216\u7C98\u8D34\u6587\u5B57\u3002",
    permDeniedTxt: "\u672A\u6388\u4E88\u8BFB\u53D6\u6743\u9650\uFF0C\u53EF\u518D\u6B21\u6388\u6743\u6216\u6539\u7528\u7C98\u8D34\u6587\u5B57\u3002",
    readyTxt: "\u70B9\u51FB\u524D\u96F6\u8BBF\u95EE",
    readyRestrictedTxt: "",
    s1CtaPage: "\u5206\u6790\u5F53\u524D\u9875\u9762",
    s1CtaPasteFallback: "\u6539\u7528\u7C98\u8D34\u6587\u5B57",
    s1CtaCapturing: "\u6B63\u5728\u63D0\u53D6\u6B63\u6587\u2026",
    capturingMedia: "\u6B63\u5728\u8BFB\u53D6\u6587\u4EF6\u2026",
    pasteBtn: "\u7C98\u8D34\u6587\u5B57\u5206\u6790",
    importLocalBtn: "\u6216\u5BFC\u5165\u672C\u5730\u56FE\u7247 / PDF",
    pastePh: "\u7C98\u8D34\u9700\u8981\u7814\u7A76\u7684\u6587\u7AE0\u3001\u65B9\u6848\u6216\u7ADE\u54C1\u8D44\u6599\u2026",
    fillSample: "\u586B\u5165\u793A\u4F8B",
    samplePasteText: "\u6211\u4EEC\u5728 Q3 \u8BA1\u5212\u5C06\u65E7\u7248 4 \u6863\u6309\u5E2D\u4F4D\u8BA1\u8D39\u7EDF\u4E00\u8FC1\u79FB\u81F3 2 \u6863\u79EF\u5206\u5305\uFF08\u5165\u95E8 $19/\u6708\uFF0C\u56E2\u961F $79/\u6708\uFF09\uFF0C\u5E76\u5728 2 \u5468\u5185\u5B8C\u6210\u8001\u5BA2\u6237\u786C\u5207\u6362\uFF0C\u76EE\u6807\u662F\u5728 60 \u5929\u5185\u628A\u514D\u8D39\u8F6C\u4ED8\u8D39\u7387\u4ECE 2.4% \u63D0\u5347\u81F3 4.5%\u3002",
    clear: "\u6E05\u7A7A",
    usePaste: "\u8F7D\u5165\u6587\u5B57\u5E76\u7EE7\u7EED",
    sampleBtn: "\u770B\u770B\u6848\u4F8B\u62A5\u544A",
    trustLine: "\u70B9\u51FB\u524D\u7EDD\u4E0D\u8BBF\u95EE\u4EFB\u4F55\u7F51\u9875",
    backS1: "\u4E0A\u4E00\u6B65",
    kindPage: "\u7F51\u9875\u6B63\u6587",
    kindPaste: "\u624B\u52A8\u7C98\u8D34",
    kindSelection: "\u7F51\u9875\u9009\u533A",
    kindImage: "\u7F51\u9875\u56FE\u7247",
    kindScreenshot: "\u7F51\u9875\u622A\u56FE",
    kindPdf: "PDF \u6587\u6863",
    kindLocalImage: "\u672C\u5730\u56FE\u7247",
    kindLocalPdf: "\u672C\u5730 PDF",
    recaptureFull: "\u6539\u6293\u6574\u9875",
    metaChars: "{n} \u5B57 \u25BE",
    budgetLbl: "\u5360\u5355\u6B21\u4E0A\u9650 {pct}%",
    budgetFileLbl: "\u6587\u4EF6\u5927\u5C0F {size} / \u4E0A\u9650 {max}\uFF08{pct}%\uFF09",
    pdfPreviewHint: "PDF \u539F\u4EF6\u5C06\u5728\u63D0\u4EA4\u540E\u76F4\u4F20\u81F3 Aura \u670D\u52A1\u7AEF\u89E3\u6790\uFF0C\u65E0\u9700\u672C\u5730\u8F6C\u6362\u3002",
    imagePreviewHint: "\u56FE\u7247\u539F\u4EF6\u5C06\u5728\u63D0\u4EA4\u540E\u76F4\u4F20\u81F3 Aura \u670D\u52A1\u7AEF\u591A\u6A21\u6001\u5206\u6790\u3002",
    imageCropPreviewHint: "\u6E90\u56FE\u5B58\u5728\u9632\u76D7\u94FE\u6216\u8DE8\u57DF\u9650\u5236\uFF0C\u5DF2\u81EA\u52A8\u901A\u8FC7\u9AD8\u6E05\u89C6\u53E3\u622A\u53D6\u56FE\u7247\uFF08\u63D0\u4EA4\u540E\u76F4\u4F20 Aura \u5206\u6790\uFF09\u3002",
    screenshotPreviewHint: "\u8BE5\u9875\u9762\u65E0\u7EAF\u51C0\u6587\u5B57\u6B63\u6587\uFF0C\u5DF2\u81EA\u52A8\u622A\u53D6\u5F53\u524D\u53EF\u89C1\u753B\u9762\uFF0C\u63D0\u4EA4\u540E\u76F4\u4F20 Aura \u591A\u6A21\u6001\u5206\u6790\u3002",
    budgetKept: "{kept} / {orig} \u5B57",
    repaste: "\u6539\u7528\u7C98\u8D34",
    trimHeadBtn: "\u4FDD\u7559\u524D {limit} \u5B57",
    trimSectionBtn: "\u6309\u7AE0\u8282\u88C1\u526A",
    truncTxt: "\u8D85\u51FA\u4E0A\u9650\uFF0C\u8BF7\u9009\u62E9\u4FDD\u7559\u65B9\u5F0F",
    truncHeadDone: "\u5DF2\u4FDD\u7559\u524D\u6BB5",
    truncSecOk: "\u5DF2\u6309\u7AE0\u8282\u4FDD\u7559",
    truncSecOver: "\u4ECD\u8D85\u51FA {over} \u5B57\uFF0C\u8BF7\u53D6\u6D88\u90E8\u5206\u7AE0\u8282",
    warnCrossOrigin: "\u5DF2\u8DF3\u8FC7 {n} \u4E2A\u8DE8\u6E90 iframe\uFF08activeTab \u6743\u9650\u8FB9\u754C\uFF09\u3002",
    warnVirtualScroll: "\u68C0\u6D4B\u5230\u52A8\u6001\u6EDA\u52A8\u5185\u5BB9\uFF0C\u53EF\u80FD\u672A\u6293\u5168\u3002",
    warnShortContent: "\u6293\u53D6\u6B63\u6587\u8F83\u77ED\uFF08\u53EF\u80FD\u4E3A\u767B\u5F55\u5899\u6216 SPA\uFF09\uFF0C\u5EFA\u8BAE\u7C98\u8D34\u8865\u5145\u3002",
    warnCanvasReader: "\u68C0\u6D4B\u5230 {n} \u4E2A\u5927\u5C3A\u5BF8 Canvas \u753B\u5E03\uFF08\u5982\u5728\u7EBF\u6587\u5E93/PPT/PDF \u9605\u8BFB\u5668\uFF09\uFF0C\u6B63\u6587\u53EF\u80FD\u65E0\u6CD5\u901A\u8FC7\u6587\u5B57\u63D0\u53D6\u3002",
    warnLowSignal: "\u6293\u53D6\u5185\u5BB9\u7591\u4F3C\u4E3B\u8981\u4E3A\u5BFC\u822A\u6807\u7B7E\u3001\u80F6\u56CA\u6216\u6392\u7248\u788E\u7247\uFF08\u5E76\u975E\u6B63\u6587\uFF09\uFF0C\u8BF7\u5148\u6838\u5BF9\u9884\u89C8\u518D\u63D0\u4EA4\u3002",
    captureViewportBtn: "\u622A\u53D6\u5F53\u524D\u53EF\u89C1\u753B\u9762\u5206\u6790",
    toastLowSignal: "\u5185\u5BB9\u7591\u4F3C\u4E3A\u5BFC\u822A/\u80F6\u56CA\u788E\u7247\uFF0C\u5DF2\u5C55\u5F00\u9884\u89C8\u4F9B\u6838\u5BF9",
    toastCanvasReader: "\u7591\u4F3C Canvas \u5728\u7EBF\u9605\u8BFB\u5668\uFF0C\u5DF2\u5C55\u5F00\u9884\u89C8\uFF08\u53EF\u6539\u7528\u622A\u5C4F\u5206\u6790\uFF09",
    toastViewportCaptured: "\u5DF2\u81EA\u52A8\u622A\u53D6\u5F53\u524D\u753B\u9762\uFF08{size}\uFF09\uFF0C\u8BF7\u9009\u62E9\u7814\u7A76\u89C6\u89D2",
    infoShadowDom: "\u5DF2\u672C\u5730\u5C55\u5F00 {n} \u4E2A Shadow DOM \u8282\u70B9\u3002",
    s2Title: "\u60F3\u91CD\u70B9\u770B\u54EA\u65B9\u9762\uFF1F",
    s2Sub: "",
    customPh: "\u8F93\u5165\u60A8\u6700\u60F3\u641E\u6E05\u695A\u7684\u95EE\u9898\u2026",
    promptChips: ["\u6700\u5927\u98CE\u9669\u5728\u54EA\uFF1F", "\u6709\u54EA\u4E9B\u9690\u542B\u5047\u8BBE\uFF1F", "\u503C\u4E0D\u503C\u5F97\u7ACB\u523B\u505A\uFF1F"],
    discSum: "\u4EC5\u4F20 \u2264{limit} \u5B57 \u2192 aura.x2-agents.com",
    discSumFile: "\u4EC5\u4F20 {size} \u2192 aura.x2-agents.com",
    discRows: [
      ["\u4F20\u8F93\u8303\u56F4", "\u4EC5\u4E0A\u65B9\u9884\u89C8\u6B63\u6587 + \u6240\u9009\u7814\u7A76\u89C6\u89D2", false],
      ["\u63A5\u6536\u7AEF\u70B9", "HTTPS \u2192 aura.x2-agents.com", true],
      ["\u4EA4\u4ED8\u8BA1\u8D39", "\u7EA6 10\u201320 \u5206\u949F\u9001\u8FBE\u90AE\u7BB1 \xB7 \u5F02\u5E38\u81EA\u52A8\u8FD4\u70B9", false],
      ["\u6570\u636E\u4E3B\u6743", "\u968F\u65F6\u4E00\u952E\u6C38\u4E45\u9500\u6BC1\u539F\u6587\u4E0E\u7B80\u62A5", false]
    ],
    deliverTo: "\u9001\u8FBE\uFF1A{email}",
    quota: "\u6D88\u8017 1 \u70B9 \xB7 \u4F59 {n} \u70B9",
    unauthLine: "\u672A\u767B\u5F55 \xB7 \u63D0\u4EA4\u65F6\u9A8C\u8BC1\u8D26\u53F7",
    signInNow: "\u7ACB\u5373\u767B\u5F55",
    authWaitingTxt: "\u5DF2\u6253\u5F00 Google \u767B\u5F55\uFF0C\u5B8C\u6210\u540E\u81EA\u52A8\u6062\u590D\u8349\u7A3F",
    authCheckNow: "\u6211\u5DF2\u767B\u5F55",
    authCancelBtn: "\u53D6\u6D88\u7B49\u5F85",
    introHeading: "\u5F00\u5934\u5185\u5BB9",
    lblPasteInput: "\u7C98\u8D34\u9700\u8981\u5206\u6790\u7684\u6587\u5B57\u5185\u5BB9",
    lblLocalFileInput: "\u9009\u62E9\u672C\u5730\u56FE\u7247\u6216 PDF \u6587\u4EF6",
    lblCustomInput: "\u8F93\u5165\u81EA\u5B9A\u4E49\u7814\u7A76\u95EE\u9898",
    lblFollowupInput: "\u8F93\u5165\u514D\u8D39\u8FFD\u95EE\u5185\u5BB9",
    s2Cta: "\u5F00\u59CB\u6DF1\u5EA6\u5206\u6790",
    s2CtaChecking: "\u6B63\u5728\u6838\u5BF9\u95EE\u9898\u4E0E\u8D44\u6599\u2026",
    s2CtaSubmitting: "\u6B63\u5728\u6821\u9A8C\u5E76\u4E0A\u4F20\u2026",
    intakeIncompleteTitle: "\u8D44\u6599\u6216\u95EE\u9898\u53EF\u80FD\u4E0D\u591F\u5177\u4F53",
    intakeSupplementBtn: "\u53BB\u8865\u5145\u80CC\u666F / \u95EE\u9898",
    intakeForceBtn: "\u4ECD\u8981\u63D0\u4EA4\uFF08\u6263 1 \u70B9\uFF09",
    intakeRejectTitle: "\u672C\u6B21\u8BF7\u6C42\u65E0\u9700\u6DF1\u5EA6\u63A8\u7406\uFF08\u672A\u6263\u70B9\uFF09",
    intakeRejectNote: "\u672A\u6D88\u8017\u6DF1\u5EA6\u63A8\u7406\u989D\u5EA6\uFF0C\u4FEE\u6539\u95EE\u9898\u540E\u53EF\u91CD\u65B0\u63D0\u4EA4\u3002",
    intakeEditBtn: "\u4FEE\u6539\u95EE\u9898",
    progBack: "\u4EFB\u52A1\u8BB0\u5F55",
    progRunning: "{time}",
    progQueued: "\u6392\u961F \xB7 {time}",
    progFailed: "\u5F02\u5E38\u7ED3\u675F",
    progCancelled: "\u5DF2\u53D6\u6D88",
    progTitle: "\u6B63\u5728\u751F\u6210\u524D\u6CBF\u7B80\u62A5",
    progTitleFailed: "\u4EFB\u52A1\u672A\u80FD\u5B8C\u6210",
    progTitleCancelled: "\u4EFB\u52A1\u5DF2\u53D6\u6D88",
    progSubWithEmail: "\u53EF\u5173\u95ED\u9762\u677F \xB7 \u5B8C\u6210\u540E\u53D1\u9001\u81F3 {email}",
    progSubGeneric: "\u53EF\u5173\u95ED\u9762\u677F \xB7 \u5B8C\u6210\u540E\u90AE\u4EF6\u9001\u8FBE",
    progFailedRefund: "\u7CFB\u7EDF\u5F02\u5E38\u5DF2\u81EA\u52A8\u8FD4\u70B9\uFF0C\u53EF\u653E\u5FC3\u91CD\u65B0\u63D0\u4EA4\u3002",
    progNew: "\u518D\u5206\u6790\u4E00\u9875",
    progRefresh: "\u5237\u65B0\u8FDB\u5EA6",
    progCancelAsk: "\u53D6\u6D88\u5E76\u9500\u6BC1\u6B64\u4EFB\u52A1",
    progNoCancelHint: "\u63A8\u7406\u5DF2\u542F\u52A8\uFF0C\u5B8C\u6210\u540E\u53EF\u4E00\u952E\u9500\u6BC1\u3002",
    progDangerCopy: "\u5C06\u7ACB\u5373\u4E2D\u6B62\u5206\u6790\u5E76\u6C38\u4E45\u5220\u9664\u5DF2\u4E0A\u4F20\u7684\u539F\u6587\uFF0C\u989D\u5EA6\u6309\u89C4\u5219\u5904\u7406\u3002",
    progCancelNo: "\u4FDD\u7559\u4EFB\u52A1",
    progCancelYes: "\u786E\u8BA4\u9500\u6BC1",
    stages: [
      { title: "\u539F\u6587\u52A0\u5BC6\u63A5\u6536", desc: "\u5DF2\u5B8C\u6210\u6821\u9A8C\u4E0E\u8131\u654F\u5207\u7247" },
      { title: "\u6DF1\u5EA6\u62C6\u89E3\u4E0E\u4EA4\u53C9\u68C0\u7D22", desc: "\u6B63\u5728\u6838\u5BF9\u80CC\u666F\u6570\u636E\u4E0E\u5BF9\u6807\u6848\u4F8B" },
      { title: "\u601D\u7EF4\u53D1\u6563\u4E0E\u76F2\u70B9\u53CD\u8BC1", desc: "\u6784\u5EFA\u53CD\u4F8B\u4E0E\u4E8C\u9636\u5F71\u54CD\u63A8\u6F14" },
      { title: "\u6392\u7248\u7B80\u62A5\u5E76\u53D1\u9001\u90AE\u4EF6", desc: "\u5373\u5C06\u9001\u8FBE\u90AE\u7BB1\u5E76\u4EAE\u8D77\u5FBD\u6807" }
    ],
    jobsTitle: "\u4EFB\u52A1\u4E0E\u62A5\u544A",
    back: "\u8FD4\u56DE",
    groupRunning: "\u8FDB\u884C\u4E2D \xB7 {n}",
    groupDone: "\u5DF2\u5B8C\u6210 \xB7 {n}",
    syncNoteEmail: "\u5386\u53F2\u7B80\u62A5\u5DF2\u540C\u6B65\u81F3\u8D26\u6237\u90AE\u7BB1 {email}",
    syncNoteGuest: "\u767B\u5F55 Google \u8D26\u6237\u540E\u53EF\u8DE8\u8BBE\u5907\u540C\u6B65\u5386\u53F2\u7B80\u62A5",
    tagRunning: "\u7814\u7A76\u4E2D",
    tagQueued: "\u6392\u961F\u4E2D",
    tagDone: "\u5DF2\u5B8C\u6210",
    tagPurged: "\u5DF2\u9500\u6BC1",
    tagError: "\u5F02\u5E38",
    tagCancelled: "\u5DF2\u53D6\u6D88",
    emptyTitle: "\u6682\u65E0\u7814\u7A76\u8BB0\u5F55",
    emptyDesc: "\u4ECE\u5F53\u524D\u9875\u9762\u6216\u7C98\u8D34\u4E00\u6BB5\u6587\u5B57\u5F00\u59CB\u4F60\u7684\u7B2C\u4E00\u4EFD\u524D\u6CBF\u7B80\u62A5\u3002",
    emptyCta: "\u5F00\u59CB\u7B2C\u4E00\u6B21\u7814\u7A76 \u2192",
    copy: "\u590D\u5236 .md",
    exp: "\u5BFC\u51FA .md",
    openWeb: "\u7F51\u9875\u7248 \u2197",
    useSampleFlow: "\u7528\u8FD9\u4E2A\u89C6\u89D2\u5206\u6790\u5F53\u524D\u9875\u9762",
    followupEyebrow: "7 \u5929\u5185 1 \u6B21\u514D\u8D39\u8FFD\u95EE",
    followupExpire: "\u622A\u6B62 {date}",
    followupPlaceholder: "\u57FA\u4E8E\u8FD9\u4EFD\u7B80\u62A5\u63D0\u51FA 1 \u4E2A\u6DF1\u5165\u8FFD\u95EE\uFF080 \u6263\u70B9\uFF09\u2026",
    followupSubmit: "\u514D\u8D39\u63D0\u4EA4\u8FFD\u95EE",
    followupReasons: {
      already_used: "\u672C\u62A5\u544A\u5DF2\u4F7F\u7528\u8FC7\u514D\u8D39\u8FFD\u95EE\u3002",
      daily_limit_reached: "\u4ECA\u65E5\u514D\u8D39\u8FFD\u95EE\u989D\u5EA6\u5DF2\u7528\u4E8E\u5176\u4ED6\u62A5\u544A\uFF0C\u8D44\u683C\u5DF2\u4FDD\u7559\u3002",
      expired: "7 \u5929\u514D\u8D39\u8FFD\u95EE\u7A97\u53E3\u5DF2\u8FC7\u671F\u3002",
      purged: "\u539F\u62A5\u544A\u5DF2\u9500\u6BC1\uFF0C\u8FFD\u95EE\u8D44\u683C\u5931\u6548\u3002",
      auth_required: "\u8BF7\u767B\u5F55\u540E\u4F7F\u7528\u8FFD\u95EE\u529F\u80FD\u3002"
    },
    purge: "\u6C38\u4E45\u9500\u6BC1\u6B64\u62A5\u544A\u4E0E\u539F\u6587",
    purgeConfirmCopy: "\u786E\u8BA4\u540E\u5C06\u6C38\u4E45\u5220\u9664\u670D\u52A1\u5668\u539F\u6587\u4E0E\u672C\u4EFD\u7B80\u62A5\uFF0C\u64CD\u4F5C\u4E0D\u53EF\u64A4\u9500\u3002",
    cancel: "\u53D6\u6D88",
    purgeYes: "\u6C38\u4E45\u9500\u6BC1",
    paywallTitle: "\u53EF\u7528\u6B21\u6570\u4E0D\u8DB3",
    paywallSub: "\u9884\u89C8\u4E0E\u89C6\u89D2\u5DF2\u4FDD\u7559\uFF0C\u9009\u62E9\u4EE5\u4E0B\u4EFB\u4E00\u65B9\u5F0F\u7EE7\u7EED\uFF1A",
    packIntroLabel: "\u4F53\u9A8C\u5305 \xB7 3 \u6B21\u6DF1\u5EA6\u7B80\u62A5",
    packIntroUnit: "$1.66 / \u6B21 \xB7 \u65B0\u5BA2\u9650\u8D2D 1 \u6B21",
    packIntroUsed: "\u5DF2\u4F7F\u7528\u65B0\u5BA2\u4F53\u9A8C\u5305\u8D44\u683C",
    packStdLabel: "\u6807\u51C6\u5305 \xB7 15 \u6B21\u6DF1\u5EA6\u7B80\u62A5",
    packStdUnit: "$1.33 / \u6B21",
    packGuarantee: "\u62D2\u6536 0 \u6263\u70B9 \xB7 \u5F02\u5E38\u81EA\u52A8\u8FD4\u70B9",
    orLabel: "\u6216",
    btnFreeDraw: "\u53C2\u52A0\u6BCF\u65E5 10 \u4EFD\u514D\u8D39\u62BD\u5956",
    btnFreeDrawDone: "\u4ECA\u65E5\u5DF2\u62BD\u5956\uFF0C\u660E\u65E5\u53EF\u518D\u6765",
    close: "\u5173\u95ED",
    notifyTitle: "\u684C\u9762\u5B8C\u6210\u63D0\u9192\uFF08\u53EF\u9009\u6743\u9650\uFF09",
    fPrivacy: "\u9690\u79C1\u653F\u7B56",
    fTerms: "\u6761\u6B3E",
    fRefund: "\u9000\u6B3E\u8BF4\u660E",
    toastCaptured: "\u5DF2\u63D0\u53D6 {n} \u5B57\uFF0C\u8BF7\u9009\u62E9\u7814\u7A76\u89C6\u89D2",
    toastCapturedSelection: "\u5DF2\u63D0\u53D6\u9009\u533A {n} \u5B57\uFF0C\u8BF7\u9009\u62E9\u7814\u7A76\u89C6\u89D2",
    toastImageLoaded: "\u5DF2\u8F7D\u5165\u56FE\u7247\uFF08{size}\uFF09\uFF0C\u8BF7\u9009\u62E9\u7814\u7A76\u89C6\u89D2",
    toastImageCropped: "\u6E90\u56FE\u9632\u76D7\u94FE/\u8DE8\u57DF\uFF0C\u5DF2\u81EA\u52A8\u9AD8\u6E05\u622A\u53D6\uFF08{size}\uFF09",
    toastPdfLoaded: "\u5DF2\u8F7D\u5165 PDF\uFF08{size}\uFF09\uFF0C\u8BF7\u9009\u62E9\u7814\u7A76\u89C6\u89D2",
    errUnsupportedFile: "\u4EC5\u652F\u6301 {exts} \u683C\u5F0F\u7684\u6587\u4EF6\u3002",
    errFileTooLarge: "\u6587\u4EF6\u8D85\u8FC7\u5355\u6587\u4EF6\u4E0A\u9650\uFF08\u6700\u5927 {max}\uFF09\u3002",
    errEmptyFile: "\u6587\u4EF6\u5185\u5BB9\u4E3A\u7A7A\uFF0C\u65E0\u6CD5\u63D0\u4EA4\u3002",
    errFetchMedia: "\u65E0\u6CD5\u76F4\u63A5\u8BFB\u53D6\u8BE5\u8D44\u6E90\uFF08\u53EF\u80FD\u5B58\u5728\u9632\u76D7\u94FE\u6216\u8DE8\u57DF\u9650\u5236\uFF09\u3002\u8BF7\u4FDD\u5B58\u540E\u7528\u4E0B\u65B9\u300C\u5BFC\u5165\u672C\u5730\u56FE\u7247 / PDF\u300D\u4E0A\u4F20\u3002",
    toastCaptureTimeout: "\u9875\u9762\u4ECD\u5728\u6301\u7EED\u52A0\u8F7D\uFF08\u5982\u5B9E\u65F6\u884C\u60C5/\u5E7F\u544A\u811A\u672C\uFF09\uFF0C\u63D0\u53D6\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u6216\u6539\u7528\u7C98\u8D34\u6587\u5B57\u3002",
    toastPasteLoaded: "\u5DF2\u8F7D\u5165 {n} \u5B57\uFF0C\u8BF7\u9009\u62E9\u7814\u7A76\u89C6\u89D2",
    toastPasteEmpty: "\u8BF7\u5148\u7C98\u8D34\u6587\u5B57\u5185\u5BB9",
    toastSubmitted: "\u5DF2\u63D0\u4EA4\uFF0C\u7EA6 10\u201320 \u5206\u949F\u9001\u8FBE\u90AE\u7BB1",
    toastDraftNoAttachment: "\u6587\u5B57\u5DF2\u6062\u590D\uFF0C\u8BF7\u91CD\u65B0\u6DFB\u52A0\u9644\u4EF6",
    toastAuthTimeout: "\u767B\u5F55\u7B49\u5F85\u5DF2\u8D85\u65F6\uFF0C\u5B8C\u6210\u540E\u53EF\u70B9\u300C\u6211\u5DF2\u767B\u5F55\u300D\u7EE7\u7EED",
    toastPurgeFailed: "\u670D\u52A1\u5668\u9500\u6BC1\u5931\u8D25\uFF0C\u5DF2\u4FDD\u7559\u72B6\u6001\u4F9B\u91CD\u8BD5",
    purgeRetryHint: "\u5F85\u91CD\u8BD5\u9500\u6BC1",
    toastCopyFailed: "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u9009\u4E2D\u590D\u5236",
    toastActionFailed: "\u64CD\u4F5C\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
    errNetwork: "\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
    errTimeout: "\u8BF7\u6C42\u8D85\u65F6\uFF08\u8D85\u8FC7 20 \u79D2\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
    toastCopied: "\u5DF2\u590D\u5236 Markdown \u7B80\u62A5",
    toastExported: "\u5DF2\u5BFC\u51FA {name}",
    toastCancelled: "\u4EFB\u52A1\u5DF2\u53D6\u6D88\u5E76\u6E05\u7406",
    toastPurged: "\u5DF2\u6C38\u4E45\u9500\u6BC1\u62A5\u544A\u4E0E\u539F\u6587",
    toastAuthOk: "\u767B\u5F55\u6210\u529F\uFF0C\u8349\u7A3F\u5DF2\u6062\u590D",
    toastAuthPending: "\u5C1A\u672A\u68C0\u6D4B\u5230\u767B\u5F55\u72B6\u6001\uFF0C\u8BF7\u5728\u65B0\u6807\u7B7E\u9875\u5B8C\u6210",
    toastAuthorized: "\u5F53\u524D\u9875\u5DF2\u6388\u6743\uFF0C\u70B9\u51FB\u5206\u6790\u5373\u53EF\u63D0\u53D6",
    toastNotifyOn: "\u5DF2\u5F00\u542F\u684C\u9762\u5B8C\u6210\u63D0\u9192",
    toastNotifyOff: "\u5DF2\u5173\u95ED\u684C\u9762\u5B8C\u6210\u63D0\u9192",
    toastNotifyDenied: "\u672A\u6388\u4E88\u901A\u77E5\u6743\u9650\uFF0C\u4ECD\u53EF\u901A\u8FC7\u5FBD\u6807\u548C\u90AE\u7BB1\u63A5\u6536",
    toastFollowupSent: "\u514D\u8D39\u8FFD\u95EE\u5DF2\u63D0\u4EA4\uFF0C\u5B8C\u6210\u540E\u90AE\u4EF6\u901A\u77E5",
    toastSampleApplied: "\u5DF2\u5957\u7528\u300C{lens}\u300D\u89C6\u89D2",
    toastCheckoutOpen: "\u5DF2\u5728\u65B0\u6807\u7B7E\u9875\u6253\u5F00\u652F\u4ED8\u9875\uFF0C\u5B8C\u6210\u540E\u56DE\u6765\u70B9\u63D0\u4EA4",
    toastDrawWon: "\u606D\u559C\u62BD\u4E2D 1 \u6B21\u514D\u8D39\u6DF1\u5EA6\u7B80\u62A5\uFF01",
    toastDrawAlready: "\u60A8\u5DF2\u9886\u53D6\u8FC7\u514D\u8D39\u540D\u989D\uFF0C\u53EF\u9009 $4.99 \u4F53\u9A8C\u5305",
    toastDrawMiss: "\u4ECA\u65E5\u672A\u4E2D\uFF08\u4FDD\u7559\u8D44\u683C\uFF0C\u660E\u65E5\u53EF\u518D\u8BD5\uFF09",
    secHeadingDeep: "01 \u6DF1\u5EA6\u7406\u89E3",
    secHeadingLateral: "02 \u601D\u7EF4\u6269\u6563",
    secHeadingRisk: "03 \u98CE\u9669\u4E0E\u76F2\u70B9",
    unitCharShort: "{n}\u5B57",
    justNow: "\u521A\u521A",
    timeAgoMin: "{n} \u5206\u949F\u524D",
    timeAgoHour: "{n} \u5C0F\u65F6\u524D"
  },
  en: {
    langToggle: "\u4E2D",
    themeToDark: "Switch to dark ink theme",
    themeToLight: "Switch to light paper theme",
    jobsBtn: "History",
    statusPillReady: "Ready",
    statusPillRunning: "Running \xB7 {n}",
    s1Eyebrow: "",
    s1Kicker: "This page",
    heroBigNum: "10\u201320 min",
    heroConnector: "to",
    heroBigMain: "A Frontier Brief",
    s1Note: "Runs asynchronously \xB7 safe to close panel",
    s1Punch: "More than a summary",
    s1Pillars: ["Deep Insight", "Lateral Thinking", "Risks & Blind Spots"],
    restrictedTxt: 'Protected browser page. Use "Paste text instead".',
    localPdfHint: "Local PDF \u2014 import it below instead",
    notAuthTxt: "This tab needs access. Click the Aura icon again, or paste text.",
    permDeniedTxt: "Read permission denied. Click Analyze again, or paste text.",
    readyTxt: "Zero access until click",
    readyRestrictedTxt: "",
    s1CtaPage: "Analyze this page",
    s1CtaPasteFallback: "Paste text instead",
    s1CtaCapturing: "Capturing text\u2026",
    capturingMedia: "Loading file\u2026",
    pasteBtn: "Paste text instead",
    importLocalBtn: "Or import local image / PDF",
    pastePh: "Paste any article, proposal, or competitor page\u2026",
    fillSample: "Insert sample",
    samplePasteText: "In Q3 we plan to migrate from 4 seat-based tiers to 2 credit tiers ($19 Starter / $79 Team) with a 2-week cutover to lift free-to-paid conversion from 2.4% to 4.5% within 60 days.",
    clear: "Clear",
    usePaste: "Continue with text",
    sampleBtn: "Example brief",
    trustLine: "No access to your websites until you click",
    backS1: "Back",
    kindPage: "Web article",
    kindPaste: "Pasted text",
    kindSelection: "Page selection",
    kindImage: "Web image",
    kindScreenshot: "Page screenshot",
    kindPdf: "PDF document",
    kindLocalImage: "Local image",
    kindLocalPdf: "Local PDF",
    recaptureFull: "Capture full page",
    metaChars: "{n} chars \u25BE",
    budgetLbl: "{pct}% of single-run limit",
    budgetFileLbl: "File size {size} / max {max} ({pct}%)",
    pdfPreviewHint: "The PDF binary will be uploaded directly to Aura on submit for server-side parsing.",
    imagePreviewHint: "The image binary will be uploaded directly to Aura on submit for multimodal analysis.",
    imageCropPreviewHint: "Source image blocks direct download (hotlink/CORS). Captured automatically via high-res viewport crop.",
    screenshotPreviewHint: "No clean article text detected \u2014 automatically captured the visible page for multimodal analysis.",
    budgetKept: "{kept} / {orig} chars",
    repaste: "Paste instead",
    trimHeadBtn: "Keep first {limit}",
    trimSectionBtn: "Trim by section",
    truncTxt: "Over limit \u2014 choose how to trim",
    truncHeadDone: "Keeping first section",
    truncSecOk: "Keeping selected sections",
    truncSecOver: "{over} chars over \u2014 uncheck sections",
    warnCrossOrigin: "Skipped {n} cross-origin iframe(s) (activeTab boundary).",
    warnVirtualScroll: "Dynamic/virtual scrolling detected; content may be incomplete.",
    warnShortContent: "Extracted text is short (possible login wall or SPA). Consider pasting manually.",
    warnCanvasReader: "Detected {n} large Canvas surface(s) (e.g. online doc/PPT/PDF viewer); body text may not be extractable.",
    warnLowSignal: "Extracted text looks mostly like nav pills, labels, or layout fragments \u2014 check the preview before submitting.",
    captureViewportBtn: "Capture visible screen instead",
    toastLowSignal: "Looks like nav pills/UI chrome \u2014 preview expanded for review",
    toastCanvasReader: "Canvas reader detected \u2014 preview expanded (try screen capture)",
    toastViewportCaptured: "Captured current view ({size}) \u2014 pick an angle",
    infoShadowDom: "Flattened {n} local Shadow DOM root(s).",
    s2Title: "What should we focus on?",
    s2Sub: "",
    customPh: "Type the question you want answered\u2026",
    promptChips: ["Biggest risk?", "Hidden assumptions?", "Worth building?"],
    discSum: "\u2264{limit} chars \u2192 aura.x2-agents.com",
    discSumFile: "\u2264{size} \u2192 aura.x2-agents.com",
    discRows: [
      ["Scope", "Previewed text + chosen angle only", false],
      ["Endpoint", "HTTPS \u2192 aura.x2-agents.com", true],
      ["Delivery", "Email in 10\u201320 min \xB7 auto-refund on error", false],
      ["Control", "One-click permanent purge anytime", false]
    ],
    deliverTo: "To: {email}",
    quota: "Uses 1 credit \xB7 {n} left",
    unauthLine: "Not signed in \xB7 verified on submit",
    signInNow: "Sign in",
    authWaitingTxt: "Google sign-in opened \u2014 draft restores automatically",
    authCheckNow: "I've signed in",
    authCancelBtn: "Cancel",
    introHeading: "Opening",
    lblPasteInput: "Paste text to analyze",
    lblLocalFileInput: "Choose local image or PDF file",
    lblCustomInput: "Enter custom research question",
    lblFollowupInput: "Enter free follow-up question",
    s2Cta: "Start deep analysis",
    s2CtaChecking: "Checking question & context\u2026",
    s2CtaSubmitting: "Checking & uploading\u2026",
    intakeIncompleteTitle: "Context or question may be too thin",
    intakeSupplementBtn: "Add context / question",
    intakeForceBtn: "Submit anyway (1 credit)",
    intakeRejectTitle: "Precheck declined (0 credits used)",
    intakeRejectNote: "No deep-research credit was spent. Edit your question and try again.",
    intakeEditBtn: "Edit question",
    progBack: "History",
    progRunning: "{time}",
    progQueued: "Queued \xB7 {time}",
    progFailed: "Failed",
    progCancelled: "Cancelled",
    progTitle: "Building your Frontier Brief",
    progTitleFailed: "Review could not finish",
    progTitleCancelled: "Review cancelled",
    progSubWithEmail: "Safe to close \xB7 emailed to {email}",
    progSubGeneric: "Safe to close \xB7 emailed when ready",
    progFailedRefund: "System error \u2014 1 credit has been automatically refunded.",
    progNew: "Analyze another",
    progRefresh: "Refresh",
    progCancelAsk: "Cancel & purge this run",
    progNoCancelHint: "Running \u2014 purge available once delivered.",
    progDangerCopy: "This cancels the run and permanently removes uploaded source text.",
    progCancelNo: "Keep running",
    progCancelYes: "Confirm purge",
    stages: [
      { title: "Encrypted receipt", desc: "Validated & segmented cleanly" },
      { title: "Deep read & cross-check", desc: "Comparing claims against benchmarks" },
      { title: "Lateral & blind-spot audit", desc: "Testing counter-examples & 2nd-order effects" },
      { title: "Typeset & email delivery", desc: "Arriving soon with badge alert" }
    ],
    jobsTitle: "History & Briefs",
    back: "Back",
    groupRunning: "Running \xB7 {n}",
    groupDone: "Completed \xB7 {n}",
    syncNoteEmail: "All briefs stay synced to {email}",
    syncNoteGuest: "Sign in with Google to sync briefs across devices",
    tagRunning: "Running",
    tagQueued: "Queued",
    tagDone: "Done",
    tagPurged: "Purged",
    tagError: "Failed",
    tagCancelled: "Cancelled",
    emptyTitle: "No briefs yet",
    emptyDesc: "Analyze the current page or paste text to generate your first Frontier Brief.",
    emptyCta: "Start first research \u2192",
    copy: "Copy .md",
    exp: "Export .md",
    openWeb: "Web view \u2197",
    useSampleFlow: "Analyze this page with this angle",
    followupEyebrow: "1 free follow-up within 7 days",
    followupExpire: "Expires {date}",
    followupPlaceholder: "Ask 1 follow-up grounded in this brief (0 credits)\u2026",
    followupSubmit: "Submit free follow-up",
    followupReasons: {
      already_used: "This brief has already used its free follow-up.",
      daily_limit_reached: "Today's free follow-up was used on another brief. Eligibility kept.",
      expired: "The 7-day free follow-up window has expired.",
      purged: "Brief was purged; follow-up is unavailable.",
      auth_required: "Please sign in to submit a follow-up."
    },
    purge: "Permanently purge brief & source",
    purgeConfirmCopy: "This permanently deletes the brief and source text from our servers.",
    cancel: "Cancel",
    purgeYes: "Purge forever",
    paywallTitle: "Out of credits",
    paywallSub: "Your preview and angle are saved. Pick an option to continue:",
    packIntroLabel: "Intro Pack \xB7 3 Deep Briefs",
    packIntroUnit: "$1.66 / brief \xB7 1 per account",
    packIntroUsed: "Intro pack already used",
    packStdLabel: "Standard Pack \xB7 15 Deep Briefs",
    packStdUnit: "$1.33 / brief",
    packGuarantee: "0 credits on rejection \xB7 auto-refund",
    orLabel: "or",
    btnFreeDraw: "Enter daily free draw (10 winners/day)",
    btnFreeDrawDone: "Already drawn today \u2014 try tomorrow",
    close: "Close",
    notifyTitle: "Desktop completion alerts (optional permission)",
    fPrivacy: "Privacy",
    fTerms: "Terms",
    fRefund: "Refunds",
    toastCaptured: "Captured {n} chars \u2014 pick an angle",
    toastCapturedSelection: "Captured {n} selected chars \u2014 pick an angle",
    toastImageLoaded: "Loaded image ({size}) \u2014 pick an angle",
    toastImageCropped: "Captured cross-origin image via HD crop ({size})",
    toastPdfLoaded: "Loaded PDF ({size}) \u2014 pick an angle",
    errUnsupportedFile: "Only {exts} files are supported.",
    errFileTooLarge: "File exceeds the per-file limit (max {max}).",
    errEmptyFile: "File is empty and cannot be uploaded.",
    errFetchMedia: 'Could not read this media directly (possible hotlink or CORS block). Save it and use "Or import local image / PDF" below.',
    toastCaptureTimeout: "Page is still loading heavy scripts/frames (extraction timed out). Retry in a moment or paste text instead.",
    toastPasteLoaded: "Loaded {n} chars \u2014 pick an angle",
    toastPasteEmpty: "Paste text first",
    toastSubmitted: "Submitted \u2014 arriving in 10\u201320 min",
    toastDraftNoAttachment: "Text restored \u2014 please re-attach your file",
    toastAuthTimeout: `Sign-in watch timed out \u2014 click "I've signed in" when done`,
    toastPurgeFailed: "Server purge failed \u2014 kept locally for retry",
    purgeRetryHint: "Purge retry needed",
    toastCopyFailed: "Copy failed \u2014 please copy manually",
    toastActionFailed: "Action failed \u2014 please try again",
    errNetwork: "Network error \u2014 please try again",
    errTimeout: "Request timed out (>20s) \u2014 please try again",
    toastCopied: "Copied Markdown brief",
    toastExported: "Exported {name}",
    toastCancelled: "Run cancelled",
    toastPurged: "Brief & source permanently purged",
    toastAuthOk: "Signed in \u2014 draft restored",
    toastAuthPending: "Sign-in not detected yet; finish in the new tab",
    toastAuthorized: "Tab authorized \u2014 click Analyze to capture",
    toastNotifyOn: "Desktop alerts enabled",
    toastNotifyOff: "Desktop alerts disabled",
    toastNotifyDenied: "Permission declined; badge & email still work",
    toastFollowupSent: "Free follow-up submitted; email will follow",
    toastSampleApplied: 'Applied "{lens}" angle',
    toastCheckoutOpen: "Checkout opened in a new tab. Return and submit once done.",
    toastDrawWon: "Won 1 free deep brief!",
    toastDrawAlready: "Free trial already claimed. Try the $4.99 Intro Pack.",
    toastDrawMiss: "Not selected today (eligibility kept for tomorrow).",
    secHeadingDeep: "01 Deep Insight",
    secHeadingLateral: "02 Lateral Thinking",
    secHeadingRisk: "03 Risks & Blind Spots",
    unitCharShort: "{n}c",
    justNow: "Just now",
    timeAgoMin: "{n}m ago",
    timeAgoHour: "{n}h ago"
  }
});
function t(lang, key, vars = {}) {
  const dict = UI_STRINGS[lang === "zh" ? "zh" : "en"] || UI_STRINGS.en;
  const tpl = dict[key] ?? UI_STRINGS.en[key] ?? key;
  if (typeof tpl !== "string") return tpl;
  return tpl.replace(/\{(\w+)\}/g, (_m, k) => vars[k] !== void 0 ? String(vars[k]) : "");
}

// src/lib/markdown-render.js
function appendInline(parent, text, doc) {
  const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match;
  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parent.appendChild(doc.createTextNode(text.slice(lastIndex, match.index)));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      const strong = doc.createElement("strong");
      strong.textContent = token.slice(2, -2);
      parent.appendChild(strong);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      const code = doc.createElement("code");
      code.textContent = token.slice(1, -1);
      parent.appendChild(code);
    } else if (token.startsWith("[")) {
      const m = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (m) {
        const a = doc.createElement("a");
        a.textContent = m[1];
        a.href = m[2];
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        parent.appendChild(a);
      } else {
        parent.appendChild(doc.createTextNode(token));
      }
    } else if (token.startsWith("*") && token.endsWith("*")) {
      const em = doc.createElement("em");
      em.textContent = token.slice(1, -1);
      parent.appendChild(em);
    }
    lastIndex = tokenRe.lastIndex;
  }
  if (lastIndex < text.length) {
    parent.appendChild(doc.createTextNode(text.slice(lastIndex)));
  }
}
function renderMarkdownToElement(container, markdown, doc = globalThis.document) {
  container.textContent = "";
  const lines = String(markdown || "").split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      i += 1;
      continue;
    }
    if (trimmed.startsWith("```")) {
      const buf = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        buf.push(lines[i]);
        i += 1;
      }
      i += 1;
      const pre = doc.createElement("pre");
      const code = doc.createElement("code");
      code.textContent = buf.join("\n");
      pre.appendChild(code);
      container.appendChild(pre);
      continue;
    }
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = Math.min(4, Math.max(2, hMatch[1].length + 1));
      const h = doc.createElement(`h${level}`);
      h.className = `md-h${hMatch[1].length}`;
      appendInline(h, hMatch[2], doc);
      container.appendChild(h);
      i += 1;
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      container.appendChild(doc.createElement("hr"));
      i += 1;
      continue;
    }
    if (/^\|.+\|\s*$/.test(trimmed) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1].trim())) {
      const wrap = doc.createElement("div");
      wrap.className = "md-table-wrap";
      const table = doc.createElement("table");
      const thead = doc.createElement("thead");
      const headRow = doc.createElement("tr");
      const parseRow = (rowLine) => rowLine.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      for (const cell of parseRow(trimmed)) {
        const th = doc.createElement("th");
        appendInline(th, cell, doc);
        headRow.appendChild(th);
      }
      thead.appendChild(headRow);
      table.appendChild(thead);
      const tbody = doc.createElement("tbody");
      i += 2;
      while (i < lines.length && /^\|.+\|\s*$/.test(lines[i].trim())) {
        const tr = doc.createElement("tr");
        for (const cell of parseRow(lines[i])) {
          const td = doc.createElement("td");
          appendInline(td, cell, doc);
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
        i += 1;
      }
      table.appendChild(tbody);
      wrap.appendChild(table);
      container.appendChild(wrap);
      continue;
    }
    if (trimmed.startsWith(">")) {
      const bq = doc.createElement("blockquote");
      const buf = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        buf.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      appendInline(bq, buf.join(" "), doc);
      container.appendChild(bq);
      continue;
    }
    if (/^[-*+]\s+/.test(trimmed)) {
      const ul = doc.createElement("ul");
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const li = doc.createElement("li");
        appendInline(li, lines[i].trim().replace(/^[-*+]\s+/, ""), doc);
        ul.appendChild(li);
        i += 1;
      }
      container.appendChild(ul);
      continue;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      const ol = doc.createElement("ol");
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const li = doc.createElement("li");
        appendInline(li, lines[i].trim().replace(/^\d+\.\s+/, ""), doc);
        ol.appendChild(li);
        i += 1;
      }
      container.appendChild(ol);
      continue;
    }
    const pBuf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s+|```|>|[-*+]\s+|\d+\.\s+|\|)/.test(lines[i].trim())) {
      pBuf.push(lines[i].trim());
      i += 1;
    }
    const p = doc.createElement("p");
    appendInline(p, pBuf.join(" "), doc);
    container.appendChild(p);
  }
}

// src/lib/sample-report.js
var SAMPLE_ZH = Object.freeze({
  id: "sample_pricing_cutover_zh",
  isSample: true,
  lensId: "risk",
  lens: "\u627E\u6F0F\u6D1E / \u770B\u98CE\u9669",
  domain: "docs.notion.so",
  readTime: "\u7EA6 3 \u5206\u949F",
  fullUrl: "https://aura.x2-agents.com/cases/wechat-minigame-0-to-1-teardown",
  title: "\u5B9A\u4EF7\u8FC1\u79FB\u5B58\u5728 3 \u4E2A\u9AD8\u6982\u7387\u6D41\u5931\u62D0\u70B9\uFF0C\u5EFA\u8BAE\u5148\u7070\u5EA6 10%",
  verdict: "\u6838\u5FC3\u5224\u65AD\uFF1A2 \u5468\u786C\u5207\u6362\u7A97\u53E3\u4F4E\u4F30\u4E86\u6708\u4ED8\u8001\u5BA2\u7684\u4EF7\u683C\u654F\u611F\u5EA6\uFF1B\u5728\u7F3A\u5C11\u7559\u5B58\u5206\u5C42\u8BC1\u636E\u524D\uFF0C\u4E0D\u5E94\u5168\u91CF\u4E0A\u7EBF\u79EF\u5206\u5305\u5B9A\u4EF7\u3002",
  deep: "\u65B9\u6848\u628A\u65E7 4 \u6863\u5E2D\u4F4D\u6539\u6210 2 \u6863\u79EF\u5206\u5305\uFF08$19 / $79\uFF09\uFF0C\u5374\u53EA\u6D4B\u7B97\u4E86\u65B0\u5BA2\u9996\u6708\u8F6C\u5316\uFF082.4% \u2192 4.5%\uFF09\uFF0C\u5FFD\u7565\u4E86\u5360 ARR 62% \u7684\u4F4E\u9891\u7EED\u8D39\u7FA4\u4F53\u7684\u5FC3\u7406\u951A\u70B9\u8FC1\u79FB\u6210\u672C\u3002",
  lateral: "\u53C2\u8003 Linear \u4E0E Loom \u7684\u5B9A\u4EF7\u8C03\u6574\u8F68\u8FF9\uFF0C\u771F\u6B63\u7684\u6536\u5165\u62D0\u70B9\u5F80\u5F80\u53D1\u751F\u5728\u6539\u7248\u540E\u7B2C 45\u201360 \u5929\uFF08\u8D26\u5355\u7B2C\u4E8C\u4E2A\u5468\u671F\uFF09\uFF0C\u800C\u975E\u4E0A\u7EBF\u9996\u4E24\u5468\u7684\u5C1D\u9C9C\u671F\u3002",
  riskTag: "\u9AD8\u98CE\u9669 \xB7 \u6D41\u5931\u62D0\u70B9",
  risk: "\u6587\u4E2D\u5F15\u7528\u300C65% \u514D\u8D39\u7528\u6237\u5728 14 \u5929\u5185\u89E6\u9876\u300D\u7F3A\u4E4F\u6D3B\u8DC3\u5EA6\u5206\u5C42\uFF1B\u82E5\u5927\u90E8\u5206\u89E6\u9876\u8005\u4E3A\u4E00\u6B21\u6027\u5BFC\u5165\u7528\u6237\uFF0C\u6536\u7D27\u989D\u5EA6\u53EA\u4F1A\u62AC\u9AD8\u5378\u8F7D\u7387\u800C\u975E\u4ED8\u8D39\u7387\u3002",
  actionTitle: "\u4E0B\u4E00\u6B65\u6700\u5C0F\u9A8C\u8BC1\u52A8\u4F5C",
  action: "\u4EC5\u5BF9 10% \u65B0\u6CE8\u518C\u7528\u6237\u7070\u5EA6 14 \u5929\uFF0C\u540C\u6B65\u4FDD\u7559\u8001\u5BA2\u539F\u4EF7\u7EED\u8D39 90 \u5929\uFF1B\u82E5\u8F6C\u5316\u7387\u4F4E\u4E8E 3.2% \u6216\u5BA2\u670D\u5DE5\u5355\u4E0A\u5347\u8D85\u8FC7 25%\uFF0C\u7ACB\u5373\u56DE\u6EDA\u3002"
});
var SAMPLE_EN = Object.freeze({
  id: "sample_pricing_cutover_en",
  isSample: true,
  lensId: "risk",
  lens: "Find flaws & risks",
  domain: "docs.notion.so",
  readTime: "~3 min read",
  fullUrl: "https://aura.x2-agents.com/cases/wechat-minigame-0-to-1-teardown",
  title: "3 high-probability churn triggers in the pricing cutover",
  verdict: "Verdict: A 2-week hard cutover underestimates monthly renewal price sensitivity. Do not roll out globally before cohort verification.",
  deep: "Replacing 4 seat tiers with 2 credit tiers ($19 / $79) models only new-user conversion (2.4% \u2192 4.5%), omitting switching friction for the low-frequency cohort representing 62% of ARR.",
  lateral: "Across comparable shifts at Linear and Loom, the real churn inflection appears at days 45\u201360 (second billing cycle), not during the first two weeks.",
  riskTag: "High risk \xB7 Churn cliff",
  risk: 'The cited "65% free cap-hit in 14 days" lacks cohort stratification. If driven by one-off importers, tighter caps inflate churn instead of paid conversion.',
  actionTitle: "Smallest next validation step",
  action: "Pilot with 10% of new signups for 14 days while grandfathering existing users for 90 days; roll back if conversion < 3.2% or tickets rise > 25%."
});

// src/lib/storage.js
var KEY_DRAFT = "aura_pending_draft_v1";
var KEY_JOBS = "aura_jobs_v1";
var KEY_LIMITS = "aura_limits_v1";
var KEY_SETTINGS = "aura_settings_v1";
var KEY_LARGE_EXTRACT = "aura_large_extract_v1";
function getStorageArea(areaName) {
  return globalThis.chrome?.storage?.[areaName] || null;
}
async function saveDraft(draft, now = Date.now()) {
  const session = getStorageArea("session");
  if (!session) return;
  const record = {
    ...draft,
    savedAt: now,
    expiresAt: now + DRAFT_TTL_MS
  };
  await session.set({ [KEY_DRAFT]: record });
}
async function loadDraft(now = Date.now()) {
  const session = getStorageArea("session");
  if (!session) return null;
  const data = await session.get(KEY_DRAFT);
  const record = data?.[KEY_DRAFT];
  if (!record) return null;
  if (Number(record.expiresAt || 0) <= now) {
    await session.remove(KEY_DRAFT);
    return null;
  }
  return record;
}
async function clearDraft() {
  const session = getStorageArea("session");
  if (!session) return;
  await session.remove(KEY_DRAFT);
}
async function loadLargeExtraction() {
  const session = getStorageArea("session");
  if (!session) return null;
  const data = await session.get(KEY_LARGE_EXTRACT);
  return data?.[KEY_LARGE_EXTRACT] || null;
}
async function clearLargeExtraction() {
  const session = getStorageArea("session");
  if (!session) return;
  await session.remove(KEY_LARGE_EXTRACT);
}
async function getJobs() {
  const local = getStorageArea("local");
  if (!local) return [];
  const data = await local.get(KEY_JOBS);
  const jobs = data?.[KEY_JOBS];
  return Array.isArray(jobs) ? jobs : [];
}
async function saveJobs(jobs) {
  const local = getStorageArea("local");
  if (!local) return;
  await local.set({ [KEY_JOBS]: jobs.slice(0, 30) });
}
async function upsertJob(jobPatch) {
  const jobs = await getJobs();
  const idx = jobs.findIndex((j) => j.job_id === jobPatch.job_id);
  let next;
  if (idx >= 0) {
    const cur = jobs[idx];
    const curRev = Number(cur.rev || 0);
    if (typeof jobPatch.expectedRev === "number" && curRev > jobPatch.expectedRev) {
      return jobs;
    }
    const { expectedRev: _unused, ...cleanPatch } = jobPatch;
    const updated = {
      ...cur,
      ...cleanPatch,
      rev: curRev + 1,
      localUpdatedAt: Date.now()
    };
    next = [...jobs];
    next[idx] = updated;
  } else {
    const { expectedRev: _unused, ...cleanPatch } = jobPatch;
    next = [
      {
        createdAt: Date.now(),
        localUpdatedAt: Date.now(),
        rev: 1,
        unreadDone: false,
        notified: false,
        ...cleanPatch
      },
      ...jobs
    ];
  }
  await saveJobs(next);
  return next;
}
async function sendJobsWriteMessage(msg, fallbackFn) {
  if (globalThis.chrome?.runtime?.sendMessage) {
    try {
      const res = await globalThis.chrome.runtime.sendMessage(msg);
      if (res && res.ok && Array.isArray(res.jobs)) {
        return res.jobs;
      }
    } catch {
    }
  }
  return fallbackFn();
}
function upsertJobViaSW(jobPatch) {
  return sendJobsWriteMessage({ type: "AURA_JOBS_UPSERT", jobPatch }, () => upsertJob(jobPatch));
}
function countActiveJobs(jobs) {
  return (jobs || []).filter((j) => ACTIVE_STATUSES.has(String(j.status || ""))).length;
}
async function getCachedLimits() {
  const local = getStorageArea("local");
  const fallback = {
    maxIdeaChars: DEFAULT_MAX_CHARS,
    fullExtractMaxChars: DEFAULT_MAX_CHARS,
    freeExtractMaxChars: 3600,
    effectiveMaxChars: DEFAULT_MAX_CHARS,
    tier2Enabled: true,
    tier2Exts: [".pdf", ".png", ".jpg", ".jpeg", ".webp"],
    maxBytesByExt: {
      ".pdf": 15728640,
      ".png": 5242880,
      ".jpg": 5242880,
      ".jpeg": 5242880,
      ".webp": 5242880
    },
    fetchedAt: 0
  };
  if (!local) return fallback;
  const data = await local.get(KEY_LIMITS);
  const stored = data?.[KEY_LIMITS];
  return stored && Number(stored.effectiveMaxChars) > 0 ? { ...fallback, ...stored } : fallback;
}
async function setCachedLimits(limits) {
  const local = getStorageArea("local");
  if (!local) return;
  await local.set({
    [KEY_LIMITS]: {
      ...limits,
      fetchedAt: Date.now()
    }
  });
}
async function getSettings() {
  const local = getStorageArea("local");
  const defaults = {
    lang: null,
    // null = auto-detect from browser locale (default "en" for non-zh)
    theme: null,
    // null = auto-follow prefers-color-scheme
    notifyEnabled: false
  };
  if (!local) return defaults;
  const data = await local.get(KEY_SETTINGS);
  return { ...defaults, ...data?.[KEY_SETTINGS] || {} };
}
async function updateSettings(patch) {
  const local = getStorageArea("local");
  if (!local) return patch;
  const cur = await getSettings();
  const next = { ...cur, ...patch };
  await local.set({ [KEY_SETTINGS]: next });
  return next;
}

// src/lib/text-utils.js
var RESTRICTED_PREFIXES = [
  "chrome://",
  "chrome-extension://",
  "chrome-search://",
  "chrome-untrusted://",
  "edge://",
  "about:",
  "devtools://",
  "view-source:",
  "file://"
];
var RESTRICTED_HOSTS = [
  "chrome.google.com/webstore",
  "chromewebstore.google.com"
];
function isRestrictedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { restricted: true, reason: "empty_url" };
  }
  const lower = rawUrl.trim().toLowerCase();
  for (const prefix of RESTRICTED_PREFIXES) {
    if (lower.startsWith(prefix)) {
      return { restricted: true, reason: prefix.replace(/:\/\/|:$/, "") };
    }
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { restricted: true, reason: parsed.protocol.replace(":", "") };
    }
    const hostPath = `${parsed.hostname}${parsed.pathname}`.toLowerCase();
    for (const blocked of RESTRICTED_HOSTS) {
      if (hostPath === blocked || hostPath.startsWith(`${blocked}/`)) {
        return { restricted: true, reason: "chrome_web_store" };
      }
    }
  } catch {
    return { restricted: true, reason: "invalid_url" };
  }
  return { restricted: false, reason: "" };
}
function analyzeMarkdownStructure(markdown) {
  const text = String(markdown || "");
  const lines = text.split(/\r?\n/);
  const outline = [];
  let inCode = false;
  let codeBlockCount = 0;
  let tableCount = 0;
  let inTable = false;
  let offset = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line.trim())) {
      if (!inCode) {
        inCode = true;
        codeBlockCount += 1;
      } else {
        inCode = false;
      }
      inTable = false;
      offset += line.length + 1;
      continue;
    }
    if (!inCode) {
      const hMatch = line.match(/^(#{1,3})\s+(.+?)\s*#*$/);
      if (hMatch) {
        outline.push({
          level: hMatch[1].length,
          text: hMatch[2].trim(),
          charOffset: offset
        });
        inTable = false;
      } else if (/^\|.+\|\s*$/.test(line.trim()) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1].trim())) {
        if (!inTable) {
          tableCount += 1;
          inTable = true;
        }
      } else if (!/^\|.+\|\s*$/.test(line.trim())) {
        inTable = false;
      }
    }
    offset += line.length + 1;
  }
  for (let i = 0; i < outline.length; i++) {
    const end = i + 1 < outline.length ? outline[i + 1].charOffset : text.length;
    outline[i].sectionChars = Math.max(0, end - outline[i].charOffset);
  }
  return { outline, tableCount, codeBlockCount };
}

// src/sidepanel.js
var $ = (id) => document.getElementById(id);
var SVG_NS = "http://www.w3.org/2000/svg";
var OPTIONAL_HOST_ORIGINS = ["https://*/*", "http://*/*"];
var KEY_PENDING_CONTEXT_ACTION = "aura_pending_context_action";
var AUTH_WATCH_TIMEOUT_MS = 5 * 60 * 1e3;
var lastHandledContextActionId = null;
var lastPaywallTrigger = null;
var authWatchStartedAt = 0;
var state = {
  lang: "en",
  theme: "light",
  // "light" | "dark"
  themePref: null,
  // null = follow system
  view: "step1",
  // "step1" | "step2" | "progress" | "jobs" | "report"
  prevView: "step1",
  restricted: false,
  restrictionReason: "",
  // "" | "restricted" | "not_auth" | "perm_denied"
  hasOptionalHostPerm: false,
  capturing: false,
  capturingMedia: false,
  pasteOpen: false,
  previewOpen: false,
  discOpen: false,
  dangerOpen: false,
  reportConfirmOpen: false,
  progConfirmOpen: false,
  selectedLens: "risk",
  customText: "",
  limits: {
    maxIdeaChars: DEFAULT_MAX_CHARS,
    fullExtractMaxChars: DEFAULT_MAX_CHARS,
    effectiveMaxChars: DEFAULT_MAX_CHARS,
    tier2Enabled: true,
    tier2Exts: [".pdf", ".png", ".jpg", ".jpeg", ".webp"],
    maxBytesByExt: {
      ".pdf": DEFAULT_MAX_PDF_BYTES,
      ".png": DEFAULT_MAX_IMAGE_BYTES,
      ".jpg": DEFAULT_MAX_IMAGE_BYTES,
      ".jpeg": DEFAULT_MAX_IMAGE_BYTES,
      ".webp": DEFAULT_MAX_IMAGE_BYTES
    }
  },
  auth: null,
  notifyEnabled: false,
  extraction: null,
  attachment: null,
  // { kind: "image"|"pdf", source: "image"|"online_pdf"|"local", filename, mime, size, maxBytes, blob, objectUrl, url, title }
  effectiveText: "",
  trimMode: "full",
  // "full" | "head" | "sections"
  sections: [],
  selectedSectionIds: /* @__PURE__ */ new Set(),
  jobs: [],
  activeJobId: null,
  activeReport: null,
  // { isSample: true, ... } | { isSample: false, jobId, job, ... }
  pollTimer: null,
  elapsedTimer: null,
  authPollTimer: null,
  awaitingAuth: false,
  isCheckingIntake: false,
  isSubmitting: false,
  intakeFeedback: null,
  // null | { verdict: "incomplete"|"reject", reason, missing }
  toastTimer: null
};
var UI_OVERRIDES = Object.freeze({
  zh: {
    statusPillReady: "Aura \xB7 \u6DF1\u5EA6\u7B80\u62A5",
    s1Eyebrow: "\u4E0D\u53EA\u662F\u5185\u5BB9\u6458\u8981",
    s1Kicker: "",
    heroBigNum: "10\u201320 \u5206\u949F",
    heroConnector: "\xB7 \u6DF1\u5EA6\u7B80\u62A5",
    heroLine1: "\u6458\u8981\u544A\u8BC9\u4F60\u4F5C\u8005\u8BF4\u4E86\u4EC0\u4E48",
    heroLine2: "Aura \u544A\u8BC9\u4F60\u4ED6\u6CA1\u8BF4\u4EC0\u4E48",
    s1Note: "\u56F4\u7ED5\u4F60\u7684\u95EE\u9898\u5728\u540E\u53F0\u591A\u89C6\u89D2\u62C6\u89E3\uFF0C\u7EA6 10\u201320 \u5206\u949F\u4EA4\u4ED8\u6DF1\u5EA6\u7B80\u62A5\u3002",
    s1Punch: "\u4F60\u5C06\u6536\u5230\u4E00\u4EFD\u6DF1\u5EA6\u7B80\u62A5",
    s1Pillars: [
      { text: "\u2726 \u6838\u5FC3\u5224\u65AD", accent: true },
      { text: "01 \u6DF1\u5EA6\u7406\u89E3", accent: false },
      { text: "02 \u601D\u7EF4\u6269\u6563", accent: false },
      { text: "03 \u98CE\u9669\u4E0E\u76F2\u70B9", accent: false },
      { text: "\u2192 \u6700\u5C0F\u9A8C\u8BC1\u52A8\u4F5C", accent: true }
    ],
    s1TrustMicro: "\u70B9\u51FB\u524D\u96F6\u8BBF\u95EE",
    s1LimitMicro: "",
    discSum: "\u6B63\u6587\u5C06\u52A0\u5BC6\u53D1\u5F80 Aura \u751F\u6210\u7B80\u62A5 \xB7 \u8BE6\u60C5",
    discSumFile: "\u9644\u4EF6\u5C06\u52A0\u5BC6\u53D1\u5F80 Aura \u751F\u6210\u7B80\u62A5 \xB7 \u8BE6\u60C5",
    intakeRejectTitle: "\u672C\u6B21\u8BF7\u6C42\u65E0\u9700\u6DF1\u5EA6\u7B80\u62A5\uFF08\u672A\u6263\u70B9\uFF09",
    intakeRejectNote: "\u672A\u6D88\u8017\u6DF1\u5EA6\u7B80\u62A5\u989D\u5EA6\uFF0C\u4FEE\u6539\u95EE\u9898\u540E\u53EF\u91CD\u65B0\u63D0\u4EA4\u3002",
    progTitle: "\u6B63\u5728\u751F\u6210\u6DF1\u5EA6\u7B80\u62A5",
    emptyDesc: "\u4ECE\u5F53\u524D\u9875\u9762\u6216\u7C98\u8D34\u4E00\u6BB5\u6587\u5B57\u5F00\u59CB\u4F60\u7684\u7B2C\u4E00\u4EFD\u6DF1\u5EA6\u7B80\u62A5\u3002",
    sampleExcerptBadge: "\u8282\u9009\u81EA\u5B8C\u6574\u62A5\u544A"
  },
  en: {
    statusPillReady: "Aura \xB7 Deep Brief",
    s1Eyebrow: "Beyond a 30-second summary",
    s1Kicker: "",
    heroBigNum: "10\u201320 min",
    heroConnector: "\xB7 Deep Brief",
    heroLine1: "A summary tells you what they said.",
    heroLine2: "Aura shows what they missed.",
    s1Note: "Multi-angle reasoning around your question in the background (~10\u201320 min).",
    s1Punch: "What's inside your brief",
    s1Pillars: [
      { text: "\u2726 Executive verdict", accent: true },
      { text: "01 Deep insight", accent: false },
      { text: "02 Lateral thinking", accent: false },
      { text: "03 Risks & blind spots", accent: false },
      { text: "\u2192 Smallest validation step", accent: true }
    ],
    s1TrustMicro: "Zero access until click",
    s1LimitMicro: "",
    discSum: "Sent encrypted to Aura \xB7 Details",
    discSumFile: "File sent encrypted to Aura \xB7 Details",
    intakeRejectTitle: "Precheck declined (0 credits used)",
    intakeRejectNote: "No Deep Brief credit was spent. Edit your question and try again.",
    progTitle: "Building your Deep Brief",
    emptyDesc: "Analyze the current page or paste text to generate your first Deep Brief.",
    sampleExcerptBadge: "Excerpt from full report"
  }
});
var ALIGNED_SAMPLES = Object.freeze({
  zh: {
    id: "sample_wechat_minigame_zh",
    isSample: true,
    lensId: "biz",
    lens: "\u503C\u4E0D\u503C\u5F97\u6295\u5165",
    domain: "aura.x2-agents.com",
    readTime: "\u8282\u9009\u81EA\u5B8C\u6574\u62A5\u544A",
    fullUrl: "https://aura.x2-agents.com/cases/wechat-minigame-0-to-1-teardown",
    title: "\u5FAE\u4FE1\u5C0F\u6E38\u620F 0\u20131 \u7ACB\u9879\uFF1A2027 \u653F\u7B56\u7A97\u53E3\u3001\u57FA\u51C6\u80DC\u7387\u4E0E\u4E94\u9053\u6B62\u635F\u95E8\u7981",
    verdict: "\u6838\u5FC3\u5224\u65AD\uFF1A\u9996\u9009\u514D\u7248\u53F7\u7EAF IAA\u300C\u5973\u6027\u5411\u89E3\u538B\u6574\u7406 / \u8F7B\u5408\u6210 + \u623F\u95F4\u6536\u96C6\u300D\uFF0C\u5403 2027-01-01 \u8D77\u65E5\u6D41\u6C34 \u2264200 \u4E07\u7684 70% \u73B0\u91D1\u5206\u6210\u3002AI \u628A\u5199\u4EE3\u7801\u6210\u672C\u538B\u8FD1\u4E8E\u96F6\uFF0C\u4F46\u51E0\u4E4E\u4E0D\u63D0\u9AD8\u76C8\u5229\u80DC\u7387\uFF1B\u751F\u6B7B\u7EBF\u662F 1\u20131.5 \u4E07\u5143\u76F4\u6295\u73B0\u91D1\u4E0A\u9650\u4E0E\u4E94\u9053\u786C\u6B62\u635F\u3002",
    deep: "2026 \u5E74\u5C0F\u7A0B\u5E8F\u6E38\u620F\u5E02\u573A\u8FBE 720.12 \u4EBF\u5143\uFF08+34.51%\uFF09\uFF0C\u5176\u4E2D IAA 230.35 \u4EBF\u5143\uFF1B\u5FAE\u4FE1\u5C0F\u6E38\u620F\u6708\u6D3B\u7834 5 \u4EBF\u3001IAA \u6708\u6D3B\u8D85 4 \u4EBF\uFF0860% \u5973\u6027\u3001\u6708\u5747\u4F53\u9A8C 7.5 \u6B3E\uFF09\u3002\u91CD\u5EA6\u4E70\u91CF IAP \u51C0\u5229\u7387\u96BE\u8D85 8% \u4E14\u9700\u516C\u53F8\u4E3B\u4F53 + \u7248\u53F7\uFF0C1\u20133 \u4EBA\u56E2\u961F\u9996\u4F5C\u5E94\u907F\u5F00\u6B63\u9762\u4E70\u91CF\u3002",
    lateral: "AI \u63D0\u6548\u4E0D\u7B49\u4E8E\u80DC\u7387\u63D0\u5347\uFF1A2026 \u5E74 12 \u6708\u6709\u4E2A\u4EBA\u5F00\u53D1\u8005\u96F6\u624B\u5199\u4EE3\u7801\u4E0A\u7EBF 2 \u6B3E\u5FAE\u4FE1\u5C0F\u6E38\u620F\uFF0C\u6B21\u7559\u4EC5 1.88% / 2.65%\u3001\u65E5\u6536 0.6\u20132 \u5143\uFF1BSteam \u4E0A\u7EA6 40% \u6E38\u620F\u7528\u4E86 AI\u3001\u7EA6 83% \u51E0\u4E4E\u65E0\u4EBA\u95EE\u6D25\u3002\u82E5\u9884\u7B97\u6781\u4F4E\uFF0C\u53EF\u5148\u5728\u5FEB\u624B IAA \u6C99\u76D2\u6216 UGC \u5730\u56FE\u96F6\u4E70\u91CF\u9A8C\u8BC1\u6838\u5FC3\u5FAA\u73AF\uFF0C\u518D\u79FB\u690D\u5FAE\u4FE1\u3002",
    riskTag: "\u98CE\u9669 \xB7 \u672A\u6838\u9A8C\u524D\u63D0",
    risk: "\u5B98\u65B9\u653F\u7B56\u6587\u6863\u5C1A\u672A\u660E\u786E\u300C70% \u73B0\u91D1\u5206\u6210\u300D\u80FD\u5426\u4E0E\u300C40% \u597D\u53CB\u4E92\u52A8\u5E7F\u544A\u91D1\u6FC0\u52B1\u300D\u76F4\u63A5\u53E0\u52A0\uFF08\u5408\u8BA1 110%\uFF09\uFF0C\u56E0\u6B64\u6240\u6709\u76C8\u4E8F\u6A21\u578B\u5FC5\u987B\u6309 70% \u4FDD\u5B88\u5E95\u7EBF\u6D4B\u7B97\u3002\u540C\u65F6\u6FC0\u52B1\u89C6\u9891 eCPM \u5DF2\u8FDE\u964D\u4E09\u5E74\uFF0C\u4FDD\u672C\u7B97\u8D26\u9700\u4ECE 40 \u5143\u8D77\u6B65\uFF08IPU 5 \xD7 40 \xF7 1000 \xD7 70% = 0.14 \u5143\u51C0\u73B0\u91D1\uFF09\u3002",
    actionTitle: "\u2192 \u6700\u5C0F\u9A8C\u8BC1\u52A8\u4F5C",
    action: "\u9501\u6B7B 6\u20138 \u5468\u4E0E 1\u20131.5 \u4E07\u5143\u76F4\u6295\u4E0A\u9650\uFF1B\u7B2C 1\u20133 \u5173\u96F6\u5E7F\u544A\u5F39\u7A97\u3001\u9996\u5173 15 \u79D2\u5FC5\u8D62\u4EE5\u538B\u4F4F >30% \u9996\u5173\u6D41\u5931\uFF0C\u5355\u5C40 90\u2013150 \u79D2\u8BA9\u8FDE\u73A9\u4E24\u5C40\u81EA\u7136\u8DE8\u8FC7 3 \u5206\u949F\u6709\u6548\u65F6\u957F\u9608\u503C\uFF1B\u7528 5 \u9053\u5B9A\u91CF\u6B62\u635F\u95E8\u7981\u5FEB\u901F\u6DD8\u6C70\u5F31\u9898\u6750\u3002"
  },
  en: {
    id: "sample_wechat_minigame_en",
    isSample: true,
    lensId: "biz",
    lens: "Is it worth investing?",
    domain: "aura.x2-agents.com",
    readTime: "Excerpt from full report",
    fullUrl: "https://aura.x2-agents.com/cases/wechat-minigame-0-to-1-teardown",
    title: "Building a WeChat Mini-Game from 0 to 1: Genre, Base-Rate & Kill-Gate Blueprint",
    verdict: "Executive verdict: Start with a license-free pure-IAA title \u2014 defaulting to female-skewed relaxing sorting/organization or light merge + room collection \u2014 to capture the 70% cash share starting Jan 1, 2027. AI cuts coding cost near zero without raising profit odds; survival depends on a 10k\u201315k RMB hard cash cap and five strict kill gates.",
    deep: "China's mini-program game market hit 72.012B RMB (+34.51%) in 2026, with 23.035B RMB in IAA. WeChat Mini-Games passed 500M MAU and 400M+ IAA MAU (60% female, averaging 7.5 games/month). Heavy paid-UA IAP requires a corporate entity plus an ISBN license and rarely clears 8% net margin.",
    lateral: "AI lowers cost, not failure odds: a solo dev shipped two zero-hand-code WeChat Mini-Games in Dec 2026 and logged 1.88% / 2.65% D1 retention (0.6\u20132 RMB/day); ~40% of Steam games used AI while ~83% found virtually no audience. With near-zero cash, validate core retention first on Kuaishou's IAA sandbox or UGC map ecosystems.",
    riskTag: "Risk \xB7 Unverified stacking",
    risk: "Official docs do not confirm whether the 70% cash share stacks with the 40% friend-interaction ad-credit incentive (110% total), so all P&L math uses the conservative 70% floor. With rewarded-video eCPM down three straight years, model conservatively at 40 RMB (IPU 5 \xD7 40 \xF7 1000 \xD7 70% = 0.14 RMB net cash).",
    actionTitle: "\u2192 Smallest validation step",
    action: "Cap direct spend at 10k\u201315k RMB over 6\u20138 weeks. Ship zero ad popups in Levels 1\u20133, a guaranteed 15-second Level-1 win to beat >30% drop-off, and 90\u2013150s rounds so two consecutive rounds cross the 3-minute incentive threshold. Enforce five quantitative kill gates."
  }
});
function buildAlignedSampleReport(lang = "en") {
  const r = lang === "zh" ? ALIGNED_SAMPLES.zh : ALIGNED_SAMPLES.en;
  const markdown = lang === "zh" ? `# ${r.title}

> ${r.verdict}

- \u72B6\u6001\uFF1A${r.readTime}
- \u5B8C\u6574\u62A5\u544A\uFF1A${r.fullUrl}

## 01 \u6DF1\u5EA6\u7406\u89E3
${r.deep}

## 02 \u601D\u7EF4\u6269\u6563
${r.lateral}

## 03 \u98CE\u9669\u4E0E\u76F2\u70B9\uFF08${r.riskTag}\uFF09
${r.risk}

## ${r.actionTitle}
${r.action}
` : `# ${r.title}

> ${r.verdict}

- Note: ${r.readTime}
- Full report: ${r.fullUrl}

## 01 Deep insight
${r.deep}

## 02 Lateral thinking
${r.lateral}

## 03 Risks & blind spots (${r.riskTag})
${r.risk}

## ${r.actionTitle}
${r.action}
`;
  return { ...r, markdown };
}
var L = (key, vars = {}) => {
  const langKey = state.lang === "zh" ? "zh" : "en";
  const ov = UI_OVERRIDES[langKey]?.[key];
  if (ov !== void 0) {
    if (typeof ov !== "string") return ov;
    return ov.replace(/\{(\w+)\}/g, (_m, k) => vars[k] !== void 0 ? String(vars[k]) : "");
  }
  return t(state.lang, key, vars);
};
var activeLenses = () => LENSES_BY_LANG[state.lang === "zh" ? "zh" : "en"] || LENSES_BY_LANG.en;
function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}
function localizeApiError(err) {
  if (err?.code === "TIMEOUT") return L("errTimeout");
  if (err?.code === "NETWORK_ERROR") return L("errNetwork");
  return err?.message || L("toastActionFailed");
}
async function withPending(btn, fn) {
  if (btn && btn.getAttribute("aria-busy") === "true") return void 0;
  const wasDisabled = btn ? btn.disabled : false;
  if (btn) {
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");
  }
  try {
    return await fn();
  } finally {
    if (btn) {
      btn.setAttribute("aria-busy", "false");
      btn.disabled = wasDisabled;
    }
  }
}
function formatMMSS(totalSec) {
  const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
function formatRelativeTime(ts) {
  const n = Number(ts || 0);
  if (!n) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - n) / 1e3));
  if (diffSec < 60) return L("justNow");
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return L("timeAgoMin", { n: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return L("timeAgoHour", { n: hrs });
  const d = new Date(n);
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function createCheckSvg() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", "10");
  svg.setAttribute("height", "10");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.4");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const poly = document.createElementNS(SVG_NS, "polyline");
  poly.setAttribute("points", "3 8.5 6.5 12 13 4.5");
  svg.appendChild(poly);
  return svg;
}
function createDocSvg() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const p = document.createElementNS(SVG_NS, "path");
  p.setAttribute("d", "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z");
  const poly = document.createElementNS(SVG_NS, "polyline");
  poly.setAttribute("points", "14 2 14 8 20 8");
  const line = document.createElementNS(SVG_NS, "line");
  line.setAttribute("x1", "9");
  line.setAttribute("y1", "15");
  line.setAttribute("x2", "15");
  line.setAttribute("y2", "15");
  svg.append(p, poly, line);
  return svg;
}
function detectSystemTheme() {
  try {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}
function localizedWarning(w) {
  if (w.code === "CANVAS_READER_DETECTED") return L("warnCanvasReader", { n: w.count || 1 });
  if (w.code === "LOW_SIGNAL_CONTENT") return L("warnLowSignal");
  if (w.code === "CROSS_ORIGIN_IFRAMES") return L("warnCrossOrigin", { n: w.count || 0 });
  if (w.code === "VIRTUAL_SCROLL") return L("warnVirtualScroll");
  if (w.code === "SHORT_CONTENT") return L("warnShortContent");
  if (w.code === "SHADOW_DOM_EXTRACTED") return L("infoShadowDom", { n: w.count || 0 });
  return w.message || "";
}
function renderSectionPicker() {
  const picker = $("sectionPicker");
  picker.textContent = "";
  const limit = state.limits.effectiveMaxChars || DEFAULT_MAX_CHARS;
  for (const sec of state.sections) {
    const row = document.createElement("div");
    row.className = "section-item";
    const label = document.createElement("label");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = state.selectedSectionIds.has(sec.id);
    cb.addEventListener("change", () => {
      if (cb.checked) state.selectedSectionIds.add(sec.id);
      else state.selectedSectionIds.delete(sec.id);
      const assembled = assembleSelectedSections(state.sections, state.selectedSectionIds, limit);
      state.effectiveText = assembled.text;
      state.trimMode = "sections";
      render();
    });
    const span = document.createElement("span");
    span.textContent = `${"  ".repeat(Math.max(0, sec.level - 1))}${sec.heading}`;
    label.append(cb, span);
    const len = document.createElement("span");
    len.className = "section-len";
    len.textContent = L("unitCharShort", { n: sec.charCount.toLocaleString() });
    row.append(label, len);
    picker.appendChild(row);
  }
}
function renderStep1() {
  const limitStr = Number(state.limits.effectiveMaxChars || DEFAULT_MAX_CHARS).toLocaleString();
  $("s1Eyebrow").textContent = L("s1Eyebrow");
  $("s1Eyebrow").classList.remove("hidden");
  const kickerText = L("s1Kicker");
  $("s1Kicker").textContent = kickerText;
  $("s1Kicker").classList.toggle("hidden", !kickerText);
  $("heroBigNum").textContent = L("heroBigNum");
  $("heroConnector").textContent = L("heroConnector");
  const heroMain = $("heroBigMain");
  heroMain.textContent = "";
  heroMain.append(
    document.createTextNode(L("heroLine1")),
    document.createElement("br"),
    document.createTextNode(L("heroLine2"))
  );
  $("s1Note").textContent = L("s1Note");
  $("s1Punch").textContent = L("s1Punch");
  $("s1TrustMicro").textContent = L("s1TrustMicro");
  const limitMicro = L("s1LimitMicro");
  $("s1LimitMicro").textContent = limitMicro;
  $("s1LimitMicro").classList.toggle("hidden", !limitMicro);
  const pillarsWrap = $("s1Pillars");
  pillarsWrap.textContent = "";
  for (const p of L("s1Pillars")) {
    const span = document.createElement("span");
    const isObj = p && typeof p === "object";
    span.className = `pillar-item${isObj && p.accent ? " is-accent" : ""}`;
    span.textContent = isObj ? p.text : String(p);
    pillarsWrap.appendChild(span);
  }
  const showNotice = state.restricted || Boolean(state.restrictionReason);
  $("restrictedBanner").classList.toggle("hidden", !showNotice);
  $("txtRestricted").textContent = state.restrictionReason === "local_pdf" ? L("localPdfHint") : state.restrictionReason === "perm_denied" ? L("permDeniedTxt") : state.restrictionReason === "not_auth" ? L("notAuthTxt") : L("restrictedTxt");
  $("readyDot").classList.toggle("warn", showNotice);
  $("txtReady").textContent = "";
  $("pageReadyRow").classList.add("hidden");
  $("captureSpinner").classList.toggle("hidden", !state.capturing);
  $("s1CtaArrow").classList.toggle("hidden", state.capturing);
  $("s1CtaText").textContent = state.capturing ? state.capturingMedia ? L("capturingMedia") : L("s1CtaCapturing") : state.restricted ? L("s1CtaPasteFallback") : L("s1CtaPage");
  $("btnCapturePage").disabled = state.capturing;
  $("btnTogglePaste").textContent = L("pasteBtn");
  $("btnTogglePaste").classList.toggle("is-open", state.pasteOpen);
  $("btnTogglePaste").setAttribute("aria-expanded", String(state.pasteOpen));
  $("pastePanel").classList.toggle("hidden", !state.pasteOpen);
  $("pasteInput").placeholder = L("pastePh");
  $("btnFillSamplePaste").textContent = L("fillSample");
  $("btnClearPaste").textContent = L("clear");
  const pasteLen = $("pasteInput").value.length;
  $("btnClearPaste").classList.toggle("hidden", pasteLen === 0);
  $("pasteCount").textContent = `${pasteLen.toLocaleString()} / ${limitStr}`;
  $("pasteCount").classList.toggle("is-over", pasteLen > Number(state.limits.effectiveMaxChars || DEFAULT_MAX_CHARS));
  $("txtUsePaste").textContent = L("usePaste");
  $("btnPickLocalFile").textContent = L("importLocalBtn");
  $("btnSample").textContent = L("sampleBtn");
}
function renderStep2() {
  const limit = Number(state.limits.effectiveMaxChars || DEFAULT_MAX_CHARS);
  const limitStr = limit.toLocaleString();
  $("txtBackS1").textContent = L("backS1");
  const att = state.attachment;
  const ext = state.extraction;
  const origChars = ext ? Number(ext.charCount || 0) : 0;
  const keptChars = state.effectiveText.length;
  const isOrigOver = !att && origChars > limit;
  const isKeptOver = !att && keptChars > limit;
  const previewThumb = $("previewThumb");
  if (att) {
    const sizeText = formatBytes(att.size);
    const maxBytes = att.maxBytes || getMaxBytesForExt(extFromMime(att.mime) || extFromNameOrUrl(att.filename), state.limits);
    const maxText = formatBytes(maxBytes);
    const kindLabel = att.source === "local" ? att.kind === "pdf" ? L("kindLocalPdf") : L("kindLocalImage") : att.source === "viewport_capture" ? L("kindScreenshot") : att.kind === "pdf" ? L("kindPdf") : L("kindImage");
    $("chipTitle").textContent = att.source === "viewport_capture" ? att.title || att.filename : att.filename || att.title || kindLabel;
    $("chipDomain").textContent = `${kindLabel} \xB7 ${sizeText}`;
    $("chipMeta").classList.remove("is-over");
    $("chipMeta").textContent = `${sizeText} \u25BE`;
    $("btnRecaptureFull").classList.add("hidden");
    $("selectionBar").classList.add("hidden");
    $("btnTogglePreview").setAttribute("aria-expanded", String(state.previewOpen));
    $("previewDrawer").classList.toggle("hidden", !state.previewOpen);
    if (att.kind === "image" && att.objectUrl) {
      previewThumb.src = att.objectUrl;
      previewThumb.alt = att.filename || "";
      previewThumb.classList.remove("hidden");
    } else {
      previewThumb.removeAttribute("src");
      previewThumb.classList.add("hidden");
    }
    $("previewText").textContent = att.kind === "pdf" ? L("pdfPreviewHint") : att.source === "viewport_capture" ? L("screenshotPreviewHint") : att.source === "image_crop" ? L("imageCropPreviewHint") : L("imagePreviewHint");
    $("previewWarnings").textContent = "";
    $("previewWarnings").classList.add("hidden");
    const pct = Math.min(100, Math.max(4, Math.round(att.size / maxBytes * 100)));
    $("budgetFill").style.width = `${pct}%`;
    $("budgetFill").classList.remove("is-over");
    $("budgetLabel").textContent = L("budgetFileLbl", { size: sizeText, max: maxText, pct });
    $("btnRepaste").textContent = L("repaste");
    $("truncWrap").classList.add("hidden");
  } else {
    previewThumb.removeAttribute("src");
    previewThumb.classList.add("hidden");
    $("chipTitle").textContent = ext?.title || "Untitled page";
    const isSelection = ext?.sourceType === "selection";
    const isManual = ext?.domain === "__manual__";
    const kindLabel = isManual ? L("kindPaste") : isSelection ? L("kindSelection") : L("kindPage");
    const displayDomain = isManual ? "" : ext?.domain || "";
    $("chipDomain").textContent = displayDomain ? `${displayDomain} \xB7 ${kindLabel}` : kindLabel;
    $("chipMeta").classList.toggle("is-over", isKeptOver);
    $("chipMeta").textContent = L("metaChars", { n: keptChars.toLocaleString() });
    $("btnRecaptureFull").textContent = L("recaptureFull");
    $("btnRecaptureFull").classList.toggle("hidden", !isSelection);
    $("selectionBar").classList.toggle("hidden", !isSelection);
    $("selectionBarText").textContent = L("kindSelection");
    $("btnSelectionFullPage").textContent = L("recaptureFull");
    $("btnTogglePreview").setAttribute("aria-expanded", String(state.previewOpen));
    $("previewDrawer").classList.toggle("hidden", !state.previewOpen);
    $("previewText").textContent = (state.effectiveText || ext?.markdown || "").slice(0, 600);
    const warnWrap = $("previewWarnings");
    warnWrap.textContent = "";
    const warnings = ext?.warnings || [];
    warnWrap.classList.toggle("hidden", warnings.length === 0);
    let offerViewportCapture = false;
    for (const w of warnings) {
      if (w.code === "CANVAS_READER_DETECTED" || w.code === "LOW_SIGNAL_CONTENT") {
        offerViewportCapture = true;
      }
      const div = document.createElement("div");
      div.className = `preview-warn-item ${w.level === "info" ? "is-info" : ""}`;
      div.textContent = localizedWarning(w);
      warnWrap.appendChild(div);
    }
    if (offerViewportCapture && chrome.tabs?.captureVisibleTab) {
      const capBtn = document.createElement("button");
      capBtn.type = "button";
      capBtn.className = "preview-warn-action";
      capBtn.textContent = L("captureViewportBtn");
      capBtn.addEventListener("click", () => captureFullViewportAsImage());
      warnWrap.appendChild(capBtn);
    }
    const pct = Math.min(100, Math.max(keptChars > 0 ? 4 : 0, Math.round(keptChars / limit * 100)));
    $("budgetFill").style.width = `${pct}%`;
    $("budgetFill").classList.toggle("is-over", isKeptOver);
    $("budgetLabel").textContent = state.trimMode === "full" ? L("budgetLbl", { pct }) : L("budgetKept", { kept: keptChars.toLocaleString(), orig: origChars.toLocaleString(), limit: limitStr });
    $("btnRepaste").textContent = L("repaste");
    $("truncWrap").classList.toggle("hidden", !isOrigOver);
    if (isOrigOver) {
      if (state.trimMode === "head") {
        $("txtTrunc").textContent = L("truncHeadDone", { raw: origChars.toLocaleString(), kept: keptChars.toLocaleString() });
      } else if (state.trimMode === "sections" && !isKeptOver) {
        $("txtTrunc").textContent = L("truncSecOk", { kept: keptChars.toLocaleString(), raw: origChars.toLocaleString() });
      } else if (state.trimMode === "sections" && isKeptOver) {
        $("txtTrunc").textContent = L("truncSecOver", {
          kept: keptChars.toLocaleString(),
          over: (keptChars - limit).toLocaleString()
        });
      } else {
        $("txtTrunc").textContent = L("truncTxt", { raw: origChars.toLocaleString(), limit: limitStr });
      }
      $("btnTrimHead").textContent = L("trimHeadBtn", { limit: limitStr });
      $("btnTrimHead").classList.toggle("is-active", state.trimMode === "head");
      $("btnToggleSectionTrim").textContent = L("trimSectionBtn");
      $("btnToggleSectionTrim").classList.toggle("is-active", state.trimMode === "sections");
    }
  }
  $("s2Title").textContent = L("s2Title");
  const subText = L("s2Sub");
  $("s2Sub").textContent = subText;
  $("s2Sub").classList.toggle("hidden", !subText);
  const lenses = activeLenses();
  const pillsWrap = $("lensPills");
  pillsWrap.textContent = "";
  for (const lens of lenses) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `lens-pill ${state.selectedLens === lens.id ? "is-active" : ""}`;
    b.setAttribute("aria-pressed", String(state.selectedLens === lens.id));
    b.textContent = lens.name;
    b.addEventListener("click", () => {
      state.selectedLens = lens.id;
      state.intakeFeedback = null;
      render();
      if (lens.id === "custom") $("customInput").focus();
    });
    pillsWrap.appendChild(b);
  }
  const isCustom = state.selectedLens === "custom";
  $("lensHint").textContent = "";
  $("lensHint").classList.add("hidden");
  $("customWrap").classList.toggle("hidden", !isCustom);
  $("customInput").placeholder = L("customPh");
  if ($("customInput").value !== state.customText) $("customInput").value = state.customText;
  $("customCount").textContent = `${state.customText.length} / 400`;
  $("customCount").classList.toggle("hidden", state.customText.length < 300);
  const pc = $("promptChips");
  pc.textContent = "";
  for (const text of L("promptChips")) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "prompt-chip";
    chip.textContent = text;
    chip.addEventListener("click", () => {
      state.customText = text;
      state.intakeFeedback = null;
      $("customInput").value = text;
      render();
      $("customInput").focus();
    });
    pc.appendChild(chip);
  }
  $("txtDisclosureSummary").textContent = att ? L("discSumFile", { size: formatBytes(att.size) }) : L("discSum", { limit: limitStr });
  $("btnAccDisclosure").setAttribute("aria-expanded", String(state.discOpen));
  $("accDisclosure").classList.toggle("is-open", state.discOpen);
  const discBody = $("bodyAccDisclosure");
  discBody.classList.toggle("hidden", !state.discOpen);
  discBody.textContent = "";
  for (const [k, v, mono] of L("discRows")) {
    const row = document.createElement("div");
    row.className = "disc-row";
    const keyEl = document.createElement("span");
    keyEl.className = "disc-k";
    keyEl.textContent = k;
    const valEl = document.createElement("span");
    valEl.className = `disc-v ${mono ? "mono" : ""}`;
    valEl.textContent = v;
    row.append(keyEl, valEl);
    discBody.appendChild(row);
  }
  if (state.auth?.authenticated) {
    $("txtDeliverTo").textContent = L("deliverTo", { email: state.auth.user?.email || "" });
    $("txtQuota").textContent = L("quota", { n: Number(state.auth.creditsBalance || 0) });
    $("txtQuota").classList.remove("hidden");
    $("btnQuickSignIn").classList.add("hidden");
  } else {
    $("txtDeliverTo").textContent = L("unauthLine");
    $("txtQuota").textContent = "";
    $("txtQuota").classList.add("hidden");
    $("btnQuickSignIn").textContent = L("signInNow");
    $("btnQuickSignIn").classList.remove("hidden");
  }
  const intakeCard = $("intakeCard");
  if (state.intakeFeedback) {
    const fb = state.intakeFeedback;
    const isReject = fb.verdict === "reject";
    intakeCard.classList.remove("hidden");
    intakeCard.classList.toggle("is-reject", isReject);
    $("intakeTitle").textContent = isReject ? L("intakeRejectTitle") : L("intakeIncompleteTitle");
    $("intakeReason").textContent = fb.reason || "";
    const missingEl = $("intakeMissing");
    missingEl.textContent = "";
    if (!isReject && Array.isArray(fb.missing) && fb.missing.length > 0) {
      missingEl.classList.remove("hidden");
      for (const item of fb.missing) {
        const li = document.createElement("li");
        li.textContent = item;
        missingEl.appendChild(li);
      }
    } else {
      missingEl.classList.add("hidden");
    }
    const noteEl = $("intakeNote");
    if (isReject) {
      noteEl.textContent = L("intakeRejectNote");
      noteEl.classList.remove("hidden");
    } else {
      noteEl.classList.add("hidden");
    }
    const actionsEl = $("intakeActions");
    actionsEl.textContent = "";
    if (isReject) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "intake-btn";
      editBtn.textContent = L("intakeEditBtn");
      editBtn.addEventListener("click", () => {
        state.intakeFeedback = null;
        state.selectedLens = "custom";
        render();
        $("customInput").focus();
      });
      actionsEl.appendChild(editBtn);
    } else {
      const suppBtn = document.createElement("button");
      suppBtn.type = "button";
      suppBtn.className = "intake-btn is-primary";
      suppBtn.textContent = L("intakeSupplementBtn");
      suppBtn.addEventListener("click", () => {
        state.intakeFeedback = null;
        state.selectedLens = "custom";
        render();
        $("customInput").focus();
      });
      const forceBtn = document.createElement("button");
      forceBtn.type = "button";
      forceBtn.className = "intake-btn";
      forceBtn.textContent = L("intakeForceBtn");
      forceBtn.addEventListener("click", () => {
        state.intakeFeedback = null;
        handleSubmit({ skipPrecheck: true });
      });
      actionsEl.append(suppBtn, forceBtn);
    }
  } else {
    intakeCard.classList.add("hidden");
  }
  $("submitSpinner").classList.toggle("hidden", !state.isSubmitting);
  $("s2CtaArrow").classList.toggle("hidden", state.isSubmitting);
  $("s2CtaText").textContent = state.isCheckingIntake ? L("s2CtaChecking") : state.isSubmitting ? L("s2CtaSubmitting") : L("s2Cta");
  const missingCustom = isCustom && state.customText.trim().length === 0;
  $("btnSubmit").disabled = state.isSubmitting || missingCustom || !att && (!state.effectiveText.trim() || isKeptOver);
}
function renderProgress() {
  $("txtProgBack").textContent = L("progBack");
  $("btnProgNew").textContent = L("progNew");
  $("btnProgRefresh").textContent = L("progRefresh");
  $("btnProgCancelAsk").textContent = L("progCancelAsk");
  $("txtProgDangerCopy").textContent = L("progDangerCopy");
  $("btnProgCancelNo").textContent = L("progCancelNo");
  $("btnProgCancelYes").textContent = L("progCancelYes");
  const job = state.jobs.find((j) => j.job_id === state.activeJobId) || state.jobs.find((j) => ACTIVE_STATUSES.has(String(j.status || "")));
  if (!job) {
    $("progTimeline").textContent = "";
    $("progSourceName").textContent = "";
    $("progFailBox").classList.add("hidden");
    $("progDangerPanel").classList.add("hidden");
    $("btnProgCancelAsk").classList.add("hidden");
    return;
  }
  const status = String(job.status || "queued");
  const isError = status === "error" || status === "timeout";
  const isCancelled = status === "cancelled";
  const isActive = ACTIVE_STATUSES.has(status);
  const elapsed = job.elapsed_sec ?? Math.floor((Date.now() - Number(job.createdAt || Date.now())) / 1e3);
  const email = job.email_masked || state.auth?.user?.email || "";
  $("progLivePill").classList.toggle("is-error", isError || isCancelled);
  if (isError) {
    $("progLiveLabel").textContent = L("progFailed");
    $("progTitle").textContent = L("progTitleFailed");
    $("progFailBox").classList.remove("hidden");
    $("progFailReason").textContent = job.error || L("tagError");
    $("progFailRefund").textContent = L("progFailedRefund");
  } else if (isCancelled) {
    $("progLiveLabel").textContent = L("progCancelled");
    $("progTitle").textContent = L("progTitleCancelled");
    $("progFailBox").classList.add("hidden");
  } else {
    $("progLiveLabel").textContent = status === "queued" ? L("progQueued", { time: formatMMSS(elapsed) }) : L("progRunning", { time: formatMMSS(elapsed) });
    $("progTitle").textContent = L("progTitle");
    $("progFailBox").classList.add("hidden");
  }
  $("progSub").textContent = email ? L("progSubWithEmail", { email }) : L("progSubGeneric");
  const lensObj = activeLenses().find((l) => l.id === job.lensId) || activeLenses()[0];
  $("progLensTag").textContent = lensObj.name;
  $("progSourceName").textContent = job.title || "Aura Brief";
  const idx = resolveTimelineStageIndex(status, elapsed);
  const timeline = $("progTimeline");
  timeline.textContent = "";
  L("stages").forEach((st, i) => {
    const li = document.createElement("li");
    const cls = i < idx ? "is-done" : i === idx && isActive ? "is-active" : "";
    li.className = `tl-item ${cls}`;
    const node = document.createElement("span");
    node.className = "tl-node";
    node.setAttribute("aria-hidden", "true");
    if (i < idx) node.appendChild(createCheckSvg());
    const copy = document.createElement("div");
    copy.className = "tl-copy";
    const label = document.createElement("span");
    label.className = "tl-label";
    label.textContent = st.title;
    copy.appendChild(label);
    if (i === idx && isActive) {
      const desc = document.createElement("span");
      desc.className = "tl-desc";
      desc.textContent = job.step_title || st.desc;
      copy.appendChild(desc);
    }
    li.append(node, copy);
    timeline.appendChild(li);
  });
  const canCancel = canCancelJobStatus(status);
  const showNoCancelHint = status === "running" || status === "staging";
  $("progDangerPanel").classList.toggle("hidden", !state.progConfirmOpen || !canCancel);
  $("btnProgCancelAsk").classList.toggle("hidden", state.progConfirmOpen || !canCancel);
  $("progNoCancelNote").textContent = L("progNoCancelHint");
  $("progNoCancelNote").classList.toggle("hidden", !showNoCancelHint);
}
function renderJobs() {
  $("jobsTitle").textContent = L("jobsTitle");
  $("txtCloseJobs").textContent = L("back");
  $("btnNotifyToggle").title = L("notifyTitle");
  $("btnNotifyToggle").classList.toggle("is-on", state.notifyEnabled);
  const list = $("jobsList");
  list.textContent = "";
  if (state.jobs.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const icon = document.createElement("div");
    icon.className = "empty-icon";
    icon.appendChild(createDocSvg());
    const title = document.createElement("p");
    title.className = "empty-title";
    title.textContent = L("emptyTitle");
    const desc = document.createElement("p");
    desc.className = "empty-desc";
    desc.textContent = L("emptyDesc");
    const cta = document.createElement("button");
    cta.type = "button";
    cta.className = "cta-pill-sm empty-cta";
    cta.textContent = L("emptyCta");
    cta.addEventListener("click", () => {
      state.view = "step1";
      render();
    });
    empty.append(icon, title, desc, cta);
    list.appendChild(empty);
    return;
  }
  const running = state.jobs.filter((j) => ACTIVE_STATUSES.has(String(j.status || "")));
  const done = state.jobs.filter((j) => !ACTIVE_STATUSES.has(String(j.status || "")));
  const appendGroup = (label, items) => {
    if (!items.length) return;
    const h = document.createElement("div");
    h.className = "jobs-group-label";
    h.textContent = label;
    list.appendChild(h);
    for (const j of items) {
      const status = String(j.status || "");
      const isRun = ACTIVE_STATUSES.has(status);
      const isErr = status === "error" || status === "timeout";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "job-item";
      const nameRow = document.createElement("div");
      nameRow.className = "job-name-row";
      const nameLeft = document.createElement("div");
      nameLeft.className = "job-name-left";
      const dot = document.createElement("span");
      dot.className = `job-status-dot ${isRun ? "run" : isErr ? "err" : status === "cancelled" || j.purged ? "muted" : "done"}`;
      dot.setAttribute("aria-hidden", "true");
      const name = document.createElement("p");
      name.className = "job-name";
      name.textContent = j.title || "Aura Brief";
      nameLeft.append(dot, name);
      const time = document.createElement("span");
      time.className = "job-time";
      const elapsed = j.elapsed_sec ?? Math.floor((Date.now() - Number(j.createdAt || Date.now())) / 1e3);
      time.textContent = isRun ? formatMMSS(elapsed) : formatRelativeTime(j.createdAt || j.lastPolledAt);
      const arrow = document.createElement("span");
      arrow.className = "job-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "\u203A";
      const nameRight = document.createElement("div");
      nameRight.className = "job-name-right";
      nameRight.append(time, arrow);
      nameRow.append(nameLeft, nameRight);
      btn.appendChild(nameRow);
      if (j.purgeStatus === "purge_failed") {
        const snip = document.createElement("p");
        snip.className = "job-snippet";
        snip.textContent = L("purgeRetryHint");
        btn.appendChild(snip);
      } else if (j.error || isRun && j.step_title) {
        const snip = document.createElement("p");
        snip.className = "job-snippet";
        snip.textContent = j.error || j.step_title;
        btn.appendChild(snip);
      }
      btn.addEventListener("click", () => {
        state.activeJobId = j.job_id;
        state.prevView = "jobs";
        if (isRun || isErr || status === "cancelled") {
          state.progConfirmOpen = false;
          state.view = "progress";
          render();
        } else {
          withPending(btn, () => openJobReport(j.job_id));
        }
      });
      list.appendChild(btn);
    }
  };
  appendGroup(L("groupRunning", { n: running.length }), running);
  appendGroup(L("groupDone", { n: done.length }), done);
  if (state.auth?.user?.email) {
    const sync = document.createElement("p");
    sync.className = "jobs-sync-note";
    sync.textContent = L("syncNoteEmail", { email: state.auth.user.email });
    list.appendChild(sync);
  }
}
function renderReport() {
  $("txtBackReport").textContent = L("back");
  const rep = state.activeReport || buildAlignedSampleReport(state.lang);
  const isSample = Boolean(rep.isSample);
  const isPurged = Boolean(rep.job?.purged);
  $("btnMoreDanger").classList.remove("hidden");
  $("btnMoreDanger").setAttribute("aria-expanded", String(state.dangerOpen));
  $("btnMenuCopy").textContent = L("copy");
  $("btnMenuExport").textContent = L("exp");
  const showPurgeItem = !isSample && !isPurged;
  $("menuDangerDivider").classList.toggle("hidden", !showPurgeItem);
  $("btnPurgeAsk").classList.toggle("hidden", !showPurgeItem);
  const extLink = $("reportExternalLink");
  if (rep.url) {
    extLink.href = rep.url;
    extLink.textContent = L("openWeb");
    extLink.classList.remove("hidden");
  } else {
    extLink.classList.add("hidden");
  }
  const rc = $("reportContent");
  rc.textContent = "";
  const meta = document.createElement("div");
  meta.className = "report-meta-row";
  const badge = document.createElement("span");
  badge.className = `report-badge ${isSample ? "sample" : ""}`;
  badge.textContent = isSample ? rep.lens : rep.lens || L("tagDone");
  meta.appendChild(badge);
  if (rep.domain && !isSample) {
    const dom = document.createElement("span");
    dom.textContent = rep.domain;
    meta.appendChild(dom);
  }
  if (rep.readTime) {
    if (rep.domain && !isSample) {
      const sep = document.createElement("span");
      sep.textContent = "\xB7";
      meta.appendChild(sep);
    }
    const rt = document.createElement("span");
    rt.textContent = rep.readTime;
    meta.appendChild(rt);
  }
  rc.appendChild(meta);
  const title = document.createElement("h3");
  title.className = "report-title";
  title.textContent = rep.title || "Aura Brief";
  rc.appendChild(title);
  if (isSample) {
    const verdict = document.createElement("div");
    verdict.className = "verdict-box";
    verdict.textContent = rep.verdict;
    rc.appendChild(verdict);
    const addSection = (kText, bodyText, riskTagText = "") => {
      const sec = document.createElement("div");
      sec.className = "brief-section";
      const head = document.createElement("div");
      head.className = "brief-sec-head";
      const k = document.createElement("span");
      k.className = "brief-sec-k";
      k.textContent = kText;
      head.appendChild(k);
      if (riskTagText) {
        const tag = document.createElement("span");
        tag.className = "brief-risk-tag";
        tag.textContent = riskTagText;
        head.appendChild(tag);
      }
      const p = document.createElement("p");
      p.className = "brief-sec-p";
      p.textContent = bodyText;
      sec.append(head, p);
      rc.appendChild(sec);
    };
    addSection(L("secHeadingDeep"), rep.deep);
    addSection(L("secHeadingLateral"), rep.lateral);
    addSection(L("secHeadingRisk"), rep.risk, rep.riskTag);
    const strip = document.createElement("div");
    strip.className = "action-strip";
    const st = document.createElement("strong");
    st.textContent = rep.actionTitle;
    strip.append(st, document.createTextNode(rep.action));
    rc.appendChild(strip);
  } else {
    const mdWrap = document.createElement("div");
    mdWrap.className = "markdown-body";
    renderMarkdownToElement(mdWrap, isPurged ? L("toastPurged") : rep.markdown || "");
    rc.appendChild(mdWrap);
  }
  $("btnCopy").textContent = L("copy");
  $("btnExport").textContent = L("exp");
  $("sampleCtaWrap").classList.toggle("hidden", !isSample);
  $("txtUseSampleFlow").textContent = L("useSampleFlow");
  const fuCard = $("followupCard");
  if (!isSample && rep.job && rep.job.status === "done" && !isPurged) {
    fuCard.classList.remove("hidden");
    $("followupEyebrow").textContent = L("followupEyebrow");
    $("followupExpire").textContent = rep.job.followup_expires_date ? L("followupExpire", { date: rep.job.followup_expires_date }) : "";
    $("followupInput").placeholder = L("followupPlaceholder");
    $("btnSubmitFollowup").textContent = L("followupSubmit");
    if (rep.job.followup_eligible) {
      $("followupFormWrap").classList.remove("hidden");
      $("followupStatusText").classList.add("hidden");
    } else {
      $("followupFormWrap").classList.add("hidden");
      $("followupStatusText").classList.remove("hidden");
      const reasonMap = L("followupReasons");
      $("followupStatusText").textContent = reasonMap[rep.job.followup_reason] || "";
    }
  } else {
    fuCard.classList.add("hidden");
  }
  $("dangerMenu").classList.toggle("hidden", !state.dangerOpen || state.reportConfirmOpen);
  $("btnPurgeAsk").textContent = L("purge");
  $("reportDangerPanel").classList.toggle("hidden", !state.reportConfirmOpen || isSample || isPurged);
  $("txtReportDangerCopy").textContent = L("purgeConfirmCopy");
  $("btnPurgeNo").textContent = L("cancel");
  $("btnPurgeYes").textContent = L("purgeYes");
}
function renderPaywallStrings() {
  const intro = state.auth?.packs?.pack_intro || PACK_CATALOG_FALLBACK.pack_intro;
  const std = state.auth?.packs?.pack_50 || PACK_CATALOG_FALLBACK.pack_50;
  const introUsed = Boolean(state.auth?.introPackUsed);
  const drawEligible = state.auth?.freeTrialEligible !== false;
  const drawnToday = Boolean(state.auth?.freeTrialDrawnToday);
  $("paywallTitle").textContent = L("paywallTitle");
  $("btnClosePaywall").textContent = L("close");
  $("paywallSub").textContent = L("paywallSub");
  $("packIntroLabel").textContent = L("packIntroLabel");
  $("packIntroPrice").textContent = intro.priceLabel;
  $("packIntroUnit").textContent = introUsed ? L("packIntroUsed") : L("packIntroUnit");
  $("packIntroGuarantee").textContent = L("packGuarantee");
  $("btnBuyIntro").disabled = introUsed;
  $("btnBuyIntro").classList.toggle("is-primary", !introUsed);
  $("packStdLabel").textContent = L("packStdLabel");
  $("packStdPrice").textContent = std.priceLabel;
  $("packStdUnit").textContent = L("packStdUnit");
  $("packStdGuarantee").textContent = L("packGuarantee");
  $("btnBuyStandard").classList.toggle("is-primary", introUsed);
  $("orLabel").textContent = L("orLabel");
  const drawBtn = $("btnFreeDraw");
  drawBtn.classList.toggle("hidden", !drawEligible);
  drawBtn.disabled = drawnToday;
  drawBtn.textContent = drawnToday ? L("btnFreeDrawDone") : L("btnFreeDraw");
}
function render() {
  document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
  document.documentElement.setAttribute("data-theme", state.theme);
  $("btnLang").textContent = L("langToggle");
  $("txtJobsBtn").textContent = L("jobsBtn");
  const runningCount = countActiveJobs(state.jobs);
  $("btnBrandHome").classList.remove("hidden");
  $("btnBrandHome").classList.toggle("is-live", runningCount > 0);
  $("headerStatusText").textContent = runningCount > 0 ? L("statusPillRunning", { n: runningCount }) : L("statusPillReady");
  const headerEl = document.querySelector(".top-header");
  if (headerEl) headerEl.classList.toggle("is-idle", runningCount === 0);
  $("jobsCount").textContent = String(state.jobs.length);
  $("jobsBadge").classList.toggle("is-live", runningCount > 0);
  $("jobsLiveDot").classList.toggle("hidden", runningCount === 0);
  $("btnOpenJobs").classList.toggle("is-active", state.view === "jobs");
  const isDark = state.theme === "dark";
  $("iconSun").classList.toggle("hidden", !isDark);
  $("iconMoon").classList.toggle("hidden", isDark);
  const themeLabel = isDark ? L("themeToLight") : L("themeToDark");
  $("btnTheme").title = themeLabel;
  $("btnTheme").setAttribute("aria-label", themeLabel);
  $("lblPasteInput").textContent = L("lblPasteInput");
  $("lblLocalFileInput").textContent = L("lblLocalFileInput");
  $("lblCustomInput").textContent = L("lblCustomInput");
  $("lblFollowupInput").textContent = L("lblFollowupInput");
  $("authWaitingBanner").classList.toggle("hidden", !state.awaitingAuth);
  $("authWaitingTxt").textContent = L("authWaitingTxt");
  $("btnCheckAuthNow").textContent = L("authCheckNow");
  $("btnCancelAuthWait").textContent = L("authCancelBtn");
  const viewMap = {
    step1: "viewStep1",
    step2: "viewStep2",
    progress: "viewProgress",
    jobs: "viewJobs",
    report: "viewReport"
  };
  for (const [k, id] of Object.entries(viewMap)) {
    $(id).classList.toggle("hidden", state.view !== k);
  }
  $("fPrivacy").textContent = L("fPrivacy");
  $("fTerms").textContent = L("fTerms");
  $("fRefund").textContent = L("fRefund");
  if (state.view === "step1") renderStep1();
  else if (state.view === "step2") renderStep2();
  else if (state.view === "progress") renderProgress();
  else if (state.view === "jobs") renderJobs();
  else if (state.view === "report") renderReport();
  if (!$("paywallModal").classList.contains("hidden")) {
    renderPaywallStrings();
  }
}
function clearAttachment() {
  if (state.attachment?.objectUrl) {
    try {
      URL.revokeObjectURL(state.attachment.objectUrl);
    } catch {
    }
  }
  state.attachment = null;
}
function formatAttachmentError(v) {
  if (v.error === "UNSUPPORTED_TYPE") {
    const exts = (v.allowedExts || [".pdf", ".png", ".jpg", ".jpeg", ".webp"]).join(" / ");
    return L("errUnsupportedFile", { exts });
  }
  if (v.error === "FILE_TOO_LARGE") {
    return L("errFileTooLarge", { max: formatBytes(v.maxBytes) });
  }
  if (v.error === "EMPTY_FILE") {
    return L("errEmptyFile");
  }
  return L("errFetchMedia");
}
function buildAttachmentIdeaSummary(att) {
  return [
    `Attachment: ${att.filename} (${att.kind.toUpperCase()}, ${formatBytes(att.size)})`,
    att.url ? `Source URL: ${att.url}` : null,
    att.title && att.title !== att.filename ? `Page title: ${att.title}` : null
  ].filter(Boolean).join("\n");
}
function loadAttachmentFromBlob({ blob, filename, mime, size, source = "local", url = "", title = "" }) {
  const actualSize = typeof size === "number" ? size : blob?.size || 0;
  const resolvedMime = mime || blob?.type || "";
  const v = validateAttachment({ filename, mime: resolvedMime, size: actualSize, policy: state.limits });
  if (!v.ok) {
    showToast(formatAttachmentError(v));
    return false;
  }
  clearAttachment();
  state.extraction = null;
  state.effectiveText = "";
  state.trimMode = "full";
  state.sections = [];
  state.selectedSectionIds = /* @__PURE__ */ new Set();
  state.intakeFeedback = null;
  state.restricted = false;
  state.restrictionReason = "";
  const finalBlob = blob instanceof Blob ? blob.type === v.mime ? blob : new Blob([blob], { type: v.mime }) : blob;
  const objectUrl = v.kind === "image" ? URL.createObjectURL(finalBlob) : null;
  const finalName = filename || safeFilenameFromUrl(url, v.ext);
  state.attachment = {
    kind: v.kind,
    source,
    filename: finalName,
    mime: v.mime,
    size: v.size,
    maxBytes: v.maxBytes,
    blob: finalBlob,
    objectUrl,
    url,
    title: title || finalName
  };
  state.pasteOpen = false;
  state.previewOpen = v.kind === "image";
  state.view = "step2";
  render();
  showToast(
    v.kind === "pdf" ? L("toastPdfLoaded", { size: formatBytes(v.size) }) : source === "viewport_capture" ? L("toastViewportCaptured", { size: formatBytes(v.size) }) : source === "image_crop" ? L("toastImageCropped", { size: formatBytes(v.size) }) : L("toastImageLoaded", { size: formatBytes(v.size) })
  );
  return true;
}
async function captureFullViewportAsImage({ tabArg = null, silentFail = false } = {}) {
  if (!chrome.tabs?.captureVisibleTab) {
    if (!silentFail) showToast(L("errFetchMedia"));
    return false;
  }
  try {
    const tab = tabArg || (await chrome.tabs.query({ active: true, currentWindow: true }))?.[0] || null;
    const dataUrl = await chrome.tabs.captureVisibleTab(tab?.windowId, { format: "png" });
    if (!dataUrl || typeof dataUrl !== "string") {
      if (!silentFail) showToast(L("errFetchMedia"));
      return false;
    }
    const commaIdx = dataUrl.indexOf(",");
    if (commaIdx < 0) {
      if (!silentFail) showToast(L("errFetchMedia"));
      return false;
    }
    const maxBytes = getMaxBytesForExt(".png", state.limits);
    const rawBytes = base64ToUint8Array(dataUrl.slice(commaIdx + 1));
    let outBlob = new Blob([rawBytes], { type: "image/png" });
    let outMime = "image/png";
    let outExt = ".png";
    if (outBlob.size > maxBytes) {
      const bitmap = await createImageBitmap(outBlob);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(bitmap, 0, 0);
        const jpgBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
        if (jpgBlob && jpgBlob.size > 0) {
          outBlob = jpgBlob;
          outMime = "image/jpeg";
          outExt = ".jpg";
        }
      } finally {
        bitmap.close?.();
      }
    }
    const baseName = safeFilenameFromUrl(tab?.url || "", outExt);
    return loadAttachmentFromBlob({
      blob: outBlob,
      filename: baseName.startsWith("image") ? `viewport${outExt}` : baseName,
      mime: outMime,
      size: outBlob.size,
      source: "viewport_capture",
      url: tab?.url || "",
      title: tab?.title || `Viewport${outExt}`
    });
  } catch {
    if (!silentFail) showToast(L("errFetchMedia"));
    return false;
  }
}
async function captureImageViaTabCrop({ tabId, srcUrl, maxBytes }) {
  if (!chrome.tabs?.captureVisibleTab) {
    return { ok: false, error: "NO_CAPTURE_API" };
  }
  const locRes = await withTimeout(
    chrome.scripting.executeScript({
      target: { tabId },
      injectImmediately: true,
      func: async (targetUrl) => {
        const imgs = Array.from(document.querySelectorAll("img"));
        let match = imgs.find((el) => el.currentSrc === targetUrl || el.src === targetUrl || el.getAttribute("src") === targetUrl);
        if (!match) {
          try {
            const target = new URL(targetUrl, location.href);
            match = imgs.find((el) => {
              const raw = el.currentSrc || el.src;
              if (!raw) return false;
              try {
                const u = new URL(raw, location.href);
                return u.origin === target.origin && u.pathname === target.pathname;
              } catch {
                return false;
              }
            });
          } catch {
          }
        }
        if (!match) return { ok: false, error: "IMG_NOT_FOUND" };
        const origScrollX = window.scrollX;
        const origScrollY = window.scrollY;
        let rect = match.getBoundingClientRect();
        let scrolled = false;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (rect.width < 4 || rect.height < 4) {
          return { ok: false, error: "IMG_EMPTY_RECT" };
        }
        const outOfView = rect.bottom <= 0 || rect.right <= 0 || rect.top >= vh || rect.left >= vw;
        if (outOfView) {
          match.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
          scrolled = true;
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))));
          rect = match.getBoundingClientRect();
        }
        return {
          ok: true,
          rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
          vw: window.innerWidth,
          vh: window.innerHeight,
          origScrollX,
          origScrollY,
          scrolled
        };
      },
      args: [srcUrl]
    }),
    8e3,
    "CAPTURE_TIMEOUT"
  );
  const info = locRes?.[0]?.result;
  if (!info || !info.ok) {
    return info || { ok: false, error: "IMG_NOT_FOUND" };
  }
  let dataUrl = "";
  try {
    let windowId;
    try {
      const tab = await chrome.tabs.get(tabId);
      windowId = tab?.windowId;
    } catch {
      windowId = void 0;
    }
    dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: "png" });
  } finally {
    if (info.scrolled) {
      chrome.scripting.executeScript({
        target: { tabId },
        injectImmediately: true,
        func: (x, y) => window.scrollTo({ left: x, top: y, behavior: "instant" }),
        args: [info.origScrollX, info.origScrollY]
      }).catch(() => {
      });
    }
  }
  if (!dataUrl || typeof dataUrl !== "string") {
    return { ok: false, error: "CAPTURE_FAILED" };
  }
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx < 0) return { ok: false, error: "CAPTURE_FAILED" };
  const rawBytes = base64ToUint8Array(dataUrl.slice(commaIdx + 1));
  const fullBlob = new Blob([rawBytes], { type: "image/png" });
  const bitmap = await createImageBitmap(fullBlob);
  try {
    const scaleX = bitmap.width / info.vw;
    const scaleY = bitmap.height / info.vh;
    const sx = Math.max(0, Math.round(info.rect.left * scaleX));
    const sy = Math.max(0, Math.round(info.rect.top * scaleY));
    const sw = Math.min(bitmap.width - sx, Math.round(info.rect.width * scaleX));
    const sh = Math.min(bitmap.height - sy, Math.round(info.rect.height * scaleY));
    if (sw < 8 || sh < 8) {
      return { ok: false, error: "IMG_EMPTY_RECT" };
    }
    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { ok: false, error: "CANVAS_FAILED" };
    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh);
    let outBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    let outMime = "image/png";
    let outExt = ".png";
    if (!outBlob || maxBytes > 0 && outBlob.size > maxBytes) {
      const jpgBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
      if (jpgBlob && jpgBlob.size > 0) {
        outBlob = jpgBlob;
        outMime = "image/jpeg";
        outExt = ".jpg";
      }
    }
    if (!outBlob || outBlob.size === 0) {
      return { ok: false, error: "EMPTY_FILE" };
    }
    return { ok: true, blob: outBlob, contentType: outMime, ext: outExt, size: outBlob.size };
  } finally {
    bitmap.close?.();
  }
}
async function fetchBinaryInTab({ tabId, url, maxBytes, onlyIfPdf = false, timeoutMs = 18e3 }) {
  const injected = await withTimeout(
    chrome.scripting.executeScript({
      target: { tabId },
      injectImmediately: true,
      func: async (targetUrl, limitBytes, requirePdf) => {
        try {
          const res = await fetch(targetUrl, { credentials: "include" });
          if (!res.ok) {
            return { ok: false, error: "HTTP_ERROR", status: res.status };
          }
          const rawCt = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
          if (requirePdf && !rawCt.includes("application/pdf")) {
            return { ok: false, error: "NOT_PDF", contentType: rawCt };
          }
          const cl = Number(res.headers.get("content-length") || 0);
          if (cl > 0 && cl > limitBytes) {
            return { ok: false, error: "FILE_TOO_LARGE", size: cl, maxBytes: limitBytes };
          }
          const buf = await res.arrayBuffer();
          if (buf.byteLength === 0) {
            return { ok: false, error: "EMPTY_FILE" };
          }
          if (buf.byteLength > limitBytes) {
            return { ok: false, error: "FILE_TOO_LARGE", size: buf.byteLength, maxBytes: limitBytes };
          }
          const bytes2 = new Uint8Array(buf);
          const CHUNK = 32768;
          let bin = "";
          for (let i = 0; i < bytes2.length; i += CHUNK) {
            bin += String.fromCharCode(...bytes2.subarray(i, i + CHUNK));
          }
          return {
            ok: true,
            b64: btoa(bin),
            contentType: rawCt,
            size: buf.byteLength
          };
        } catch (err) {
          return { ok: false, error: "FETCH_FAILED", message: String(err?.message || err) };
        }
      },
      args: [url, maxBytes, onlyIfPdf]
    }),
    timeoutMs,
    "CAPTURE_TIMEOUT"
  );
  const payload = injected?.[0]?.result;
  if (!payload || !payload.ok) {
    return payload || { ok: false, error: "FETCH_FAILED" };
  }
  const bytes = base64ToUint8Array(payload.b64);
  const mime = payload.contentType || (onlyIfPdf ? "application/pdf" : "application/octet-stream");
  const blob = new Blob([bytes], { type: mime });
  return { ok: true, blob, contentType: mime, size: payload.size };
}
function applyExtraction(ext) {
  clearAttachment();
  state.extraction = ext;
  state.effectiveText = ext.markdown || "";
  state.trimMode = "full";
  state.sections = splitMarkdownSections(state.effectiveText, { introHeading: L("introHeading") });
  state.selectedSectionIds = new Set(state.sections.map((s) => s.id));
  $("sectionPicker").classList.add("hidden");
  renderSectionPicker();
}
async function checkActiveTabRestriction() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url) {
      if (isLocalPdfUrl(tab.url)) {
        state.restricted = true;
        state.restrictionReason = "local_pdf";
        if (state.view === "step1") render();
        return;
      }
      const r = isRestrictedUrl(tab.url);
      if (r.restricted) {
        state.restricted = true;
        state.restrictionReason = "restricted";
        if (state.view === "step1") render();
        return;
      }
    }
    state.restricted = false;
    state.restrictionReason = "";
    if (state.view === "step1") render();
  } catch {
    state.restricted = false;
    state.restrictionReason = "";
  }
}
async function syncOptionalHostPerm() {
  if (!chrome.permissions?.contains) {
    state.hasOptionalHostPerm = false;
    return false;
  }
  try {
    const granted = await chrome.permissions.contains({ origins: OPTIONAL_HOST_ORIGINS });
    state.hasOptionalHostPerm = Boolean(granted);
    return state.hasOptionalHostPerm;
  } catch {
    state.hasOptionalHostPerm = false;
    return false;
  }
}
function withTimeout(promise, ms, code = "TIMEOUT") {
  let timer;
  return Promise.race([
    promise,
    new Promise((_resolve, reject) => {
      timer = setTimeout(() => {
        const err = new Error(code);
        err.code = code;
        reject(err);
      }, ms);
    })
  ]).finally(() => clearTimeout(timer));
}
async function captureCurrentTab({ forceFullPage = false, skipPermRequest = false, targetTabId = null } = {}) {
  if (state.restricted) {
    state.pasteOpen = true;
    render();
    $("pasteInput").focus();
    return;
  }
  let permRequestPromise = null;
  let requestedHostPerm = false;
  if (!skipPermRequest && !state.hasOptionalHostPerm && chrome.permissions?.request) {
    requestedHostPerm = true;
    permRequestPromise = chrome.permissions.request({ origins: OPTIONAL_HOST_ORIGINS }).catch(() => false);
  }
  state.capturing = true;
  state.restrictionReason = "";
  state.intakeFeedback = null;
  render();
  try {
    if (permRequestPromise) {
      const granted = await permRequestPromise;
      state.hasOptionalHostPerm = Boolean(granted);
    }
    let tab = null;
    if (typeof targetTabId === "number") {
      try {
        tab = await chrome.tabs.get(targetTabId);
      } catch {
        tab = null;
      }
    }
    if (!tab) {
      const queried = await chrome.tabs.query({ active: true, currentWindow: true });
      tab = queried?.[0] || null;
    }
    if (!tab || typeof tab.id !== "number") {
      throw new Error("No active tab found");
    }
    if (tab.url && isLocalPdfUrl(tab.url)) {
      state.restricted = true;
      state.restrictionReason = "local_pdf";
      state.pasteOpen = true;
      showToast(L("localPdfHint"));
      return;
    }
    if (tab.url && isRestrictedUrl(tab.url).restricted) {
      state.restricted = true;
      state.restrictionReason = "restricted";
      return;
    }
    if (tab.url && isOnlinePdfUrl(tab.url)) {
      state.capturingMedia = true;
      render();
      const pdfMaxBytes = getMaxBytesForExt(".pdf", state.limits);
      const pdfRes = await fetchBinaryInTab({
        tabId: tab.id,
        url: tab.url,
        maxBytes: pdfMaxBytes,
        onlyIfPdf: false,
        timeoutMs: 22e3
      });
      if (!pdfRes.ok) {
        if (pdfRes.error === "FILE_TOO_LARGE" || pdfRes.error === "EMPTY_FILE") {
          showToast(formatAttachmentError({ error: pdfRes.error, maxBytes: pdfMaxBytes }));
        } else {
          state.pasteOpen = true;
          showToast(L("errFetchMedia"));
        }
        return;
      }
      const filename = safeFilenameFromUrl(tab.url, ".pdf");
      loadAttachmentFromBlob({
        blob: pdfRes.blob,
        filename,
        mime: "application/pdf",
        size: pdfRes.size,
        source: "online_pdf",
        url: tab.url,
        title: tab.title || filename
      });
      return;
    }
    if (forceFullPage) {
      await withTimeout(
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          injectImmediately: true,
          func: () => {
            globalThis.__auraForceFullPage = true;
          }
        }),
        4e3,
        "CAPTURE_TIMEOUT"
      );
    }
    const injected = await withTimeout(
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["extractor.js"],
        injectImmediately: true
      }),
      12e3,
      "CAPTURE_TIMEOUT"
    );
    let frameRes = injected?.[0]?.result;
    if (!frameRes) {
      const pulled = await withTimeout(
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          injectImmediately: true,
          func: async () => {
            const val = await globalThis.__auraLastExtract;
            delete globalThis.__auraLastExtract;
            return val ?? null;
          }
        }),
        1e4,
        "CAPTURE_TIMEOUT"
      );
      frameRes = pulled?.[0]?.result;
    }
    if (!frameRes) throw new Error("Page returned no extraction result");
    let result = null;
    if (frameRes.transfer === "inline") {
      result = frameRes.result;
    } else if (frameRes.transfer === "chunked") {
      result = await loadLargeExtraction();
      if (!result) {
        const parts = [];
        for (let i = 0; i < frameRes.totalChunks; i++) {
          const pull = await withTimeout(
            chrome.scripting.executeScript({
              target: { tabId: tab.id },
              injectImmediately: true,
              func: (txId, idx) => globalThis.__auraExtractTransfers?.[txId]?.[idx] || "",
              args: [frameRes.transferId, i]
            }),
            6e3,
            "CAPTURE_TIMEOUT"
          );
          parts.push(pull?.[0]?.result || "");
        }
        result = JSON.parse(parts.join(""));
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          injectImmediately: true,
          func: (txId) => {
            if (globalThis.__auraExtractTransfers) {
              delete globalThis.__auraExtractTransfers[txId];
            }
          },
          args: [frameRes.transferId]
        }).catch(() => {
        });
      }
      await clearLargeExtraction();
    }
    if (!result || !result.ok) {
      if (result?.error === "RESTRICTED_PAGE") {
        state.restricted = true;
        state.restrictionReason = "restricted";
        return;
      }
      throw new Error(result?.reason || "Failed to extract page content");
    }
    if (tab.url && /^https?:\/\//i.test(tab.url) && result.charCount < 120) {
      const pdfMaxBytes = getMaxBytesForExt(".pdf", state.limits);
      const probe = await fetchBinaryInTab({
        tabId: tab.id,
        url: tab.url,
        maxBytes: pdfMaxBytes,
        onlyIfPdf: true,
        timeoutMs: 8e3
      }).catch(() => null);
      if (probe?.ok) {
        const filename = safeFilenameFromUrl(tab.url, ".pdf");
        loadAttachmentFromBlob({
          blob: probe.blob,
          filename,
          mime: "application/pdf",
          size: probe.size,
          source: "online_pdf",
          url: tab.url,
          title: tab.title || filename
        });
        return;
      }
    }
    const isCanvasOrJunk = Boolean(
      result.lowQuality || result.warnings?.some((w) => w.code === "LOW_SIGNAL_CONTENT") || result.largeCanvasCount > 0 && result.charCount < 240
    );
    if (isCanvasOrJunk && chrome.tabs?.captureVisibleTab) {
      state.capturingMedia = true;
      render();
      const captured = await captureFullViewportAsImage({ tabArg: tab, silentFail: true });
      if (captured) {
        return;
      }
      state.capturingMedia = false;
    }
    state.restricted = false;
    state.restrictionReason = "";
    state.previewOpen = isCanvasOrJunk;
    state.intakeFeedback = null;
    applyExtraction(result);
    state.view = "step2";
    if (result.largeCanvasCount > 0 && isCanvasOrJunk) {
      showToast(L("toastCanvasReader"));
    } else if (isCanvasOrJunk) {
      showToast(L("toastLowSignal"));
    } else {
      showToast(
        result.sourceType === "selection" ? L("toastCapturedSelection", { n: result.charCount.toLocaleString() }) : L("toastCaptured", { n: result.charCount.toLocaleString() })
      );
    }
  } catch (err) {
    const msg = String(err?.message || err);
    if (err?.code === "CAPTURE_TIMEOUT" || msg === "CAPTURE_TIMEOUT") {
      showToast(L("toastCaptureTimeout"));
    } else if (/manifest must request permission/i.test(msg)) {
      state.restrictionReason = requestedHostPerm && !state.hasOptionalHostPerm ? "perm_denied" : "not_auth";
    } else if (/extensions gallery|chrome:\/\/|chrome-extension:\/\/|cannot access a /i.test(msg)) {
      state.restricted = true;
      state.restrictionReason = "restricted";
    } else if (/cannot access/i.test(msg)) {
      state.restrictionReason = requestedHostPerm && !state.hasOptionalHostPerm ? "perm_denied" : "not_auth";
    } else {
      showToast(msg);
    }
  } finally {
    state.capturing = false;
    state.capturingMedia = false;
    render();
  }
}
function openSampleReport() {
  const sample = buildAlignedSampleReport(state.lang);
  state.activeReport = {
    isSample: true,
    lens: sample.lens,
    domain: sample.domain,
    readTime: sample.readTime,
    title: sample.title,
    verdict: sample.verdict,
    deep: sample.deep,
    lateral: sample.lateral,
    riskTag: sample.riskTag,
    risk: sample.risk,
    actionTitle: sample.actionTitle,
    action: sample.action,
    markdown: sample.markdown,
    url: sample.fullUrl
  };
  state.dangerOpen = false;
  state.reportConfirmOpen = false;
  state.prevView = state.view === "jobs" ? "jobs" : "step1";
  state.view = "report";
  render();
}
async function openJobReport(jobId) {
  try {
    const data = await pollJob(jobId);
    await upsertJobViaSW({
      job_id: jobId,
      status: data.status,
      title: data.title,
      purged: Boolean(data.purged),
      followup_eligible: Boolean(data.followup_eligible),
      followup_reason: data.followup_reason || "",
      followup_expires_date: data.followup_expires_date || "",
      email_masked: data.email_masked || "",
      email_sent: Boolean(data.email_sent),
      quota_refunded: Number(data.quota_refunded || 0),
      unreadDone: false
    });
    state.jobs = await getJobs();
    state.activeJobId = jobId;
    state.activeReport = {
      isSample: false,
      jobId,
      lens: data.purged ? L("tagPurged") : L("tagDone"),
      domain: data.email_sent ? state.lang === "zh" ? "\u5DF2\u53D1\u90AE\u4EF6" : "Emailed" : "",
      readTime: data.word_count ? state.lang === "zh" ? `${data.word_count} \u5B57` : `${data.word_count} words` : "",
      title: data.title || "Aura Brief",
      markdown: data.report_markdown || "",
      url: `${API_BASE}/?job=${encodeURIComponent(jobId)}`,
      job: data
    };
    state.dangerOpen = false;
    state.reportConfirmOpen = false;
    state.view = "report";
    render();
    chrome.runtime.sendMessage({ type: "AURA_SYNC_BADGE" }).catch(() => {
    });
  } catch (err) {
    showToast(localizeApiError(err));
  }
}
async function refreshJobsFromStorage() {
  state.jobs = await getJobs();
  syncPanelPollTimer();
  render();
}
async function pollActiveJobsInPanel() {
  const active = state.jobs.filter((j) => ACTIVE_STATUSES.has(String(j.status || "")));
  if (active.length === 0) return;
  for (const item of active) {
    try {
      const data = await pollJob(item.job_id);
      const nextStatus = String(data.status || item.status);
      const wasActive = ACTIVE_STATUSES.has(String(item.status || ""));
      await upsertJobViaSW({
        job_id: item.job_id,
        status: nextStatus,
        title: data.title || item.title,
        step_title: data.step_title || "",
        step_detail: data.step_detail || "",
        elapsed_sec: data.elapsed_sec ?? item.elapsed_sec,
        error: data.error || "",
        quota_refunded: Number(data.quota_refunded || 0),
        email_masked: data.email_masked || item.email_masked || "",
        email_sent: Boolean(data.email_sent),
        purged: Boolean(data.purged),
        followup_eligible: Boolean(data.followup_eligible),
        followup_reason: data.followup_reason || "",
        followup_expires_date: data.followup_expires_date || ""
      });
      if (wasActive && nextStatus === "done" && state.view === "progress" && state.activeJobId === item.job_id) {
        await openJobReport(item.job_id);
        return;
      }
    } catch {
    }
  }
  await refreshJobsFromStorage();
  chrome.runtime.sendMessage({ type: "AURA_SYNC_BADGE" }).catch(() => {
  });
}
function syncPanelPollTimer() {
  const hasActive = countActiveJobs(state.jobs) > 0;
  if (hasActive && !state.pollTimer) {
    state.pollTimer = setInterval(pollActiveJobsInPanel, PANEL_POLL_INTERVAL_MS);
  } else if (!hasActive && state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}
function startAuthWatch() {
  state.awaitingAuth = true;
  authWatchStartedAt = Date.now();
  render();
  if (state.authPollTimer) clearInterval(state.authPollTimer);
  state.authPollTimer = setInterval(async () => {
    if (Date.now() - authWatchStartedAt >= AUTH_WATCH_TIMEOUT_MS) {
      stopAuthWatch();
      showToast(L("toastAuthTimeout"));
      render();
      return;
    }
    try {
      const me = await fetchAuthMe();
      if (me.authenticated) {
        stopAuthWatch();
        state.auth = me;
        showToast(L("toastAuthOk"));
        render();
      }
    } catch {
    }
  }, 3e3);
}
function stopAuthWatch() {
  state.awaitingAuth = false;
  authWatchStartedAt = 0;
  if (state.authPollTimer) {
    clearInterval(state.authPollTimer);
    state.authPollTimer = null;
  }
}
async function beginGoogleLoginAndSaveDraft() {
  await saveDraft({
    extraction: state.extraction,
    effectiveText: state.effectiveText,
    trimMode: state.trimMode,
    selectedLens: state.selectedLens,
    customText: state.customText,
    view: state.view,
    hadAttachment: Boolean(state.attachment)
  });
  const url = `${API_BASE}/auth/google?next=${encodeURIComponent(AUTH_LOGIN_NEXT)}`;
  await chrome.tabs.create({ url });
  startAuthWatch();
}
function getModalFocusable(modal) {
  return Array.from(
    modal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')
  ).filter((el) => !el.classList.contains("hidden") && el.offsetParent !== null);
}
function openPaywallModal(triggerEl = null) {
  lastPaywallTrigger = triggerEl || document.activeElement;
  $("paywallMsg").classList.add("hidden");
  renderPaywallStrings();
  const modal = $("paywallModal");
  modal.classList.remove("hidden");
  const focusables = getModalFocusable(modal);
  if (focusables[0]) focusables[0].focus();
}
function closePaywallModal() {
  const modal = $("paywallModal");
  if (modal.classList.contains("hidden")) return;
  modal.classList.add("hidden");
  if (lastPaywallTrigger && typeof lastPaywallTrigger.focus === "function") {
    lastPaywallTrigger.focus();
  }
  lastPaywallTrigger = null;
}
async function handleSubmit({ skipPrecheck = false } = {}) {
  if (state.isSubmitting) return;
  const limit = Number(state.limits.effectiveMaxChars || DEFAULT_MAX_CHARS);
  const att = state.attachment;
  if (!att && (!state.extraction || !state.effectiveText.trim())) return;
  if (!att && state.effectiveText.length > limit) {
    showToast(L("truncTxt", { raw: state.effectiveText.length.toLocaleString(), limit: limit.toLocaleString() }));
    return;
  }
  const lensObj = activeLenses().find((l) => l.id === state.selectedLens) || activeLenses()[0];
  const question = state.selectedLens === "custom" ? state.customText.trim() : lensObj.question;
  if (!question) return;
  const reportLang = resolveReportLang({
    uiLang: state.lang,
    question
  });
  state.intakeFeedback = null;
  state.isSubmitting = true;
  state.isCheckingIntake = false;
  render();
  try {
    const me = await fetchAuthMe();
    state.auth = me;
    if (!me.authenticated) {
      await beginGoogleLoginAndSaveDraft();
      return;
    }
    if (me.creditsBalance <= 0) {
      openPaywallModal($("btnSubmit"));
      return;
    }
    const attDesc = att ? buildAttachmentIdeaSummary(att) : "";
    if (!skipPrecheck) {
      state.isCheckingIntake = true;
      render();
      const checkRes = await checkIntake({
        lang: reportLang,
        idea: att ? attDesc : state.effectiveText.slice(0, limit),
        question,
        hasUrlPreview: !att,
        urlPreviewChars: att ? 0 : state.effectiveText.length
      });
      state.isCheckingIntake = false;
      if (checkRes.verdict === "incomplete" || checkRes.verdict === "reject") {
        state.intakeFeedback = {
          verdict: checkRes.verdict,
          reason: checkRes.reason,
          missing: checkRes.missing || []
        };
        return;
      }
      render();
    }
    const remainingBudget = Math.max(0, limit - question.length);
    let attachmentIds = [];
    let ideaSummary = "";
    let jobTitle = "Aura Brief";
    let jobUrl = "";
    if (att) {
      const uploadRes = await uploadBinaryAttachment({
        filename: att.filename,
        blob: att.blob,
        contentType: att.mime,
        remainingBudget
      });
      attachmentIds = uploadRes?.attachment_id ? [uploadRes.attachment_id] : [];
      ideaSummary = attDesc.slice(0, limit);
      jobTitle = att.filename || att.title || "Aura Brief";
      jobUrl = att.url || "";
    } else {
      const mdFile = buildExtractionMarkdownFile(state.extraction, state.effectiveText);
      const safeDomain = (state.extraction.domain === "__manual__" ? "capture" : state.extraction.domain || "capture").replace(
        /[^\w.-]/g,
        "_"
      );
      const uploadRes = await uploadMarkdownAttachment({
        filename: `${safeDomain}.md`,
        content: mdFile,
        remainingBudget
      });
      attachmentIds = uploadRes?.attachment_id ? [uploadRes.attachment_id] : [];
      ideaSummary = [
        `Page title: ${state.extraction.title || "Untitled"}`,
        state.extraction.url ? `Source URL: ${state.extraction.url}` : null,
        `Capture: Local Defuddle (${state.effectiveText.length} / ${state.extraction.charCount} chars)`
      ].filter(Boolean).join("\n").slice(0, limit);
      jobTitle = state.extraction.title || "Aura Brief";
      jobUrl = state.extraction.url || "";
    }
    const exploreRes = await submitExplore({
      lang: reportLang,
      idea: ideaSummary,
      question,
      attachmentIds,
      emailNotify: true
    });
    const jobId = exploreRes?.job_id;
    if (!jobId) throw new Error("Server did not return a valid job_id");
    await clearDraft();
    clearAttachment();
    await upsertJobViaSW({
      job_id: jobId,
      status: exploreRes.status || "queued",
      lensId: state.selectedLens,
      title: jobTitle,
      url: jobUrl,
      email_masked: me.user?.email || "",
      elapsed_sec: 0,
      createdAt: Date.now(),
      unreadDone: false,
      notified: false
    });
    chrome.runtime.sendMessage({ type: "AURA_ENSURE_POLL_ALARM" }).catch(() => {
    });
    state.auth = await fetchAuthMe().catch(() => state.auth);
    state.activeJobId = jobId;
    state.prevView = "step1";
    state.progConfirmOpen = false;
    state.view = "progress";
    await refreshJobsFromStorage();
    showToast(L("toastSubmitted"));
  } catch (err) {
    if (err instanceof AuraApiError && (err.status === 401 || err.status === 403)) {
      await beginGoogleLoginAndSaveDraft();
    } else if (err instanceof AuraApiError && (err.status === 402 || err.code === "INSUFFICIENT_CREDITS")) {
      openPaywallModal($("btnSubmit"));
    } else {
      showToast(localizeApiError(err));
    }
  } finally {
    state.isCheckingIntake = false;
    state.isSubmitting = false;
    render();
  }
}
async function handleCheckout(packId) {
  const msg = $("paywallMsg");
  msg.textContent = "\u2026";
  msg.classList.remove("hidden");
  try {
    const res = await createCheckout(packId);
    const url = res.checkout_url || res.url || res.checkoutUrl;
    if (!url) throw new Error("No checkout URL returned");
    await chrome.tabs.create({ url });
    msg.textContent = L("toastCheckoutOpen");
  } catch (err) {
    if (err.code === "INTRO_PACK_ALREADY_USED") {
      state.auth = { ...state.auth || {}, introPackUsed: true };
      renderPaywallStrings();
    }
    msg.textContent = localizeApiError(err);
  }
}
async function handleFreeDraw() {
  const msg = $("paywallMsg");
  msg.textContent = "\u2026";
  msg.classList.remove("hidden");
  try {
    const res = await drawFreeTrial();
    state.auth = {
      ...state.auth || {},
      creditsBalance: Number(res.credits_balance ?? state.auth?.creditsBalance ?? 0),
      freeTrialEligible: res.free_trial_eligible !== false,
      freeTrialDrawnToday: true
    };
    renderPaywallStrings();
    if (res.won) {
      msg.textContent = L("toastDrawWon");
      setTimeout(() => {
        closePaywallModal();
        showToast(L("toastDrawWon"));
        render();
      }, 900);
    } else if (res.code === "already_claimed") {
      msg.textContent = L("toastDrawAlready");
    } else {
      msg.textContent = L("toastDrawMiss");
    }
  } catch (err) {
    msg.textContent = localizeApiError(err);
  }
}
async function consumePendingContextAction(pendingArg = null) {
  const session = chrome.storage?.session;
  if (!session) return false;
  let pending = pendingArg;
  if (!pending) {
    try {
      const data = await session.get(KEY_PENDING_CONTEXT_ACTION);
      pending = data?.[KEY_PENDING_CONTEXT_ACTION] || null;
    } catch {
      pending = null;
    }
  }
  if (!pending) return false;
  try {
    await session.remove(KEY_PENDING_CONTEXT_ACTION);
  } catch {
  }
  if (pending.id && pending.id === lastHandledContextActionId) {
    return false;
  }
  lastHandledContextActionId = pending.id || Date.now();
  if (pending.mode === "selection") {
    const trimmed = String(pending.selectionText || "").trim();
    if (!trimmed) return false;
    let domain = "";
    try {
      domain = pending.pageUrl ? new URL(pending.pageUrl).hostname : "";
    } catch {
      domain = "";
    }
    const struct = analyzeMarkdownStructure(trimmed);
    state.restricted = false;
    state.restrictionReason = "";
    state.previewOpen = false;
    state.intakeFeedback = null;
    applyExtraction({
      ok: true,
      sourceType: "selection",
      url: pending.pageUrl || "",
      domain: domain || "__manual__",
      title: (pending.pageTitle || domain || "Selected text").trim(),
      markdown: trimmed,
      charCount: trimmed.length,
      outline: struct.outline,
      tableCount: struct.tableCount,
      codeBlockCount: struct.codeBlockCount,
      warnings: []
    });
    state.view = "step2";
    render();
    showToast(L("toastCapturedSelection", { n: trimmed.length.toLocaleString() }));
    return true;
  }
  if (pending.mode === "image") {
    const srcUrl = String(pending.srcUrl || "").trim();
    const tabId = typeof pending.tabId === "number" ? pending.tabId : null;
    if (!srcUrl || tabId === null) {
      state.pasteOpen = true;
      showToast(L("errFetchMedia"));
      render();
      return true;
    }
    state.capturing = true;
    state.capturingMedia = true;
    state.restricted = false;
    state.restrictionReason = "";
    render();
    try {
      const urlExt = extFromNameOrUrl(srcUrl);
      const maxBytes = getMaxBytesForExt(urlExt && urlExt !== ".pdf" ? urlExt : ".png", state.limits);
      const mediaRes = await fetchBinaryInTab({
        tabId,
        url: srcUrl,
        maxBytes,
        onlyIfPdf: false,
        timeoutMs: 15e3
      });
      const fetchedExt = mediaRes.ok ? extFromMime(mediaRes.contentType) || (urlExt && urlExt !== ".pdf" ? urlExt : ".png") : "";
      const unsupportedImageFormat = mediaRes.ok && !validateAttachment({
        filename: safeFilenameFromUrl(srcUrl, fetchedExt || ".bin"),
        mime: mediaRes.contentType,
        size: mediaRes.size,
        policy: state.limits
      }).ok;
      if (mediaRes.ok && !unsupportedImageFormat) {
        const filename = safeFilenameFromUrl(srcUrl, fetchedExt);
        loadAttachmentFromBlob({
          blob: mediaRes.blob,
          filename,
          mime: mediaRes.contentType,
          size: mediaRes.size,
          source: "image",
          url: pending.pageUrl || srcUrl,
          title: pending.pageTitle || filename
        });
        return true;
      }
      if (mediaRes.error === "FILE_TOO_LARGE" || mediaRes.error === "EMPTY_FILE") {
        showToast(formatAttachmentError({ error: mediaRes.error, maxBytes }));
        return true;
      }
      const cropRes = await captureImageViaTabCrop({ tabId, srcUrl, maxBytes });
      if (!cropRes.ok) {
        state.pasteOpen = true;
        showToast(L("errFetchMedia"));
        return true;
      }
      const cropFilename = safeFilenameFromUrl(srcUrl, cropRes.ext || ".png");
      loadAttachmentFromBlob({
        blob: cropRes.blob,
        filename: cropFilename,
        mime: cropRes.contentType,
        size: cropRes.size,
        source: "image_crop",
        url: pending.pageUrl || srcUrl,
        title: pending.pageTitle || cropFilename
      });
    } catch {
      state.pasteOpen = true;
      showToast(L("errFetchMedia"));
    } finally {
      state.capturing = false;
      state.capturingMedia = false;
      render();
    }
    return true;
  }
  if (pending.mode === "fullpage") {
    state.restricted = false;
    state.restrictionReason = "";
    await captureCurrentTab({
      forceFullPage: true,
      skipPermRequest: true,
      targetTabId: typeof pending.tabId === "number" ? pending.tabId : null
    });
    return true;
  }
  return false;
}
function bindEvents() {
  $("btnBrandHome").addEventListener("click", () => {
    state.view = "step1";
    render();
  });
  $("btnOpenJobs").addEventListener("click", () => {
    if (state.view === "jobs") {
      state.view = state.prevView && state.prevView !== "jobs" ? state.prevView : "step1";
    } else {
      state.prevView = state.view && state.view !== "jobs" ? state.view : "step1";
      state.view = "jobs";
      chrome.runtime.sendMessage({ type: "AURA_MARK_READ" }).catch(() => {
      });
      refreshJobsFromStorage();
    }
    render();
  });
  $("btnCloseJobs").addEventListener("click", () => {
    state.view = state.prevView && state.prevView !== "jobs" ? state.prevView : "step1";
    render();
  });
  $("btnTheme").addEventListener("click", async () => {
    try {
      state.theme = state.theme === "dark" ? "light" : "dark";
      state.themePref = state.theme;
      await updateSettings({ theme: state.theme });
      render();
    } catch {
      showToast(L("toastActionFailed"));
    }
  });
  $("btnLang").addEventListener("click", async () => {
    try {
      state.lang = state.lang === "zh" ? "en" : "zh";
      await updateSettings({ lang: state.lang });
      if (state.view === "report" && state.activeReport?.isSample) {
        openSampleReport();
        return;
      }
      render();
    } catch {
      showToast(L("toastActionFailed"));
    }
  });
  $("btnCheckAuthNow").addEventListener("click", async () => {
    const me = await fetchAuthMe().catch(() => null);
    if (me?.authenticated) {
      stopAuthWatch();
      state.auth = me;
      showToast(L("toastAuthOk"));
      render();
    } else {
      showToast(L("toastAuthPending"));
    }
  });
  $("btnCancelAuthWait").addEventListener("click", () => {
    stopAuthWatch();
    render();
  });
  $("btnQuickSignIn").addEventListener("click", beginGoogleLoginAndSaveDraft);
  $("btnCapturePage").addEventListener("click", () => captureCurrentTab());
  $("btnTogglePaste").addEventListener("click", () => {
    state.pasteOpen = !state.pasteOpen;
    render();
    if (state.pasteOpen) $("pasteInput").focus();
  });
  $("pasteInput").addEventListener("input", () => {
    const limit = Number(state.limits.effectiveMaxChars || DEFAULT_MAX_CHARS);
    const len = $("pasteInput").value.length;
    $("pasteCount").textContent = `${len.toLocaleString()} / ${limit.toLocaleString()}`;
    $("pasteCount").classList.toggle("is-over", len > limit);
    $("btnClearPaste").classList.toggle("hidden", len === 0);
  });
  $("btnFillSamplePaste").addEventListener("click", () => {
    $("pasteInput").value = L("samplePasteText");
    render();
    $("pasteInput").focus();
  });
  $("btnClearPaste").addEventListener("click", () => {
    $("pasteInput").value = "";
    render();
    $("pasteInput").focus();
  });
  $("btnUsePaste").addEventListener("click", () => {
    const txt = $("pasteInput").value.trim();
    if (!txt) {
      showToast(L("toastPasteEmpty"));
      $("pasteInput").focus();
      return;
    }
    const struct = analyzeMarkdownStructure(txt);
    const firstLine = txt.split(/\r?\n/).find((l) => l.trim()) || txt;
    const cleanTitle = firstLine.replace(/^#{1,6}\s+/, "").trim();
    applyExtraction({
      ok: true,
      url: "",
      domain: "__manual__",
      title: cleanTitle.slice(0, 42) + (cleanTitle.length > 42 ? "\u2026" : ""),
      markdown: txt,
      charCount: txt.length,
      outline: struct.outline,
      tableCount: struct.tableCount,
      codeBlockCount: struct.codeBlockCount,
      warnings: []
    });
    state.pasteOpen = false;
    state.previewOpen = false;
    state.view = "step2";
    render();
    showToast(L("toastPasteLoaded", { n: txt.length.toLocaleString() }));
  });
  $("btnPickLocalFile").addEventListener("click", () => {
    $("localFileInput").click();
  });
  $("localFileInput").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    loadAttachmentFromBlob({
      blob: file,
      filename: file.name,
      mime: file.type,
      size: file.size,
      source: "local",
      url: "",
      title: file.name
    });
  });
  $("btnSample").addEventListener("click", openSampleReport);
  $("btnBackS1").addEventListener("click", () => {
    state.intakeFeedback = null;
    state.view = "step1";
    render();
  });
  $("btnTogglePreview").addEventListener("click", () => {
    state.previewOpen = !state.previewOpen;
    render();
  });
  $("btnRecaptureFull").addEventListener("click", () => captureCurrentTab({ forceFullPage: true }));
  $("btnSelectionFullPage").addEventListener("click", () => captureCurrentTab({ forceFullPage: true }));
  $("btnRepaste").addEventListener("click", () => {
    clearAttachment();
    state.previewOpen = false;
    state.pasteOpen = true;
    state.view = "step1";
    render();
    $("pasteInput").focus();
  });
  $("btnTrimHead").addEventListener("click", () => {
    if (!state.extraction) return;
    const limit = Number(state.limits.effectiveMaxChars || DEFAULT_MAX_CHARS);
    const trimmed = trimToHead(state.extraction.markdown, limit);
    state.effectiveText = trimmed.text;
    state.trimMode = "head";
    $("sectionPicker").classList.add("hidden");
    render();
  });
  $("btnToggleSectionTrim").addEventListener("click", () => {
    $("sectionPicker").classList.toggle("hidden");
    renderSectionPicker();
  });
  $("btnAccDisclosure").addEventListener("click", () => {
    state.discOpen = !state.discOpen;
    render();
  });
  $("customInput").addEventListener("input", (e) => {
    state.customText = e.target.value;
    if (state.intakeFeedback) {
      state.intakeFeedback = null;
      $("intakeCard").classList.add("hidden");
    }
    $("customCount").textContent = `${state.customText.length} / 400`;
    $("customCount").classList.toggle("hidden", state.customText.length < 300);
    const isOver = !state.attachment && state.effectiveText.length > Number(state.limits.effectiveMaxChars || DEFAULT_MAX_CHARS);
    $("btnSubmit").disabled = state.isSubmitting || isOver || state.selectedLens === "custom" && state.customText.trim().length === 0;
  });
  $("btnSubmit").addEventListener("click", () => withPending($("btnSubmit"), () => handleSubmit({ skipPrecheck: false })));
  $("btnProgBack").addEventListener("click", () => {
    state.progConfirmOpen = false;
    state.prevView = "step1";
    state.view = "jobs";
    refreshJobsFromStorage();
  });
  $("btnProgNew").addEventListener("click", () => {
    state.progConfirmOpen = false;
    state.view = "step1";
    render();
  });
  $("btnProgRefresh").addEventListener("click", () => withPending($("btnProgRefresh"), () => pollActiveJobsInPanel()));
  $("btnProgCancelAsk").addEventListener("click", () => {
    state.progConfirmOpen = true;
    render();
  });
  $("btnProgCancelNo").addEventListener("click", () => {
    state.progConfirmOpen = false;
    render();
  });
  $("btnProgCancelYes").addEventListener(
    "click",
    () => withPending($("btnProgCancelYes"), async () => {
      const jobId = state.activeJobId;
      if (!jobId) return;
      try {
        await cancelJob(jobId);
        let purgeOk = false;
        try {
          await purgeJob(jobId, "all");
          purgeOk = true;
        } catch {
          purgeOk = false;
        }
        await upsertJobViaSW({
          job_id: jobId,
          status: "cancelled",
          purged: purgeOk,
          purgeStatus: purgeOk ? "purged" : "purge_failed"
        });
        state.progConfirmOpen = false;
        await refreshJobsFromStorage();
        chrome.runtime.sendMessage({ type: "AURA_ENSURE_POLL_ALARM" }).catch(() => {
        });
        state.view = state.jobs.length ? "jobs" : "step1";
        render();
        showToast(purgeOk ? L("toastCancelled") : L("toastPurgeFailed"));
      } catch (err) {
        showToast(localizeApiError(err));
      }
    })
  );
  $("btnNotifyToggle").addEventListener("click", async () => {
    try {
      if (!state.notifyEnabled) {
        const granted = await chrome.permissions.request({ permissions: ["notifications"] });
        if (granted) {
          state.notifyEnabled = true;
          await updateSettings({ notifyEnabled: true });
          showToast(L("toastNotifyOn"));
        } else {
          showToast(L("toastNotifyDenied"));
        }
      } else {
        state.notifyEnabled = false;
        await updateSettings({ notifyEnabled: false });
        showToast(L("toastNotifyOff"));
      }
      render();
    } catch {
      showToast(L("toastActionFailed"));
    }
  });
  $("btnBackReport").addEventListener("click", () => {
    state.dangerOpen = false;
    state.reportConfirmOpen = false;
    state.view = state.prevView && state.prevView !== "report" ? state.prevView : "step1";
    render();
  });
  $("btnMoreDanger").addEventListener("click", (e) => {
    e.stopPropagation();
    if (state.reportConfirmOpen) state.reportConfirmOpen = false;
    else state.dangerOpen = !state.dangerOpen;
    render();
  });
  $("btnMenuCopy").addEventListener("click", () => {
    state.dangerOpen = false;
    render();
    $("btnCopy").click();
  });
  $("btnMenuExport").addEventListener("click", () => {
    state.dangerOpen = false;
    render();
    $("btnExport").click();
  });
  $("btnPurgeAsk").addEventListener("click", () => {
    state.dangerOpen = false;
    state.reportConfirmOpen = true;
    render();
    $("reportDangerPanel")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  document.addEventListener("click", (e) => {
    if (!state.dangerOpen) return;
    if (e.target.closest?.(".more-menu-anchor")) return;
    state.dangerOpen = false;
    render();
  });
  $("btnPurgeNo").addEventListener("click", () => {
    state.reportConfirmOpen = false;
    render();
  });
  $("btnPurgeYes").addEventListener(
    "click",
    () => withPending($("btnPurgeYes"), async () => {
      const jobId = state.activeReport?.jobId;
      if (!jobId) return;
      try {
        await purgeJob(jobId, "all");
        await upsertJobViaSW({ job_id: jobId, purged: true, purgeStatus: "purged", followup_eligible: false });
        state.reportConfirmOpen = false;
        state.dangerOpen = false;
        await refreshJobsFromStorage();
        state.view = state.jobs.length ? "jobs" : "step1";
        render();
        showToast(L("toastPurged"));
      } catch (err) {
        await upsertJobViaSW({ job_id: jobId, purged: false, purgeStatus: "purge_failed" }).catch(() => {
        });
        state.reportConfirmOpen = false;
        await refreshJobsFromStorage();
        showToast(L("toastPurgeFailed"));
      }
    })
  );
  $("btnUseSampleFlow").addEventListener("click", () => {
    state.selectedLens = "risk";
    const lensName = activeLenses().find((l) => l.id === "risk")?.name || "";
    if (!state.extraction) {
      state.view = "step1";
      showToast(L("toastSampleApplied", { lens: lensName }));
    } else {
      state.view = "step2";
      showToast(L("toastSampleApplied", { lens: lensName }));
    }
    render();
  });
  $("btnCopy").addEventListener("click", async () => {
    const md = state.activeReport?.markdown || "";
    try {
      await navigator.clipboard.writeText(md);
      showToast(L("toastCopied"));
    } catch {
      showToast(L("toastCopyFailed"));
    }
  });
  $("btnExport").addEventListener("click", () => {
    const md = state.activeReport?.markdown || "";
    const fileName = "aura-frontier-brief.md";
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
    showToast(L("toastExported", { name: fileName }));
  });
  $("btnSubmitFollowup").addEventListener(
    "click",
    () => withPending($("btnSubmitFollowup"), async () => {
      const jobId = state.activeReport?.jobId;
      const q = $("followupInput").value.trim();
      if (!jobId || !q) return;
      try {
        await submitFollowup(jobId, { question: q });
        $("followupInput").value = "";
        showToast(L("toastFollowupSent"));
        await openJobReport(jobId);
      } catch (err) {
        showToast(localizeApiError(err));
      }
    })
  );
  $("btnClosePaywall").addEventListener("click", closePaywallModal);
  $("paywallModal").addEventListener("click", (e) => {
    if (e.target === $("paywallModal")) closePaywallModal();
  });
  $("btnBuyIntro").addEventListener("click", () => withPending($("btnBuyIntro"), () => handleCheckout("pack_intro")));
  $("btnBuyStandard").addEventListener("click", () => withPending($("btnBuyStandard"), () => handleCheckout("pack_50")));
  $("btnFreeDraw").addEventListener("click", () => withPending($("btnFreeDraw"), () => handleFreeDraw()));
  const cleanupTimersAndMedia = () => {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
    if (state.elapsedTimer) {
      clearInterval(state.elapsedTimer);
      state.elapsedTimer = null;
    }
    if (state.authPollTimer) {
      clearInterval(state.authPollTimer);
      state.authPollTimer = null;
    }
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    clearAttachment();
  };
  window.addEventListener("pagehide", cleanupTimersAndMedia);
  document.addEventListener("keydown", (e) => {
    const modal = $("paywallModal");
    if (e.key === "Tab" && !modal.classList.contains("hidden")) {
      const focusables = getModalFocusable(modal);
      if (focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }
    if (e.key !== "Escape") return;
    if (!modal.classList.contains("hidden")) {
      closePaywallModal();
    } else if (state.reportConfirmOpen || state.dangerOpen) {
      state.reportConfirmOpen = false;
      state.dangerOpen = false;
      render();
    } else if (state.progConfirmOpen) {
      state.progConfirmOpen = false;
      render();
    } else if (state.previewOpen) {
      state.previewOpen = false;
      render();
    } else if (state.pasteOpen) {
      state.pasteOpen = false;
      render();
    }
  });
  if (chrome.permissions?.onAdded) {
    chrome.permissions.onAdded.addListener(() => {
      syncOptionalHostPerm();
    });
  }
  if (chrome.permissions?.onRemoved) {
    chrome.permissions.onRemoved.addListener(() => {
      syncOptionalHostPerm();
    });
  }
  if (chrome.tabs?.onActivated) {
    chrome.tabs.onActivated.addListener(() => {
      state.restrictionReason = "";
      checkActiveTabRestriction();
    });
  }
  if (chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg?.type === "AURA_TAB_AUTHORIZED") {
        state.restricted = false;
        state.restrictionReason = "";
        showToast(L("toastAuthorized"));
        render();
      }
    });
  }
  if (chrome.tabs?.onUpdated) {
    chrome.tabs.onUpdated.addListener(async (_tabId, changeInfo, tab) => {
      if (!state.awaitingAuth) return;
      const u = tab?.url || changeInfo?.url || "";
      if (changeInfo.status === "complete" && u.startsWith(`${API_BASE}/?ext_auth=1`)) {
        const me = await fetchAuthMe().catch(() => null);
        if (me?.authenticated) {
          stopAuthWatch();
          state.auth = me;
          showToast(L("toastAuthOk"));
          render();
        }
      }
    });
  }
  if (chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "session") return;
      const next = changes?.[KEY_PENDING_CONTEXT_ACTION]?.newValue;
      if (next) {
        consumePendingContextAction(next);
      }
    });
  }
  try {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", (ev) => {
      if (!state.themePref) {
        state.theme = ev.matches ? "dark" : "light";
        render();
      }
    });
  } catch {
  }
}
async function init() {
  const settings = await getSettings();
  state.lang = settings.lang === "zh" || settings.lang === "en" ? settings.lang : detectInitialLang();
  state.themePref = settings.theme === "dark" || settings.theme === "light" ? settings.theme : null;
  state.theme = state.themePref || detectSystemTheme();
  state.notifyEnabled = Boolean(settings.notifyEnabled);
  bindEvents();
  state.limits = await getCachedLimits();
  await syncOptionalHostPerm();
  const draft = await loadDraft();
  let restoredWithoutAttachment = false;
  if (draft) {
    if (draft.selectedLens) state.selectedLens = draft.selectedLens;
    if (draft.customText) state.customText = draft.customText;
    if (draft.extraction) {
      applyExtraction(draft.extraction);
      if (draft.effectiveText) {
        state.effectiveText = draft.effectiveText;
        state.trimMode = draft.trimMode || "full";
      }
      if (draft.view === "step2") state.view = "step2";
    }
    if (draft.hadAttachment && !state.attachment) {
      restoredWithoutAttachment = true;
    }
  }
  await checkActiveTabRestriction();
  state.jobs = await getJobs();
  syncPanelPollTimer();
  render();
  if (restoredWithoutAttachment) {
    showToast(L("toastDraftNoAttachment"));
  }
  await consumePendingContextAction();
  state.elapsedTimer = setInterval(() => {
    if (state.view !== "progress") return;
    const job = state.jobs.find((j) => j.job_id === state.activeJobId && ACTIVE_STATUSES.has(String(j.status || "")));
    if (!job) return;
    job.elapsed_sec = Number(job.elapsed_sec || 0) + 1;
    const status = String(job.status || "queued");
    $("progLiveLabel").textContent = status === "queued" ? L("progQueued", { time: formatMMSS(job.elapsed_sec) }) : L("progRunning", { time: formatMMSS(job.elapsed_sec) });
  }, 1e3);
  fetchHealth().then(async (limits) => {
    if (limits.ok) {
      state.limits = limits;
      await setCachedLimits(limits);
      render();
    }
  }).catch(() => {
  });
  fetchAuthMe().then((me) => {
    state.auth = me;
    render();
  }).catch(() => {
  });
  pollActiveJobsInPanel();
}
init();
