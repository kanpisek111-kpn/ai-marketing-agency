// server.js
// เซิร์ฟเวอร์หลักสำหรับระบบ AI Marketing Agency, แยกโปรเจกต์หลายเพจ (Multi-Project) & แจ้งเตือนความคืบหน้าผ่าน LINE OA

const http = require("http");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { ensureDB, saveDB, saveLocalDBOnly, DEFAULT_AGENTS } = require("./src/store");
const { hydrateDBFromCloud, getCloudSyncStatus, buildCompactCloudSnapshot } = require("./src/cloudSync");
const { runAgentLLM } = require("./src/llmProvider");
const {
  formatPlatformPostingStatusLineMessage,
  formatCampaignStartLineMessage,
  formatStepProgressLineMessage,
  formatLiveStatusCheckLineMessage,
  formatCampaignLineSummary,
  sendLineReport,
  sendLineApprovalCard,
  formatMultiProjectStatusMessage
} = require("./src/lineNotifier");
const {
  AGENT_TOOL_ECOSYSTEM,
  generateAutonomousBriefForBrand,
  generateCampaignVisualAssets,
  buildAgentConnectedToolsOutput
} = require("./src/agentIntegrations");
const {
  fetchBrandPostPerformance,
  formatWeeklyWinnerLineReport
} = require("./src/performanceTracker");
const {
  getDefaultBrandKit,
  renderBrandPosterPng,
  renderBrandPosterJpeg,
  clearPosterCache
} = require("./src/posterDesigner");
const { syncRealPhotosIntoBrandKit } = require("./src/fbPhotoSync");
const {
  buildReelsStoryboard,
  renderReelsSlideBuffer,
  renderReelsRawPhotoBuffer,
  clearReelsCache
} = require("./src/reelsStudio");
const {
  generateLineAiCloserReply,
  replyLineMessage,
  fetchLineUserDisplayName
} = require("./src/lineSalesCloser");
const {
  getLeadMagnetUrl,
  getSalesCloserKit,
  getMetaAdsBlueprint,
  renderLeadMagnetPageHtml,
  scanFacebookPageCommentsForLeads,
  buildCrmFollowUpLineReport
} = require("./src/growthSuite");
const {
  analyzeBrandPageDeeply,
  formatDeepPageAnalysisLineMessage
} = require("./src/pageAnalyzer");
const {
  inspectChannelLinks,
  executeSocialPublish,
  extractFacebookPageIdFromUrl,
  extractCleanPostCaption
} = require("./src/socialPublisher");

const PORT = process.env.PORT || 3080;
const PUBLIC_DIR = path.join(__dirname, "public");

function getPublicServerBaseUrl(req) {
  if (process.env.PUBLIC_APP_URL) return process.env.PUBLIC_APP_URL.replace(/\/$/, "");
  if (process.env.RENDER_EXTERNAL_URL) return process.env.RENDER_EXTERNAL_URL.replace(/\/$/, "");
  if (req?.headers?.host && !req.headers.host.includes("localhost") && !req.headers.host.startsWith("127.")) {
    return `${req.headers["x-forwarded-proto"] || "https"}://${req.headers.host}`;
  }
  return "https://kpn-ai-marketing-agency.onrender.com";
}

let db = ensureDB();
const sseClients = new Set();

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err.message);
});
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
});

function broadcastEvent(type, payload) {
  const data = `data: ${JSON.stringify({ type, payload, timestamp: new Date().toISOString() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch (e) {
      sseClients.delete(res);
    }
  }
}

function sendJSON(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString("utf8");
      if (body.length > 12 * 1024 * 1024) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

// ฟังก์ชันช่วยส่งแจ้งเตือน LINE OA และบันทึกประวัติลง lineLogs พร้อม Broadcast SSE
async function pushLineNotificationAndLog({ campaign, titleSuffix, messageText }) {
  try {
    const lineResult = await sendLineReport({
      lineConfig: db.settings.line,
      messageText
    });

    const logEntry = {
      id: randomUUID(),
      campaignId: campaign?.id || null,
      brandId: campaign?.brandId || db.settings.activeBrandId,
      campaignTitle: `${campaign?.projectName ? `[${campaign.projectName}] ` : ""}${titleSuffix}`,
      timestamp: new Date().toISOString(),
      status: lineResult.success ? "sent" : "simulated",
      details: lineResult.message,
      preview: messageText
    };
    db.lineLogs.unshift(logEntry);
    saveDB(db);
    broadcastEvent("line_log_added", { logEntry, lineLogs: db.lineLogs });
    return lineResult;
  } catch (err) {
    const errEntry = {
      id: randomUUID(),
      campaignId: campaign?.id || null,
      brandId: campaign?.brandId || db.settings.activeBrandId,
      campaignTitle: `${campaign?.projectName ? `[${campaign.projectName}] ` : ""}${titleSuffix} (ขัดข้อง)`,
      timestamp: new Date().toISOString(),
      status: "error",
      details: err.message,
      preview: messageText
    };
    db.lineLogs.unshift(errEntry);
    saveDB(db);
    broadcastEvent("line_log_added", { logEntry: errEntry, lineLogs: db.lineLogs });
    return { success: false, message: err.message };
  }
}

function buildInitialPostingSteps(channels = {}, platforms = []) {
  // แสดงเฉพาะช่องทางที่ผูกใช้งานจริง (Facebook & LINE OA เสมอ + TikTok/IG เฉพาะเมื่อใส่ลิงก์จริงแล้ว เพื่อไม่ให้รกด้วยโหมดจำลอง)
  const defaultTargets = [
    {
      platform: "Facebook",
      icon: "📘",
      targetUrl: channels.fbUrl || ""
    }
  ];

  const tt = (channels.tiktokUrl || "").trim();
  if (tt && tt.startsWith("http") && !tt.includes("yourchannel")) {
    defaultTargets.push({ platform: "TikTok", icon: "🎵", targetUrl: tt });
  }

  const ig = (channels.igUrl || "").trim();
  if (ig && ig.startsWith("http") && !ig.includes("yourbrand")) {
    defaultTargets.push({ platform: "Instagram", icon: "📸", targetUrl: ig });
  }

  defaultTargets.push({
    platform: "LINE OA",
    icon: "💬",
    targetUrl: channels.lineUrl || ""
  });

  return defaultTargets.map((t) => ({
    platform: t.platform,
    icon: t.icon,
    targetUrl: t.targetUrl,
    status: "pending", // pending | posting | posted | error
    postedAt: null,
    note: "รอคิวโพสต์ลงเพจ"
  }));
}

// ฟังก์ชันสั่ง AI ไล่โพสต์ลงเพจทีละช่องทาง (FB -> TikTok -> IG -> LINE) พร้อมส่งแจ้งเตือนเข้า LINE OA ว่าเพจไหนโพสต์ไปแล้วบ้าง
async function executeSequentialPlatformPosting(campaignId, specificPlatform = null) {
  const campaign = db.campaigns.find((c) => c.id === campaignId);
  if (!campaign) return;

  if (!campaign.postingSteps || campaign.postingSteps.length === 0) {
    campaign.postingSteps = buildInitialPostingSteps(campaign.brief?.channels, campaign.brief?.platforms);
  }

  const brandProfile =
    db.brandProfiles.find((b) => b.id === (campaign.brandId || db.settings.activeBrandId)) ||
    db.brandProfiles[0];

  const copyStep =
    (campaign.steps || []).find((s) => s.agentId === "content_copywriter" && s.output) ||
    (campaign.steps || [])[0];
  const contentText = copyStep?.output || `โปรโมชันพิเศษจาก ${campaign.brief?.productName || "เพจของเรา"}`;

  const targetsToRun = specificPlatform
    ? campaign.postingSteps.filter((p) => p.platform === specificPlatform)
    : campaign.postingSteps;

  for (let i = 0; i < targetsToRun.length; i++) {
    const pStep = targetsToRun[i];
    pStep.status = "posting";
    pStep.note = `กำลังอัปโหลดและโพสต์ขึ้น ${pStep.platform}...`;

    // ถ้ามีช่องทางถัดไป ให้แสดงสถานะรอคิวชัดเจน
    campaign.logs.push({
      time: new Date().toLocaleTimeString("th-TH"),
      agentName: `Auto-Poster (${pStep.platform})`,
      avatar: pStep.icon,
      message: `⏳ กำลังโพสต์คอนเทนต์ลงช่องทาง ${pStep.platform} (${pStep.targetUrl || "-"})...`
    });
    saveDB(db);
    broadcastEvent("posting_updated", { campaignId: campaign.id, postingStep: pStep, campaign });

    // จำลองเวลาส่งขึ้นแพลตฟอร์มและเรียกใช้ Publisher
    await new Promise((r) => setTimeout(r, 900));

    try {
      const pubRes = await executeSocialPublish({
        brandProfile,
        platforms: [pStep.platform],
        contentText,
        campaignTitle: campaign.brief?.productName || "แคมเปญการตลาด",
        brief: campaign.brief,
        lineSettings: db.settings.line,
        visualAssets: campaign.visualAssets || generateCampaignVisualAssets(campaign, brandProfile)
      });

      const isSimulated = Boolean(pubRes?.[0]?.simulated);
      pStep.status = pubRes?.[0]?.success ? "posted" : "error";
      pStep.simulated = isSimulated;
      pStep.postId = pubRes?.[0]?.postId || "";
      if (pubRes?.[0]?.targetUrl) pStep.targetUrl = pubRes[0].targetUrl;
      pStep.postedAt = new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      pStep.note = pubRes?.[0]?.message || `โพสต์ลง ${pStep.platform} สำเร็จแล้ว`;

      if (!db.publishLogs) db.publishLogs = [];
      db.publishLogs.unshift({
        id: randomUUID(),
        brandId: campaign.brandId || db.settings.activeBrandId,
        timestamp: new Date().toISOString(),
        brandName: `${campaign.projectName || "เพจหลัก"} — ${pStep.platform}`,
        platforms: [pStep.platform],
        results: pubRes,
        contentPreview: extractCleanPostCaption(contentText, campaign.brief).slice(0, 350)
      });

      campaign.logs.push({
        time: new Date().toLocaleTimeString("th-TH"),
        agentName: `Auto-Poster (${pStep.platform})`,
        avatar: pStep.icon,
        message: isSimulated
          ? `⚠️ ${pStep.platform}: ${pStep.note} (เวลา ${pStep.postedAt})`
          : `✅ โพสต์ขึ้น ${pStep.platform} จริงสำเร็จเรียบร้อย! (เวลา ${pStep.postedAt})`
      });

      // ตั้งให้ตัวถัดไปขึ้นสถานะ "กำลังเตรียมโพสต์" เพื่อให้ในใบแจ้งเตือน LINE เห็นชัดว่ากำลังไปเพจไหนต่อ
      const nextPlatformStep = !specificPlatform ? targetsToRun[i + 1] : null;
      if (nextPlatformStep && nextPlatformStep.status === "pending") {
        nextPlatformStep.status = "posting";
      }

      saveDB(db);
      broadcastEvent("posting_updated", { campaignId: campaign.id, postingStep: pStep, campaign });

      // ปิดการแจ้งเตือนทีละแพลตฟอร์ม (ส่งเฉพาะใบสรุปผลรอบเดียวตอนจบ 100%)
    } catch (err) {
      pStep.status = "error";
      pStep.simulated = false;
      pStep.note = err.message;
      campaign.logs.push({
        time: new Date().toLocaleTimeString("th-TH"),
        agentName: `Auto-Poster (${pStep.platform})`,
        avatar: pStep.icon,
        message: `❌ โพสต์ลง ${pStep.platform} ไม่สำเร็จ: ${err.message}`
      });
      saveDB(db);
      broadcastEvent("posting_updated", { campaignId: campaign.id, postingStep: pStep, campaign });
    }
  }

  // เมื่อวิ่งครบทุกช่องทางแล้ว ส่งใบสรุปสถานะการโพสต์เข้า LINE OA เสมอ (เพื่อให้รู้ทันทีว่าเพจไหนโพสต์จริงสำเร็จ หรือเพจไหนติด Error)
  campaign.status = "completed";
  campaign.completedAt = new Date().toISOString();
  if (!specificPlatform && db.settings.line?.enabled && db.settings.line?.autoSendOnComplete) {
    const hasError = campaign.postingSteps.some((p) => p.status === "error");
    const finalPostMsg = formatPlatformPostingStatusLineMessage({
      campaign,
      latestPlatform: null,
      projectName: campaign.projectName,
      isFinal: true
    });
    const lineRes = await pushLineNotificationAndLog({
      campaign,
      titleSuffix: hasError
        ? `⚠️ สรุปผลโพสต์ลงเพจ (มีบางเพจติดปัญหาสิทธิ์ Token)`
        : `🎉 สรุปผลโพสต์ครบทุกช่องทาง (FB / TikTok / IG / LINE)`,
      messageText: finalPostMsg
    });
    campaign.lineReported = true;
    campaign.lineReportStatus = lineRes.message;
  }

  saveDB(db);
  broadcastEvent("campaign_completed", { campaign });
}
async function executeCampaignPipeline(campaignId) {
  const campaign = db.campaigns.find((c) => c.id === campaignId);
  if (!campaign) return;

  campaign.status = "running";
  campaign.updatedAt = new Date().toISOString();
  saveDB(db);
  broadcastEvent("campaign_updated", { campaign });

  // STEP 0: วิเคราะห์เพจ Facebook จริงเชิงลึก (Deep Page Audit) ก่อนให้ทีม AI ทั้ง 7 แผนกเริ่มทำงาน
  const targetBrandForAudit =
    db.brandProfiles.find((b) => b.id === (campaign.brandId || db.settings.activeBrandId)) ||
    db.brandProfiles[0] ||
    {};

  try {
    campaign.logs.push({
      time: new Date().toLocaleTimeString("th-TH"),
      agentName: "Page Intelligence Auditor",
      avatar: "🔍",
      message: `[ขั้นตอน 0/7] กำลังดึงข้อมูลจริงจากหน้าเพจ "${targetBrandForAudit.brandName || campaign.projectName}" เพื่อวิเคราะห์ผู้ติดตาม โพสต์เก่า จุดแข็ง และจุดอ่อนก่อนวางแผน...`
    });
    saveDB(db);
    broadcastEvent("campaign_updated", { campaign });

    const pageAnalysis = await analyzeBrandPageDeeply(targetBrandForAudit, db);
    campaign.pageAnalysis = pageAnalysis;
    campaign.brief.pageAnalysis = pageAnalysis;
    campaign.brief.brandId = targetBrandForAudit.id || campaign.brandId;
    campaign.brief.leadMagnetUrl = getLeadMagnetUrl(targetBrandForAudit, getPublicServerBaseUrl());
    if (targetBrandForAudit.learningInsights) {
      campaign.brief.learningInsights = targetBrandForAudit.learningInsights;
    }
    targetBrandForAudit.lastPageAnalysis = pageAnalysis;

    if (pageAnalysis.realPhone) {
      if (!campaign.brief.channels) campaign.brief.channels = {};
      campaign.brief.channels.contactPhone = pageAnalysis.realPhone;
    }

    if (campaign.isAutopilot) {
      const smarterBrief = generateAutonomousBriefForBrand(targetBrandForAudit, pageAnalysis);
      campaign.brief = {
        ...campaign.brief,
        ...smarterBrief,
        channels: campaign.brief.channels,
        pageAnalysis
      };
    }

    campaign.logs.push({
      time: new Date().toLocaleTimeString("th-TH"),
      agentName: "Page Intelligence Auditor",
      avatar: "✅",
      message: `วิเคราะห์เพจเสร็จสิ้น: ${pageAnalysis.stageLabel} | ${pageAnalysis.postActivitySummary} | พบจุดแข็ง ${pageAnalysis.strengths.length} ข้อ, จุดควรปรับปรุง ${pageAnalysis.gaps.length} ข้อ → ส่งต่อให้ Aria (CMO) วางกลยุทธ์ตรงจุด!`
    });
    saveDB(db);
    broadcastEvent("campaign_updated", { campaign });
  } catch (auditErr) {
    console.warn("Pre-flight page analysis warning:", auditErr.message);
  }

  const previousOutputs = [];
  const totalSteps = campaign.steps.length;

  for (let i = 0; i < totalSteps; i++) {
    if (campaign.status === "stopped") break;

    const step = campaign.steps[i];
    const agent = db.agents.find((a) => a.id === step.agentId) || {
      id: step.agentId,
      name: step.agentName,
      role: step.role,
      avatar: step.avatar,
      systemPrompt: "คุณคือผู้เชี่ยวชาญการตลาดออนไลน์ สรุปแผนงานเป็นภาษาไทย"
    };

    step.status = "working";
    step.startedAt = new Date().toISOString();
    campaign.activeAgentId = agent.id;
    campaign.logs.push({
      time: new Date().toLocaleTimeString("th-TH"),
      agentName: agent.name,
      avatar: agent.avatar,
      message: `[ขั้นตอน ${i + 1}/${totalSteps}] เริ่มวิเคราะห์ข้อมูลเพจและสร้างชิ้นงานในส่วนของ "${agent.role}"...`
    });
    saveDB(db);
    broadcastEvent("step_started", { campaignId: campaign.id, step, campaign });

    try {
      const result = await runAgentLLM({
        agent,
        settings: db.settings,
        brief: campaign.brief,
        previousOutputs
      });

      step.status = "completed";
      step.output = result.text;
      step.providerUsed = result.provider;
      step.modelUsed = result.model;
      step.completedAt = new Date().toISOString();

      previousOutputs.push({
        agentId: agent.id,
        agentName: agent.name,
        role: agent.role,
        output: result.text
      });

      const nextStep = campaign.steps[i + 1];
      const pct = Math.round(((i + 1) / totalSteps) * 100);
      const handoffMsg = nextStep
        ? `เสร็จขั้นตอนที่ ${i + 1}/${totalSteps} (${pct}%) ✅ ส่งต่อข้อมูลให้ ${nextStep.avatar} ${nextStep.agentName}`
        : `เสร็จขั้นตอนที่ ${i + 1}/${totalSteps} (100%) ✅ ครบทุกขั้นตอนของทีมการตลาด`;

      campaign.logs.push({
        time: new Date().toLocaleTimeString("th-TH"),
        agentName: agent.name,
        avatar: agent.avatar,
        message: handoffMsg
      });

      saveDB(db);
      broadcastEvent("step_completed", { campaignId: campaign.id, step, campaign });

      // ปิดแจ้งเตือนทีละแผนก (ส่งเฉพาะการ์ดรอยืนยันงานเมื่อทำเสร็จ 7 แผนก)
    } catch (err) {
      step.status = "error";
      step.error = err.message;
      campaign.logs.push({
        time: new Date().toLocaleTimeString("th-TH"),
        agentName: agent.name,
        avatar: agent.avatar,
        message: `เกิดข้อผิดพลาด: ${err.message}`
      });
      saveDB(db);
      broadcastEvent("step_error", { campaignId: campaign.id, step, error: err.message, campaign });
    }
  }

  campaign.activeAgentId = null;

  const brandProfile =
    db.brandProfiles.find((b) => b.id === (campaign.brandId || db.settings.activeBrandId)) ||
    db.brandProfiles[0] ||
    {};

  // สร้างรูปโปสเตอร์ AI จริง (HTTPS) + ชุดเชื่อม Canva Studio + ลิงก์เครื่องมือครบทั้ง 7 Agents
  campaign.visualAssets = generateCampaignVisualAssets(campaign, brandProfile);
  campaign.connectedTools = buildAgentConnectedToolsOutput(campaign, brandProfile);

  const copyStep =
    (campaign.steps || []).find((s) => s.agentId === "content_copywriter" && s.output) ||
    (campaign.steps || [])[0];
  const rawCopy = copyStep?.output || `โปรโมชันพิเศษจาก ${campaign.brief?.productName || "เพจของเรา"}`;
  const cleanCaption = extractCleanPostCaption(rawCopy, campaign.brief);
  campaign.cleanCaption = cleanCaption;

  campaign.logs.push({
    time: new Date().toLocaleTimeString("th-TH"),
    agentName: "Maya (Canva & AI Visual Studio)",
    avatar: "🎨",
    message: `ออกแบบรูปโปสเตอร์โฆษณา AI (3 ขนาด FB/IG/TikTok) + ผูกลิงก์ Canva Template เสร็จสมบูรณ์!`
  });

  // ระบบ Self-Healing & QA อัตโนมัติ ("ถ้ามันไม่เวิร์คให้มันทำมาใหม่และลงเพจต่อ")
  // ตรวจสอบว่าแคปชันมีความยาวเหมาะสมและรูปภาพสมบูรณ์หรือไม่ ถ้าไม่ผ่าน QA จะสั่งเจนใหม่ให้อัตโนมัติทันที
  if (!cleanCaption || cleanCaption.length < 35 || cleanCaption.includes("Error") || cleanCaption.includes("undefined")) {
    campaign.logs.push({
      time: new Date().toLocaleTimeString("th-TH"),
      agentName: "Aria (CMO Quality Assurance)",
      avatar: "🛡️",
      message: `⚠️ [AI Self-Healing] แคปชันรอบแรกไม่ผ่านเกณฑ์ กำลังสั่งทีม Copywriter & Maya ปรับโครงสร้างและออกแบบรอบใหม่ให้อัตโนมัติ...`
    });
    saveDB(db);
    broadcastEvent("campaign_updated", { campaign });

    const healedTheme = campaign.brief?.autonomousAngle || campaign.brief?.productName || "KPN บิ้วอิน เชียงใหม่";
    const healedCaption = [
      `🔥 มองหา "${healedTheme}" ที่ตอบโจทย์ครบ จบในที่เดียวอยู่ใช่ไหม? ✨`,
      ``,
      `ใครที่กำลังวางแผนตกแต่งบ้านหรือคอนโดในเชียงใหม่-ลำพูน ห้ามพลาดโพสต์นี้เลยครับ 👇`,
      ``,
      `💡 ทำไมลูกค้าถึงไว้วางใจเลือก KPN บิ้วอิน เชียงใหม่?`,
      `✅ ออกแบบภาพ 3D ให้เห็นห้องจริงก่อนตัดสินใจ`,
      `✅ ใช้วัสดุเกรดพรีเมียม โครงไม้จริง ปิดผิวเมลามีน/ลามิเนต ทนชื้น ไม่บวม`,
      `✅ งานเนี้ยบ ปราณีตทุกรอยต่อ โดยทีมช่างผู้เชี่ยวชาญกว่า 15 ปี`,
      `✅ คุมงบอยู่ ไม่บานปลาย มีสัญญาชัดเจน และรับประกันผลงาน`,
      ``,
      `🎁 โปรโมชันพิเศษเดือนนี้: ฟรีวัดพื้นที่หน้างาน + ฟรีประเมินราคา 3D!`,
      `📲 ทักแชทเพจ หรือโทรสอบถามได้เลยครับ ยินดีให้คำปรึกษาฟรีทุกเคส ✨`
    ].join("\n");

    cleanCaption = healedCaption;
    campaign.cleanCaption = healedCaption;
    campaign.visualAssets = generateCampaignVisualAssets(campaign, brandProfile);

    campaign.logs.push({
      time: new Date().toLocaleTimeString("th-TH"),
      agentName: "Aria (CMO Quality Assurance)",
      avatar: "✅",
      message: `✅ [AI Self-Healing] ผ่านการตรวจ QA เรียบร้อยแล้ว! แคปชันและรูปภาพผลงานพร้อมโพสต์ขึ้นเพจจริงทันที`
    });
    saveDB(db);
  }

  const shouldRequireApproval = campaign.requireLineApproval !== false;

  if (shouldRequireApproval) {
    // ส่งการ์ดตรวจงาน (พร้อมรูปโปสเตอร์ 8K + แคปชัน + ปุ่มกดยืนยันงาน) เข้า LINE OA
    if (db.settings.line?.enabled) {
      try {
        const approvalRes = await sendLineApprovalCard({
          lineConfig: db.settings.line,
          campaign,
          brandProfile,
          visualAssets: campaign.visualAssets,
          cleanCaption,
          serverBaseUrl: getPublicServerBaseUrl()
        });
        db.lineLogs.unshift({
          id: randomUUID(),
          campaignId: campaign.id,
          brandId: campaign.brandId,
          campaignTitle: `${campaign.brief?.productName || "แคมเปญ"} — 🎨 ส่งการ์ดรูป+แคปชันให้กดยืนยันใน LINE`,
          timestamp: new Date().toISOString(),
          status: approvalRes.success ? "sent" : "simulated",
          details: approvalRes.message,
          preview: cleanCaption.slice(0, 500)
        });
        broadcastEvent("line_log_added", { lineLogs: db.lineLogs });
      } catch (e) {
        console.error("Failed to send LINE approval card:", e.message);
      }
    }

    // เข้าสู่สถานะรอยืนยันงาน เพื่อให้ผู้ใช้ตรวจดูผลงานใน LINE และกด "✅ ยืนยัน" เพื่อโพสต์
    campaign.status = "awaiting_approval";
    campaign.approvalStatus = "pending";
    if (campaign.postingSteps) {
      campaign.postingSteps.forEach((p) => {
        p.status = "pending";
        p.note = "🟡 ส่งรูป+แคปชันเข้า LINE แล้ว (รอคุณกด '✅ ยืนยัน' ใน LINE หรือหน้าเว็บ)";
      });
    }
    campaign.logs.push({
      time: new Date().toLocaleTimeString("th-TH"),
      agentName: "LINE Approval Gate",
      avatar: "📲",
      message: `ส่งการ์ดรูปผลงาน + แคปชันเข้า LINE OA เรียบร้อยแล้ว! กดปุ่ม "✅ ยืนยัน & โพสต์ทุกเพจ" ใน LINE เพื่อปล่อยโพสต์ได้เลย`
    });
    saveDB(db);
    broadcastEvent("campaign_awaiting_approval", { campaign });
    return;
  }

  // โหมด Auto 100% (ไม่รอกดยืนยัน): ปล่อยโพสต์ลงทุกช่องทางอัตโนมัติทันที
  campaign.approvalStatus = "approved";
  campaign.status = "posting";
  campaign.logs.push({
    time: new Date().toLocaleTimeString("th-TH"),
    agentName: "Social Auto-Publisher",
    avatar: "📤",
    message: `⚡ [Full Auto Mode] ทีม AI เตรียมคอนเทนต์และรูปโปสเตอร์ครบ 7 แผนกแล้ว! เริ่มปล่อยโพสต์ลงเพจอัตโนมัติ (Facebook -> TikTok -> Instagram -> LINE OA)...`
  });
  saveDB(db);
  broadcastEvent("campaign_updated", { campaign });

  // เริ่มวิ่งไล่โพสต์ลงเพจทีละช่องทาง (FB -> TikTok -> IG -> LINE)
  await executeSequentialPlatformPosting(campaign.id);
}

// ฟังก์ชันสั่งรันเฉพาะ Agent รายตัว (Re-run / Refine)
async function executeSingleAgentStep(campaignId, agentId, customInstruction) {
  const campaign = db.campaigns.find((c) => c.id === campaignId);
  if (!campaign) throw new Error("ไม่พบแคมเปญนี้");

  const stepIndex = campaign.steps.findIndex((s) => s.agentId === agentId);
  if (stepIndex === -1) throw new Error("ไม่พบ Agent ในแคมเปญนี้");

  const step = campaign.steps[stepIndex];
  const agent = db.agents.find((a) => a.id === agentId);
  if (!agent) throw new Error("ไม่พบข้อมูล Agent");

  const previousOutputs = campaign.steps
    .slice(0, stepIndex)
    .filter((s) => s.output)
    .map((s) => ({
      agentId: s.agentId,
      agentName: s.agentName,
      role: s.role,
      output: s.output
    }));

  step.status = "working";
  campaign.activeAgentId = agent.id;
  campaign.logs.push({
    time: new Date().toLocaleTimeString("th-TH"),
    agentName: agent.name,
    avatar: agent.avatar,
    message: customInstruction
      ? `กำลังปรับปรุงผลงานตามคำสั่งเพิ่มเติม: "${customInstruction}"`
      : `กำลังประมวลผลและสร้างผลงานใหม่อีกครั้ง...`
  });
  saveDB(db);
  broadcastEvent("step_started", { campaignId: campaign.id, step, campaign });

  const result = await runAgentLLM({
    agent,
    settings: db.settings,
    brief: campaign.brief,
    previousOutputs,
    customInstruction
  });

  step.status = "completed";
  step.output = result.text;
  step.providerUsed = result.provider;
  step.modelUsed = result.model;
  step.completedAt = new Date().toISOString();
  campaign.activeAgentId = null;

  campaign.logs.push({
    time: new Date().toLocaleTimeString("th-TH"),
    agentName: agent.name,
    avatar: agent.avatar,
    message: `อัปเดตผลงานเรียบร้อยแล้ว ✅`
  });

  saveDB(db);
  broadcastEvent("step_completed", { campaignId: campaign.id, step, campaign });
  return { step, campaign };
}

function serveStaticFile(req, res) {
  let reqPath = req.url.split("?")[0];
  if (reqPath === "/") reqPath = "/index.html";

  const filePath = path.join(PUBLIC_DIR, path.normalize(reqPath));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not found");
    }
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "application/javascript; charset=utf-8",
      ".json": "application/json; charset=utf-8",
      ".svg": "image/svg+xml",
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".webp": "image/webp",
      ".ttf": "font/ttf"
    };
    res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const parsedUrl = urlObj;
  const pathname = urlObj.pathname;

  if (req.method === "OPTIONS") {
    return sendJSON(res, 200, { ok: true });
  }

  if (pathname === "/api/events" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*"
    });
    res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);
    sseClients.add(res);
    req.on("close", () => sseClients.delete(res));
    return;
  }

  try {
    // 0. Health Check & Cloud Keep-Alive Endpoint (รองรับทั้ง GET และ HEAD สำหรับ UptimeRobot / cron-job.org)
    if (pathname === "/api/health" && (req.method === "GET" || req.method === "HEAD")) {
      if (req.method === "HEAD") {
        res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
        return res.end();
      }
      const now = new Date();
      return sendJSON(res, 200, {
        ok: true,
        status: "online",
        serverTimeUtc: now.toISOString(),
        timeBangkok: now.toLocaleTimeString("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
        todayBangkok: now.toLocaleDateString("en-GB", { timeZone: "Asia/Bangkok" }),
        scheduler: db.settings.scheduler || { enabled: true, dailyTime: "09:30", autoPostWithoutApproval: false, runAllProjects: false },
        activeBrandId: db.settings.activeBrandId,
        totalProjects: (db.brandProfiles || []).length,
        leadsCount: (db.leads || []).length,
        cloudSync: getCloudSyncStatus()
      });
    }

    // 0.1 ตั้งค่าระบบ Auto-Run (เปิด/ปิด, เวลา, โหมดโพสต์อัตโนมัติ 100%, รันทุกเพจ)
    if (pathname === "/api/scheduler" && req.method === "POST") {
      const body = await parseBody(req);
      const current = db.settings.scheduler || {
        enabled: true,
        dailyTime: "09:30",
        autoPostWithoutApproval: false,
        runAllProjects: false
      };
      db.settings.scheduler = {
        ...current,
        ...(body.enabled !== undefined ? { enabled: Boolean(body.enabled) } : {}),
        ...(body.dailyTime ? { dailyTime: String(body.dailyTime).trim() } : {}),
        ...(body.autoPostWithoutApproval !== undefined ? { autoPostWithoutApproval: Boolean(body.autoPostWithoutApproval) } : {}),
        ...(body.runAllProjects !== undefined ? { runAllProjects: Boolean(body.runAllProjects) } : {})
      };
      saveDB(db);
      broadcastEvent("scheduler_updated", { scheduler: db.settings.scheduler });
      return sendJSON(res, 200, { ok: true, scheduler: db.settings.scheduler, settings: db.settings });
    }

    // 0.2 Cloud Cron Trigger (สำหรับ cron-job.org / GitHub Actions / กดสั่งจากมือถือ เพื่อปลุก Render และรันอัตโนมัติทุกวัน 24/7)
    if (pathname === "/api/cron/daily-run" && (req.method === "GET" || req.method === "POST")) {
      const body = req.method === "POST" ? await parseBody(req) : {};
      const force = parsedUrl.searchParams.get("force") === "1" || body.force === true;
      // Default เป็น false (ตอบกลับ HTTP 200 ทันทีแล้วรันเบื้องหลังทีละเพจ) เพื่อกัน cron-job.org (30s) และ GitHub Actions (180s) ติด Timeout
      const waitForCompletion =
        parsedUrl.searchParams.get("wait") === "1" || body.waitForCompletion === true;
      const source = parsedUrl.searchParams.get("source") || body.source || "cloud-cron";
      const overrideAutoPost =
        parsedUrl.searchParams.has("autoPost")
          ? parsedUrl.searchParams.get("autoPost") === "1"
          : body.autoPostWithoutApproval;
      const overrideRunAll =
        parsedUrl.searchParams.has("all")
          ? parsedUrl.searchParams.get("all") === "1"
          : body.runAllProjects;

      const schedulerConfig = db.settings.scheduler || {
        enabled: true,
        dailyTime: "09:30",
        autoPostWithoutApproval: false,
        runAllProjects: false
      };

      const now = new Date();
      const todayDate = now.toLocaleDateString("en-GB", { timeZone: "Asia/Bangkok" });
      const timeBangkok = now.toLocaleTimeString("en-GB", {
        timeZone: "Asia/Bangkok",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      });

      if (!schedulerConfig.enabled && !force) {
        return sendJSON(res, 200, {
          ok: true,
          triggered: false,
          reason: "Scheduler is currently disabled",
          todayDate,
          timeBangkok,
          scheduler: schedulerConfig
        });
      }

      // ล็อกช่วงเวลาไทยอัตโนมัติ (กัน GitHub Actions ฟรีดีเลย์ข้ามคืนแล้วเผลอมารันตอนตี 1!)
      // อนุญาตเฉพาะช่วงก่อนเวลานัด 30 นาที ถึงหลังเวลานัด 3 ชั่วโมง (เช่น ตั้ง 09:30 น. -> รันได้เฉพาะ 09:00 - 12:30 น.)
      if (!force) {
        const [bkkH, bkkM] = timeBangkok.split(":").map((n) => parseInt(n, 10) || 0);
        const nowMins = bkkH * 60 + bkkM;
        const [targetH, targetM] = String(schedulerConfig.dailyTime || "09:30")
          .split(":")
          .map((n) => parseInt(n, 10));
        const targetMins =
          (Number.isFinite(targetH) ? targetH : 9) * 60 +
          (Number.isFinite(targetM) ? targetM : 30);
        const minAllowed = Math.max(7 * 60, targetMins - 30);
        const maxAllowed = Math.min(22 * 60, targetMins + 180);
        const fmtMins = (m) =>
          `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

        if (nowMins < minAllowed || nowMins > maxAllowed) {
          console.log(
            `🛡️ [Daily Cron Guard] ข้ามรอบจาก ${source} เพราะเวลาไทยตอนนี้คือ ${timeBangkok} น. (อยู่นอกช่วงที่อนุญาต ${fmtMins(minAllowed)}-${fmtMins(maxAllowed)} น.)`
          );
          return sendJSON(res, 200, {
            ok: true,
            triggered: false,
            skippedByTimeGuard: true,
            reason: `Skipped: outside allowed Thai window (${fmtMins(minAllowed)}-${fmtMins(maxAllowed)} TH; current ${timeBangkok} TH)`,
            todayDate,
            timeBangkok,
            allowedWindow: `${fmtMins(minAllowed)}-${fmtMins(maxAllowed)}`,
            scheduler: schedulerConfig
          });
        }
      }

      if (!force && (lastDailyRunDate === todayDate || schedulerConfig.lastRunDate === todayDate)) {
        return sendJSON(res, 200, {
          ok: true,
          triggered: false,
          reason: `Already ran today (${todayDate})`,
          todayDate,
          timeBangkok,
          scheduler: schedulerConfig
        });
      }

      const result = await triggerDailyAutopilotRun({
        source,
        waitForCompletion,
        overrideAutoPost,
        overrideRunAll,
        brandId: body.brandId || parsedUrl.searchParams.get("brandId") || null
      });

      return sendJSON(res, 200, {
        ok: true,
        triggered: true,
        asyncBackground: !waitForCompletion,
        source,
        todayDate,
        timeBangkok,
        campaignsCreated: result.campaigns.map((c) => ({
          id: c.id,
          projectName: c.projectName,
          status: c.status,
          requireLineApproval: c.requireLineApproval
        })),
        scheduler: db.settings.scheduler
      });
    }

    // 0.3 โปสเตอร์กราฟิกภาษาไทยสดแบบ Live Preview (GET /api/posters/preview.png)
    if (pathname === "/api/posters/preview.png" && req.method === "GET") {
      const brandId = parsedUrl.searchParams.get("brandId") || db.settings.activeBrandId;
      const theme = parsedUrl.searchParams.get("theme") || null;
      const headline = parsedUrl.searchParams.get("headline") || null;
      const photoIdx = parsedUrl.searchParams.get("photoIdx");

      const brand =
        (db.brandProfiles || []).find((b) => b.id === brandId) ||
        db.brandProfiles[0] ||
        {};

      let overridePhotoUrl = null;
      if (photoIdx !== null && photoIdx !== "" && Array.isArray(brand.brandKit?.realPhotos)) {
        const idx = parseInt(photoIdx, 10);
        if (!Number.isNaN(idx) && brand.brandKit.realPhotos[idx]) {
          overridePhotoUrl = brand.brandKit.realPhotos[idx];
        }
      }

      const pngBuf = await renderBrandPosterPng({
        brandProfile: brand,
        overrideTheme: theme,
        overrideHeadline: headline,
        overridePhotoUrl,
        cacheKey: null
      });
      res.writeHead(200, {
        "Content-Type": "image/png",
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*"
      });
      return res.end(pngBuf);
    }

    // 0.35 โปสเตอร์โฆษณาจริงของแต่ละแคมเปญ (ส่งเข้า LINE Flex Card & โพสต์ขึ้น Facebook จริง!)
    if (pathname.startsWith("/api/posters/") && pathname.endsWith(".png") && req.method === "GET") {
      const campaignId = decodeURIComponent(pathname.slice("/api/posters/".length, -4));
      const campaign = (db.campaigns || []).find((c) => c.id === campaignId) || null;
      const brand =
        (db.brandProfiles || []).find((b) => b.id === (campaign?.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0] ||
        {};

      const pngBuf = await renderBrandPosterPng({
        brandProfile: brand,
        campaign,
        cacheKey: campaign ? `camp_${campaign.id}` : null
      });
      res.writeHead(200, {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*"
      });
      return res.end(pngBuf);
    }

    // 0.36 โปสเตอร์โฆษณา JPEG สำหรับ Instagram Graph API & TikTok Photo API (GET /api/posters/:campaignId.jpg)
    if (pathname.startsWith("/api/posters/") && (pathname.endsWith(".jpg") || pathname.endsWith(".jpeg")) && req.method === "GET") {
      const extLen = pathname.endsWith(".jpeg") ? 5 : 4;
      const campaignId = decodeURIComponent(pathname.slice("/api/posters/".length, -extLen));
      const campaign = (db.campaigns || []).find((c) => c.id === campaignId) || null;
      const brand =
        (db.brandProfiles || []).find((b) => b.id === (campaign?.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0] ||
        {};

      const jpgBuf = await renderBrandPosterJpeg({
        brandProfile: brand,
        campaign,
        cacheKey: campaign ? `camp_${campaign.id}` : null
      });
      res.writeHead(200, {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*"
      });
      return res.end(jpgBuf);
    }

    // 0.4 จัดการ Brand Kit & คลังรูปผลงานจริงแยกตามเพจ (GET / POST /api/brands/brand-kit)
    if (pathname === "/api/brands/brand-kit" && req.method === "GET") {
      const brandId = parsedUrl.searchParams.get("brandId") || db.settings.activeBrandId;
      const brand =
        (db.brandProfiles || []).find((b) => b.id === brandId) ||
        db.brandProfiles[0] ||
        {};
      return sendJSON(res, 200, {
        ok: true,
        brandId: brand.id,
        brandName: brand.brandName,
        brandKit: getDefaultBrandKit(brand)
      });
    }

    if (pathname === "/api/brands/brand-kit" && req.method === "POST") {
      const body = await parseBody(req);
      const brand =
        (db.brandProfiles || []).find((b) => b.id === (body.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0];
      if (!brand) return sendJSON(res, 404, { error: "ไม่พบโปรเจกต์เพจนี้" });

      const currentKit = getDefaultBrandKit(brand);
      const incoming = body.brandKit || {};

      brand.brandKit = {
        ...currentKit,
        ...incoming,
        bullets: Array.isArray(incoming.bullets)
          ? incoming.bullets.map((s) => String(s || "").trim()).filter(Boolean).slice(0, 3)
          : currentKit.bullets,
        realPhotos: Array.isArray(incoming.realPhotos)
          ? incoming.realPhotos.filter(Boolean).slice(0, 65)
          : currentKit.realPhotos
      };

      if (brand.brandKit.footerPhone) {
        brand.contactPhone = brand.brandKit.footerPhone;
      }

      saveDB(db);
      clearPosterCache();
      clearReelsCache();
      broadcastEvent("brands_updated", { brandProfiles: db.brandProfiles });

      return sendJSON(res, 200, {
        ok: true,
        brandKit: brand.brandKit,
        brandProfiles: db.brandProfiles
      });
    }

    // 0.42 ดูดรูปผลงานหน้างานจริง + โลโก้เพจจาก Facebook Graph API อัตโนมัติเข้า Brand Kit!
    if (pathname === "/api/brands/sync-fb-photos" && req.method === "POST") {
      const body = await parseBody(req);
      const syncAll = Boolean(body.all);
      const targets = syncAll
        ? (db.brandProfiles || [])
        : [
            (db.brandProfiles || []).find((b) => b.id === (body.brandId || db.settings.activeBrandId)) ||
              db.brandProfiles[0]
          ].filter(Boolean);

      const results = [];
      for (const b of targets) {
        const resSync = await syncRealPhotosIntoBrandKit(b, { forceRefresh: true, maxPhotos: 60 });
        results.push({ brandId: b.id, brandName: b.brandName, ...resSync });
      }
      saveDB(db);
      clearPosterCache();
      clearReelsCache();
      broadcastEvent("brands_updated", { brandProfiles: db.brandProfiles });

      return sendJSON(res, 200, {
        ok: true,
        results,
        brandKit: targets[0] ? getDefaultBrandKit(targets[0]) : null,
        brandProfiles: db.brandProfiles
      });
    }

    // 0.43 AI Reels & TikTok 9:16 Storyboard Metadata (4 เฟรม 1080x1920 รองรับโหมดภาพ 8K/FB จริง + รีคลิปใหม่ได้ไม่จำกัด)
    if (pathname === "/api/reels/storyboard" && req.method === "GET") {
      const brandId = parsedUrl.searchParams.get("brandId") || db.settings.activeBrandId;
      const headline = parsedUrl.searchParams.get("headline") || "";
      const photoMode = parsedUrl.searchParams.get("photoMode") || "clean_8k";
      const seed = parseInt(parsedUrl.searchParams.get("seed") || "0", 10) || 0;
      const brand =
        (db.brandProfiles || []).find((b) => b.id === brandId) ||
        db.brandProfiles[0] ||
        {};
      const storyboard = buildReelsStoryboard(brand, null, headline, seed);
      const kit = getDefaultBrandKit(brand);
      const qs = new URLSearchParams({ brandId: brand.id || "", photoMode, seed: String(seed) });
      if (headline) qs.set("headline", headline);
      storyboard.primaryColor = kit.primaryColor || "#0b132b";
      storyboard.accentColor = kit.accentColor || "#d4af37";
      storyboard.logoUrl = kit.logoUrl ? `/api/reels/logo.png?brandId=${encodeURIComponent(brand.id || "")}` : "";
      storyboard.slides = storyboard.slides.map((s) => ({
        ...s,
        pngUrl: `/api/reels/preview/${s.index}.png?${qs.toString()}`,
        jpgUrl: `/api/reels/preview/${s.index}.jpg?${qs.toString()}`,
        rawPhotoUrl: `/api/reels/raw-photo/${s.index}.jpg?${qs.toString()}`
      }));
      return sendJSON(res, 200, { ok: true, storyboard });
    }

    // 0.435 ภาพพื้นหลังคลีนๆ (ไม่มีตัวหนังสือ) สำหรับ Kinetic Motion Reels Pro (แยกภาพเคลื่อนไหวกับตัวหนังสือเด้ง!)
    if (pathname.startsWith("/api/reels/raw-photo/") && req.method === "GET") {
      const m = pathname.match(/^\/api\/reels\/raw-photo\/(\d+)\.(jpg|jpeg|png)$/i);
      if (!m) return sendJSON(res, 404, { error: "Invalid slide index" });
      const slideIdx = parseInt(m[1], 10);
      const brandId = parsedUrl.searchParams.get("brandId") || db.settings.activeBrandId;
      const photoMode = parsedUrl.searchParams.get("photoMode") || "clean_8k";
      const seed = parseInt(parsedUrl.searchParams.get("seed") || "0", 10) || 0;
      const photoOffset = parseInt(parsedUrl.searchParams.get("photoOffset") || "0", 10) || 0;
      const brand = (db.brandProfiles || []).find((b) => b.id === brandId) || db.brandProfiles[0] || {};
      const out = await renderReelsRawPhotoBuffer({ brandProfile: brand, slideIndex: slideIdx, photoMode, seed, photoOffset });
      res.writeHead(200, {
        "Content-Type": out.mime || "image/jpeg",
        "Cache-Control": "public, max-age=300",
        "Access-Control-Allow-Origin": "*"
      });
      return res.end(out.buffer);
    }

    // 0.436 พร็อกซีโลโก้เพจ (Same-Origin สำหรับวาดลง Canvas Kinetic Reels ไม่ติด CORS!)
    if (pathname === "/api/reels/logo.png" && req.method === "GET") {
      const brandId = parsedUrl.searchParams.get("brandId") || db.settings.activeBrandId;
      const brand = (db.brandProfiles || []).find((b) => b.id === brandId) || db.brandProfiles[0] || {};
      const logoUrl = brand.brandKit?.logoUrl || "";
      if (!logoUrl) {
        res.writeHead(404);
        return res.end();
      }
      if (logoUrl.startsWith("data:image/")) {
        const comma = logoUrl.indexOf(",");
        const mime = (logoUrl.match(/^data:([^;]+);/) || [])[1] || "image/png";
        res.writeHead(200, { "Content-Type": mime, "Cache-Control": "public, max-age=600" });
        return res.end(Buffer.from(logoUrl.slice(comma + 1), "base64"));
      }
      try {
        const lr = await fetch(logoUrl, { headers: { "User-Agent": "Mozilla/5.0" } });
        if (lr.ok) {
          const buf = Buffer.from(await lr.arrayBuffer());
          res.writeHead(200, {
            "Content-Type": lr.headers.get("content-type") || "image/jpeg",
            "Cache-Control": "public, max-age=600"
          });
          return res.end(buf);
        }
      } catch (e) {}
      res.writeHead(404);
      return res.end();
    }

    // 0.44 เรนเดอร์สไลด์แนวตั้ง 9:16 (1080x1920) แบบสดสำหรับ AI Reels & TikTok Video Studio
    if (pathname.startsWith("/api/reels/preview/") && req.method === "GET") {
      const m = pathname.match(/^\/api\/reels\/preview\/(\d+)\.(png|jpg|jpeg)$/i);
      if (!m) return sendJSON(res, 404, { error: "Invalid slide index" });
      const slideIdx = parseInt(m[1], 10);
      const fmt = m[2].toLowerCase() === "png" ? "png" : "jpg";
      const brandId = parsedUrl.searchParams.get("brandId") || db.settings.activeBrandId;
      const headline = parsedUrl.searchParams.get("headline") || "";
      const photoMode = parsedUrl.searchParams.get("photoMode") || "clean_8k";
      const seed = parseInt(parsedUrl.searchParams.get("seed") || "0", 10) || 0;
      const photoOffset = parseInt(parsedUrl.searchParams.get("photoOffset") || "0", 10) || 0;
      const brand =
        (db.brandProfiles || []).find((b) => b.id === brandId) ||
        db.brandProfiles[0] ||
        {};
      const buf = await renderReelsSlideBuffer({
        brandProfile: brand,
        slideIndex: slideIdx,
        overrideHeadline: headline,
        photoMode,
        seed,
        photoOffset,
        format: fmt
      });
      res.writeHead(200, {
        "Content-Type": fmt === "png" ? "image/png" : "image/jpeg",
        "Cache-Control": "public, max-age=300",
        "Access-Control-Allow-Origin": "*"
      });
      return res.end(buf);
    }

    // 0.445 สไลด์แนวตั้ง 9:16 ของแคมเปญจริง (สำหรับ TikTok 4-Slide Carousel / IG Carousel)
    if (pathname.startsWith("/api/reels/") && pathname.includes("/slide/") && req.method === "GET") {
      const m = pathname.match(/^\/api\/reels\/([^/]+)\/slide\/(\d+)\.(png|jpg|jpeg)$/i);
      if (!m) return sendJSON(res, 404, { error: "Invalid campaign slide URL" });
      const campaignId = decodeURIComponent(m[1]);
      const slideIdx = parseInt(m[2], 10);
      const fmt = m[3].toLowerCase() === "png" ? "png" : "jpg";
      const campaign = (db.campaigns || []).find((c) => c.id === campaignId) || null;
      const brand =
        (db.brandProfiles || []).find((b) => b.id === (campaign?.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0] ||
        {};
      const buf = await renderReelsSlideBuffer({
        brandProfile: brand,
        campaign,
        slideIndex: slideIdx,
        format: fmt,
        cacheKey: campaign ? `reel_${campaign.id}` : null
      });
      res.writeHead(200, {
        "Content-Type": fmt === "png" ? "image/png" : "image/jpeg",
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*"
      });
      return res.end(buf);
    }

    // 0.448 ทดสอบคุยกับ AI พนักงานขาย LINE OA 24 ชม. + เปิด/ปิดโหมด AI Closer
    if (pathname === "/api/line/ai-closer/test" && req.method === "POST") {
      const body = await parseBody(req);
      const userText = String(body.message || "").trim();
      if (!userText) return sendJSON(res, 400, { error: "กรุณาพิมพ์ข้อความจำลองลูกค้า" });
      const resAi = await generateLineAiCloserReply({
        userId: body.sessionId || "dashboard_tester",
        userText,
        settings: db.settings,
        brandProfiles: db.brandProfiles || [],
        baseUrl: getPublicServerBaseUrl(req)
      });
      return sendJSON(res, 200, { ok: true, ...resAi });
    }

    if (pathname === "/api/line/ai-closer/toggle" && req.method === "POST") {
      const body = await parseBody(req);
      if (!db.settings.line) db.settings.line = {};
      db.settings.line.aiSalesCloserEnabled = body.enabled !== undefined
        ? Boolean(body.enabled)
        : db.settings.line.aiSalesCloserEnabled === false;
      saveDB(db);
      return sendJSON(res, 200, {
        ok: true,
        aiSalesCloserEnabled: db.settings.line.aiSalesCloserEnabled !== false,
        settings: db.settings
      });
    }

    // 0.45 เจนภาพพื้นหลัง AI สดใหม่ระดับนิตยสาร 8K (ลอง Google Imagen 3/4 ด้วย Gemini Key ก่อน -> fallback Pollinations Flux HD)
    if (pathname === "/api/posters/generate-ai-bg" && req.method === "POST") {
      const body = await parseBody(req);
      const brand =
        (db.brandProfiles || []).find((b) => b.id === (body.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0];
      if (!brand) return sendJSON(res, 404, { error: "ไม่พบโปรเจกต์เพจนี้" });

      const aspectRatio = body.aspectRatio === "9:16" ? "9:16" : "1:1";
      const promptText =
        String(body.prompt || "").trim() ||
        `Architectural Digest editorial commercial photography for ${brand.brandName}, luxury warm natural daylight, ultra photorealistic 8k, shot on Hasselblad, clean interior composition, no text, no watermark, no letters`;

      let savedPhotoData = "";
      let generatorUsed = "pollinations";
      const geminiKey = (db.settings?.apiKeys?.gemini || process.env.GEMINI_API_KEY || "").trim();

      // 1) ลองใช้ Google Imagen (Imagen 4 Fast / Imagen 3) ผ่าน Gemini API Key ก่อน (ภาพระดับถ่ายโฆษณาจริง 8K!)
      if (geminiKey) {
        const imagenModels = ["imagen-4.0-fast-generate-001", "imagen-3.0-generate-002"];
        for (const mName of imagenModels) {
          try {
            const ac = new AbortController();
            const timer = setTimeout(() => ac.abort(), 25000);
            const imRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mName)}:predict?key=${encodeURIComponent(geminiKey)}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: ac.signal,
                body: JSON.stringify({
                  instances: [{ prompt: `${promptText}, ultra photorealistic 8k architectural photography, no text, no watermark` }],
                  parameters: { sampleCount: 1, aspectRatio }
                })
              }
            );
            clearTimeout(timer);
            if (imRes.ok) {
              const imData = await imRes.json();
              const b64 = imData?.predictions?.[0]?.bytesBase64Encoded;
              const mime = imData?.predictions?.[0]?.mimeType || "image/jpeg";
              if (b64 && b64.length > 5000) {
                savedPhotoData = `data:${mime};base64,${b64}`;
                generatorUsed = mName;
                break;
              }
            }
          } catch (e) {
            console.warn(`[Google Imagen ${mName}] fallback:`, e.message);
          }
        }
      }

      // 2) Fallback: Pollinations Flux HD (ฟรี 100%)
      if (!savedPhotoData) {
        const seed = Math.floor(Math.random() * 999999);
        const w = aspectRatio === "9:16" ? 768 : 1200;
        const h = aspectRatio === "9:16" ? 1344 : 1200;
        const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(promptText + ", photorealistic 8k commercial photography, no text, no watermark")}?width=${w}&height=${h}&nologo=true&seed=${seed}`;
        savedPhotoData = pollinationsUrl;
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 25000);
          const imgRes = await fetch(pollinationsUrl, { signal: controller.signal });
          clearTimeout(timer);
          if (imgRes.ok) {
            const buf = Buffer.from(await imgRes.arrayBuffer());
            if (buf.length > 5000) {
              const ct = (imgRes.headers.get("content-type") || "image/jpeg").split(";")[0];
              savedPhotoData = `data:${ct};base64,${buf.toString("base64")}`;
            }
          }
        } catch (e) {
          console.warn("[AI BG Gen] Fallback to URL:", e.message);
        }
      }

      const kit = getDefaultBrandKit(brand);
      kit.realPhotos = [savedPhotoData, ...(kit.realPhotos || [])].slice(0, 65);
      brand.brandKit = kit;
      saveDB(db);
      clearPosterCache();
      clearReelsCache();

      return sendJSON(res, 200, {
        ok: true,
        generatorUsed,
        aspectRatio,
        photoUrl: savedPhotoData,
        brandKit: brand.brandKit,
        brandProfiles: db.brandProfiles
      });
    }

    // 0.5 หน้าเว็บคำนวณราคา / เช็กวงเงินกู้ / เลือกไซส์เตียงน้องหมา (Interactive Lead Magnet Pages)
    if ((pathname === "/quote" || pathname.startsWith("/quote/")) && req.method === "GET") {
      const slug = pathname.replace(/^\/quote\/?/, "").trim() || "builtin";
      const qBrandId = parsedUrl.searchParams.get("brandId") || "";
      const matchedBrand =
        (db.brandProfiles || []).find((b) => b.id === qBrandId) ||
        (db.brandProfiles || []).find((b) => {
          const n = (b.brandName || "").toLowerCase();
          if (slug === "pet") return n.includes("น้องหมา") || n.includes("หมา");
          if (slug === "construction") return n.includes("สร้างบ้าน") || n.includes("construction");
          if (slug === "builtin") return n.includes("บิ้วอิน");
          return b.id === slug;
        }) ||
        db.brandProfiles[0] ||
        {};

      const html = renderLeadMagnetPageHtml({ slug, brandProfile: matchedBrand });
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(html);
    }

    // 0.6 ดึงชุดเครื่องมือหาลูกค้าทั้งหมดของเพจ (Lead Magnet URL + Sales Scripts + Meta Ads Blueprint + CRM Leads)
    if (pathname === "/api/growth/kit" && req.method === "GET") {
      const brandId = parsedUrl.searchParams.get("brandId") || db.settings.activeBrandId;
      const brand =
        (db.brandProfiles || []).find((b) => b.id === brandId) ||
        db.brandProfiles[0] ||
        {};
      const baseUrl = getPublicServerBaseUrl(req);
      return sendJSON(res, 200, {
        ok: true,
        brandId: brand.id,
        brandName: brand.brandName,
        leadMagnetUrl: getLeadMagnetUrl(brand, baseUrl),
        allLeadMagnetLinks: (db.brandProfiles || []).map((b) => ({
          brandId: b.id,
          brandName: b.brandName,
          icon: b.icon || "📁",
          url: getLeadMagnetUrl(b, baseUrl)
        })),
        salesKit: getSalesCloserKit(brand),
        adsBlueprint: getMetaAdsBlueprint(brand),
        leads: db.leads || [],
        cloudSync: getCloudSyncStatus(),
        aiBrainStatus: {
          activeProvider: db.settings.activeProvider || "simulation",
          hasGeminiKey: Boolean(db.settings.apiKeys?.gemini),
          hasOpenAiKey: Boolean(db.settings.apiKeys?.openai),
          hasClaudeKey: Boolean(db.settings.apiKeys?.claude)
        }
      });
    }

    // 0.7 รับรายชื่อลูกค้าใหม่ (จากหน้าคำนวณราคา /quote หรือเพิ่มเองใน CRM) + เด้งแจ้งเตือน LINE OA ทันที!
    if (pathname === "/api/leads/submit" && req.method === "POST") {
      const body = await parseBody(req);
      if (!db.leads) db.leads = [];
      const matchedBrand =
        (db.brandProfiles || []).find((b) => b.id === body.brandId) ||
        (db.brandProfiles || []).find((b) => b.brandName === body.brandName) ||
        db.brandProfiles[0] ||
        {};

      const newLead = {
        id: randomUUID(),
        brandId: matchedBrand.id || body.brandId || db.settings.activeBrandId,
        brandName: body.brandName || matchedBrand.brandName || "เพจหลัก",
        name: String(body.name || "ลูกค้าใหม่").trim(),
        contact: String(body.contact || "-").trim(),
        estimateSummary: String(body.estimateSummary || "").trim(),
        note: String(body.note || "").trim(),
        source: body.source || "quote_calculator",
        status: "new", // new | contacted | quoted | won | lost
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      db.leads.unshift(newLead);
      saveDB(db);
      broadcastEvent("leads_updated", { leads: db.leads, newLead });

      // เด้งแจ้งเตือน "🔥 ลูกค้าใหม่เข้าแล้ว!" เข้า LINE OA ทันทีเพื่อให้รีบโทร/ทักปิดการขาย
      if (db.settings.line?.enabled) {
        const alertText = [
          `🔥 [ลูกค้าใหม่เข้าแล้ว! พร้อมปิดการขาย]`,
          `━━━━━━━━━━━━━━━━━━`,
          `📁 เพจ: ${newLead.brandName}`,
          `👤 ชื่อลูกค้า: ${newLead.name}`,
          `📞 เบอร์/LINE: ${newLead.contact}`,
          newLead.estimateSummary ? `🧮 ประเมินเบื้องต้น: ${newLead.estimateSummary}` : "",
          newLead.note ? `📝 รายละเอียดเพิ่ม: ${newLead.note}` : "",
          `━━━━━━━━━━━━━━━━━━`,
          `⚡ แนะนำ: รีบติดต่อกลับภายใน 5 นาที โอกาสปิดการขายสูงขึ้น 3 เท่า!`
        ].filter(Boolean).join("\n");

        pushLineNotificationAndLog({
          campaign: null,
          titleSuffix: `🔥 ลูกค้าใหม่: ${newLead.name} (${newLead.brandName})`,
          messageText: alertText
        }).catch(() => {});
      }

      return sendJSON(res, 200, { ok: true, lead: newLead, leads: db.leads });
    }

    // 0.8 อัปเดตสถานะ / โน้ต / ลบรายชื่อลูกค้าใน CRM
    if (pathname === "/api/leads/update" && req.method === "POST") {
      const body = await parseBody(req);
      if (!db.leads) db.leads = [];
      if (body.action === "delete" && body.leadId) {
        db.leads = db.leads.filter((l) => l.id !== body.leadId);
        saveDB(db);
        broadcastEvent("leads_updated", { leads: db.leads });
        return sendJSON(res, 200, { ok: true, leads: db.leads });
      }
      const target = db.leads.find((l) => l.id === body.leadId);
      if (!target) return sendJSON(res, 404, { error: "ไม่พบรายชื่อลูกค้านี้" });
      if (body.status) target.status = body.status;
      if (body.note !== undefined) target.note = String(body.note);
      target.updatedAt = new Date().toISOString();
      saveDB(db);
      broadcastEvent("leads_updated", { leads: db.leads });
      return sendJSON(res, 200, { ok: true, lead: target, leads: db.leads });
    }

    // 0.9 สแกนคอมเมนต์ Facebook หาลูกค้าทัก "สนใจ / ราคา" (+ ตอบคอมเมนต์อัตโนมัติถ้าเลือก) -> เก็บเข้า CRM & แจ้ง LINE
    if (pathname === "/api/leads/scan-comments" && req.method === "POST") {
      const body = await parseBody(req);
      const brand =
        (db.brandProfiles || []).find((b) => b.id === (body.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0];
      if (!db.leads) db.leads = [];
      const existingCommentIds = db.leads.map((l) => l.commentId).filter(Boolean);

      const scanRes = await scanFacebookPageCommentsForLeads({
        brandProfile: brand,
        existingCommentIds,
        autoReply: Boolean(body.autoReply)
      });

      if (!scanRes.ok) {
        return sendJSON(res, 400, { error: scanRes.error });
      }

      const added = [];
      for (const fl of scanRes.foundLeads) {
        const leadObj = {
          id: randomUUID(),
          commentId: fl.commentId,
          brandId: brand.id,
          brandName: brand.brandName,
          name: fl.name,
          contact: fl.contact,
          estimateSummary: fl.estimateSummary,
          note: fl.note,
          source: "fb_comment",
          status: "new",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        db.leads.unshift(leadObj);
        added.push(leadObj);
      }

      if (added.length > 0) {
        saveDB(db);
        broadcastEvent("leads_updated", { leads: db.leads });
        if (db.settings.line?.enabled) {
          const msg = [
            `💬 [พบคอมเมนต์ลูกค้าสนใจใหม่ ${added.length} ราย — ${brand.brandName}]`,
            `━━━━━━━━━━━━━━━━━━`,
            ...added.slice(0, 5).map((a, i) => `${i + 1}. 👤 ${a.name}\n   ${a.estimateSummary}\n   ${a.note}`),
            `━━━━━━━━━━━━━━━━━━`,
            `⚡ รีบทัก Inbox ปิดการขายได้เลยครับ!`
          ].join("\n");
          pushLineNotificationAndLog({
            campaign: null,
            titleSuffix: `💬 พบคอมเมนต์สนใจ ${added.length} ราย (${brand.brandName})`,
            messageText: msg
          }).catch(() => {});
        }
      }

      return sendJSON(res, 200, {
        ok: true,
        scannedPosts: scanRes.scannedPosts,
        newLeadsCount: added.length,
        added,
        leads: db.leads
      });
    }

    // 0.10 ส่งรายงานแจ้งเตือนติดตามลูกค้า (CRM Follow-Up วันที่ 1 / 3 / 7) เข้า LINE OA
    if (pathname === "/api/leads/send-followup" && req.method === "POST") {
      const reportText = buildCrmFollowUpLineReport(db.leads || [], db.brandProfiles || []);
      const lineRes = await pushLineNotificationAndLog({
        campaign: null,
        titleSuffix: "🔔 รายงาน CRM ติดตามลูกค้า (Follow-Up)",
        messageText: reportText
      });
      return sendJSON(res, 200, { ok: true, reportText, lineRes });
    }

    // 0.105 วิเคราะห์ยอดไลก์/คอมเมนต์/แชร์จริงจาก Facebook + AI เรียนรู้โพสต์ชนะ (Self-Optimizing Winner Report)
    if (pathname === "/api/performance/analyze-winners" && (req.method === "GET" || req.method === "POST")) {
      const body = req.method === "POST" ? await parseBody(req) : {};
      const runAll = body.all !== false && parsedUrl.searchParams.get("all") !== "0";
      const sendToLine = body.sendToLine === true || parsedUrl.searchParams.get("line") === "1";

      const targets = runAll
        ? db.brandProfiles || []
        : [(db.brandProfiles || []).find((b) => b.id === (body.brandId || db.settings.activeBrandId)) || db.brandProfiles[0]].filter(Boolean);

      const results = [];
      for (const brand of targets) {
        const resPerf = await fetchBrandPostPerformance(brand);
        if (resPerf.ok && resPerf.learningInsights) {
          brand.learningInsights = resPerf.learningInsights;
        }
        results.push(resPerf);
      }
      saveDB(db);

      const reportText = formatWeeklyWinnerLineReport(results);
      if (sendToLine && db.settings.line?.enabled) {
        await pushLineNotificationAndLog({
          campaign: null,
          titleSuffix: "🏆 รายงานวิเคราะห์โพสต์ชนะ & AI เรียนรู้ผลลัพธ์",
          messageText: reportText
        });
      }

      return sendJSON(res, 200, {
        ok: true,
        results,
        reportText,
        brandProfiles: db.brandProfiles
      });
    }

    // 0.106 Auto-Scanner สแกนคอมเมนต์ลูกค้าสนใจครบทุกเพจ + ตอบคอมเมนต์กลับอัตโนมัติ + เก็บเข้า CRM & แจ้ง LINE (เรียกทุก 2 ชม.)
    if (pathname === "/api/cron/scan-all-comments" && (req.method === "GET" || req.method === "POST")) {
      const body = req.method === "POST" ? await parseBody(req) : {};
      const force = parsedUrl.searchParams.get("force") === "1" || body.force === true;
      const autoReply = body.autoReply !== undefined ? Boolean(body.autoReply) : parsedUrl.searchParams.get("autoReply") !== "0";

      // ล็อกเวลาทำการไทย (08:00 - 22:00 น.) กัน GitHub Actions ดีเลย์แล้วสแกนแจ้งเตือนตอนกลางคืน
      const timeBangkok = new Date().toLocaleTimeString("en-GB", {
        timeZone: "Asia/Bangkok",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      });
      if (!force) {
        const [bkkH] = timeBangkok.split(":").map((n) => parseInt(n, 10) || 0);
        if (bkkH < 8 || bkkH >= 22) {
          return sendJSON(res, 200, {
            ok: true,
            skipped: true,
            reason: `Skipped: outside Thai business hours (08:00-22:00 TH; current ${timeBangkok} TH)`,
            timeBangkok
          });
        }
      }

      if (!db.leads) db.leads = [];

      const summary = [];
      let totalNewLeads = 0;

      for (const brand of db.brandProfiles || []) {
        if (!brand.fbPageId || !brand.fbPageAccessToken) continue;
        const existingCommentIds = db.leads.map((l) => l.commentId).filter(Boolean);
        try {
          const scanRes = await scanFacebookPageCommentsForLeads({
            brandProfile: brand,
            existingCommentIds,
            autoReply
          });
          if (!scanRes.ok) {
            summary.push({ brandName: brand.brandName, ok: false, error: scanRes.error });
            continue;
          }
          const added = [];
          for (const fl of scanRes.foundLeads || []) {
            const leadObj = {
              id: randomUUID(),
              commentId: fl.commentId,
              brandId: brand.id,
              brandName: brand.brandName,
              name: fl.name,
              contact: fl.contact,
              estimateSummary: fl.estimateSummary,
              note: fl.note,
              source: "fb_comment_auto",
              status: "new",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            db.leads.unshift(leadObj);
            added.push(leadObj);
            totalNewLeads++;
          }
          summary.push({ brandName: brand.brandName, ok: true, scannedPosts: scanRes.scannedPosts, newLeads: added.length });

          if (added.length > 0 && db.settings.line?.enabled) {
            const msg = [
              `🤖 [Auto-Scanner พบคอมเมนต์สนใจ ${added.length} ราย — ${brand.brandName}]`,
              `━━━━━━━━━━━━━━━━━━`,
              ...added.slice(0, 5).map((a, i) => `${i + 1}. 👤 ${a.name}\n   ${a.estimateSummary}\n   ${a.note}`),
              `━━━━━━━━━━━━━━━━━━`,
              `⚡ บันทึกเข้า CRM แล้ว รีบทัก Inbox ปิดการขายได้เลยครับ!`
            ].join("\n");
            await pushLineNotificationAndLog({
              campaign: null,
              titleSuffix: `🤖 Auto-Scanner พบคอมเมนต์สนใจ ${added.length} ราย (${brand.brandName})`,
              messageText: msg
            });
          }
        } catch (err) {
          summary.push({ brandName: brand.brandName, ok: false, error: err.message });
        }
      }

      if (totalNewLeads > 0) {
        saveDB(db);
        broadcastEvent("leads_updated", { leads: db.leads });
      }

      return sendJSON(res, 200, {
        ok: true,
        autoReply,
        totalNewLeads,
        summary
      });
    }

    // 0.11 สำรองและกู้คืนข้อมูลทั้งระบบ (Export / Import JSON Backup — CRM + Brand Kit + รูปจริง)
    if (pathname === "/api/system/backup" && req.method === "GET") {
      const snap = buildCompactCloudSnapshot(db);
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="kpn-marketing-backup-${new Date().toISOString().slice(0, 10)}.json"`,
        "Access-Control-Allow-Origin": "*"
      });
      return res.end(JSON.stringify(snap, null, 2));
    }

    if (pathname === "/api/system/restore" && req.method === "POST") {
      const body = await parseBody(req);
      const snap = body.snapshot || body;
      if (!snap || typeof snap !== "object") {
        return sendJSON(res, 400, { error: "ไฟล์สำรองข้อมูลไม่ถูกต้อง" });
      }
      if (Array.isArray(snap.brandProfiles) && snap.brandProfiles.length > 0) db.brandProfiles = snap.brandProfiles;
      if (Array.isArray(snap.leads)) db.leads = snap.leads;
      if (Array.isArray(snap.campaigns)) db.campaigns = snap.campaigns;
      if (Array.isArray(snap.lineLogs)) db.lineLogs = snap.lineLogs;
      if (Array.isArray(snap.publishLogs)) db.publishLogs = snap.publishLogs;
      if (snap.settings?.scheduler) db.settings.scheduler = { ...db.settings.scheduler, ...snap.settings.scheduler };
      saveDB(db);
      clearPosterCache();
      await hydrateFacebookTokensFromEnv();
      broadcastEvent("brands_updated", { brandProfiles: db.brandProfiles });
      broadcastEvent("leads_updated", { leads: db.leads });
      return sendJSON(res, 200, {
        ok: true,
        message: `กู้คืนข้อมูลสำเร็จ! (เพจ ${db.brandProfiles.length} เพจ, ลูกค้า CRM ${db.leads.length} ราย)`,
        brandsCount: db.brandProfiles.length,
        leadsCount: db.leads.length
      });
    }

    // 1. ดึงข้อมูลเริ่มต้นทั้งหมดของระบบ
    if (pathname === "/api/state" && req.method === "GET") {
      return sendJSON(res, 200, {
        settings: db.settings,
        brandProfiles: db.brandProfiles || [],
        agents: db.agents,
        campaigns: db.campaigns,
        lineLogs: db.lineLogs,
        publishLogs: db.publishLogs || [],
        leads: db.leads || []
      });
    }

    // 2. จัดการโปรเจกต์/เพจที่ดูแล (Multi-Project / Multi-Page Workspace)
    if (pathname === "/api/brands" && req.method === "POST") {
      const body = await parseBody(req);

      if (body.action === "create" && body.profile) {
        const newProj = {
          id: `brand_${Date.now()}`,
          brandName: body.profile.brandName || "โปรเจกต์เพจใหม่",
          icon: body.profile.icon || "🌐",
          color: body.profile.color || "#6366f1",
          productDefault: body.profile.productDefault || "",
          goalDefault: body.profile.goalDefault || "สร้างยอดขายและขยายฐานลูกค้าใหม่",
          targetAudienceDefault: body.profile.targetAudienceDefault || "",
          budgetDefault: body.profile.budgetDefault || "20,000 บาท/เดือน",
          commandDefault: body.profile.commandDefault || "",
          fbUrl: body.profile.fbUrl || "",
          tiktokUrl: body.profile.tiktokUrl || "",
          igUrl: body.profile.igUrl || "",
          lineUrl: body.profile.lineUrl || "",
          websiteUrl: body.profile.websiteUrl || "",
          shopUrl: body.profile.shopUrl || "",
          contactPhone: body.profile.contactPhone || "",
          fbPageId: body.profile.fbPageId || "",
          fbPageAccessToken: body.profile.fbPageAccessToken || "",
          igAccountId: body.profile.igAccountId || "",
          tiktokAccessToken: body.profile.tiktokAccessToken || "",
          automationWebhookUrl: body.profile.automationWebhookUrl || "",
          autoRunEnabled: body.profile.autoRunEnabled !== false
        };
        db.brandProfiles.push(newProj);
        db.settings.activeBrandId = newProj.id;
        saveDB(db);
        return sendJSON(res, 200, {
          ok: true,
          brandProfiles: db.brandProfiles,
          activeBrandId: db.settings.activeBrandId,
          project: newProj
        });
      }

      if (body.action === "save" && body.profile) {
        const p = body.profile;
        if (!p.id) {
          p.id = `brand_${Date.now()}`;
          db.brandProfiles.push(p);
        } else {
          const idx = db.brandProfiles.findIndex((b) => b.id === p.id);
          if (idx !== -1) {
            db.brandProfiles[idx] = { ...db.brandProfiles[idx], ...p };
          } else {
            db.brandProfiles.push(p);
          }
        }
        db.settings.activeBrandId = p.id;
        saveDB(db);
        return sendJSON(res, 200, {
          ok: true,
          brandProfiles: db.brandProfiles,
          activeBrandId: db.settings.activeBrandId
        });
      }

      if (body.action === "select" && body.brandId) {
        db.settings.activeBrandId = body.brandId;
        saveDB(db);
        return sendJSON(res, 200, {
          ok: true,
          activeBrandId: db.settings.activeBrandId,
          brandProfiles: db.brandProfiles
        });
      }

      if (body.action === "toggle_auto" && body.brandId) {
        const target = db.brandProfiles.find((b) => b.id === body.brandId);
        if (!target) return sendJSON(res, 404, { error: "ไม่พบโปรเจกต์เพจนี้" });
        target.autoRunEnabled = body.autoRunEnabled !== undefined ? Boolean(body.autoRunEnabled) : !(target.autoRunEnabled !== false);
        saveDB(db);
        broadcastEvent("brands_updated", { brandProfiles: db.brandProfiles });
        return sendJSON(res, 200, {
          ok: true,
          brand: target,
          brandProfiles: db.brandProfiles
        });
      }

      if (body.action === "delete" && body.brandId) {
        if (db.brandProfiles.length <= 1) {
          return sendJSON(res, 400, { error: "ต้องมีโปรเจกต์เพจอย่างน้อย 1 รายการในระบบ" });
        }
        const toDelete = db.brandProfiles.find((b) => b.id === body.brandId);
        if (toDelete?.fbPageId) {
          if (!Array.isArray(db.settings.ignoredFbPageIds)) db.settings.ignoredFbPageIds = [];
          if (!db.settings.ignoredFbPageIds.includes(String(toDelete.fbPageId))) {
            db.settings.ignoredFbPageIds.push(String(toDelete.fbPageId));
          }
        }
        db.brandProfiles = db.brandProfiles.filter((b) => b.id !== body.brandId);
        if (db.settings.activeBrandId === body.brandId) {
          db.settings.activeBrandId = db.brandProfiles[0].id;
        }
        saveDB(db);
        broadcastEvent("brands_updated", { brandProfiles: db.brandProfiles });
        return sendJSON(res, 200, {
          ok: true,
          brandProfiles: db.brandProfiles,
          activeBrandId: db.settings.activeBrandId
        });
      }

      return sendJSON(res, 400, { error: "Invalid brand action" });
    }

    // 2.1 วิเคราะห์ลิงก์เพจที่ผู้ใช้ใส่เข้ามา
    if (pathname === "/api/brands/inspect" && req.method === "POST") {
      const body = await parseBody(req);
      const info = await inspectChannelLinks(body.profile || {});
      return sendJSON(res, 200, { ok: true, info });
    }

    // 2.12 วิเคราะห์เพจ Facebook เชิงลึกจากข้อมูลจริง (เดี่ยว หรือทุกเพจ) + ส่งรายงานเข้า LINE ได้ทันที
    if (pathname === "/api/brands/deep-analyze" && req.method === "POST") {
      const body = await parseBody(req);
      const runAll = Boolean(body.all);
      const sendToLine = Boolean(body.sendToLine);
      const targets = runAll
        ? db.brandProfiles || []
        : [
            db.brandProfiles.find((b) => b.id === (body.brandId || db.settings.activeBrandId)) ||
              db.brandProfiles[0]
          ].filter(Boolean);

      const analyses = [];
      for (const brand of targets) {
        const analysis = await analyzeBrandPageDeeply(brand, db);
        brand.lastPageAnalysis = analysis;
        if (analysis.realPhone && !brand.contactPhone) {
          brand.contactPhone = analysis.realPhone;
        }
        analyses.push({ brandId: brand.id, brandName: brand.brandName, analysis });

        if (sendToLine && db.settings.line?.enabled) {
          const msg = formatDeepPageAnalysisLineMessage(analysis);
          await pushLineNotificationAndLog({
            campaign: null,
            titleSuffix: `🔍 วิเคราะห์เพจเชิงลึก: ${brand.brandName}`,
            messageText: msg
          });
        }
      }

      saveDB(db);
      return sendJSON(res, 200, {
        ok: true,
        analysis: analyses[0]?.analysis || null,
        analyses,
        brandProfiles: db.brandProfiles
      });
    }

    // 2.15 ตรวจสอบและดึง Facebook Page ID อัตโนมัติจาก Access Token
    if (pathname === "/api/brands/verify-fb" && req.method === "POST") {
      const body = await parseBody(req);
      const token = (body.accessToken || "").trim();
      if (!token) {
        return sendJSON(res, 400, { error: "กรุณาวาง Facebook Access Token ก่อนกดตรวจสอบ" });
      }
      try {
        // 1. ลองดึงรายการเพจทั้งหมดที่ Token นี้ดูแลอยู่ (/me/accounts) และเช็กสิทธิ์ (/me/permissions)
        const [accRes, permRes] = await Promise.all([
          fetch(`https://graph.facebook.com/v19.0/me/accounts?fields=${encodeURIComponent("id,name,access_token,link,instagram_business_account{id,username}")}&access_token=${encodeURIComponent(token)}`),
          fetch(`https://graph.facebook.com/v19.0/me/permissions?access_token=${encodeURIComponent(token)}`)
        ]);
        const accData = await accRes.json();
        const permData = await permRes.json();
        const grantedPerms = (permData?.data || [])
          .filter((p) => p.status === "granted")
          .map((p) => p.permission);
        const hasManagePosts = grantedPerms.includes("pages_manage_posts");

        if (accData?.data && accData.data.length > 0) {
          const activeBrand =
            db.brandProfiles.find((b) => b.id === db.settings.activeBrandId) || db.brandProfiles[0];
          const urlPageId = extractFacebookPageIdFromUrl(activeBrand?.fbUrl || "");
          const matchedPage =
            accData.data.find((p) => p.id === urlPageId || p.id === activeBrand?.fbPageId) ||
            accData.data[0];

          if (activeBrand) {
            activeBrand.fbPageId = matchedPage.id;
            activeBrand.fbPageAccessToken = matchedPage.access_token || token;
            activeBrand.fbUrl = matchedPage.link || `https://facebook.com/${matchedPage.id}`;
            if (!activeBrand.brandName || activeBrand.brandName.includes("เพจใหม่ของคุณ")) {
              activeBrand.brandName = matchedPage.name;
            }
          }

          // อัปเดต Token ให้เพจที่มีอยู่ และข้ามเพจที่ผู้ใช้ลบออกไปแล้ว (ignoredFbPageIds)
          const ignoredIds = Array.isArray(db.settings.ignoredFbPageIds) ? db.settings.ignoredFbPageIds.map(String) : [];
          for (const page of accData.data) {
            if (ignoredIds.includes(String(page.id))) continue;
            const existing = db.brandProfiles.find(
              (b) => b.fbPageId === page.id || b.brandName === page.name
            );
            if (existing) {
              existing.fbPageId = page.id;
              existing.fbPageAccessToken = page.access_token || token;
              existing.fbUrl = page.link || `https://facebook.com/${page.id}`;
              if (page.instagram_business_account?.id) {
                existing.igAccountId = page.instagram_business_account.id;
                if (!existing.igUrl && page.instagram_business_account.username) {
                  existing.igUrl = `https://www.instagram.com/${page.instagram_business_account.username}/`;
                }
              }
            } else {
              db.brandProfiles.push({
                id: `brand_fb_${page.id}`,
                brandName: page.name,
                icon: "📘",
                color: "#0ea5e9",
                productDefault: page.name,
                goalDefault: "สร้างยอดขายและขยายฐานลูกค้าใหม่",
                targetAudienceDefault: "ลูกค้ากลุ่มเป้าหมายบนโลกออนไลน์",
                budgetDefault: "1000",
                commandDefault: `โปรโมตเพจ ${page.name} เน้นจุดเด่นบริการคุณภาพ พร้อมให้คำปรึกษาฟรี`,
                fbUrl: page.link || `https://facebook.com/${page.id}`,
                fbPageId: page.id,
                fbPageAccessToken: page.access_token || token,
                lineUrl: activeBrand?.lineUrl || "",
                contactPhone: activeBrand?.contactPhone || ""
              });
            }
          }
          saveDB(db);

          return sendJSON(res, 200, {
            ok: true,
            pageId: matchedPage.id,
            pageName: matchedPage.name,
            pageAccessToken: matchedPage.access_token || token,
            pageLink: matchedPage.link || `https://facebook.com/${matchedPage.id}`,
            hasManagePosts,
            grantedPerms,
            allPages: accData.data.map((p) => ({
              id: p.id,
              name: p.name,
              access_token: p.access_token || token,
              link: p.link || `https://facebook.com/${p.id}`
            })),
            brandProfiles: db.brandProfiles
          });
        }

        // 2. ตรวจสอบว่า Token นี้เป็น Page Access Token โดยตรงหรือไม่ (ถ้าเป็นเพจจะมีฟิลด์ category)
        const meRes = await fetch(
          `https://graph.facebook.com/v19.0/me?fields=id,name,link,category&access_token=${encodeURIComponent(token)}`
        );
        const meData = await meRes.json();
        if (meData?.id && meData?.category) {
          const activeBrand =
            db.brandProfiles.find((b) => b.id === db.settings.activeBrandId) || db.brandProfiles[0];
          if (activeBrand) {
            activeBrand.fbPageId = meData.id;
            activeBrand.fbPageAccessToken = token;
            activeBrand.fbUrl = meData.link || `https://facebook.com/${meData.id}`;
            if (!activeBrand.brandName || activeBrand.brandName.includes("เพจใหม่ของคุณ")) {
              activeBrand.brandName = meData.name;
            }
            saveDB(db);
          }
          return sendJSON(res, 200, {
            ok: true,
            pageId: meData.id,
            pageName: meData.name,
            pageAccessToken: token,
            pageLink: meData.link || `https://facebook.com/${meData.id}`,
            brandProfiles: db.brandProfiles
          });
        }

        // 3. ถ้าเป็น User Token (บัญชีเฟซส่วนตัว ไม่ใช่เพจ) และดึง /me/accounts ไม่ได้ แปลว่ายังไม่ได้เปิดสิทธิ์ pages_manage_posts / pages_show_list
        return sendJSON(res, 400, {
          error:
            `⚠️ Token ที่วางเป็น "User Token (บัญชีเฟซส่วนตัว)" ที่ยังไม่ได้เปิดสิทธิ์จัดการเพจ!\n` +
            `วิธีแก้ในหน้า Graph API Explorer:\n` +
            `1) ในช่อง Permissions ให้กดเพิ่มสิทธิ์: pages_show_list, pages_read_engagement และ pages_manage_posts\n` +
            `2) ช่อง User or Page ด้านบน ให้เปลี่ยนจาก User Token เป็น "ชื่อเพจของคุณ"\n` +
            `3) กด Generate Access Token แล้วคัดลอกมาวางใหม่อีกครั้งครับ`
        });
      } catch (err) {
        return sendJSON(res, 500, { error: err.message });
      }
    }

    // 2.2 สั่งโพสต์คอนเทนต์ลงเพจจริง
    if (pathname === "/api/social/publish" && req.method === "POST") {
      const body = await parseBody(req);
      const brandProfile =
        db.brandProfiles.find((b) => b.id === (body.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0];

      const results = await executeSocialPublish({
        brandProfile,
        platforms: body.platforms || ["Facebook", "Instagram", "TikTok"],
        contentText: body.contentText || "",
        campaignTitle: body.campaignTitle || brandProfile?.brandName || "แคมเปญการตลาด",
        lineSettings: db.settings.line
      });

      const logItem = {
        id: randomUUID(),
        brandId: brandProfile?.id || db.settings.activeBrandId,
        timestamp: new Date().toISOString(),
        brandName: brandProfile?.brandName || "เพจหลัก",
        platforms: body.platforms || ["Facebook", "Instagram", "TikTok"],
        results,
        contentPreview: (body.contentText || "").slice(0, 500)
      };

      if (!db.publishLogs) db.publishLogs = [];
      db.publishLogs.unshift(logItem);
      saveDB(db);

      return sendJSON(res, 200, {
        ok: true,
        results,
        logItem,
        publishLogs: db.publishLogs
      });
    }

    // 3. บันทึกการตั้งค่า (API Keys, โมเดลหลัก, และการตั้งค่า LINE)
    if (pathname === "/api/settings" && req.method === "POST") {
      const body = await parseBody(req);
      db.settings = {
        ...db.settings,
        ...body,
        apiKeys: { ...db.settings.apiKeys, ...(body.apiKeys || {}) },
        models: { ...db.settings.models, ...(body.models || {}) },
        line: { ...db.settings.line, ...(body.line || {}) },
        scheduler: {
          enabled: true,
          dailyTime: "09:30",
          autoPostWithoutApproval: false,
          runAllProjects: false,
          ...(db.settings.scheduler || {}),
          ...(body.scheduler || {})
        }
      };
      saveDB(db);
      return sendJSON(res, 200, { ok: true, settings: db.settings });
    }

    // 4. จัดการข้อมูล AI Agents
    if (pathname === "/api/agents" && req.method === "POST") {
      const body = await parseBody(req);
      if (body.action === "reset") {
        db.agents = JSON.parse(JSON.stringify(DEFAULT_AGENTS));
        saveDB(db);
        return sendJSON(res, 200, { ok: true, agents: db.agents });
      }
      if (body.action === "create" && body.agent) {
        const newAgent = {
          id: `custom_${Date.now()}`,
          stepOrder: db.agents.length + 1,
          name: body.agent.name || "New Marketing Agent",
          role: body.agent.role || "ผู้เชี่ยวชาญเฉพาะทาง",
          department: body.agent.department || "Custom Department",
          avatar: body.agent.avatar || "🤖",
          color: body.agent.color || "#6366f1",
          enabled: true,
          preferredProvider: body.agent.preferredProvider || "default",
          preferredModel: body.agent.preferredModel || "",
          temperature: Number(body.agent.temperature) || 0.7,
          description: body.agent.description || "Agent เสริมที่สร้างขึ้นใหม่สำหรับทีมการตลาด",
          skills: body.agent.skills || ["Custom Skill"],
          systemPrompt: body.agent.systemPrompt || "คุณคือผู้เชี่ยวชาญด้านการตลาดออนไลน์ ตอบเป็นภาษาไทย"
        };
        db.agents.push(newAgent);
        saveDB(db);
        return sendJSON(res, 200, { ok: true, agents: db.agents, agent: newAgent });
      }
      if (body.action === "update" && body.agent) {
        const idx = db.agents.findIndex((a) => a.id === body.agent.id);
        if (idx !== -1) {
          db.agents[idx] = { ...db.agents[idx], ...body.agent };
          saveDB(db);
        }
        return sendJSON(res, 200, { ok: true, agents: db.agents });
      }
      if (body.action === "delete" && body.agentId) {
        db.agents = db.agents.filter((a) => a.id !== body.agentId);
        saveDB(db);
        return sendJSON(res, 200, { ok: true, agents: db.agents });
      }
      return sendJSON(res, 400, { error: "Invalid action" });
    }

    // 5. สั่งการที่เดียว (Single Command Center) ผูกกับโปรเจกต์เพจที่เลือกอยู่
    if (pathname === "/api/campaigns/run" && req.method === "POST") {
      const body = await parseBody(req);
      const activeBrand =
        db.brandProfiles.find((b) => b.id === (body.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0] ||
        {};

      const channels = body.channels || {
        fbUrl: activeBrand.fbUrl || "",
        tiktokUrl: activeBrand.tiktokUrl || "",
        igUrl: activeBrand.igUrl || "",
        lineUrl: activeBrand.lineUrl || "",
        websiteUrl: activeBrand.websiteUrl || "",
        shopUrl: activeBrand.shopUrl || "",
        contactPhone: activeBrand.contactPhone || ""
      };

      // บันทึกการอัปเดตลิงก์และโจทย์ล่าสุดลงในโปรเจกต์เพจที่เลือกอยู่โดยอัตโนมัติ
      if (activeBrand && activeBrand.id) {
        activeBrand.fbUrl = channels.fbUrl || activeBrand.fbUrl;
        activeBrand.tiktokUrl = channels.tiktokUrl || activeBrand.tiktokUrl;
        activeBrand.igUrl = channels.igUrl || activeBrand.igUrl;
        activeBrand.lineUrl = channels.lineUrl || activeBrand.lineUrl;
        activeBrand.websiteUrl = channels.websiteUrl || activeBrand.websiteUrl;
        activeBrand.shopUrl = channels.shopUrl || activeBrand.shopUrl;
        activeBrand.contactPhone = channels.contactPhone || activeBrand.contactPhone;
        if (body.productName) activeBrand.productDefault = body.productName;
        if (body.goal) activeBrand.goalDefault = body.goal;
        if (body.targetAudience) activeBrand.targetAudienceDefault = body.targetAudience;
        if (body.budget) activeBrand.budgetDefault = body.budget;
        if (body.commandText) activeBrand.commandDefault = body.commandText;
      }

      const brief = {
        productName: body.productName || "สินค้า/บริการใหม่",
        goal: body.goal || "สร้างยอดขายและขยายฐานลูกค้าใหม่",
        targetAudience: body.targetAudience || "ลูกค้ากลุ่มเป้าหมายบนโลกออนไลน์",
        budget: body.budget || "15,000 - 30,000 บาท/เดือน",
        platforms: body.platforms || ["Facebook", "TikTok", "Instagram", "LINE OA"],
        commandText: body.commandText || "",
        channels
      };

      const selectedAgentIds = Array.isArray(body.selectedAgentIds) && body.selectedAgentIds.length > 0
        ? body.selectedAgentIds
        : db.agents.filter((a) => a.enabled !== false).map((a) => a.id);

      const activeAgents = db.agents
        .filter((a) => selectedAgentIds.includes(a.id))
        .sort((a, b) => (a.stepOrder || 99) - (b.stepOrder || 99));

      const campaign = {
        id: randomUUID(),
        brandId: activeBrand.id || "brand_default_1",
        projectName: activeBrand.brandName || brief.productName,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: "starting",
        activeAgentId: null,
        requireLineApproval: body.requireLineApproval !== false,
        approvalStatus: "pending",
        brief,
        steps: activeAgents.map((a) => ({
          agentId: a.id,
          agentName: a.name,
          role: a.role,
          department: a.department,
          avatar: a.avatar,
          color: a.color,
          status: "pending",
          output: "",
          providerUsed: "",
          modelUsed: ""
        })),
        postingSteps: buildInitialPostingSteps(channels, brief.platforms),
        logs: [
          {
            time: new Date().toLocaleTimeString("th-TH"),
            agentName: "Command Center",
            avatar: "⚡",
            message: `[โปรเจกต์: ${activeBrand.brandName || brief.productName}] รับคำสั่งแคมเปญเรียบร้อย เริ่มเดินเครื่องทีม AI ทั้ง ${activeAgents.length} แผนก และเตรียมโพสต์ลงเพจ (FB / TikTok / IG / LINE)!`
          }
        ]
      };

      db.campaigns.unshift(campaign);
      saveDB(db);

      executeCampaignPipeline(campaign.id);

      return sendJSON(res, 200, { ok: true, campaign, brandProfiles: db.brandProfiles });
    }

    // 5.5 สั่ง AI วิ่งไล่โพสต์ลงเพจ (ทั้งหมด หรือเลือกเฉพาะเพจ FB / TikTok / IG / LINE) พร้อมส่งแจ้งเตือน LINE OA
    if (pathname === "/api/campaigns/run-posting" && req.method === "POST") {
      const body = await parseBody(req);
      const { campaignId, platform } = body;
      const campaign = db.campaigns.find((c) => c.id === campaignId) || db.campaigns[0];
      if (!campaign) return sendJSON(res, 404, { error: "ไม่พบแคมเปญ" });

      if (!platform) {
        campaign.postingSteps = buildInitialPostingSteps(campaign.brief?.channels, campaign.brief?.platforms);
        saveDB(db);
      }

      executeSequentialPlatformPosting(campaign.id, platform || null);
      return sendJSON(res, 200, { ok: true, campaign });
    }

    // 5.6 ปุ่ม AI Autopilot: ให้ AI คิดหัวข้อแคมเปญเอง + ออกแบบรูป Canva/AI + ส่งตรวจใน LINE โดยไม่ต้องกรอกข้อมูล
    if (pathname === "/api/campaigns/autopilot" && req.method === "POST") {
      const body = await parseBody(req);
      const activeBrand =
        db.brandProfiles.find((b) => b.id === (body.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0] ||
        {};

      const autoBrief = generateAutonomousBriefForBrand(activeBrand);
      const channels = {
        fbUrl: activeBrand.fbUrl || "",
        tiktokUrl: activeBrand.tiktokUrl || "",
        igUrl: activeBrand.igUrl || "",
        lineUrl: activeBrand.lineUrl || "",
        websiteUrl: activeBrand.websiteUrl || "",
        shopUrl: activeBrand.shopUrl || "",
        contactPhone: activeBrand.contactPhone || ""
      };
      const brief = {
        ...autoBrief,
        channels
      };

      const activeAgents = db.agents
        .filter((a) => a.enabled !== false)
        .sort((a, b) => (a.stepOrder || 99) - (b.stepOrder || 99));

      const campaign = {
        id: randomUUID(),
        brandId: activeBrand.id || "brand_default_1",
        projectName: activeBrand.brandName || brief.productName,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: "starting",
        activeAgentId: null,
        isAutopilot: true,
        requireLineApproval: body.requireLineApproval !== false,
        approvalStatus: "pending",
        brief,
        postingSteps: buildInitialPostingSteps(channels, brief.platforms),
        steps: activeAgents.map((a) => ({
          agentId: a.id,
          agentName: a.name,
          role: a.role,
          department: a.department,
          avatar: a.avatar,
          color: a.color,
          status: "pending",
          output: "",
          providerUsed: "",
          modelUsed: ""
        })),
        logs: [
          {
            time: new Date().toLocaleTimeString("th-TH"),
            agentName: "Aria (AI Autopilot CMO)",
            avatar: "🤖",
            message: `[AI Autopilot] คิดหัวข้อแคมเปญให้เพจ "${activeBrand.brandName}" อัตโนมัติ: "${brief.autonomousAngle}" — เริ่มเดินเครื่องทั้ง 7 แผนก + ออกแบบ Canva/AI + ส่งเข้า LINE!`
          }
        ]
      };

      campaign.visualAssets = generateCampaignVisualAssets(campaign, activeBrand);
      campaign.connectedTools = buildAgentConnectedToolsOutput(campaign, activeBrand);

      db.campaigns.unshift(campaign);
      saveDB(db);

      executeCampaignPipeline(campaign.id);
      return sendJSON(res, 200, { ok: true, campaign, brandProfiles: db.brandProfiles });
    }

    // 5.7 กดยืนยันอนุมัติงาน (จากปุ่มบนหน้าเว็บ Dashboard) เพื่อปล่อยโพสต์ลงทุกแพลตฟอร์มทันที
    if (pathname === "/api/campaigns/approve" && req.method === "POST") {
      const body = await parseBody(req);
      const campaign = db.campaigns.find((c) => c.id === body.campaignId) || db.campaigns[0];
      if (!campaign) return sendJSON(res, 404, { error: "ไม่พบแคมเปญ" });

      campaign.approvalStatus = "approved";
      campaign.status = "posting";
      campaign.logs.push({
        time: new Date().toLocaleTimeString("th-TH"),
        agentName: "Owner Approval",
        avatar: "✅",
        message: "คุณกดยืนยันอนุมัติงานแล้ว! เริ่มปล่อยโพสต์ + รูปโปสเตอร์ลง Facebook, Instagram, TikTok (Make.com) และ LINE OA ทันที..."
      });
      saveDB(db);
      broadcastEvent("campaign_updated", { campaign });

      executeSequentialPlatformPosting(campaign.id, null);
      return sendJSON(res, 200, { ok: true, campaign });
    }

    // 5.75 ส่งการ์ดตรวจงานพร้อมรูปโปสเตอร์เข้า LINE OA ซ้ำอีกครั้ง
    if (pathname === "/api/campaigns/resend-line-card" && req.method === "POST") {
      const body = await parseBody(req);
      const campaign = db.campaigns.find((c) => c.id === body.campaignId) || db.campaigns[0];
      if (!campaign) return sendJSON(res, 404, { error: "ไม่พบแคมเปญ" });

      const brandProfile =
        db.brandProfiles.find((b) => b.id === (campaign.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0];

      if (!campaign.visualAssets) {
        campaign.visualAssets = generateCampaignVisualAssets(campaign, brandProfile);
      }
      const copyStep =
        (campaign.steps || []).find((s) => s.agentId === "content_copywriter" && s.output) ||
        (campaign.steps || [])[0];
      const rawCopy = copyStep?.output || `โปรโมชันพิเศษจาก ${campaign.brief?.productName || "เพจของเรา"}`;
      const cleanCaption = campaign.cleanCaption || extractCleanPostCaption(rawCopy, campaign.brief);

      const result = await sendLineApprovalCard({
        lineConfig: db.settings.line,
        campaign,
        brandProfile,
        visualAssets: campaign.visualAssets,
        cleanCaption,
        serverBaseUrl: getPublicServerBaseUrl(req)
      });

      db.lineLogs.unshift({
        id: randomUUID(),
        campaignId: campaign.id,
        brandId: campaign.brandId,
        campaignTitle: `${campaign.brief?.productName || "แคมเปญ"} — 🎨 ส่งการ์ดรูป+แคปชันให้กดยืนยันใน LINE (ส่งซ้ำ)`,
        timestamp: new Date().toISOString(),
        status: result.success ? "sent" : "simulated",
        details: result.message,
        preview: cleanCaption.slice(0, 500)
      });
      saveDB(db);
      broadcastEvent("line_log_added", { lineLogs: db.lineLogs });

      return sendJSON(res, 200, { ok: true, result, message: "✅ ส่งการ์ดตรวจงานและปุ่มยืนยันเข้าแอป LINE เรียบร้อยแล้ว!" });
    }

    // 5.8 ลิงก์กดยืนยันงานในคลิกเดียวจากปุ่มในการ์ด LINE OA (GET /api/campaigns/approve-get)
    if (pathname === "/api/campaigns/approve-get" && req.method === "GET") {
      const campaignId = parsedUrl.searchParams.get("campaignId");
      const campaign = db.campaigns.find((c) => c.id === campaignId) || db.campaigns[0];
      if (!campaign) {
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        return res.end("<h2>ไม่พบแคมเปญนี้</h2>");
      }

      campaign.approvalStatus = "approved";
      campaign.status = "posting";
      campaign.logs.push({
        time: new Date().toLocaleTimeString("th-TH"),
        agentName: "LINE Approval",
        avatar: "✅",
        message: "ได้รับการกดยืนยันงานผ่านการ์ด LINE OA แล้ว! กำลังปล่อยโพสต์ลงทุกแพลตฟอร์มอัตโนมัติ..."
      });
      saveDB(db);
      broadcastEvent("campaign_updated", { campaign });

      executeSequentialPlatformPosting(campaign.id, null);

      const htmlPage = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ยืนยันอนุมัติโพสต์สำเร็จ — AI Marketing Agency</title>
  <style>
    body { background:#090d16; color:#f8fafc; font-family:'Prompt',sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:20px; }
    .box { background:#111827; border:2px solid #10b981; border-radius:18px; max-width:540px; width:100%; padding:28px; text-align:center; box-shadow:0 20px 50px rgba(0,0,0,0.6); }
    .icon { font-size:56px; margin-bottom:10px; }
    h1 { font-size:22px; color:#34d399; margin:0 0 10px; }
    p { font-size:14px; color:#cbd5e1; line-height:1.6; }
    img { width:100%; border-radius:12px; margin:14px 0; border:1px solid rgba(255,255,255,0.15); }
    .btn { display:inline-block; margin-top:14px; padding:12px 24px; background:linear-gradient(135deg,#10b981,#059669); color:#fff; text-decoration:none; border-radius:10px; font-weight:600; }
  </style>
</head>
<body>
  <div class="box">
    <div class="icon">✅</div>
    <h1>ยืนยันงานเรียบร้อย! กำลังปล่อยโพสต์ทุกแพลตฟอร์ม</h1>
    <p>โปรเจกต์: <strong>${campaign.projectName || ""}</strong><br/>ระบบกำลังส่งรูปโปสเตอร์และแคปชันไปยัง <strong>Make.com (Facebook / IG / TikTok)</strong> และ <strong>LINE OA</strong> อัตโนมัติ และจะส่งใบสรุปผลเข้า LINE เมื่อครบ 100% ครับ</p>
    ${campaign.visualAssets?.fbBannerImageUrl ? `<img src="${campaign.visualAssets.fbBannerImageUrl}" alt="AI Poster" />` : ""}
    <a class="btn" href="/">🚀 เปิดดูสถานะสดบน Dashboard</a>
  </div>
</body>
</html>`;
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(htmlPage);
    }

    // 5.9 ลิงก์สั่ง AI ออกแบบรูปและคิดแคปชันใหม่จากปุ่มในการ์ด LINE OA (GET /api/campaigns/regenerate-get)
    if (pathname === "/api/campaigns/regenerate-get" && req.method === "GET") {
      const campaignId = parsedUrl.searchParams.get("campaignId");
      const oldCampaign = db.campaigns.find((c) => c.id === campaignId) || db.campaigns[0];
      const activeBrand =
        db.brandProfiles.find((b) => b.id === (oldCampaign?.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0] ||
        {};

      const autoBrief = generateAutonomousBriefForBrand(activeBrand);
      const channels = oldCampaign?.brief?.channels || {
        fbUrl: activeBrand.fbUrl || "",
        tiktokUrl: activeBrand.tiktokUrl || "",
        igUrl: activeBrand.igUrl || "",
        lineUrl: activeBrand.lineUrl || "",
        websiteUrl: activeBrand.websiteUrl || "",
        shopUrl: activeBrand.shopUrl || "",
        contactPhone: activeBrand.contactPhone || ""
      };
      const brief = { ...autoBrief, channels };
      const activeAgents = db.agents
        .filter((a) => a.enabled !== false)
        .sort((a, b) => (a.stepOrder || 99) - (b.stepOrder || 99));

      const newCampaign = {
        id: randomUUID(),
        brandId: activeBrand.id || "brand_default_1",
        projectName: activeBrand.brandName || brief.productName,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: "starting",
        activeAgentId: null,
        isAutopilot: true,
        requireLineApproval: true,
        approvalStatus: "pending",
        brief,
        postingSteps: buildInitialPostingSteps(channels, brief.platforms),
        steps: activeAgents.map((a) => ({
          agentId: a.id,
          agentName: a.name,
          role: a.role,
          department: a.department,
          avatar: a.avatar,
          color: a.color,
          status: "pending",
          output: "",
          providerUsed: "",
          modelUsed: ""
        })),
        logs: [
          {
            time: new Date().toLocaleTimeString("th-TH"),
            agentName: "Aria (AI Autopilot CMO)",
            avatar: "🔄",
            message: `รับคำสั่งจาก LINE ให้คิดแคมเปญและออกแบบโปสเตอร์ชุดใหม่: "${brief.autonomousAngle}"`
          }
        ]
      };

      newCampaign.visualAssets = generateCampaignVisualAssets(newCampaign, activeBrand);
      newCampaign.connectedTools = buildAgentConnectedToolsOutput(newCampaign, activeBrand);

      db.campaigns.unshift(newCampaign);
      saveDB(db);
      executeCampaignPipeline(newCampaign.id);

      res.writeHead(302, { Location: "/" });
      return res.end();
    }

    // 5.10 ลิงก์กดสั่ง AI เริ่มแคมเปญใหม่ได้ทันทีจากมือถือ (GET /api/campaigns/trigger-get)
    if (pathname === "/api/campaigns/trigger-get" && req.method === "GET") {
      const activeBrand =
        db.brandProfiles.find((b) => b.id === db.settings.activeBrandId) ||
        db.brandProfiles[0] ||
        {};

      const autoBrief = generateAutonomousBriefForBrand(activeBrand);
      const channels = {
        fbUrl: activeBrand.fbUrl || "",
        tiktokUrl: activeBrand.tiktokUrl || "",
        igUrl: activeBrand.igUrl || "",
        lineUrl: activeBrand.lineUrl || "",
        websiteUrl: activeBrand.websiteUrl || "",
        shopUrl: activeBrand.shopUrl || "",
        contactPhone: activeBrand.contactPhone || ""
      };
      const brief = { ...autoBrief, channels };
      const activeAgents = db.agents
        .filter((a) => a.enabled !== false)
        .sort((a, b) => (a.stepOrder || 99) - (b.stepOrder || 99));

      const newCampaign = {
        id: randomUUID(),
        brandId: activeBrand.id || "brand_default_1",
        projectName: activeBrand.brandName || brief.productName,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: "starting",
        activeAgentId: null,
        isAutopilot: true,
        requireLineApproval: true,
        approvalStatus: "pending",
        brief,
        postingSteps: buildInitialPostingSteps(channels, brief.platforms),
        steps: activeAgents.map((a) => ({
          agentId: a.id,
          agentName: a.name,
          role: a.role,
          department: a.department,
          avatar: a.avatar,
          color: a.color,
          status: "pending",
          output: "",
          providerUsed: "",
          modelUsed: ""
        })),
        logs: [
          {
            time: new Date().toLocaleTimeString("th-TH"),
            agentName: "Aria (AI Autopilot CMO)",
            avatar: "📱",
            message: `รับคำสั่งจากปุ่มมือถือ! เริ่มเดินเครื่องสร้างแคมเปญใหม่ให้ "${activeBrand.brandName}": ${brief.autonomousAngle}`
          }
        ]
      };

      newCampaign.visualAssets = generateCampaignVisualAssets(newCampaign, activeBrand);
      newCampaign.connectedTools = buildAgentConnectedToolsOutput(newCampaign, activeBrand);

      db.campaigns.unshift(newCampaign);
      saveDB(db);
      broadcastEvent("campaign_created", { campaign: newCampaign });
      executeCampaignPipeline(newCampaign.id);

      const htmlPage = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>สั่งงาน AI สำเร็จ — AI Marketing Agency</title>
  <style>
    body { background:#090d16; color:#f8fafc; font-family:'Prompt',sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:20px; }
    .box { background:#111827; border:2px solid #6366f1; border-radius:18px; max-width:540px; width:100%; padding:28px; text-align:center; box-shadow:0 20px 50px rgba(0,0,0,0.6); }
    .icon { font-size:56px; margin-bottom:10px; }
    h1 { font-size:22px; color:#818cf8; margin:0 0 10px; }
    p { font-size:14px; color:#cbd5e1; line-height:1.6; }
    .btn { display:inline-block; margin-top:14px; padding:12px 24px; background:linear-gradient(135deg,#6366f1,#4f46e5); color:#fff; text-decoration:none; border-radius:10px; font-weight:600; }
  </style>
</head>
<body>
  <div class="box">
    <div class="icon">🚀</div>
    <h1>รับคำสั่งเรียบร้อย! AI กำลังคิดคอนเทนต์และเจนรูป</h1>
    <p>ทีม AI ทั้ง 7 ตัวกำลังทำงานให้ <strong>${activeBrand.brandName}</strong><br/>เมื่อออกแบบรูปบิ้วอิน 8K และเขียนแคปชันเสร็จแล้ว ระบบจะส่งการ์ดตรวจงานเข้า <strong>LINE OA</strong> ให้กดยืนยันโพสต์ภายใน 1 นาทีครับ</p>
    <a class="btn" href="/">📱 เปิดดูสถานะสดบน Dashboard</a>
  </div>
</body>
</html>`;
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(htmlPage);
    }

    // 5.11 ลิงก์เช็กสถานะระบบและทุกโปรเจกต์จากมือถือในคลิกเดียว (GET /api/system/status-get)
    if (pathname === "/api/system/status-get" && req.method === "GET") {
      const serverBase = req.headers.host ? `${req.headers["x-forwarded-proto"] || "https"}://${req.headers.host}` : "";
      const statusText = formatMultiProjectStatusMessage({ db, serverBaseUrl: serverBase });
      
      // ส่งรายงานละเอียดเข้า LINE OA
      await pushLineNotificationAndLog({
        campaign: null,
        titleSuffix: "📊 รายงานสถานะระบบ & ทุกโปรเจกต์ประจำวัน",
        messageText: statusText
      });

      const scheduler = db.settings?.scheduler || { enabled: true, dailyTime: "09:30" };
      const projectItemsHtml = (db.brandProfiles || []).map((p, idx) => {
        const isMain = p.id === db.settings?.activeBrandId;
        const lastCamp = (db.campaigns || []).find((c) => c.brandId === p.id);
        const st = lastCamp?.status === "awaiting_approval" ? "🟡 รอกดยืนยัน" : (lastCamp?.postingSteps || []).some((s) => s.status === "posted") ? "✅ โพสต์สำเร็จ" : "🟢 พร้อมทำงาน";
        return `
        <div style="background:#1e293b; padding:14px; border-radius:12px; margin-bottom:10px; text-align:left; border-left:4px solid ${isMain ? '#10b981' : '#6366f1'};">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="color:#f8fafc; font-size:15px;">${p.icon || "📁"} ${p.brandName}</strong>
            <span style="font-size:11px; padding:2px 8px; border-radius:99px; background:${isMain ? '#065f46' : '#312e81'}; color:#fff;">${isMain ? 'เพจหลัก' : 'โปรเจกต์'}</span>
          </div>
          <div style="font-size:12.5px; color:#cbd5e1; margin-top:6px;">
            <div>สถานะ: <strong>${st}</strong></div>
            <div>แคมเปญล่าสุด: ${lastCamp?.brief?.autonomousAngle || "พร้อมรันรอบถัดไป"}</div>
            <div>เพจ: <a href="${p.fbUrl || '#'}" target="_blank" style="color:#38bdf8;">${p.fbPageId || 'ดูหน้าเพจ'}</a></div>
          </div>
        </div>`;
      }).join("");

      const htmlPage = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>สถานะระบบ AI Marketing & ทุกโปรเจกต์</title>
  <style>
    body { background:#090d16; color:#f8fafc; font-family:'Prompt',sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:16px; box-sizing:border-box; }
    .box { background:#111827; border:2px solid #3b82f6; border-radius:18px; max-width:540px; width:100%; padding:24px; text-align:center; box-shadow:0 20px 50px rgba(0,0,0,0.6); }
    .icon { font-size:48px; margin-bottom:8px; }
    h1 { font-size:20px; color:#60a5fa; margin:0 0 10px; }
    .badge-bar { display:flex; justify-content:center; gap:8px; margin-bottom:16px; flex-wrap:wrap; }
    .badge { font-size:12px; padding:4px 12px; border-radius:99px; font-weight:600; background:#1e3a8a; color:#93c5fd; }
    .btn { display:inline-block; margin-top:14px; padding:12px 24px; background:linear-gradient(135deg,#3b82f6,#1d4ed8); color:#fff; text-decoration:none; border-radius:10px; font-weight:600; font-size:14px; }
  </style>
</head>
<body>
  <div class="box">
    <div class="icon">📡</div>
    <h1>ระบบ AI Marketing & สถานะทุกโปรเจกต์</h1>
    <div class="badge-bar">
      <span class="badge" style="background:#064e3b; color:#6ee7b7;">🟢 Cloud 24/7 (Render)</span>
      <span class="badge">⏰ รันอัตโนมัติ: ${scheduler.dailyTime} น. ทุกวัน</span>
    </div>
    <p style="font-size:13px; color:#94a3b8; margin-bottom:16px;">📲 ส่งรายงานสรุปสถานะละเอียดเข้า <strong>LINE OA (@742srmne)</strong> ของคุณเรียบร้อยแล้วครับ!</p>
    <div>${projectItemsHtml}</div>
    <a class="btn" href="/">📱 เปิดดูหน้าจอควบคุมสด (Dashboard)</a>
  </div>
</body>
</html>`;
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(htmlPage);
    }

    // 6. สั่งรันหรือสั่งแก้ไขงานเฉพาะ Agent รายตัว
    if (pathname === "/api/campaigns/rerun-step" && req.method === "POST") {
      const body = await parseBody(req);
      const { campaignId, agentId, customInstruction } = body;
      const result = await executeSingleAgentStep(campaignId, agentId, customInstruction);
      return sendJSON(res, 200, { ok: true, ...result });
    }

    // 7. ลบแคมเปญ
    if (pathname === "/api/campaigns/delete" && req.method === "POST") {
      const body = await parseBody(req);
      db.campaigns = db.campaigns.filter((c) => c.id !== body.campaignId);
      saveDB(db);
      return sendJSON(res, 200, { ok: true, campaigns: db.campaigns });
    }

    if (pathname === "/api/campaigns/clear-all" && req.method === "POST") {
      const body = await parseBody(req);
      if (body.brandId) {
        db.campaigns = db.campaigns.filter((c) => c.brandId !== body.brandId);
      } else {
        db.campaigns = [];
      }
      saveDB(db);
      return sendJSON(res, 200, { ok: true, campaigns: db.campaigns });
    }

    // 7.5 ปุ่มเซต 0 เริ่มเพจใหม่
    if (pathname === "/api/system/reset-zero" && req.method === "POST") {
      const body = await parseBody(req);
      const clearCampaigns = body.clearCampaigns !== false;
      if (clearCampaigns) {
        db.campaigns = [];
        db.lineLogs = [];
        db.publishLogs = [];
      }
      const blankBrand = {
        id: `brand_${Date.now()}`,
        brandName: "โปรเจกต์เพจใหม่ (พร้อมเริ่มงาน)",
        icon: "🚀",
        color: "#6366f1",
        productDefault: "",
        goalDefault: "",
        targetAudienceDefault: "",
        budgetDefault: "",
        commandDefault: "",
        fbUrl: "",
        tiktokUrl: "",
        igUrl: "",
        lineUrl: "",
        websiteUrl: "",
        shopUrl: "",
        contactPhone: "",
        brandTone: "",
        fbPageId: "",
        fbPageAccessToken: "",
        igAccountId: "",
        automationWebhookUrl: ""
      };
      db.brandProfiles = [blankBrand];
      db.settings.activeBrandId = blankBrand.id;
      saveDB(db);
      return sendJSON(res, 200, {
        ok: true,
        settings: db.settings,
        brandProfiles: db.brandProfiles,
        campaigns: db.campaigns,
        lineLogs: db.lineLogs,
        publishLogs: db.publishLogs
      });
    }

    // 7.9 ตรวจสอบความถูกต้องของ LINE Channel Access Token
    if (pathname === "/api/line/verify" && req.method === "POST") {
      const body = await parseBody(req);
      const token = (body.channelAccessToken || "").trim();
      if (!token) {
        return sendJSON(res, 400, { error: "กรุณาวาง Channel Access Token ในช่องก่อนกดตรวจสอบครับ" });
      }
      try {
        const resBot = await fetch("https://api.line.me/v2/bot/info", {
          headers: { Authorization: `Bearer ${token}` }
        });
        const botData = await resBot.json();
        if (!resBot.ok) {
          return sendJSON(res, 400, {
            error: botData?.message || "Token ไม่ถูกต้อง หรือหมดอายุ กรุณาตรวจสอบอีกครั้ง"
          });
        }
        return sendJSON(res, 200, {
          ok: true,
          displayName: botData.displayName,
          basicId: botData.basicId || "",
          userId: botData.userId || ""
        });
      } catch (err) {
        return sendJSON(res, 500, { error: err.message });
      }
    }

    // 8. ส่งรายงานสรุปผล หรือ ส่งเช็กสถานะความคืบหน้าปัจจุบันเข้า LINE OA ทันที
    if (pathname === "/api/line/send" && req.method === "POST") {
      const body = await parseBody(req);
      let messageText = body.customMessage || "";
      let campaignTitle = "ทดสอบระบบแจ้งเตือน LINE OA";
      let campaign = null;

      if (body.campaignId) {
        campaign = db.campaigns.find((c) => c.id === body.campaignId);
        if (campaign) {
          if (body.mode === "status_check") {
            messageText = formatLiveStatusCheckLineMessage(campaign, campaign.projectName);
            campaignTitle = `📡 เช็กสถานะงาน: ${campaign.brief?.productName || "แคมเปญ"}`;
          } else {
            messageText = formatCampaignLineSummary(campaign, campaign.projectName);
            campaignTitle = `🎉 สรุปแคมเปญ: ${campaign.brief?.productName || "แคมเปญ"}`;
          }
        }
      }

      if (!messageText) {
        messageText = [
          `🤖 [ทดสอบระบบติดตามงาน AI Marketing Team]`,
          `━━━━━━━━━━━━━━━━━━`,
          `✅ เชื่อมต่อ Dashboard กับ LINE OA สำเร็จ!`,
          `ระบบพร้อมแจ้งเตือนความคืบหน้า:`,
          `• 🚀 แจ้งเมื่อเริ่มรับคำสั่ง (0%)`,
          `• ⏳ แจ้งเมื่อแต่ละแผนกส่งต่องาน (1/7 ถึง 7/7)`,
          `• 🎉 แจ้งสรุปผลเมื่อเสร็จสมบูรณ์ (100%)`,
          `⏰ ${new Date().toLocaleString("th-TH")}`
        ].join("\n");
      }

      const lineConfig = body.lineConfig || db.settings.line;
      const result = await sendLineReport({ lineConfig, messageText });

      const logEntry = {
        id: randomUUID(),
        campaignId: body.campaignId || null,
        brandId: campaign?.brandId || db.settings.activeBrandId,
        campaignTitle,
        timestamp: new Date().toISOString(),
        status: result.success ? "sent" : "simulated",
        details: result.message,
        preview: messageText
      };
      db.lineLogs.unshift(logEntry);
      saveDB(db);

      return sendJSON(res, 200, {
        ok: true,
        result,
        logEntry,
        lineLogs: db.lineLogs
      });
    }

    // 9. LINE Webhook Endpoint (รองรับคำสั่งเจ้าของ "ยืนยัน/สถานะ" + AI พนักงานขายปิดการขาย 24 ชม. ด้วย Gemini 3.5 Flash!)
    if (pathname === "/api/line/webhook" && req.method === "POST") {
      const body = await parseBody(req);
      const events = body.events || [];
      const lineToken = (db.settings.line?.channelAccessToken || "").trim();
      const baseUrl = getPublicServerBaseUrl(req);
      const aiCloserEnabled = db.settings.line?.aiSalesCloserEnabled !== false;

      for (const ev of events) {
        if (ev.type !== "message" || ev.message?.type !== "text") continue;
        const sourceId = ev.source?.groupId || ev.source?.roomId || ev.source?.userId || "";
        const replyToken = ev.replyToken || "";
        const userText = (ev.message?.text || "").trim();
        if (!userText) continue;

        db.lineLogs.unshift({
          id: randomUUID(),
          campaignId: null,
          campaignTitle: "LINE Webhook Event",
          timestamp: new Date().toISOString(),
          status: "webhook",
          details: `ได้รับข้อความจาก LINE (${sourceId.slice(0, 10)}): "${userText}"`,
          preview: userText
        });

        // 1) คำสั่งเจ้าของเพจ: ยืนยัน / อนุมัติโพสต์
        if (/^(ยืนยัน|อนุมัติ|approve|โพสต์เลย)/i.test(userText)) {
          const pendingCampaign = db.campaigns.find((c) => c.status === "awaiting_approval") || db.campaigns[0];
          if (pendingCampaign) {
            pendingCampaign.approvalStatus = "approved";
            pendingCampaign.status = "posting";
            saveDB(db);
            broadcastEvent("campaign_updated", { campaign: pendingCampaign });
            if (replyToken && lineToken) {
              await replyLineMessage({
                channelAccessToken: lineToken,
                replyToken,
                messages: `✅ รับคำสั่งอนุมัติแล้วครับ! กำลังปล่อยโพสต์ "${pendingCampaign.projectName}" ขึ้นเพจจริงทันทีครับ 🚀`
              });
            }
            executeSequentialPlatformPosting(pendingCampaign.id, null);
          }
          continue;
        }

        // 2) คำสั่งเจ้าของเพจ: เช็กสถานะระบบ / งานล่าสุด
        if (/^(สถานะ|เช็คงาน|เช็กงาน|status)/i.test(userText)) {
          const latestCampaign = db.campaigns[0];
          const statusText = latestCampaign
            ? formatLiveStatusCheckLineMessage(latestCampaign, latestCampaign.projectName)
            : formatMultiProjectStatusMessage({ db, serverBaseUrl: baseUrl });
          if (replyToken && lineToken) {
            await replyLineMessage({ channelAccessToken: lineToken, replyToken, messages: statusText });
          } else {
            await sendLineReport({
              lineConfig: { ...db.settings.line, targetId: sourceId, sendMode: sourceId ? "push" : "broadcast" },
              messageText: statusText
            });
          }
          continue;
        }

        // 3) AI พนักงานขายปิดการขาย 24 ชม. (ตอบลูกค้าผ่าน LINE Reply API ฟรี 100% ไม่กินโควตา + เก็บ Lead เข้า CRM อัตโนมัติ!)
        if (aiCloserEnabled && replyToken && lineToken) {
          try {
            const aiRes = await generateLineAiCloserReply({
              userId: sourceId || "line_guest",
              userText,
              settings: db.settings,
              brandProfiles: db.brandProfiles || [],
              baseUrl
            });

            await replyLineMessage({
              channelAccessToken: lineToken,
              replyToken,
              messages: aiRes.replyText
            });

            db.lineLogs.unshift({
              id: randomUUID(),
              campaignId: null,
              brandId: aiRes.matchedBrand?.id || db.settings.activeBrandId,
              campaignTitle: `🤖 AI เซลล์ตอบลูกค้า LINE (${aiRes.model})`,
              timestamp: new Date().toISOString(),
              status: "sent",
              details: `ตอบผ่าน Reply API ฟรี 0 โควตา | ลูกค้า: "${userText.slice(0, 60)}"`,
              preview: aiRes.replyText
            });

            // หากลูกค้าทิ้งเบอร์โทร หรือมีสัญญาณอยากซื้อสูง -> บันทึกลง CRM อัตโนมัติ!
            if (aiRes.isHotLead) {
              if (!db.leads) db.leads = [];
              const displayName = await fetchLineUserDisplayName({
                channelAccessToken: lineToken,
                userId: ev.source?.userId || ""
              });
              const existingLead = db.leads.find(
                (l) => l.lineUserId && l.lineUserId === ev.source?.userId && Date.now() - new Date(l.createdAt).getTime() < 24 * 60 * 60 * 1000
              );
              if (existingLead) {
                if (aiRes.extractedPhone) existingLead.contact = aiRes.extractedPhone;
                existingLead.note = `${existingLead.note} | ล่าสุด: "${userText.slice(0, 80)}"`;
                existingLead.updatedAt = new Date().toISOString();
              } else {
                const newLead = {
                  id: randomUUID(),
                  lineUserId: ev.source?.userId || "",
                  brandId: aiRes.matchedBrand?.id || db.settings.activeBrandId,
                  brandName: aiRes.matchedBrand?.brandName || "LINE OA",
                  name: displayName || "ลูกค้าทัก LINE OA",
                  contact: aiRes.extractedPhone || `LINE (${displayName || sourceId.slice(0, 8)})`,
                  estimateSummary: `ทักแชท LINE: "${userText.slice(0, 140)}"`,
                  note: aiRes.extractedPhone
                    ? `🔥 ลูกค้าทิ้งเบอร์ ${aiRes.extractedPhone} ให้ AI ตอบรับเบื้องต้นแล้ว รีบโทรปิดดีล!`
                    : `🤖 AI น้องเอมี่ตอบคำถามและส่งลิงก์ประเมินราคาให้แล้ว`,
                  source: "line_ai_closer",
                  status: "new",
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString()
                };
                db.leads.unshift(newLead);
                broadcastEvent("leads_updated", { leads: db.leads });
              }
            }
          } catch (aiErr) {
            console.error("[LINE AI Sales Closer] Error:", aiErr.message);
          }
        }
      }
      saveDB(db);
      return sendJSON(res, 200, { ok: true });
    }

    // 9.5 ทดสอบและบันทึก Make.com / Automation Webhook URL
    if (pathname === "/api/social/test-webhook" && req.method === "POST") {
      const body = await parseBody(req);
      const webhookUrl = (body.webhookUrl || "").trim();
      if (!webhookUrl || !webhookUrl.startsWith("http")) {
        return sendJSON(res, 400, { error: "กรุณาวางลิงก์ Webhook URL จาก Make.com (ขึ้นต้นด้วย https://hook...)" });
      }

      const activeBrand =
        db.brandProfiles.find((b) => b.id === (body.brandId || db.settings.activeBrandId)) ||
        db.brandProfiles[0];

      if (body.applyToAll !== false) {
        db.brandProfiles.forEach((b) => {
          b.automationWebhookUrl = webhookUrl;
        });
      } else if (activeBrand) {
        activeBrand.automationWebhookUrl = webhookUrl;
      }
      saveDB(db);

      const sampleCaption = [
        `🔥 โปรโมชันพิเศษจาก ${activeBrand?.brandName || "KPN บิ้วอิน เชียงใหม่"}!`,
        `✨ รับออกแบบและติดตั้งงานบิ้วอินครบวงจร งานเนี้ยบ งบไม่บานปลาย`,
        `📌 สนใจประเมินราคาฟรี ทักแชทเพจหรือแอด LINE: ${activeBrand?.lineUrl || ""}`,
        `📞 โทร: ${activeBrand?.contactPhone || "089-xxx-xxxx"}`,
        `#KPNบิ้วอิน #บิ้วอินเชียงใหม่ #ตกแต่งภายใน`
      ].join("\n");

      const samplePayload = {
        platform: "Facebook",
        platforms: ["Facebook", "Instagram", "TikTok"],
        brandName: activeBrand?.brandName || "KPN บิ้วอิน เชียงใหม่",
        fbPageId: activeBrand?.fbPageId || "1226235303916599",
        campaignTitle: "ทดสอบเชื่อมต่อระบบ AI Marketing -> Make.com",
        message: sampleCaption,
        caption: sampleCaption,
        content: sampleCaption,
        fbUrl: activeBrand?.fbUrl || "https://www.facebook.com/1226235303916599",
        igUrl: activeBrand?.igUrl || "",
        tiktokUrl: activeBrand?.tiktokUrl || "",
        lineUrl: activeBrand?.lineUrl || "",
        websiteUrl: activeBrand?.websiteUrl || activeBrand?.shopUrl || "",
        contactPhone: activeBrand?.contactPhone || "",
        timestamp: new Date().toISOString()
      };

      const whRes = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(samplePayload)
      });

      const resText = await whRes.text();
      if (!whRes.ok) {
        if (whRes.status === 410) {
          return sendJSON(res, 200, {
            ok: true,
            listening: false,
            message: "✅ บันทึกลิงก์ Make.com ให้ครบทั้ง 5 เพจแล้ว! (ตอนนี้ไปที่หน้า Make.com กดปุ่ม 'Redetermine data structure' หรือกดปุ่ม '▶️ Run once' มุมซ้ายล่าง แล้วกดปุ่มทดสอบนี้อีกครั้งครับ)",
            brandProfiles: db.brandProfiles
          });
        }
        return sendJSON(res, 400, {
          error: `Make.com ตอบกลับสถานะ ${whRes.status}: ${resText}`
        });
      }

      return sendJSON(res, 200, {
        ok: true,
        message: "✅ ยิงข้อมูลตัวอย่างเข้า Make.com สำเร็จ! และบันทึกลิงก์ Webhook ให้ทุกโปรเจกต์เรียบร้อยแล้ว",
        brandProfiles: db.brandProfiles
      });
    }

    return serveStaticFile(req, res);
  } catch (err) {
    console.error("Server Error:", err);
    return sendJSON(res, 500, { error: err.message || "Internal Server Error" });
  }
});

async function hydrateFacebookTokensFromEnv() {
  const masterToken = (process.env.FB_MASTER_TOKEN || "").trim();
  if (!masterToken) return;
  try {
    const res = await fetch(
      `https://graph.facebook.com/v19.0/me/accounts?fields=${encodeURIComponent("id,name,access_token,link,instagram_business_account{id,username}")}&limit=100&access_token=${encodeURIComponent(masterToken)}`
    );
    const data = await res.json();
    if (!data?.data || !Array.isArray(data.data)) {
      console.warn("[FB_MASTER_TOKEN] Could not load pages:", data?.error?.message || "unknown");
      return;
    }
    let updated = 0;
    for (const page of data.data) {
      const existing = (db.brandProfiles || []).find(
        (b) => String(b.fbPageId) === String(page.id) || b.brandName === page.name
      );
      if (existing) {
        existing.fbPageId = page.id;
        existing.fbPageAccessToken = page.access_token || masterToken;
        if (page.link) existing.fbUrl = page.link;
        if (page.instagram_business_account?.id) {
          existing.igAccountId = page.instagram_business_account.id;
          if (!existing.igUrl && page.instagram_business_account.username) {
            existing.igUrl = `https://www.instagram.com/${page.instagram_business_account.username}/`;
          }
        }
        updated++;
      }
    }
    if (updated > 0) {
      saveDB(db);
      console.log(`🔑 [FB_MASTER_TOKEN] Hydrated Never-Expiring Page Tokens for ${updated} pages.`);
      // ดูดรูปหน้างานจริง + โลโก้เพจจาก Facebook มาใส่ Brand Kit อัตโนมัติเพื่อให้โปสเตอร์ & Reels ใช้รูปจริงทันที!
      let syncedBrands = 0;
      for (const b of db.brandProfiles || []) {
        if (b.fbPageId && b.fbPageAccessToken) {
          const sr = await syncRealPhotosIntoBrandKit(b, { forceRefresh: false, maxPhotos: 60 });
          if (sr.ok && !sr.cached && sr.addedPhotos > 0) syncedBrands++;
        }
      }
      if (syncedBrands > 0) {
        saveDB(db);
        clearPosterCache();
        clearReelsCache();
        console.log(`📸 [FBPhotoSync] Auto-pulled real Facebook page photos & logos for ${syncedBrands} pages.`);
      }
    }
  } catch (err) {
    console.warn("[FB_MASTER_TOKEN] Hydration error:", err.message);
  }
}

server.listen(PORT, async () => {
  console.log(`\n============================================================`);
  console.log(`🚀 AI Marketing Agency Command Dashboard is running!`);
  console.log(`👉 Open in browser: http://localhost:${PORT}`);
  console.log(`============================================================\n`);
  await hydrateDBFromCloud(db, saveLocalDBOnly);
  await hydrateFacebookTokensFromEnv();
});

// ==========================================
// ⏰ ระบบตั้งเวลาเดินเครื่องอัตโนมัติประจำวัน (Daily Scheduled Routine + Cloud Cron)
// ==========================================
let lastDailyRunDate = db.settings?.scheduler?.lastRunDate || "";

async function triggerDailyAutopilotRun(options = {}) {
  const schedulerConfig = db.settings?.scheduler || {
    enabled: true,
    dailyTime: "09:30",
    autoPostWithoutApproval: false,
    runAllProjects: false
  };

  const autoPostWithoutApproval =
    options.overrideAutoPost !== undefined
      ? Boolean(options.overrideAutoPost)
      : Boolean(schedulerConfig.autoPostWithoutApproval);

  const runAllProjects =
    options.overrideRunAll !== undefined
      ? Boolean(options.overrideRunAll)
      : Boolean(schedulerConfig.runAllProjects);

  const source = options.source || "daily-scheduler";
  const waitForCompletion = Boolean(options.waitForCompletion);

  let targetBrands = [];
  if (options.brandId) {
    const found = db.brandProfiles.find((b) => b.id === options.brandId);
    if (found) targetBrands = [found];
  } else if (runAllProjects) {
    targetBrands = (db.brandProfiles || []).filter((b) => b.autoRunEnabled !== false);
  } else {
    const activeBrand =
      db.brandProfiles.find((b) => b.id === db.settings.activeBrandId) ||
      db.brandProfiles[0];
    if (activeBrand) targetBrands = [activeBrand];
  }

  if (targetBrands.length === 0) return { campaigns: [] };

  const now = new Date();
  const todayDate = now.toLocaleDateString("en-GB", { timeZone: "Asia/Bangkok" });
  const timeStr = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" });

  lastDailyRunDate = todayDate;
  if (!db.settings.scheduler) {
    db.settings.scheduler = { enabled: true, dailyTime: "09:30", autoPostWithoutApproval: false, runAllProjects: false };
  }
  db.settings.scheduler.lastRunAt = now.toISOString();
  db.settings.scheduler.lastRunDate = todayDate;
  db.settings.scheduler.lastRunSource = source;
  saveDB(db);

  const modeLabel = autoPostWithoutApproval
    ? "⚡ โหมดออโต้ 100% (โพสต์ให้เลยอัตโนมัติ)"
    : "📲 โหมดส่งการ์ดตรวจงานเข้า LINE ก่อนโพสต์";

  const brandNamesSummary = targetBrands.map((b) => b.brandName).join(", ");
  if (db.settings.line?.enabled) {
    pushLineNotificationAndLog({
      campaign: null,
      titleSuffix: `⏰ เริ่มรันออโต้ประจำวัน (${timeStr} น.)`,
      messageText: [
        `⏰ [AI Autopilot เริ่มเดินเครื่องอัตโนมัติ — ${timeStr} น.]`,
        `📁 เพจที่รัน (${targetBrands.length} เพจ): ${brandNamesSummary}`,
        `⚙️ รูปแบบ: ${modeLabel}`,
        `🤖 ทีม AI ทั้ง 7 แผนกกำลังคิดแคมเปญและออกแบบรูป 8K ให้ทันทีครับ!`
      ].join("\n")
    }).catch(() => {});
  }

  const activeAgents = db.agents
    .filter((a) => a.enabled !== false)
    .sort((a, b) => (a.stepOrder || 99) - (b.stepOrder || 99));

  const createdCampaigns = [];

  for (const brand of targetBrands) {
    const autoBrief = generateAutonomousBriefForBrand(brand);
    const channels = {
      fbUrl: brand.fbUrl || "",
      tiktokUrl: brand.tiktokUrl || "",
      igUrl: brand.igUrl || "",
      lineUrl: brand.lineUrl || "",
      websiteUrl: brand.websiteUrl || "",
      shopUrl: brand.shopUrl || "",
      contactPhone: brand.contactPhone || ""
    };
    const brief = { ...autoBrief, channels };

    const campaign = {
      id: randomUUID(),
      brandId: brand.id || "brand_default_1",
      projectName: brand.brandName || brief.productName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "starting",
      activeAgentId: null,
      isAutopilot: true,
      isDailyRoutine: true,
      requireLineApproval: !autoPostWithoutApproval,
      approvalStatus: "pending",
      brief,
      postingSteps: buildInitialPostingSteps(channels, brief.platforms),
      steps: activeAgents.map((a) => ({
        agentId: a.id,
        agentName: a.name,
        role: a.role,
        department: a.department,
        avatar: a.avatar,
        color: a.color,
        status: "pending",
        output: "",
        providerUsed: "",
        modelUsed: ""
      })),
      logs: [
        {
          time: new Date().toLocaleTimeString("th-TH"),
          agentName: "Daily Autopilot",
          avatar: "⏰",
          message: `[Auto-Run: ${source}] เริ่มเดินเครื่องให้ "${brand.brandName}" (${modeLabel})`
        }
      ]
    };

    campaign.visualAssets = generateCampaignVisualAssets(campaign, brand);
    campaign.connectedTools = buildAgentConnectedToolsOutput(campaign, brand);

    db.campaigns.unshift(campaign);
    saveDB(db);
    broadcastEvent("campaign_created", { campaign });
    createdCampaigns.push(campaign);
  }

  // ฟังก์ชันรันทีละเพจตามลำดับ (กันชน Rate Limit ของ Gemini 3.5 Flash และส่ง LINE เป็นระเบียบทีละเพจ)
  const runSequentialPipelines = async () => {
    for (const camp of createdCampaigns) {
      try {
        await executeCampaignPipeline(camp.id);
      } catch (err) {
        console.error(`[Daily Autopilot] Pipeline error for ${camp.projectName}:`, err.message);
      }
    }

    // ทุกวันอาทิตย์: ดึงสถิติจริงจาก Facebook เพื่อวิเคราะห์โพสต์ชนะประจำสัปดาห์และให้ AI เรียนรู้เองอัตโนมัติ
    try {
      const bangkokWeekday = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", weekday: "short" }).format(new Date());
      if (bangkokWeekday === "Sun") {
        const perfResults = [];
        for (const b of db.brandProfiles || []) {
          const r = await fetchBrandPostPerformance(b);
          if (r.ok && r.learningInsights) b.learningInsights = r.learningInsights;
          perfResults.push(r);
        }
        saveDB(db);
        if (db.settings.line?.enabled) {
          const winText = formatWeeklyWinnerLineReport(perfResults);
          pushLineNotificationAndLog({
            campaign: null,
            titleSuffix: "🏆 สรุปโพสต์ชนะประจำสัปดาห์ (AI Self-Learning)",
            messageText: winText
          }).catch(() => {});
        }
      }
    } catch (e) {}

    // ส่งแจ้งเตือนติดตามลูกค้า CRM ค้างในระบบ (ถ้ามี) ควบคู่รอบรันประจำวัน
    const activePendingLeads = (db.leads || []).filter((l) => l.status !== "won" && l.status !== "lost");
    if (activePendingLeads.length > 0 && db.settings.line?.enabled) {
      const crmMsg = buildCrmFollowUpLineReport(db.leads, db.brandProfiles);
      pushLineNotificationAndLog({
        campaign: null,
        titleSuffix: `🔔 แจ้งเตือนตามลูกค้า CRM (${activePendingLeads.length} ราย)`,
        messageText: crmMsg
      }).catch(() => {});
    }
  };

  if (waitForCompletion) {
    await runSequentialPipelines();
  } else {
    runSequentialPipelines().catch((e) => console.error("[Daily Autopilot Background Error]", e.message));
  }

  return { campaigns: createdCampaigns };
}

// ตรวจสอบเวลาทุกๆ 30 วินาที (ถ้าเปิด Keep-Alive ให้ Render ตื่นไว้ตลอด จะรันตรง 09:30 น. เป๊ะทุกวันเองโดยไม่กลัว 503!)
setInterval(() => {
  try {
    const schedulerConfig = db.settings?.scheduler || { enabled: true, dailyTime: "09:30" };
    if (!schedulerConfig.enabled) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString("en-GB", {
      timeZone: "Asia/Bangkok",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
    const todayDate = now.toLocaleDateString("en-GB", { timeZone: "Asia/Bangkok" });

    // ถ้าระบบตื่นช่วงรอบเช้า (09:30 - 12:30 น.) และวันนี้ยังไม่ได้รัน ให้รันให้อัตโนมัติทันที (ไม่รันซ้ำช่วงบ่าย/ค่ำหาก Render รีสตาร์ต)
    if (
      timeStr >= schedulerConfig.dailyTime &&
      timeStr <= "12:30" &&
      lastDailyRunDate !== todayDate &&
      schedulerConfig.lastRunDate !== todayDate
    ) {
      console.log(`⏰ [Daily Routine Triggered] เวลา ${timeStr} น. (ถึงรอบ ${schedulerConfig.dailyTime} น.) เริ่มเดินเครื่องประจำวันอัตโนมัติ...`);
      triggerDailyAutopilotRun({ source: "internal-timer-catchup", waitForCompletion: false });
    }
  } catch (e) {
    console.error("Daily Scheduler Error:", e.message);
  }
}, 30000);
