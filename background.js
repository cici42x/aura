// src/lib/constants.js
var API_BASE = "https://aura.x2-agents.com";
var FETCH_TIMEOUT_MS = 2e4;
var DRAFT_TTL_MS = 30 * 60 * 1e3;
var POLL_ALARM_NAME = "aura_job_poll";
var POLL_ALARM_PERIOD_MIN = 1;
var UNINSTALL_URL = "https://aura.x2-agents.com/?from=ext_uninstall&v=0.2.1";
var TERMINAL_STATUSES = /* @__PURE__ */ new Set(["done", "error", "timeout", "cancelled"]);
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

// src/lib/storage.js
var KEY_JOBS = "aura_jobs_v1";
var KEY_SETTINGS = "aura_settings_v1";
var KEY_LARGE_EXTRACT = "aura_large_extract_v1";
function getStorageArea(areaName) {
  return globalThis.chrome?.storage?.[areaName] || null;
}
async function saveLargeExtraction(extraction) {
  const session = getStorageArea("session");
  if (!session) return;
  await session.set({ [KEY_LARGE_EXTRACT]: extraction });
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
async function removeJob(jobId) {
  const jobs = await getJobs();
  const next = jobs.filter((j) => j.job_id !== jobId);
  await saveJobs(next);
  return next;
}
async function markAllJobsRead() {
  const jobs = await getJobs();
  let changed = false;
  const next = jobs.map((j) => {
    if (j.unreadDone) {
      changed = true;
      return { ...j, unreadDone: false, rev: Number(j.rev || 0) + 1 };
    }
    return j;
  });
  if (changed) await saveJobs(next);
  return next;
}
function countActiveJobs(jobs) {
  return (jobs || []).filter((j) => ACTIVE_STATUSES.has(String(j.status || ""))).length;
}
function countUnreadDoneJobs(jobs) {
  return (jobs || []).filter((j) => j.status === "done" && j.unreadDone).length;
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

// src/background.js
var CHUNK_BUFFERS = /* @__PURE__ */ new Map();
var MAX_CHUNK_COUNT = 64;
var CHUNK_BUFFER_TTL_MS = 60 * 1e3;
var jobsWriteQueue = Promise.resolve();
function enqueueJobsWrite(task) {
  const run = jobsWriteQueue.then(() => task(), () => task());
  jobsWriteQueue = run.catch(() => {
  });
  return run;
}
function cleanupExpiredChunkBuffers(now = Date.now()) {
  for (const [key, entry] of CHUNK_BUFFERS.entries()) {
    if (now - Number(entry.createdAt || 0) > CHUNK_BUFFER_TTL_MS) {
      CHUNK_BUFFERS.delete(key);
    }
  }
}
var CONTEXT_MENU_SELECTION_ID = "aura-analyze-selection";
var CONTEXT_MENU_PAGE_ID = "aura-analyze-page";
var CONTEXT_MENU_IMAGE_ID = "aura-analyze-image";
var KEY_PENDING_CONTEXT_ACTION = "aura_pending_context_action";
function registerContextMenus() {
  if (!chrome.contextMenus?.removeAll || !chrome.contextMenus?.create) return;
  chrome.contextMenus.removeAll(() => {
    const isZh = String(chrome.i18n?.getUILanguage?.() || "").toLowerCase().startsWith("zh");
    chrome.contextMenus.create({
      id: CONTEXT_MENU_SELECTION_ID,
      title: isZh ? "\u6DF1\u5EA6\u5206\u6790\u9009\u4E2D\u5185\u5BB9" : "Analyze selected text with Aura",
      contexts: ["selection"]
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_PAGE_ID,
      title: isZh ? "\u6DF1\u5EA6\u5206\u6790\u5F53\u524D\u7F51\u9875" : "Analyze this page with Aura",
      contexts: ["page"]
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IMAGE_ID,
      title: isZh ? "\u6DF1\u5EA6\u5206\u6790\u8FD9\u5F20\u56FE\u7247" : "Analyze this image with Aura",
      contexts: ["image"]
    });
  });
}
if (chrome.contextMenus?.onClicked) {
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    const menuId = info?.menuItemId;
    if (menuId !== CONTEXT_MENU_SELECTION_ID && menuId !== CONTEXT_MENU_PAGE_ID && menuId !== CONTEXT_MENU_IMAGE_ID) {
      return;
    }
    if (chrome.sidePanel?.open && tab) {
      const target = typeof tab.id === "number" ? { tabId: tab.id } : { windowId: tab.windowId };
      chrome.sidePanel.open(target).catch(() => {
        if (typeof tab.windowId === "number") {
          chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {
          });
        }
      });
    }
    const mode = menuId === CONTEXT_MENU_SELECTION_ID ? "selection" : menuId === CONTEXT_MENU_IMAGE_ID ? "image" : "fullpage";
    if (chrome.storage?.session?.set) {
      chrome.storage.session.set({
        [KEY_PENDING_CONTEXT_ACTION]: {
          id: Date.now(),
          mode,
          selectionText: info.selectionText || "",
          srcUrl: info.srcUrl || "",
          tabId: tab?.id,
          pageUrl: info.pageUrl || tab?.url || "",
          pageTitle: tab?.title || ""
        }
      }).catch(() => {
      });
    }
  });
}
function configureSidePanel() {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {
    });
  }
}
configureSidePanel();
if (chrome.action?.onClicked) {
  chrome.action.onClicked.addListener((tab) => {
    if (chrome.sidePanel?.open && tab) {
      const target = typeof tab.id === "number" ? { tabId: tab.id } : { windowId: tab.windowId };
      chrome.sidePanel.open(target).catch(() => {
        if (typeof tab.windowId === "number") {
          chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {
          });
        }
      });
    }
    if (tab && typeof tab.id === "number") {
      chrome.runtime.sendMessage({ type: "AURA_TAB_AUTHORIZED", tabId: tab.id }).catch(() => {
      });
    }
  });
}
function configureUninstallUrl() {
  if (chrome.runtime?.setUninstallURL && UNINSTALL_URL.length <= 1023) {
    chrome.runtime.setUninstallURL(UNINSTALL_URL).catch(() => {
    });
  }
}
async function syncBadge(jobsArg) {
  const jobs = jobsArg || await getJobs();
  const unread = countUnreadDoneJobs(jobs);
  const active = countActiveJobs(jobs);
  if (unread > 0) {
    await chrome.action.setBadgeText({ text: String(unread > 9 ? "9+" : unread) });
    await chrome.action.setBadgeBackgroundColor({ color: "#24583f" });
  } else if (active > 0) {
    await chrome.action.setBadgeText({ text: "\u2022" });
    await chrome.action.setBadgeBackgroundColor({ color: "#7c580c" });
  } else {
    await chrome.action.setBadgeText({ text: "" });
  }
}
async function ensurePollAlarm(jobsArg) {
  const jobs = jobsArg || await getJobs();
  const hasActive = countActiveJobs(jobs) > 0;
  const existing = await chrome.alarms.get(POLL_ALARM_NAME);
  if (hasActive && !existing) {
    chrome.alarms.create(POLL_ALARM_NAME, { periodInMinutes: POLL_ALARM_PERIOD_MIN });
  } else if (!hasActive && existing) {
    await chrome.alarms.clear(POLL_ALARM_NAME);
  }
}
async function maybeNotifyJobDone(job) {
  const settings = await getSettings();
  if (!settings.notifyEnabled) return;
  if (!chrome.permissions?.contains || !chrome.notifications?.create) return;
  const granted = await chrome.permissions.contains({ permissions: ["notifications"] });
  if (!granted) return;
  const isZh = settings.lang === "zh";
  const title = job.status === "done" ? isZh ? "Aura \u6DF1\u5EA6\u7B80\u62A5\u5DF2\u9001\u8FBE" : "Aura Deep Brief delivered" : isZh ? "Aura \u6DF1\u5EA6\u7B80\u62A5\u4EFB\u52A1\u5DF2\u7ED3\u675F" : "Aura Deep Brief finished";
  const message = job.status === "done" ? isZh ? `${job.title || "\u60A8\u7684\u6DF1\u5EA6\u7B80\u62A5"} \u5DF2\u5B8C\u6210\u5E76\u540C\u6B65\u53D1\u9001\u81F3 Google \u90AE\u7BB1\u3002` : `${job.title || "Your Deep Brief"} is ready and emailed to your Google inbox.` : isZh ? `${job.title || "\u4EFB\u52A1"} \u72B6\u6001\uFF1A${job.status}\u3002\u70B9\u51FB\u67E5\u770B\u8BE6\u60C5\u4E0E\u8FD4\u70B9\u72B6\u6001\u3002` : `${job.title || "Task"} status: ${job.status}. Open Aura to view details.`;
  chrome.notifications.create(`aura_job_${job.job_id}`, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icons/icon128.png"),
    title,
    message,
    priority: 1
  });
}
async function pollActiveJobs() {
  const jobs = await getJobs();
  const active = jobs.filter((j) => ACTIVE_STATUSES.has(String(j.status || "")));
  if (active.length === 0) {
    await ensurePollAlarm(jobs);
    await syncBadge(jobs);
    return jobs;
  }
  let latestJobs = jobs;
  for (const item of active) {
    try {
      const data = await pollJob(item.job_id);
      const nextStatus = String(data.status || item.status);
      const justFinished = TERMINAL_STATUSES.has(nextStatus) && !TERMINAL_STATUSES.has(String(item.status || ""));
      const patch = {
        job_id: item.job_id,
        status: nextStatus,
        title: data.title || item.title,
        step_index: data.step_index ?? item.step_index,
        step_title: data.step_title || item.step_title,
        step_detail: data.step_detail || item.step_detail,
        elapsed_sec: data.elapsed_sec ?? item.elapsed_sec,
        error: data.error || "",
        quota_refunded: Number(data.quota_refunded || 0),
        email_masked: data.email_masked || item.email_masked || "",
        email_sent: Boolean(data.email_sent),
        purged: Boolean(data.purged),
        purged_at: data.purged_at || null,
        source_purged_at: data.source_purged_at || null,
        has_markdown: Boolean(data.has_markdown),
        followup_eligible: Boolean(data.followup_eligible),
        followup_reason: data.followup_reason || "",
        followup_expires_date: data.followup_expires_date || "",
        followup_days_left: data.followup_days_left ?? null,
        followup_job: data.followup_job || null,
        lastPolledAt: Date.now()
      };
      if (justFinished && nextStatus === "done") {
        patch.unreadDone = true;
      }
      latestJobs = await enqueueJobsWrite(() => upsertJob(patch));
      if (justFinished && !item.notified) {
        await maybeNotifyJobDone({ ...item, ...patch });
        latestJobs = await enqueueJobsWrite(() => upsertJob({ job_id: item.job_id, notified: true }));
      }
    } catch {
    }
  }
  await ensurePollAlarm(latestJobs);
  await syncBadge(latestJobs);
  return latestJobs;
}
chrome.runtime.onInstalled.addListener(async () => {
  configureSidePanel();
  configureUninstallUrl();
  registerContextMenus();
  const jobs = await getJobs();
  await ensurePollAlarm(jobs);
  await syncBadge(jobs);
});
chrome.runtime.onStartup.addListener(async () => {
  configureSidePanel();
  const jobs = await getJobs();
  await ensurePollAlarm(jobs);
  await syncBadge(jobs);
});
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm?.name === POLL_ALARM_NAME) {
    await pollActiveJobs();
  }
});
if (chrome.notifications?.onClicked) {
  chrome.notifications.onClicked.addListener(async (notifId) => {
    chrome.notifications.clear(notifId);
    const jobs = await markAllJobsRead();
    await syncBadge(jobs);
  });
}
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== "string") return false;
  if (message.type === "AURA_EXTRACT_CHUNK") {
    cleanupExpiredChunkBuffers();
    const { transferId, index, total, chunk } = message;
    if (!transferId || typeof transferId !== "string" || !Number.isInteger(index) || !Number.isInteger(total) || total < 1 || total > MAX_CHUNK_COUNT || index < 0 || index >= total || typeof chunk !== "string") {
      sendResponse({ ok: false, error: "INVALID_CHUNK_BOUNDS" });
      return false;
    }
    const tabKey = typeof sender?.tab?.id === "number" ? sender.tab.id : "na";
    const bufferKey = `${tabKey}:${transferId}`;
    let entry = CHUNK_BUFFERS.get(bufferKey);
    if (!entry) {
      entry = { total, received: 0, parts: new Array(total), createdAt: Date.now() };
      CHUNK_BUFFERS.set(bufferKey, entry);
    } else if (entry.total !== total) {
      sendResponse({ ok: false, error: "CHUNK_TOTAL_MISMATCH" });
      return false;
    }
    if (entry.parts[index] === void 0) {
      entry.parts[index] = chunk;
      entry.received += 1;
    }
    if (entry.received === entry.total) {
      const fullJson = entry.parts.join("");
      CHUNK_BUFFERS.delete(bufferKey);
      try {
        const parsed = JSON.parse(fullJson);
        saveLargeExtraction(parsed).then(() => sendResponse({ ok: true, index, complete: true })).catch(() => sendResponse({ ok: false, index, error: "SAVE_FAILED" }));
        return true;
      } catch {
        sendResponse({ ok: false, index, error: "INVALID_CHUNK_JSON" });
        return false;
      }
    }
    sendResponse({ ok: true, index, complete: false });
    return false;
  }
  if (message.type === "AURA_JOBS_UPSERT") {
    const patch = message.jobPatch;
    if (!patch || typeof patch !== "object" || !patch.job_id) {
      sendResponse({ ok: false, error: "INVALID_JOB_PATCH" });
      return false;
    }
    enqueueJobsWrite(() => upsertJob(patch)).then(async (jobs) => {
      await ensurePollAlarm(jobs);
      await syncBadge(jobs);
      sendResponse({ ok: true, jobs });
    }).catch((err) => sendResponse({ ok: false, error: String(err?.message || err) }));
    return true;
  }
  if (message.type === "AURA_JOBS_REMOVE") {
    const jobId = message.jobId;
    if (!jobId || typeof jobId !== "string") {
      sendResponse({ ok: false, error: "INVALID_JOB_ID" });
      return false;
    }
    enqueueJobsWrite(() => removeJob(jobId)).then(async (jobs) => {
      await ensurePollAlarm(jobs);
      await syncBadge(jobs);
      sendResponse({ ok: true, jobs });
    }).catch((err) => sendResponse({ ok: false, error: String(err?.message || err) }));
    return true;
  }
  if (message.type === "AURA_ENSURE_POLL_ALARM") {
    getJobs().then(async (jobs) => {
      await ensurePollAlarm(jobs);
      await syncBadge(jobs);
      sendResponse({ ok: true });
    }).catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (message.type === "AURA_SYNC_BADGE") {
    getJobs().then(async (jobs) => {
      await syncBadge(jobs);
      sendResponse({ ok: true });
    }).catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (message.type === "AURA_MARK_READ") {
    enqueueJobsWrite(() => markAllJobsRead()).then(async (jobs) => {
      await syncBadge(jobs);
      sendResponse({ ok: true, jobs });
    }).catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (message.type === "AURA_POLL_NOW") {
    pollActiveJobs().then((jobs) => sendResponse({ ok: true, jobs })).catch(() => sendResponse({ ok: false }));
    return true;
  }
  return false;
});
