// src/cloudSync.js
// ระบบเก็บข้อมูลถาวรบน Cloud (Persistent Cloud Storage) เพื่อไม่ให้รายชื่อลูกค้า CRM, รูปงานจริง, Brand Kit และสวิตช์ Auto หายเวลา Render ฟรีรีสตาร์ต
// รองรับทั้ง Upstash Redis REST (ฟรีตลอดชีพ) และ GitHub Private Gist (ใช้บัญชี GitHub เดิมได้เลย) โดยไม่ต้องลงแพ็กเกจเพิ่ม

let syncTimer = null;
let lastSyncAt = null;
let lastSyncError = null;
let activeCloudProvider = "local_only";

function detectCloudProvider() {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return "upstash_redis";
  }
  if (process.env.GITHUB_GIST_TOKEN && process.env.GITHUB_GIST_ID) {
    return "github_gist";
  }
  return "local_only";
}

function buildCompactCloudSnapshot(db) {
  return {
    version: 2,
    savedAt: new Date().toISOString(),
    settings: {
      ...(db.settings || {}),
      // ไม่ส่ง Token ลับที่ไม่จำเป็นซ้ำหากมาจาก env
    },
    brandProfiles: (db.brandProfiles || []).map((b) => ({
      ...b,
      // เก็บ brandKit, realPhotos, logoUrl, autoRunEnabled ครบถ้วน
    })),
    agents: db.agents || [],
    leads: (db.leads || []).slice(0, 500),
    campaigns: (db.campaigns || []).slice(0, 25),
    lineLogs: (db.lineLogs || []).slice(0, 50),
    publishLogs: (db.publishLogs || []).slice(0, 50)
  };
}

async function loadFromUpstash() {
  const url = process.env.UPSTASH_REDIS_REST_URL.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
  const res = await fetch(`${url}/get/kpn_marketing_db_v2`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(`Upstash GET HTTP ${res.status}`);
  const data = await res.json();
  if (!data?.result) return null;
  return typeof data.result === "string" ? JSON.parse(data.result) : data.result;
}

async function saveToUpstash(snapshot) {
  const url = process.env.UPSTASH_REDIS_REST_URL.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
  const res = await fetch(`${url}/set/kpn_marketing_db_v2`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(snapshot)
  });
  if (!res.ok) throw new Error(`Upstash SET HTTP ${res.status}`);
  return true;
}

async function loadFromGithubGist() {
  const gistId = process.env.GITHUB_GIST_ID.trim();
  const token = process.env.GITHUB_GIST_TOKEN.trim();
  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "kpn-ai-marketing-agency"
    }
  });
  if (!res.ok) throw new Error(`GitHub Gist GET HTTP ${res.status}`);
  const data = await res.json();
  const content = data?.files?.["kpn_db.json"]?.content;
  if (!content) return null;
  return JSON.parse(content);
}

async function saveToGithubGist(snapshot) {
  const gistId = process.env.GITHUB_GIST_ID.trim();
  const token = process.env.GITHUB_GIST_TOKEN.trim();
  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "kpn-ai-marketing-agency"
    },
    body: JSON.stringify({
      files: {
        "kpn_db.json": {
          content: JSON.stringify(snapshot)
        }
      }
    })
  });
  if (!res.ok) throw new Error(`GitHub Gist PATCH HTTP ${res.status}`);
  return true;
}

async function hydrateDBFromCloud(db, saveLocalFn) {
  activeCloudProvider = detectCloudProvider();
  if (activeCloudProvider === "local_only") {
    return { hydrated: false, provider: "local_only" };
  }

  try {
    const cloudData =
      activeCloudProvider === "upstash_redis"
        ? await loadFromUpstash()
        : await loadFromGithubGist();

    if (!cloudData || typeof cloudData !== "object") {
      console.log(`☁️ [CloudSync:${activeCloudProvider}] No remote snapshot yet — will seed on next save.`);
      return { hydrated: false, provider: activeCloudProvider };
    }

    if (Array.isArray(cloudData.brandProfiles) && cloudData.brandProfiles.length > 0) {
      db.brandProfiles = cloudData.brandProfiles;
    }
    if (Array.isArray(cloudData.leads)) {
      db.leads = cloudData.leads;
    }
    if (Array.isArray(cloudData.campaigns) && cloudData.campaigns.length > 0) {
      db.campaigns = cloudData.campaigns;
    }
    if (Array.isArray(cloudData.lineLogs) && cloudData.lineLogs.length > 0) {
      db.lineLogs = cloudData.lineLogs;
    }
    if (Array.isArray(cloudData.publishLogs) && cloudData.publishLogs.length > 0) {
      db.publishLogs = cloudData.publishLogs;
    }
    if (cloudData.settings) {
      db.settings = {
        ...db.settings,
        ...cloudData.settings,
        apiKeys: { ...(db.settings.apiKeys || {}), ...(cloudData.settings.apiKeys || {}) },
        line: { ...(db.settings.line || {}), ...(cloudData.settings.line || {}) },
        scheduler: { ...(db.settings.scheduler || {}), ...(cloudData.settings.scheduler || {}) }
      };
    }

    // คง API Keys จาก Environment Variables ไว้เสมอถ้ามี
    if (process.env.GEMINI_API_KEY) {
      db.settings.apiKeys.gemini = process.env.GEMINI_API_KEY.trim();
      if (!db.settings.activeProvider || db.settings.activeProvider === "simulation") {
        db.settings.activeProvider = "gemini";
      }
    }

    if (typeof saveLocalFn === "function") saveLocalFn(db);
    lastSyncAt = cloudData.savedAt || new Date().toISOString();
    lastSyncError = null;
    console.log(`☁️ [CloudSync:${activeCloudProvider}] Restored DB from Cloud! Leads: ${db.leads.length}, Brands: ${db.brandProfiles.length}`);
    return { hydrated: true, provider: activeCloudProvider, savedAt: lastSyncAt };
  } catch (err) {
    lastSyncError = err.message;
    console.warn(`☁️ [CloudSync:${activeCloudProvider}] Restore failed:`, err.message);
    return { hydrated: false, provider: activeCloudProvider, error: err.message };
  }
}

function scheduleCloudSync(db) {
  activeCloudProvider = detectCloudProvider();
  if (activeCloudProvider === "local_only") return;

  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      const snapshot = buildCompactCloudSnapshot(db);
      if (activeCloudProvider === "upstash_redis") {
        await saveToUpstash(snapshot);
      } else if (activeCloudProvider === "github_gist") {
        await saveToGithubGist(snapshot);
      }
      lastSyncAt = new Date().toISOString();
      lastSyncError = null;
    } catch (err) {
      lastSyncError = err.message;
      console.warn(`☁️ [CloudSync:${activeCloudProvider}] Save failed:`, err.message);
    }
  }, 1500);
}

function getCloudSyncStatus() {
  activeCloudProvider = detectCloudProvider();
  return {
    provider: activeCloudProvider,
    connected: activeCloudProvider !== "local_only",
    lastSyncAt,
    lastSyncError
  };
}

module.exports = {
  hydrateDBFromCloud,
  scheduleCloudSync,
  getCloudSyncStatus,
  buildCompactCloudSnapshot
};
