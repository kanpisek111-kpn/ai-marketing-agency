// src/store.js
const fs = require("fs");
const path = require("path");
const { DEFAULT_AGENTS } = require("./defaultAgents");
const { scheduleCloudSync } = require("./cloudSync");

const DATA_DIR = path.join(__dirname, "..", "data");
const DB_PATH = path.join(DATA_DIR, "db.json");
const SEED_DB_PATH = path.join(DATA_DIR, "default_db.json");

const DEFAULT_BRAND_PROFILES = [
  {
    id: "brand_1792833736158",
    brandName: "KPN บิ้วอิน เชียงใหม่",
    icon: "🏠",
    color: "#6366f1",
    productDefault: "KPN บิ้วอิน เชียงใหม่",
    goalDefault: "10 งานใน 1 เดือน",
    targetAudienceDefault: "เจ้าของบ้าน คอนโด ร้านค้า เชียงใหม่ ที่ต้องการทำบิ้วอิน",
    budgetDefault: "1000",
    commandDefault: "รับออกแบบและติดตั้งเฟอร์นิเจอร์บิ้วอิน เชียงใหม่ งานคุณภาพมาตรฐานช่างมืออาชีพ ประเมินราคาฟรี งบไม่บานปลาย",
    fbUrl: "https://www.facebook.com/1226235303916599",
    tiktokUrl: "",
    igUrl: "",
    lineUrl: "https://manager.line.biz/account/@742srmne",
    websiteUrl: "",
    shopUrl: "",
    contactPhone: "088-7888-446",
    brandTone: "มืออาชีพ น่าเชื่อถือ เห็นผลงานจริง",
    fbPageId: "1226235303916599",
    fbPageAccessToken: "",
    igAccountId: "",
    automationWebhookUrl: ""
  },
  {
    id: "brand_fb_101163072466099",
    brandName: "รับสร้างบ้านเชียงใหม่ ลำพูน by KPN Construction",
    icon: "🏗️",
    color: "#0ea5e9",
    productDefault: "รับสร้างบ้านเชียงใหม่ ลำพูน by KPN Construction",
    goalDefault: "5 หลังใน 1 เดือน",
    targetAudienceDefault: "คนอยากสร้างบ้านในเชียงใหม่และลำพูน",
    budgetDefault: "5000",
    commandDefault: "รับสร้างบ้านเชียงใหม่ ลำพูน ครบวงจร ออกแบบฟรี ขออนุญาตฟรี คุมงบได้จริง ไม่ทิ้งงาน การันตีผลงาน",
    fbUrl: "https://www.facebook.com/101163072466099",
    lineUrl: "https://manager.line.biz/account/@742srmne",
    contactPhone: "088-7888-446",
    fbPageId: "101163072466099",
    fbPageAccessToken: ""
  },
  {
    id: "brand_fb_101149255150165",
    brandName: "KPN construction รับสร้างบ้านรีโนเวทราคาถูกภาคเหนือ",
    icon: "🔨",
    color: "#10b981",
    productDefault: "KPN construction รับสร้างบ้านและรีโนเวทภาคเหนือ",
    goalDefault: "10 งานรีโนเวท/สร้างบ้านใน 1 เดือน",
    targetAudienceDefault: "เจ้าของบ้าน อาคารพาณิชย์ ในภาคเหนือที่ต้องการสร้างบ้านหรือรีโนเวท",
    budgetDefault: "3000",
    commandDefault: "รับสร้างบ้าน ต่อเติม รีโนเวทบ้านราคาถูกภาคเหนือ โดยทีมวิศวกรและช่างมืออาชีพ ประเมินหน้างานฟรี",
    fbUrl: "https://www.facebook.com/101149255150165",
    lineUrl: "https://manager.line.biz/account/@742srmne",
    contactPhone: "088-7888-446",
    fbPageId: "101149255150165",
    fbPageAccessToken: ""
  },
  {
    "id": "brand_fb_61594349655124",
    "brandName": "บ้านรักน้องหมา",
    "icon": "🐶",
    "color": "#f97316",
    "productDefault": "เตียงน้องหมาพร้อมชุดเบาะนุ่มและหมอนเข้าชุด — บ้านรักน้องหมา",
    "goalDefault": "สร้างผู้ติดตามใหม่ 300 คน และดึงคนทักแชทสั่งซื้อเตียงน้องหมา 30 ชุดต่อเดือน",
    "targetAudienceDefault": "พ่อแม่น้องหมา สายทาสหมา เจ้าของสุนัขพันธุ์เล็ก-กลางในบ้านและคอนโด",
    "budgetDefault": "1000",
    "commandDefault": "เตียงน้องหมาพร้อมเบาะนุ่มๆ และหมอนเข้าชุด ดีไซน์น่ารักมินิมอล นอนสบาย รองรับตัวน้องได้ดี ให้ทุกการพักผ่อนเต็มไปด้วยความสุข",
    "fbUrl": "https://www.facebook.com/profile.php?id=61594349655124",
    "tiktokUrl": "",
    "igUrl": "",
    "lineUrl": "https://manager.line.biz/account/@742srmne",
    "websiteUrl": "",
    "shopUrl": "",
    "contactPhone": "",
    "brandTone": "อบอุ่น น่ารัก รักสัตว์ เป็นกันเอง",
    "fbPageId": "61594349655124",
    "fbPageAccessToken": "",
    "igAccountId": "",
    "automationWebhookUrl": ""
  }
];

function getInitialDB() {
  return {
    settings: {
      activeProvider: "simulation", // "simulation" | "gemini" | "openai" | "claude"
      activeBrandId: "brand_default_1",
      apiKeys: {
        gemini: "",
        openai: "",
        claude: ""
      },
      models: {
        gemini: "gemini-3.5-flash",
        openai: "gpt-4o-mini",
        claude: "claude-3-7-sonnet-latest"
      },
      line: {
        enabled: true,
        notifyOnStart: true,
        notifyOnEachStep: true,
        autoSendOnComplete: true,
        sendMode: "broadcast", // "push" | "broadcast"
        channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN || "",
        targetId: ""
      },
      scheduler: {
        enabled: true,
        dailyTime: "09:30",
        autoPostWithoutApproval: false,
        runAllProjects: true
      }
    },
    brandProfiles: DEFAULT_BRAND_PROFILES,
    agents: DEFAULT_AGENTS,
    campaigns: [],
    lineLogs: [],
    publishLogs: [],
    leads: []
  };
}

function applyEnvAndDefaults(parsed) {
  if (!parsed.agents || parsed.agents.length === 0) {
    parsed.agents = DEFAULT_AGENTS;
  }
  if (!parsed.settings) {
    parsed.settings = getInitialDB().settings;
  }
  if (parsed.settings.line) {
    if (parsed.settings.line.notifyOnStart === undefined) parsed.settings.line.notifyOnStart = true;
    if (parsed.settings.line.notifyOnEachStep === undefined) parsed.settings.line.notifyOnEachStep = true;
    if (parsed.settings.line.autoSendOnComplete === undefined) parsed.settings.line.autoSendOnComplete = true;
  }
  if (!parsed.settings.scheduler) {
    parsed.settings.scheduler = {
      enabled: true,
      dailyTime: "09:30",
      autoPostWithoutApproval: false,
      runAllProjects: true
    };
  } else {
    if (parsed.settings.scheduler.enabled === undefined) parsed.settings.scheduler.enabled = true;
    if (!parsed.settings.scheduler.dailyTime) parsed.settings.scheduler.dailyTime = "09:30";
    if (parsed.settings.scheduler.autoPostWithoutApproval === undefined) parsed.settings.scheduler.autoPostWithoutApproval = false;
    if (parsed.settings.scheduler.runAllProjects === undefined) parsed.settings.scheduler.runAllProjects = true;
  }
  if (!parsed.brandProfiles || parsed.brandProfiles.length === 0) {
    parsed.brandProfiles = DEFAULT_BRAND_PROFILES;
  }
  parsed.brandProfiles = parsed.brandProfiles.map((b) => ({
    ...b,
    autoRunEnabled: b.autoRunEnabled !== false
  }));
  if (!Array.isArray(parsed.settings.ignoredFbPageIds)) {
    parsed.settings.ignoredFbPageIds = ["101125258093341", "895532130501923"];
  }
  if (!parsed.settings.activeBrandId || !parsed.brandProfiles.some((b) => b.id === parsed.settings.activeBrandId)) {
    parsed.settings.activeBrandId = parsed.brandProfiles[0].id;
  }
  if (!parsed.campaigns) parsed.campaigns = [];
  if (!parsed.lineLogs) parsed.lineLogs = [];
  if (!parsed.publishLogs) parsed.publishLogs = [];
  if (!parsed.leads) parsed.leads = [];

  // เชื่อม API Key อัตโนมัติจาก Environment Variables (Render) ทุกครั้งที่เปิดเซิร์ฟเวอร์ ไม่ว่าจะมี db.json อยู่แล้วหรือไม่!
  if (!parsed.settings.apiKeys) parsed.settings.apiKeys = { gemini: "", openai: "", claude: "" };
  const envGemini = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  if (envGemini) {
    parsed.settings.apiKeys.gemini = envGemini;
    if (!parsed.settings.models) parsed.settings.models = { gemini: "gemini-3.5-flash", openai: "gpt-4o-mini", claude: "claude-3-7-sonnet-latest" };
    if (!parsed.settings.models.gemini || parsed.settings.models.gemini === "gemini-2.5-flash") {
      parsed.settings.models.gemini = "gemini-3.5-flash";
    }
    if (!parsed.settings.activeProvider || parsed.settings.activeProvider === "simulation") {
      parsed.settings.activeProvider = "gemini";
    }
  }
  const envOpenAi = (process.env.OPENAI_API_KEY || "").trim();
  if (envOpenAi) {
    parsed.settings.apiKeys.openai = envOpenAi;
  }
  const envClaude = (process.env.CLAUDE_API_KEY || process.env.ANTHROPIC_API_KEY || "").trim();
  if (envClaude) {
    parsed.settings.apiKeys.claude = envClaude;
  }
  const envLine = (process.env.LINE_CHANNEL_ACCESS_TOKEN || "").trim();
  if (envLine && parsed.settings.line) {
    parsed.settings.line.channelAccessToken = envLine;
  }
  return parsed;
}

function ensureDB() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = applyEnvAndDefaults(
      fs.existsSync(SEED_DB_PATH)
        ? JSON.parse(fs.readFileSync(SEED_DB_PATH, "utf8"))
        : getInitialDB()
    );
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = applyEnvAndDefaults(JSON.parse(raw));
    return parsed;
  } catch (err) {
    const initial = applyEnvAndDefaults(
      fs.existsSync(SEED_DB_PATH)
        ? JSON.parse(fs.readFileSync(SEED_DB_PATH, "utf8"))
        : getInitialDB()
    );
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}

function saveLocalDBOnly(db) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

function saveDB(db) {
  saveLocalDBOnly(db);
  scheduleCloudSync(db);
}

module.exports = {
  ensureDB,
  saveDB,
  saveLocalDBOnly,
  DEFAULT_AGENTS,
  DEFAULT_BRAND_PROFILES
};
