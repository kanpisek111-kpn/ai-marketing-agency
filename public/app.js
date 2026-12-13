// public/app.js
// ระบบควบคุมหน้าจอ AI Marketing Agency Dashboard, ผูกลิงก์เพจหลัก (FB/TikTok/IG/LINE) & Live SSE Stream

let appState = {
  settings: {},
  brandProfiles: [],
  agents: [],
  campaigns: [],
  lineLogs: [],
  publishLogs: [],
  currentCampaignId: null,
  selectedStepAgentId: "cmo_orchestrator"
};

const PRESETS = {
  tv_wall: {
    productName: "KPN บิ้วอิน เชียงใหม่ — ผนังทีวีระแนงไม้หินอ่อน Carrara ซ่อนไฟ LED",
    goal: "ดึงลูกค้าเจ้าของบ้านและคอนโดในเชียงใหม่-ลำพูน ทักแชทส่งแปลนประเมินราคาฟรี 15 เคส",
    targetAudience: "เจ้าของบ้านเดี่ยว คอนโด และโฮมออฟฟิศในเชียงใหม่-ลำพูน ที่ต้องการแต่งห้องนั่งเล่นให้หรูหรา",
    budget: "15,000 บาท/เดือน",
    platforms: ["Facebook", "Instagram", "TikTok", "LINE OA"],
    commandText: "เน้นจุดขาย: ออกแบบ 3D ให้เห็นภาพก่อนทำจริง ไม้ระแนงเซาะร่องผสานหินอ่อนแท้ Carrara ซ่อนไฟ LED Warm White 3000K ตู้ไซด์บอร์ดลอยตัวซ่อนสายไฟมิดชิด ช่างมืออาชีพเชียงใหม่ นัดวัดหน้างานฟรี!",
    fbUrl: "https://www.facebook.com/1226235303916599",
    tiktokUrl: "",
    igUrl: "",
    lineUrl: "https://manager.line.biz/account/@742srmne",
    shopUrl: "",
    contactPhone: "088-7888-446"
  },
  closet: {
    productName: "KPN บิ้วอิน เชียงใหม่ — ตู้เสื้อผ้า Walk-in Closet กระจกชาทองหรูหรา",
    goal: "สร้างยอดแชร์และปิดการขายลูกค้าทำ Walk-in Closet 10 ห้องในเดือนนี้",
    targetAudience: "คนรักการแต่งบ้าน เจ้าของบ้านจัดสรรและคอนโดใหม่ในเชียงใหม่ ที่ต้องการจัดระเบียบตู้เสื้อผ้าให้เหมือนโรงแรม",
    budget: "15,000 บาท/เดือน",
    platforms: ["Facebook", "Instagram", "TikTok", "LINE OA"],
    commandText: "เน้นจุดขาย: หน้าบานกระจกสีชาทอง กรอบอลูมิเนียมดำด้าน ซ่อนรางไฟ LED แนวตั้งทุกช่อง พร้อมตู้เกาะกลาง (Island Dresser) ท็อปกระจกเก็บนาฬิกาและเครื่องประดับ วัดพื้นที่ฟรี!",
    fbUrl: "https://www.facebook.com/1226235303916599",
    tiktokUrl: "",
    igUrl: "",
    lineUrl: "https://manager.line.biz/account/@742srmne",
    shopUrl: "",
    contactPhone: "088-7888-446"
  },
  kitchen: {
    productName: "KPN บิ้วอิน เชียงใหม่ — ชุดเคาน์เตอร์ครัวบิ้วอินสูงชนฝ้า ทนชื้น ทนปลวก",
    goal: "ดึงลูกค้าทัก LINE OA เพื่อส่งขนาดพื้นที่ครัวประเมินราคา 20 ราย",
    targetAudience: "เจ้าของบ้านใหม่ที่กำลังจะทำห้องครัวในเชียงใหม่และภาคเหนือ",
    budget: "15,000 บาท/เดือน",
    platforms: ["Facebook", "Instagram", "TikTok", "LINE OA"],
    commandText: "เน้นจุดขาย: ชุดครัวบิ้วอินชนฝ้าเพดาน หน้าบานสี Greige ผสมไม้โอ๊ค ท็อปหินควอทซ์สีขาว ซ่อนไฟ LED ใต้ตู้ลอย แข็งแรง ทนปลวก ไม่บวมน้ำ พร้อมเตาฝังและฮู้ดดูดควันครบชุด",
    fbUrl: "https://www.facebook.com/1226235303916599",
    tiktokUrl: "",
    igUrl: "",
    lineUrl: "https://manager.line.biz/account/@742srmne",
    shopUrl: "",
    contactPhone: "088-7888-446"
  },
  headboard: {
    productName: "KPN บิ้วอิน เชียงใหม่ — ผนังหัวเตียง Master Bedroom ลายระแนงไม้บุผ้านวมกำมะหยี่",
    goal: "ดึงลูกค้าจองคิวตกแต่งห้องนอน 15 หลังในสัปดาห์นี้",
    targetAudience: "เจ้าของห้องนอนใหญ่ที่ต้องการบรรยากาศอบอุ่น ผ่อนคลายระดับโรงแรม 5 ดาว",
    budget: "15,000 บาท/เดือน",
    platforms: ["Facebook", "Instagram", "TikTok", "LINE OA"],
    commandText: "เน้นจุดขาย: ผนังระแนงไม้โอ๊คผสานเบาะนวมบุผ้า Acoustic สีเบจนุ่มสบาย ซ่อนไฟหลืบ Cove Light แสงอบอุ่น พร้อมโต๊ะข้างเตียงแบบลอยตัว รับประกันงานเนี้ยบ",
    fbUrl: "https://www.facebook.com/1226235303916599",
    tiktokUrl: "",
    igUrl: "",
    lineUrl: "https://manager.line.biz/account/@742srmne",
    shopUrl: "",
    contactPhone: "088-7888-446"
  },
  promo: {
    productName: "โปรโมชันพิเศษเดือนนี้! จองคิวทำบิ้วอินกับ KPN เชียงใหม่ ฟรีค่าออกแบบ 3D",
    goal: "ปิดการขายลูกค้าจองคิวทำบิ้วอินภายในเดือนนี้ 10 หลัง",
    targetAudience: "ผู้ที่กำลังตรวจรับบ้านใหม่หรือรีโนเวทบ้านในเชียงใหม่-ภาคเหนือ",
    budget: "15,000 บาท/เดือน",
    platforms: ["Facebook", "Instagram", "TikTok", "LINE OA"],
    commandText: "กระตุ้นการตัดสินใจด่วน: รับจำนวนจำกัดต่อเดือนเพื่อคุมคุณภาพงานทุกหลัง ฟรีวัดพื้นที่และประเมินราคาหน้างาน การันตีส่งมอบตรงเวลา ไม่ทิ้งงาน งบไม่บานปลาย ทักแชทด่วน!",
    fbUrl: "https://www.facebook.com/1226235303916599",
    tiktokUrl: "",
    igUrl: "",
    lineUrl: "https://manager.line.biz/account/@742srmne",
    shopUrl: "",
    contactPhone: "088-7888-446"
  }
};

document.addEventListener("DOMContentLoaded", async () => {
  await loadInitialState();
  connectSSE();
});

async function loadInitialState() {
  try {
    const res = await fetch("/api/state");
    const data = await res.json();
    appState.settings = data.settings || {};
    appState.brandProfiles = data.brandProfiles || [];
    appState.agents = data.agents || [];
    appState.campaigns = data.campaigns || [];
    appState.lineLogs = data.lineLogs || [];
    appState.publishLogs = data.publishLogs || [];
    appState.leads = data.leads || [];
    appState.cloudSync = data.cloudSync || { provider: "local_only", connected: false };

    if (appState.campaigns.length > 0 && !appState.currentCampaignId) {
      appState.currentCampaignId = appState.campaigns[0].id;
    }

    populateCommandChannelLinksFromActiveBrand();
    renderAll();
  } catch (err) {
    showToast("ไม่สามารถโหลดข้อมูลจากเซิร์ฟเวอร์ได้: " + err.message);
  }
}

function getActiveBrandProfile() {
  return (
    appState.brandProfiles.find((b) => b.id === appState.settings.activeBrandId) ||
    appState.brandProfiles[0] ||
    null
  );
}

function populateCommandChannelLinksFromActiveBrand() {
  const b = getActiveBrandProfile();
  if (!b) return;
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el && val !== undefined) el.value = val;
  };
  setVal("inputFbUrl", b.fbUrl || "");
  setVal("inputTiktokUrl", b.tiktokUrl || "");
  setVal("inputIgUrl", b.igUrl || "");
  setVal("inputLineUrl", b.lineUrl || "");
  setVal("inputShopUrl", b.shopUrl || b.websiteUrl || "");
  setVal("inputContactPhone", b.contactPhone || "");

  setVal("inputProductName", b.productDefault || b.brandName || "");
  setVal("inputGoal", b.goalDefault || "10 งานใน 1 เดือน");
  setVal("inputAudience", b.targetAudienceDefault || "ลูกค้ากลุ่มเป้าหมายบนโลกออนไลน์");
  setVal("inputBudget", b.budgetDefault || "1,000");
  setVal("inputCommandText", b.commandDefault || "");

  const formBadge = document.getElementById("currentProjectFormBadge");
  if (formBadge) {
    formBadge.textContent = `📁 โปรเจกต์ที่กำลังสั่งงาน: ${b.icon || "🌐"} ${b.brandName || "เพจหลัก"}`;
  }
}

function connectSSE() {
  const evtSource = new EventSource("/api/events");
  evtSource.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (!msg || !msg.type) return;

      if (msg.payload?.campaign) {
        upsertCampaign(msg.payload.campaign);
        if (msg.type === "campaign_awaiting_approval") {
          showToast("📲 AI ออกแบบรูป+แคปชันเสร็จแล้ว! ส่งการ์ดตรวจงานเข้า LINE ให้คุณกดยืนยันแล้วครับ");
        }
      }

      if (msg.type === "scheduler_updated" && msg.payload?.scheduler) {
        appState.settings.scheduler = msg.payload.scheduler;
        renderEasyAutoControls();
      }
      if (msg.type === "brands_updated" && msg.payload?.brandProfiles) {
        appState.brandProfiles = msg.payload.brandProfiles;
        renderProjectSwitcherBar();
        renderEasyAutoControls();
      }
      if (msg.type === "leads_updated" && msg.payload?.leads) {
        appState.leads = msg.payload.leads;
        renderCrmLeads();
        if (msg.payload?.newLead) {
          showToast(`🔥 ลูกค้าใหม่เข้าแล้ว: ${msg.payload.newLead.name} (${msg.payload.newLead.contact})`);
        }
      }

      if (msg.type === "line_log_added" && msg.payload?.lineLogs) {
        appState.lineLogs = msg.payload.lineLogs;
        renderLineSettingsAndLogs();
      }

      if (msg.type === "step_started" && msg.payload?.step) {
        appState.selectedStepAgentId = msg.payload.step.agentId;
        renderCampaignViews();
      } else if (msg.type === "step_completed" && msg.payload?.step) {
        appState.selectedStepAgentId = msg.payload.step.agentId;
        renderCampaignViews();
      } else if (msg.type === "posting_updated") {
        renderCampaignViews();
      } else if (msg.type === "campaign_completed") {
        showToast("🎉 AI โพสต์ครบทุกเพจ (FB / TikTok / IG / LINE) และส่งแจ้งเตือนเข้า LINE OA แล้ว!");
        loadInitialState();
      }
    } catch (e) {
      console.error("SSE parse error:", e);
    }
  };
}

function upsertCampaign(campaign) {
  const idx = appState.campaigns.findIndex((c) => c.id === campaign.id);
  if (idx !== -1) {
    appState.campaigns[idx] = campaign;
  } else {
    appState.campaigns.unshift(campaign);
  }
  appState.currentCampaignId = campaign.id;
  renderProjectSwitcherBar();
  renderSidebarHistory();
  renderCampaignViews();
}

function getProjectCampaigns() {
  const activeBrandId = appState.settings.activeBrandId;
  if (!activeBrandId) return appState.campaigns;
  const filtered = appState.campaigns.filter((c) => !c.brandId || c.brandId === activeBrandId);
  return filtered;
}

function getCurrentCampaign() {
  const projCampaigns = getProjectCampaigns();
  return projCampaigns.find((c) => c.id === appState.currentCampaignId) || projCampaigns[0] || null;
}

function renderAll() {
  const safeRun = (name, fn) => {
    try {
      fn();
    } catch (e) {
      console.error(`[UI Render Warning] ${name}:`, e);
    }
  };
  safeRun("renderProjectSwitcherBar", renderProjectSwitcherBar);
  safeRun("renderHeaderBadges", renderHeaderBadges);
  safeRun("renderEasyAutoControls", renderEasyAutoControls);
  safeRun("renderDeepPageAnalysisCard", renderDeepPageAnalysisCard);
  safeRun("renderSidebarHistory", renderSidebarHistory);
  safeRun("renderCampaignViews", renderCampaignViews);
  safeRun("renderBrandChannelsAndPublishLogs", renderBrandChannelsAndPublishLogs);
  safeRun("renderAgentStudio", renderAgentStudio);
  safeRun("renderLineSettingsAndLogs", renderLineSettingsAndLogs);
  safeRun("renderLLMSettings", renderLLMSettings);
  safeRun("loadGrowthHub", loadGrowthHub);
  safeRun("loadGraphicStudio", loadGraphicStudio);
  safeRun("renderCloudSyncStatus", renderCloudSyncStatus);
}

async function handleSendStatusReportToLine() {
  try {
    const res = await fetch("/api/system/status-get");
    if (res.ok) {
      alert("✅ ส่งสรุปสถานะระบบและทุกโปรเจกต์เข้า LINE OA เรียบร้อยแล้วครับ! เปิดดูในแอป LINE ได้เลย");
    } else {
      alert("❌ ส่งสถานะไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    }
  } catch (e) {
    alert("❌ ขัดข้อง: " + e.message);
  }
}

function renderProjectSwitcherBar() {
  const container = document.getElementById("projectTabsList");
  if (!container) return;
  const activeId = appState.settings.activeBrandId;
  container.innerHTML = (appState.brandProfiles || [])
    .map((b) => {
      const isActive = b.id === activeId;
      const isAutoOn = b.autoRunEnabled !== false;
      const count = (appState.campaigns || []).filter((c) => c.brandId === b.id).length;
      return `
        <button type="button" class="project-tab-btn ${isActive ? "active" : ""}" onclick="handleSwitchProject('${b.id}')" title="${isAutoOn ? "เปิดรัน Auto อยู่" : "ปิดรัน Auto (พักไว้)"}">
          <span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:${isAutoOn ? "#10b981" : "#64748b"}; margin-right:2px;"></span>
          <span>${b.icon || "🌐"}</span>
          <span>${escapeHtml(b.brandName || "โปรเจกต์เพจ")}</span>
          <small style="opacity:0.75;">(${count})</small>
        </button>
      `;
    })
    .join("");
}

async function handleSwitchProject(brandId) {
  try {
    const res = await fetch("/api/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "select", brandId })
    });
    const data = await res.json();
    if (data.activeBrandId) {
      appState.settings.activeBrandId = data.activeBrandId;
    }
    const projCampaigns = getProjectCampaigns();
    appState.currentCampaignId = projCampaigns[0]?.id || null;
    populateCommandChannelLinksFromActiveBrand();
    renderAll();
    const activeBrand = getActiveBrandProfile();
    showToast(`📁 สลับไปยังโปรเจกต์ "${activeBrand?.brandName || "เพจ"}" เรียบร้อยแล้ว`);
  } catch (err) {
    showToast("เกิดข้อผิดพลาดในการสลับโปรเจกต์: " + err.message);
  }
}

function openNewProjectModal() {
  document.getElementById("newProjName").value = "";
  document.getElementById("newProjIcon").value = "🌐";
  document.getElementById("newProjProduct").value = "";
  document.getElementById("newProjAudience").value = "";
  document.getElementById("newProjFbUrl").value = "";
  document.getElementById("newProjTiktokUrl").value = "";
  document.getElementById("newProjIgUrl").value = "";
  document.getElementById("newProjLineUrl").value = "";
  document.getElementById("newProjectModal").classList.remove("hidden");
}

function closeNewProjectModal() {
  document.getElementById("newProjectModal").classList.add("hidden");
}

async function handleConfirmCreateProject(e) {
  e.preventDefault();
  const profile = {
    brandName: document.getElementById("newProjName").value.trim(),
    icon: document.getElementById("newProjIcon").value.trim() || "🌐",
    productDefault: document.getElementById("newProjProduct").value.trim(),
    targetAudienceDefault: document.getElementById("newProjAudience").value.trim(),
    fbUrl: document.getElementById("newProjFbUrl").value.trim(),
    tiktokUrl: document.getElementById("newProjTiktokUrl").value.trim(),
    igUrl: document.getElementById("newProjIgUrl").value.trim(),
    lineUrl: document.getElementById("newProjLineUrl").value.trim()
  };

  try {
    const res = await fetch("/api/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", profile })
    });
    const data = await res.json();
    if (data.brandProfiles) {
      appState.brandProfiles = data.brandProfiles;
      appState.settings.activeBrandId = data.activeBrandId;
      appState.currentCampaignId = null;
      populateCommandChannelLinksFromActiveBrand();
      renderAll();
      closeNewProjectModal();
      showToast(`🎉 สร้างโปรเจกต์ใหม่ "${profile.brandName}" เรียบร้อยแล้ว!`);
    }
  } catch (err) {
    showToast("เกิดข้อผิดพลาด: " + err.message);
  }
}

async function handleDeleteCurrentProject() {
  if ((appState.brandProfiles || []).length <= 1) {
    return showToast("⚠️ ต้องมีโปรเจกต์เพจอย่างน้อย 1 รายการ (สามารถใช้ปุ่ม เซต 0 เพื่อล้างข้อมูลได้ครับ)");
  }
  const activeBrand = getActiveBrandProfile();
  if (!activeBrand) return;

  try {
    const res = await fetch("/api/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", brandId: activeBrand.id })
    });
    const data = await res.json();
    if (data.brandProfiles) {
      appState.brandProfiles = data.brandProfiles;
      appState.settings.activeBrandId = data.activeBrandId;
      const projCampaigns = getProjectCampaigns();
      appState.currentCampaignId = projCampaigns[0]?.id || null;
      populateCommandChannelLinksFromActiveBrand();
      renderAll();
      showToast(`🗑️ ลบโปรเจกต์ "${activeBrand.brandName}" เรียบร้อยแล้ว`);
    }
  } catch (err) {
    showToast("เกิดข้อผิดพลาด: " + err.message);
  }
}

function renderHeaderBadges() {
  const providerMap = {
    simulation: "⚡ Smart Simulator (พร้อมทดสอบ)",
    gemini: "✨ Google Gemini",
    openai: "🟢 OpenAI GPT",
    claude: "🟣 Anthropic Claude"
  };
  const activeProv = appState.settings.activeProvider || "simulation";
  const label = providerMap[activeProv] || activeProv;

  const activeProvEl = document.getElementById("activeProviderLabel");
  if (activeProvEl) activeProvEl.textContent = label;
  const sidebarProvEl = document.getElementById("sidebarProviderBadge");
  if (sidebarProvEl) sidebarProvEl.textContent = label;

  const activeBrand = getActiveBrandProfile();
  const brandLabelEl = document.getElementById("activeBrandHeaderLabel");
  if (brandLabelEl && activeBrand) {
    brandLabelEl.textContent = activeBrand.brandName || "เพจหลักของคุณ";
  }

  const lineToken = appState.settings.line?.channelAccessToken;
  const lineStatusEl = document.getElementById("lineStatusLabel");
  if (lineStatusEl) {
    if (lineToken && lineToken.trim().length > 0) {
      lineStatusEl.textContent = "เชื่อมต่อ LINE OA แล้ว";
    } else {
      lineStatusEl.textContent = "โหมดบันทึก Log / พร้อมเชื่อม";
    }
  }
}

function renderSidebarHistory() {
  const listEl = document.getElementById("campaignHistoryList");
  const projCampaigns = getProjectCampaigns();
  if (!projCampaigns || projCampaigns.length === 0) {
    listEl.innerHTML = `<div style="font-size:12px; color:#64748b; padding:8px;">ยังไม่มีประวัติแคมเปญในโปรเจกต์เพจนี้ กดสั่งการเพื่อเริ่มแคมเปญแรกได้เลย!</div>`;
    return;
  }

  listEl.innerHTML = projCampaigns
    .map((c) => {
      const isActive = c.id === appState.currentCampaignId;
      const doneSteps = (c.steps || []).filter((s) => s.status === "completed").length;
      const totalSteps = (c.steps || []).length || 7;
      const pct = Math.round((doneSteps / totalSteps) * 100);
      const statusIcon = c.status === "completed" ? "✅" : c.status === "running" ? "⏳" : "📌";
      return `
        <div class="history-item ${isActive ? "active" : ""}" onclick="selectCampaign('${c.id}')">
          <div class="history-item-row">
            <div class="history-item-title">${statusIcon} ${escapeHtml(c.brief?.productName || "แคมเปญการตลาด")}</div>
            <button type="button" class="btn-delete-item" onclick="handleDeleteCampaign(event, '${c.id}')" title="ลบแคมเปญนี้">🗑️</button>
          </div>
          <div class="history-item-meta">
            <span>สำเร็จ ${doneSteps}/${totalSteps} (${pct}%)</span>
            <span>${new Date(c.createdAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}</span>
          </div>
        </div>
      `;
    })
    .join("");
}

async function handleDeleteCampaign(event, campaignId) {
  if (event) event.stopPropagation();
  try {
    const res = await fetch("/api/campaigns/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId })
    });
    const data = await res.json();
    appState.campaigns = data.campaigns || [];
    if (appState.currentCampaignId === campaignId) {
      appState.currentCampaignId = appState.campaigns[0]?.id || null;
    }
    renderSidebarHistory();
    renderCampaignViews();
    showToast("🗑️ ลบแคมเปญออกจากประวัติเรียบร้อยแล้ว");
  } catch (err) {
    showToast("เกิดข้อผิดพลาดในการลบแคมเปญ: " + err.message);
  }
}

async function handleClearAllCampaigns() {
  if (!appState.campaigns || appState.campaigns.length === 0) {
    return showToast("ไม่มีประวัติแคมเปญให้ลบ");
  }
  try {
    const res = await fetch("/api/campaigns/clear-all", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    const data = await res.json();
    appState.campaigns = data.campaigns || [];
    appState.currentCampaignId = null;
    renderSidebarHistory();
    renderCampaignViews();
    showToast("🗑️ ล้างประวัติแคมเปญทั้งหมดเรียบร้อยแล้ว!");
  } catch (err) {
    showToast("เกิดข้อผิดพลาด: " + err.message);
  }
}

// เคลียร์ช่องกรอกทั้งหมดให้ว่างเปล่าเพื่อใส่ข้อมูลเพจใหม่ทันที
function handleClearFormOnly() {
  const fields = [
    "inputFbUrl",
    "inputTiktokUrl",
    "inputIgUrl",
    "inputLineUrl",
    "inputShopUrl",
    "inputContactPhone",
    "inputProductName",
    "inputGoal",
    "inputAudience",
    "inputBudget",
    "inputCommandText"
  ];
  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  const badge = document.getElementById("linkInspectResult");
  if (badge) badge.classList.add("hidden");

  const firstInput = document.getElementById("inputFbUrl");
  if (firstInput) firstInput.focus();

  showToast("🧹 เคลียร์ช่องทั้งหมดให้ว่างแล้ว! วางลิงก์เพจใหม่ของคุณได้เลย");
}

// ปุ่มเซต 0 เริ่มเพจใหม่ทั้งหมด (ล้างประวัติแคมเปญ + ล้างเพจเก่า + เคลียร์ฟอร์มเริ่มเพจใหม่ตั้งแต่ศูนย์)
async function handleResetToZeroNewPage() {
  try {
    const res = await fetch("/api/system/reset-zero", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clearCampaigns: true })
    });
    const data = await res.json();
    appState.settings = data.settings || appState.settings;
    appState.brandProfiles = data.brandProfiles || [];
    appState.campaigns = [];
    appState.lineLogs = [];
    appState.publishLogs = [];
    appState.currentCampaignId = null;

    handleClearFormOnly();
    renderAll();

    // ล้างหน้าจอ Live Log กลับสู่สถานะเริ่มต้น
    const logContainer = document.getElementById("liveLogContainer");
    if (logContainer) {
      logContainer.innerHTML = `<div class="empty-log"><p>🔄 <strong>เซต 0 เรียบร้อย!</strong> วางลิงก์เพจใหม่ด้านซ้าย แล้วกดปุ่มเริ่มทำงานได้เลย</p></div>`;
    }

    switchMainTab("command");
    showToast("🔄 เซต 0 เริ่มเพจใหม่เรียบร้อย! พร้อมใส่ลิงก์เพจใหม่และสั่งทีม AI ทำงานได้ทันที");
  } catch (err) {
    showToast("เกิดข้อผิดพลาดในการเซต 0: " + err.message);
  }
}

function selectCampaign(campaignId) {
  appState.currentCampaignId = campaignId;
  renderSidebarHistory();
  renderCampaignViews();
}

function renderCampaignViews() {
  const campaign = getCurrentCampaign();
  renderPipelineVisualizer(campaign);
  renderLiveLogs(campaign);
  renderQuickPreview(campaign);
  renderDeliverablesWorkspace(campaign);
}

function renderPipelineVisualizer(campaign) {
  const container = document.getElementById("pipelineVisualizer");
  if (!container) return;
  const steps = campaign?.steps || appState.agents.map((a) => ({
    agentId: a.id,
    agentName: a.name,
    role: a.role,
    department: a.department,
    avatar: a.avatar,
    status: "pending",
    output: ""
  }));

  container.innerHTML = steps
    .map((step, index) => {
      const isSelected = appState.selectedStepAgentId === step.agentId;
      const statusLabels = {
        pending: "รอรับช่วงงาน",
        working: "⚡ กำลังทำงาน...",
        completed: "✅ เสร็จสมบูรณ์",
        error: "⚠️ ขัดข้อง"
      };
      return `
        <div class="pipeline-node ${step.status} ${isSelected ? "active-selected" : ""}" onclick="selectAgentStep('${step.agentId}')">
          <div>
            <div class="node-step-num">STEP 0${index + 1}</div>
            <div class="node-avatar">${step.avatar || "🤖"}</div>
            <div class="node-title">${escapeHtml(step.agentName)}</div>
            <div class="node-dept">${escapeHtml(step.role)}</div>
          </div>
          <div style="font-size:10.5px; color:#67e8f9; margin-top:4px; background:rgba(15,23,42,0.75); padding:3px 7px; border-radius:6px; border:1px solid rgba(103,232,249,0.25);">
            ${getAgentConnectedToolBadge(step.agentId)}
          </div>
          <div class="node-status-pill ${step.status}">
            ${statusLabels[step.status] || "รอคิว"}
          </div>
        </div>
      `;
    })
    .join("");
}

function renderPlatformPostingBoard(campaign) {
  const boardEl = document.getElementById("platformPostingBoard");
  if (!boardEl) return;

  const activeBrand = getActiveBrandProfile() || {};
  const defaultPostingSteps = [
    { platform: "Facebook", icon: "📘", targetUrl: activeBrand.fbUrl || "-", status: "pending", postedAt: null },
    { platform: "TikTok", icon: "🎵", targetUrl: activeBrand.tiktokUrl || "-", status: "pending", postedAt: null },
    { platform: "Instagram", icon: "📸", targetUrl: activeBrand.igUrl || "-", status: "pending", postedAt: null },
    { platform: "LINE OA", icon: "💬", targetUrl: activeBrand.lineUrl || "-", status: "pending", postedAt: null }
  ];

  const postingSteps =
    campaign?.postingSteps && campaign.postingSteps.length > 0
      ? campaign.postingSteps
      : defaultPostingSteps;

  boardEl.innerHTML = postingSteps
    .map((p) => {
      let badgeLabel = "❌ ยังไม่โพสต์";
      if (p.status === "posted") {
        badgeLabel = p.simulated
          ? `⚠️ โหมดจำลอง ${p.postedAt ? `(${p.postedAt})` : ""}`
          : `✅ โพสต์จริงแล้ว ${p.postedAt ? `(${p.postedAt})` : ""}`;
      } else if (p.status === "posting") {
        badgeLabel = "⏳ กำลังโพสต์...";
      } else if (p.status === "error") {
        badgeLabel = "❌ ติดปัญหา (คลิกลองใหม่)";
      }

      const subText =
        p.status === "error" && p.note
          ? `<small style="color:#fda4af; display:block; margin-top:2px;" title="${escapeHtml(p.note)}">${escapeHtml(p.note.slice(0, 95))}${p.note.length > 95 ? "..." : ""}</small>`
          : `<small title="${escapeHtml(p.targetUrl || "")}">${escapeHtml(p.targetUrl || "ยังไม่ระบุลิงก์")}</small>`;

      return `
        <div class="posting-card-item ${p.status}">
          <div class="posting-card-left">
            <span class="posting-card-icon">${p.icon || "🌐"}</span>
            <div class="posting-card-info">
              <strong>${escapeHtml(p.platform)}</strong>
              ${subText}
            </div>
          </div>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <button type="button" class="posting-badge-btn ${p.status}" onclick="handleTriggerSequentialPosting('${p.platform}')" title="${escapeHtml(p.note || "คลิกเพื่อสั่งโพสต์ลงช่องทางนี้ทันที")}">
              ${badgeLabel}
            </button>
            <button type="button" class="posting-badge-btn pending" style="background:rgba(99,102,241,0.18); border-color:rgba(99,102,241,0.45); color:#c7d2fe;" onclick="handleQuickCopyAndOpenPlatform('${p.platform}')" title="คัดลอกเฉพาะแคปชันขายของล้วนๆ และเปิดหน้าเพจเพื่อวางโพสต์ (Ctrl+V) ทันที">
              📋 คัดลอก+เปิดเพจ
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

function extractCleanCaptionClient(rawText = "") {
  if (!rawText) return "";
  const lines = rawText.split("\n");
  const quoteLines = [];
  let inFirstQuote = false;
  for (const line of lines) {
    const t = line.trim();
    if (t.startsWith(">")) {
      inFirstQuote = true;
      quoteLines.push(t.replace(/^>\s?/, "").replace(/\*\*/g, ""));
    } else if (inFirstQuote && (t === "---" || t.startsWith("####"))) {
      break;
    }
  }
  if (quoteLines.length >= 3) return quoteLines.join("\n").trim();
  return rawText.replace(/\*\*/g, "").trim();
}

async function handleQuickCopyAndOpenPlatform(platform) {
  const campaign = getCurrentCampaign();
  const activeBrand = getActiveBrandProfile() || {};
  const copyStep =
    (campaign?.steps || []).find((s) => s.agentId === "content_copywriter" && s.output) ||
    (campaign?.steps || [])[0];
  const rawText = copyStep?.output || activeBrand.commandDefault || `โปรโมชันพิเศษจาก ${activeBrand.brandName || "เพจของเรา"}`;
  const cleanCaption = extractCleanCaptionClient(rawText);

  try {
    await navigator.clipboard.writeText(cleanCaption);
    showToast(`📋 คัดลอกแคปชัน "${activeBrand.brandName || platform}" แล้ว! กด Ctrl+V วางโพสต์ได้เลย`);
  } catch (e) {
    showToast("คัดลอกแคปชันเรียบร้อย");
  }

  let url = activeBrand.fbUrl || "https://facebook.com";
  if (platform === "TikTok") url = activeBrand.tiktokUrl || "https://www.tiktok.com/creator-center/upload";
  if (platform === "Instagram") url = activeBrand.igUrl || "https://www.instagram.com";
  if (platform === "LINE OA") url = activeBrand.lineUrl || "https://manager.line.biz";
  if (url && url !== "-") {
    window.open(url, "_blank");
  }
}

async function handleTriggerSequentialPosting(platform = null) {
  const campaign = getCurrentCampaign();
  if (!campaign) {
    return showToast("⚠️ กรุณากดสั่งทีม AI เริ่มแคมเปญก่อนเริ่มโพสต์ลงเพจครับ");
  }
  showToast(
    platform
      ? `📤 กำลังสั่ง AI โพสต์ลง ${platform} และแจ้งเตือนเข้า LINE OA...`
      : `📤 กำลังสั่ง AI ไล่โพสต์ลงทุกเพจ (FB -> TikTok -> IG -> LINE) และรายงานเข้า LINE OA...`
  );
  try {
    const res = await fetch("/api/campaigns/run-posting", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId: campaign.id, platform })
    });
    const data = await res.json();
    if (data.campaign) {
      upsertCampaign(data.campaign);
    }
  } catch (err) {
    showToast("เกิดข้อผิดพลาด: " + err.message);
  }
}

function renderLiveLogs(campaign) {
  const logContainer = document.getElementById("liveLogContainer");
  const badgeEl = document.getElementById("campaignStatusBadge");
  const stepTextEl = document.getElementById("progressStepText");
  const pctTextEl = document.getElementById("progressPercentText");
  const barFillEl = document.getElementById("progressBarFill");

  renderPlatformPostingBoard(campaign);
  renderApprovalGateBox(campaign);

  if (!campaign) {
    badgeEl.className = "status-tag idle";
    badgeEl.textContent = "พร้อมรับคำสั่ง";
    if (stepTextEl) stepTextEl.textContent = "📊 สถานะการโพสต์ลงเพจ: รอเริ่มงาน (0/4 ช่องทาง)";
    if (pctTextEl) pctTextEl.textContent = "0%";
    if (barFillEl) barFillEl.style.width = "0%";
    return;
  }

  const postingSteps = campaign.postingSteps || [];
  const postedCount = postingSteps.filter((p) => p.status === "posted").length;
  const totalPlatforms = postingSteps.length || 4;
  const postingNow = postingSteps.find((p) => p.status === "posting");

  const steps = campaign.steps || [];
  const totalSteps = Math.max(steps.length, 1);
  const doneSteps = steps.filter((s) => s.status === "completed").length;
  const workingStep = steps.find((s) => s.status === "working");

  // หากกำลังไล่โพสต์ลงเพจ หรือโพสต์เสร็จแล้ว ให้แสดง % ของการโพสต์ลงเพจ 4 ช่องทาง
  if (postedCount > 0 || postingNow || doneSteps === totalSteps) {
    const postPct = Math.round((postedCount / totalPlatforms) * 100);
    if (barFillEl) barFillEl.style.width = `${postPct}%`;
    if (pctTextEl) pctTextEl.textContent = `${postPct}%`;

    if (postedCount === totalPlatforms) {
      badgeEl.className = "status-tag completed";
      badgeEl.textContent = `✅ โพสต์ครบ ${postedCount}/${totalPlatforms} เพจ`;
      if (stepTextEl) {
        stepTextEl.textContent = `🎉 โพสต์ครบทุกเพจแล้ว (${postedCount}/${totalPlatforms}: FB ✅ / TikTok ✅ / IG ✅ / LINE ✅)`;
      }
    } else {
      badgeEl.className = "status-tag running";
      badgeEl.textContent = `📤 กำลังโพสต์ (${postedCount}/${totalPlatforms} เพจ)`;
      if (stepTextEl) {
        stepTextEl.textContent = postingNow
          ? `⏳ โพสต์แล้ว ${postedCount}/${totalPlatforms} เพจ — กำลังโพสต์ลง ${postingNow.icon} ${postingNow.platform}...`
          : `📊 โพสต์ลงเพจแล้ว ${postedCount}/${totalPlatforms} ช่องทาง`;
      }
    }
  } else {
    // ระหว่างที่ทีม AI 7 แผนกกำลังเตรียมคอนเทนต์ก่อนส่งไปโพสต์
    const prepPct = Math.round((doneSteps / totalSteps) * 100);
    if (barFillEl) barFillEl.style.width = `${prepPct}%`;
    if (pctTextEl) pctTextEl.textContent = `เตรียมสื่อ ${prepPct}%`;
    badgeEl.className = "status-tag running";
    badgeEl.textContent = `🤖 เตรียมสื่อ (${doneSteps}/${totalSteps})`;
    if (stepTextEl) {
      stepTextEl.textContent = workingStep
        ? `⏳ กำลังเตรียมคอนเทนต์ก่อนโพสต์ (${doneSteps + 1}/${totalSteps}: ${workingStep.agentName})...`
        : `⏳ กำลังเตรียมคอนเทนต์สำหรับโพสต์ลงเพจ...`;
    }
  }

  const logs = campaign.logs || [];
  if (logs.length === 0) {
    logContainer.innerHTML = `<div class="empty-log"><p>ยังไม่มีประวัติการทำงาน</p></div>`;
    return;
  }

  logContainer.innerHTML = logs
    .map(
      (l) => `
      <div class="log-item">
        <div class="log-avatar">${l.avatar || "🤖"}</div>
        <div>
          <div><strong>${escapeHtml(l.agentName)}</strong> <span class="log-meta">• ${l.time}</span></div>
          <div>${escapeHtml(l.message)}</div>
        </div>
      </div>
    `
    )
    .join("");

  logContainer.scrollTop = logContainer.scrollHeight;
}

function selectAgentStep(agentId) {
  appState.selectedStepAgentId = agentId;
  renderCampaignViews();
}

function renderQuickPreview(campaign) {
  const avatarEl = document.getElementById("previewAgentAvatar");
  const nameEl = document.getElementById("previewAgentName");
  const roleEl = document.getElementById("previewAgentRole");
  const contentEl = document.getElementById("quickOutputContent");
  if (!avatarEl || !nameEl || !roleEl || !contentEl) return;

  if (!campaign) {
    const defaultAgent = appState.agents.find((a) => a.id === appState.selectedStepAgentId) || appState.agents[0];
    if (defaultAgent) {
      avatarEl.textContent = defaultAgent.avatar;
      nameEl.textContent = defaultAgent.name;
      roleEl.textContent = defaultAgent.role;
    }
    contentEl.innerHTML = `💡 วางลิงก์เพจของคุณ (FB / TikTok / IG / LINE) ด้านบน แล้วกดปุ่ม <strong>"🚀 สั่งทีม AI ทั้ง 7 แผนกเริ่มทำงานให้เพจของเราทันที"</strong> เพื่อดูผลงานครบวงจร!`;
    return;
  }

  const step =
    campaign.steps.find((s) => s.agentId === appState.selectedStepAgentId) ||
    campaign.steps.find((s) => s.status === "completed") ||
    campaign.steps[0];

  if (!step) return;

  avatarEl.textContent = step.avatar || "🤖";
  nameEl.textContent = `${step.agentName} — แคมเปญ "${campaign.brief?.productName || ""}"`;
  roleEl.textContent = `${step.role} ${step.modelUsed ? `(ขับเคลื่อนโดย: ${step.modelUsed})` : ""}`;

  if (step.status === "working") {
    contentEl.innerHTML = `⏳ <strong>${escapeHtml(step.agentName)}</strong> กำลังคิดวิเคราะห์ข้อมูลเพจและจัดทำชิ้นงานในส่วนของ "${escapeHtml(step.role)}" กรุณารอสักครู่...`;
  } else if (step.output) {
    contentEl.textContent = step.output;
  } else {
    contentEl.innerHTML = `⏳ รอรับช่วงต่องานจากแผนกก่อนหน้า...`;
  }

  renderAiGraphicStudio(campaign, step.agentId);
}

let currentGraphicTheme = "luxury_gold";
let cachedAiBgImage = null;
let cachedAiBgBrand = "";

const GRAPHIC_THEMES = {
  luxury_gold: {
    label: "✨ Luxury Gold (บิ้วอิน/พรีเมียม)",
    bgTop: "#0f172a",
    bgBottom: "#1e1b4b",
    cardBg: "rgba(15, 23, 42, 0.88)",
    accent: "#f59e0b",
    accentLight: "#fde68a",
    secondary: "#fbbf24",
    badgeBg: "#d97706",
    ctaBg: "#b45309"
  },
  modern_blue: {
    label: "💎 Royal Blue (ก่อสร้าง/แอร์/บริการ)",
    bgTop: "#082f49",
    bgBottom: "#0f172a",
    cardBg: "rgba(12, 34, 64, 0.88)",
    accent: "#38bdf8",
    accentLight: "#bae6fd",
    secondary: "#0ea5e9",
    badgeBg: "#0284c7",
    ctaBg: "#0369a1"
  },
  emerald_trust: {
    label: "🌿 Emerald (รีโนเวท/บ้านและสวน)",
    bgTop: "#064e3b",
    bgBottom: "#0f172a",
    cardBg: "rgba(6, 58, 44, 0.88)",
    accent: "#34d399",
    accentLight: "#a7f3d0",
    secondary: "#10b981",
    badgeBg: "#059669",
    ctaBg: "#047857"
  },
  crimson_sale: {
    label: "🔥 Flash Deal (โปรแรงด่วน)",
    bgTop: "#450a0a",
    bgBottom: "#18181b",
    cardBg: "rgba(45, 10, 10, 0.88)",
    accent: "#fbbf24",
    accentLight: "#fef08a",
    secondary: "#ef4444",
    badgeBg: "#dc2626",
    ctaBg: "#b91c1c"
  },
  rose_glam: {
    label: "🌸 Rose Glam (แฟชั่น/ความงาม)",
    bgTop: "#4c0519",
    bgBottom: "#1e1b4b",
    cardBg: "rgba(56, 12, 36, 0.88)",
    accent: "#f472b6",
    accentLight: "#fbcfe8",
    secondary: "#ec4899",
    badgeBg: "#db2777",
    ctaBg: "#be185d"
  }
};

function jumpToGraphicStudio() {
  appState.selectedStepAgentId = "creative_director";
  renderCampaignViews();
  const el = document.getElementById("aiGraphicStudioContainer");
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function setGraphicTheme(themeKey) {
  if (!GRAPHIC_THEMES[themeKey]) return;
  currentGraphicTheme = themeKey;
  const campaign = getCurrentCampaign();
  renderAiGraphicStudio(campaign, appState.selectedStepAgentId);
}

function getCampaignGraphicData(campaign) {
  const activeBrand = getActiveBrandProfile() || {};
  const brief = campaign?.brief || {};
  const brandName = brief.productName || activeBrand.brandName || "KPN บิ้วอิน เชียงใหม่";
  const goal = brief.goal || activeBrand.goalDefault || "รับประกันคุณภาพ มาตรฐานมืออาชีพ";
  const rawCmd = (brief.commandText || activeBrand.commandDefault || "").trim();
  const isSkincarePlaceholder =
    rawCmd.includes("สารสกัดนำเข้าจากญี่ปุ่น") &&
    !/(เซรั่ม|ครีม|ผิว|คลินิก|serum)/i.test(brandName);
  const cmdText = isSkincarePlaceholder
    ? `รับออกแบบและติดตั้งงานคุณภาพโดย ${brandName} ประเมินราคาฟรี งบไม่บานปลาย ส่งมอบงานตรงเวลา`
    : rawCmd || `บริการมาตรฐานมืออาชีพโดย ${brandName} ดูแลครบวงจร ปรึกษาและประเมินราคาฟรี`;

  const parts = cmdText
    .split(/[,\n•\-]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3 && !s.startsWith("อยากได้"));

  const b1 = parts[0] || `ออกแบบและดูแลโดยทีมงานมืออาชีพจาก ${brandName}`;
  const b2 = parts[1] || `งานเนี๊ยบ ตรงปก คุมงบได้จริง ไม่บานปลาย`;
  const b3 = parts[2] || `ปรึกษาและประเมินราคาฟรี! (${goal})`;

  const phone = brief.channels?.contactPhone || activeBrand.contactPhone || "061-579-5630";
  const lineRaw = brief.channels?.lineUrl || activeBrand.lineUrl || "@742srmne";
  const lineLabel = lineRaw.includes("@")
    ? "@" + lineRaw.split("@").pop()
    : lineRaw.replace(/^https?:\/\//, "");

  return { brandName, goal, b1, b2, b3, phone, lineLabel };
}

function renderAiGraphicStudio(campaign, selectedAgentId) {
  const container = document.getElementById("aiGraphicStudioContainer");
  if (!container) return;

  if (!campaign) {
    container.innerHTML = "";
    return;
  }

  const isGraphicStep = selectedAgentId === "creative_director";
  const data = getCampaignGraphicData(campaign);

  const themeButtonsHtml = Object.entries(GRAPHIC_THEMES)
    .map(
      ([k, v]) => `
      <button type="button" class="theme-pill-btn ${currentGraphicTheme === k ? "active" : ""}" onclick="setGraphicTheme('${k}')">
        ${v.label}
      </button>
    `
    )
    .join("");

  container.innerHTML = `
    <div class="ai-graphic-studio-box">
      <div class="ai-graphic-header">
        <div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="background:#10b981; color:#052e16; font-weight:700; font-size:11px; padding:2px 8px; border-radius:99px;">✨ NO WATERMARK 100%</span>
            <h4 style="margin:0;">🎬 สตูดิโอ Maya (AI Creative): เชื่อม Google Flow + Canva Studio — แบรนด์ "${escapeHtml(data.brandName)}"</h4>
          </div>
          <small style="color:#94a3b8; font-size:12px; display:block; margin-top:4px;">
            ภาพทุกใบ <strong>ไร้ลายน้ำ 100%</strong> • กดเจนภาพใน <strong>Google Flow</strong> แล้วนำมาเชื่อมกับ <strong>Canva</strong> หรือคัดลอกไปโพสต์ลงเพจได้ทันที!
          </small>
        </div>
        <div class="ai-graphic-theme-bar">
          ${themeButtonsHtml}
          <button type="button" class="theme-pill-btn" style="border-color:#10b981; color:#6ee7b7;" onclick="loadAiPhotoIntoGraphics()">
            🔄 สลับภาพถ่ายสตูดิโอ 8K (ไร้ลายน้ำ)
          </button>
          <button type="button" class="theme-pill-btn ${cleanPhotoOnlyMode ? 'active' : ''}" style="border-color:#38bdf8; color:#bae6fd;" onclick="toggleCleanPhotoOnlyMode()">
            ${cleanPhotoOnlyMode ? '🧼 โหมดภาพเพียวๆ ไร้ตัวหนังสือ (เปิดอยู่)' : '🧼 สลับเป็นภาพเพียวๆ (ไม่ใส่ตัวหนังสือ)'}
          </button>
        </div>
      </div>

      <!-- Specific Built-in & Fit-in Furniture Style Selector Bar -->
      <div style="margin-bottom:12px; padding:10px 14px; background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.4); border-radius:10px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
        <div style="font-size:12.5px; font-weight:700; color:#fde68a;">
          🪵 เลือกประเภทงานบิ้วอิน-ฟิตอินสั่งทำ (ภาพตรงกับงานจริง 100% ไร้ลายน้ำ):
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="theme-pill-btn" style="background:rgba(15,23,42,0.85); border-color:#f59e0b; color:#fde68a; font-weight:600;" onclick="setBuiltinScene('tv_wall')">
            📺 1. ผนังทีวีบิ้วอิน + ตู้โชว์ซ่อนไฟ LED
          </button>
          <button type="button" class="theme-pill-btn" style="background:rgba(15,23,42,0.85); border-color:#f59e0b; color:#fde68a; font-weight:600;" onclick="setBuiltinScene('walkin_closet')">
            👗 2. ตู้เสื้อผ้าบิ้วอิน / Walk-in Closet
          </button>
          <button type="button" class="theme-pill-btn" style="background:rgba(15,23,42,0.85); border-color:#f59e0b; color:#fde68a; font-weight:600;" onclick="setBuiltinScene('kitchen')">
            🍳 3. ชุดครัวบิ้วอิน-ฟิตอินสั่งทำ สูงชนฝ้า
          </button>
        </div>
        </div>
      </div>

      <!-- Google Flow (Imagen 3 / Veo) + Canva Seamless Bridge Box -->
      <div style="margin-bottom:16px; padding:14px 16px; background:linear-gradient(135deg, rgba(16,185,129,0.12), rgba(59,130,246,0.14), rgba(125,42,232,0.14)); border:1px solid rgba(16,185,129,0.45); border-radius:12px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
          <div style="flex:1; min-width:280px;">
            <div style="font-weight:700; font-size:13.5px; color:#6ee7b7; display:flex; align-items:center; gap:6px;">
              <span>🎬 เชื่อมต่อ Agent Maya ↔ Google Flow (Imagen 3 / Veo) + 🎨 Canva (ไร้ลายน้ำ 100%)</span>
            </div>
            <div style="font-size:11.5px; color:#cbd5e1; margin-top:4px;">
              Maya เขียน Prompt ระดับสตูดิโอ 8K (สั่งตัดลายน้ำออก <code>no watermark, no logo</code>) เตรียมไว้ให้แล้ว กดปุ่มด้านขวาเพื่อเปิด <strong>Google Flow</strong> เจนภาพ/วิดีโอ แล้วนำภาพเข้ามาแต่งต่อใน <strong>Canva</strong> หรือโพสต์ลงทุกแพลตฟอร์มได้เลย!
            </div>
            <div style="margin-top:8px;">
              <input type="text" id="googleFlowPromptInput" value="${escapeHtml(getGoogleFlowPromptForBrand(data.brandName))}" style="width:100%; padding:7px 10px; font-size:11.5px; border-radius:8px; border:1px solid rgba(16,185,129,0.4); background:rgba(9,13,22,0.9); color:#a7f3d0;" />
            </div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
            <button type="button" class="btn-graphic-action" style="background:linear-gradient(135deg,#10b981,#059669); border:none; color:#fff; font-weight:700; padding:9px 14px;" onclick="openGoogleFlowStudio('flow')">
              🎬 1. คัดลอก Prompt + เปิด Google Flow
            </button>
            <button type="button" class="btn-graphic-action" style="background:linear-gradient(135deg,#3b82f6,#2563eb); border:none; color:#fff; font-weight:600; padding:9px 14px;" onclick="openGoogleFlowStudio('imagefx')">
              🖼️ 2. เปิด Google ImageFX (Imagen 3)
            </button>
            <button type="button" class="btn-graphic-action" style="background:linear-gradient(135deg,#00c4cc,#7d2ae8); border:none; color:#fff; font-weight:700; padding:9px 14px;" onclick="document.getElementById('googleFlowFileInput').click()">
              📥 3. นำภาพจาก Google Flow เข้า Canva & แบนเนอร์
            </button>
            <input type="file" id="googleFlowFileInput" accept="image/*" style="display:none;" onchange="handleGoogleFlowImageSelected(event)" />
          </div>
        </div>
      </div>

      <div class="ai-graphic-grid">
        <!-- Card 1: Facebook / IG Square Ad Banner -->
        <div class="ai-graphic-card">
          <div class="ai-graphic-card-title">
            <span>📘 1. แบนเนอร์โพสต์เพจ FB / IG</span>
            <span style="font-size:11px; color:#94a3b8;">1080 × 1080 px</span>
          </div>
          <div class="ai-graphic-canvas-wrap">
            <canvas id="graphicCanvasFb" width="1080" height="1080"></canvas>
          </div>
          <div class="ai-graphic-card-actions">
            <button type="button" class="btn-graphic-action copy-img" onclick="copyGraphicCanvasToClipboard('graphicCanvasFb', true)">
              📘 คัดลอกรูป + เปิดเพจ FB
            </button>
            <button type="button" class="btn-graphic-action" onclick="downloadGraphicCanvas('graphicCanvasFb', 'FB-Banner')">
              ⬇️ ดาวน์โหลด PNG
            </button>
            <button type="button" class="btn-graphic-action" style="background:linear-gradient(135deg,rgba(0,196,204,0.25),rgba(125,42,232,0.28)); border-color:#00c4cc; color:#a5f3fc;" onclick="openCanvaWithGraphic('graphicCanvasFb', 'facebook')">
              🎨 แต่งต่อใน Canva
            </button>
          </div>
        </div>

        <!-- Card 2: TikTok / Reels Vertical Cover -->
        <div class="ai-graphic-card">
          <div class="ai-graphic-card-title">
            <span>🎵 2. ปกคลิป TikTok / Reels / Story</span>
            <span style="font-size:11px; color:#94a3b8;">1080 × 1080 px (Viral Cover)</span>
          </div>
          <div class="ai-graphic-canvas-wrap">
            <canvas id="graphicCanvasTiktok" width="1080" height="1080"></canvas>
          </div>
          <div class="ai-graphic-card-actions">
            <button type="button" class="btn-graphic-action" onclick="copyGraphicCanvasToClipboard('graphicCanvasTiktok', false)">
              🖼️ คัดลอกรูป (Ctrl+V)
            </button>
            <button type="button" class="btn-graphic-action" onclick="downloadGraphicCanvas('graphicCanvasTiktok', 'TikTok-Cover')">
              ⬇️ ดาวน์โหลด PNG
            </button>
            <button type="button" class="btn-graphic-action" style="background:linear-gradient(135deg,rgba(0,196,204,0.25),rgba(125,42,232,0.28)); border-color:#00c4cc; color:#a5f3fc;" onclick="openCanvaWithGraphic('graphicCanvasTiktok', 'tiktok')">
              🎨 แต่งต่อใน Canva
            </button>
          </div>
        </div>

        <!-- Card 3: Flash Deal / LINE OA Rich Card -->
        <div class="ai-graphic-card">
          <div class="ai-graphic-card-title">
            <span>💬 3. ป้ายโปรโมชัน Flash Sale / LINE OA</span>
            <span style="font-size:11px; color:#94a3b8;">1080 × 1080 px</span>
          </div>
          <div class="ai-graphic-canvas-wrap">
            <canvas id="graphicCanvasLine" width="1080" height="1080"></canvas>
          </div>
          <div class="ai-graphic-card-actions">
            <button type="button" class="btn-graphic-action copy-img" onclick="copyGraphicCanvasToClipboard('graphicCanvasLine', true)">
              📘 คัดลอกรูป + เปิดเพจ FB
            </button>
            <button type="button" class="btn-graphic-action" onclick="downloadGraphicCanvas('graphicCanvasLine', 'Promo-Card')">
              ⬇️ ดาวน์โหลด PNG
            </button>
            <button type="button" class="btn-graphic-action" style="background:linear-gradient(135deg,rgba(0,196,204,0.25),rgba(125,42,232,0.28)); border-color:#00c4cc; color:#a5f3fc;" onclick="openCanvaWithGraphic('graphicCanvasLine', 'line')">
              🎨 แต่งต่อใน Canva
            </button>
          </div>
        </div>
      </div>

      <!-- Canva Integration & Bulk Create Studio Bar -->
      <div style="margin-top:16px; padding:14px 16px; background:linear-gradient(135deg, rgba(0, 196, 204, 0.12), rgba(125, 42, 232, 0.16)); border:1px solid rgba(0, 196, 204, 0.4); border-radius:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div style="flex:1; min-width:260px;">
          <div style="font-weight:700; font-size:13.5px; color:#67e8f9; display:flex; align-items:center; gap:6px;">
            <span>🎨 ระบบเชื่อมต่อ Canva Studio ประจำเพจ "${escapeHtml(data.brandName)}"</span>
          </div>
          <div style="font-size:11.5px; color:#cbd5e1; margin-top:3px;">
            • กด <strong>"🎨 แต่งต่อใน Canva"</strong> ระบบจะคัดลอกรูปกราฟิกให้คุณไปกด <strong>Ctrl+V</strong> วางแต่งต่อใน Canva ได้ทันที<br/>
            • หรือวาง <strong>ลิงก์แม่แบบ Canva (Template Link)</strong> ประจำเพจไว้ด้านล่าง / ดาวน์โหลดไฟล์ <strong>CSV สำหรับ Canva Bulk Create</strong> เพื่อเจนรูป 7 วันรวด!
          </div>
          <div style="display:flex; gap:8px; margin-top:8px; align-items:center; flex-wrap:wrap;">
            <input type="text" id="canvaTemplateUrlInput" placeholder="วางลิงก์ไฟล์แม่แบบ Canva ประจำเพจนี้ (เช่น https://www.canva.com/design/xxxx/edit)" value="${escapeHtml((getActiveBrandProfile() || {}).canvaTemplateUrl || "")}" style="flex:1; min-width:240px; padding:6px 10px; font-size:12px; border-radius:8px; border:1px solid rgba(0,196,204,0.4); background:rgba(15,23,42,0.85); color:#fff;" />
            <button type="button" class="theme-pill-btn" style="border-color:#00c4cc; color:#67e8f9;" onclick="saveBrandCanvaTemplateUrl()">
              💾 บันทึกลิงก์แม่แบบ Canva
            </button>
          </div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button type="button" class="btn-graphic-action" style="background:linear-gradient(135deg,#00c4cc,#7d2ae8); border:none; color:#fff; font-weight:600; padding:9px 14px;" onclick="openCanvaWithGraphic('graphicCanvasFb', 'template')">
            🚀 เปิดแม่แบบ Canva + คัดลอกรูป/ข้อความ
          </button>
          <button type="button" class="btn-graphic-action" style="background:rgba(15,23,42,0.85); border-color:#00c4cc; color:#a5f3fc; font-weight:600; padding:9px 14px;" onclick="exportCanvaBulkCsv()">
            📊 ดาวน์โหลด CSV สำหรับ Canva Bulk Create (7 รูป)
          </button>
        </div>
      </div>
    </div>
  `;

  if (!cachedAiBgImage) {
    const defaultScene = BUILTIN_SCENES.tv_wall;
    const preloadImg = new Image();
    preloadImg.crossOrigin = "anonymous";
    preloadImg.onload = () => {
      cachedAiBgImage = preloadImg;
      cachedAiBgBrand = data.brandName;
      drawAllMarketingCanvases(data);
    };
    preloadImg.src = defaultScene.img;
  } else {
    requestAnimationFrame(() => {
      drawAllMarketingCanvases(data);
    });
  }
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = (text || "").split(" ");
  const lines = [];
  let current = "";
  for (const w of words) {
    const test = current ? current + " " + w : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  // กรณีภาษาไทยติดกันยาวโดยไม่มีเว้นวรรค
  const finalLines = [];
  for (const line of lines) {
    if (ctx.measureText(line).width <= maxWidth) {
      finalLines.push(line);
    } else {
      let chunk = "";
      for (const ch of line) {
        if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
          finalLines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      if (chunk) finalLines.push(chunk);
    }
  }
  return finalLines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// วาดฉากกราฟิก 3D / สถาปัตยกรรม / สินค้า ตามประเภทธุรกิจของเพจ
function drawBusinessShowcaseIllustration(ctx, brandName, theme, x, y, w, h) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 24);
  ctx.clip();

  if (cachedAiBgImage && cachedAiBgBrand === brandName) {
    try {
      // ตัดขอบล่าง 6% ออกอัตโนมัติเพื่อป้องกันลายน้ำมุมล่างขวา 100%
      const srcW = cachedAiBgImage.naturalWidth || cachedAiBgImage.width || w;
      const srcH = Math.floor((cachedAiBgImage.naturalHeight || cachedAiBgImage.height || h) * 0.94);
      ctx.drawImage(cachedAiBgImage, 0, 0, srcW, srcH, x, y, w, h);
      const overlay = ctx.createLinearGradient(x, y, x, y + h);
      overlay.addColorStop(0, "rgba(15, 23, 42, 0.25)");
      overlay.addColorStop(1, "rgba(15, 23, 42, 0.7)");
      ctx.fillStyle = overlay;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
      return;
    } catch (e) {
      // fallback to vector scene
    }
  }

  const sceneGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  sceneGrad.addColorStop(0, "#1e293b");
  sceneGrad.addColorStop(0.5, "#0f172a");
  sceneGrad.addColorStop(1, "#1e1b4b");
  ctx.fillStyle = sceneGrad;
  ctx.fillRect(x, y, w, h);

  // แสงไฟ Warm Spotlight ด้านบน
  const glow = ctx.createRadialGradient(x + w * 0.5, y + 30, 10, x + w * 0.5, y + h * 0.5, w * 0.65);
  glow.addColorStop(0, "rgba(251, 191, 36, 0.35)");
  glow.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);

  if (/(บิ้วอิน|เฟอร์นิเจอร์|ตกแต่ง|คอนโด)/i.test(brandName)) {
    // วาดฉากห้องนั่งเล่น Luxury Built-in (ระแนงไม้ + หินอ่อน + ไฟซ่อน LED)
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#78350f" : "#92400e";
      ctx.fillRect(x + 40 + i * 22, y + 25, 14, h - 50);
    }
    // ผนังหินอ่อนตรงกลาง
    ctx.fillStyle = "#f8fafc";
    drawRoundedRect(ctx, x + 310, y + 30, 340, h - 75, 12);
    ctx.fill();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    // จอทีวีโมเดิร์นบนผนังบิ้วอิน
    ctx.fillStyle = "#090d16";
    drawRoundedRect(ctx, x + 355, y + 60, 250, 115, 8);
    ctx.fill();
    ctx.fillStyle = theme.accent;
    ctx.font = "bold 22px 'Prompt', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("LUXURY BUILT-IN DESIGN", x + 480, y + 125);

    // ตู้โชว์ไฟ LED ด้านขวา
    ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
    drawRoundedRect(ctx, x + 675, y + 28, 220, h - 56, 10);
    ctx.fill();
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (/(สร้างบ้าน|รีโนเวท|construction|บ้าน)/i.test(brandName)) {
    // วาดบ้านโมเดิร์น 2 ชั้นสุดหรู
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + 180, y + 85, 580, 160);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(x + 220, y + 45, 340, 110);
    ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
    ctx.fillRect(x + 250, y + 65, 180, 75);
    ctx.fillRect(x + 460, y + 125, 240, 95);
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 220, y + 45, 340, 110);
  } else if (/(แอร์|AIR|ล้าง)/i.test(brandName)) {
    // วาดแอร์ติดผนังพร้อมคลื่นความเย็น
    ctx.fillStyle = "#f8fafc";
    drawRoundedRect(ctx, x + 260, y + 45, 420, 105, 22);
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#0284c7";
    ctx.font = "bold 24px 'Prompt', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("❄️ COOL & CLEAN AIRFLOW 100%", x + w / 2, y + 205);
  } else {
    // ฉากสตูดิโอพรีเมียมพร้อมป้ายแบรนด์
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    drawRoundedRect(ctx, x + 160, y + 40, w - 320, h - 80, 20);
    ctx.fill();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = theme.accentLight;
    ctx.font = "bold 34px 'Prompt', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`✨ ${brandName} ✨`, x + w / 2, y + h / 2 + 12);
  }

  ctx.restore();

  // กรอบเรืองแสงรอบรูป
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, x, y, w, h, 24);
  ctx.stroke();
}

let cleanPhotoOnlyMode = false;
let cleanPhotoIndex = 0;

function drawAllMarketingCanvases(data) {
  const theme = GRAPHIC_THEMES[currentGraphicTheme] || GRAPHIC_THEMES.luxury_gold;

  if (cleanPhotoOnlyMode && cachedAiBgImage) {
    ["graphicCanvasFb", "graphicCanvasTiktok", "graphicCanvasLine"].forEach((cid) => {
      const c = document.getElementById(cid);
      if (!c) return;
      const ctx = c.getContext("2d");
      const srcW = cachedAiBgImage.naturalWidth || cachedAiBgImage.width || 1080;
      const srcH = Math.floor((cachedAiBgImage.naturalHeight || cachedAiBgImage.height || 1080) * 0.95);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(cachedAiBgImage, 0, 0, srcW, srcH, 0, 0, c.width, c.height);
    });
    return;
  }

  // ================= 1. FACEBOOK / IG SQUARE AD BANNER (1080x1080) =================
  const fbCanvas = document.getElementById("graphicCanvasFb");
  if (fbCanvas) {
    const ctx = fbCanvas.getContext("2d");
    const W = 1080;
    const H = 1080;

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // กรอบทองหรูหรา
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 32);
    ctx.stroke();

    // ป้าย Badge ด้านบน
    ctx.fillStyle = theme.badgeBg;
    drawRoundedRect(ctx, 64, 58, 430, 56, 28);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 25px 'Prompt', 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("🔥 โปรโมชันพิเศษ • ปรึกษาและประเมินฟรี!", 92, 95);

    // ชื่อแบรนด์ขนาดใหญ่
    ctx.fillStyle = theme.accentLight;
    ctx.font = "bold 62px 'Prompt', 'Segoe UI', sans-serif";
    const titleLines = wrapCanvasText(ctx, data.brandName, 940);
    ctx.fillText(titleLines[0] || data.brandName, 64, 185);

    // คำโปรยเป้าหมาย
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "500 30px 'Prompt', 'Segoe UI', sans-serif";
    ctx.fillText(`🎯 การันตีคุณภาพ • ${data.goal}`, 64, 238);

    // ฉากภาพประกอบ 3D / ภาพถ่าย AI ตรงกลาง
    drawBusinessShowcaseIllustration(ctx, data.brandName, theme, 64, 268, 952, 275);

    // กล่องจุดเด่น 3 ข้อ
    const bullets = [data.b1, data.b2, data.b3];
    bullets.forEach((bText, idx) => {
      const by = 572 + idx * 102;
      ctx.fillStyle = theme.cardBg;
      drawRoundedRect(ctx, 64, by, 952, 86, 18);
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      ctx.font = "bold 32px 'Prompt', 'Segoe UI', sans-serif";
      ctx.fillText("✅", 90, by + 54);

      ctx.fillStyle = "#ffffff";
      ctx.font = "600 28px 'Prompt', 'Segoe UI', sans-serif";
      const clipped = wrapCanvasText(ctx, bText, 830)[0] || bText;
      ctx.fillText(clipped, 148, by + 54);
    });

    // แถบ Call-to-Action ด้านล่างสุด
    ctx.fillStyle = theme.ctaBg;
    drawRoundedRect(ctx, 64, 898, 952, 122, 24);
    ctx.fill();
    ctx.strokeStyle = theme.accentLight;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px 'Prompt', 'Segoe UI', sans-serif";
    ctx.fillText(`📞 โทรด่วน: ${data.phone}`, 96, 952);
    ctx.fillStyle = theme.accentLight;
    ctx.font = "bold 28px 'Prompt', 'Segoe UI', sans-serif";
    ctx.fillText(`💬 ทักแชทรับสิทธิ์พิเศษ LINE: ${data.lineLabel}`, 96, 996);
  }

  // ================= 2. TIKTOK / REELS COVER GRAPHIC (1080x1080) =================
  const ttCanvas = document.getElementById("graphicCanvasTiktok");
  if (ttCanvas) {
    const ctx = ttCanvas.getContext("2d");
    const W = 1080;
    const H = 1080;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#090d16");
    bg.addColorStop(0.5, theme.bgTop);
    bg.addColorStop(1, "#090d16");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // ป้าย Hook สีสดด้านบน
    ctx.fillStyle = "#ef4444";
    drawRoundedRect(ctx, 90, 60, 900, 90, 45);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 40px 'Prompt', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🚨 หยุดดูคลิปนี้! ถ้ากำลังมองหา...", W / 2, 118);

    // ชื่อแบรนด์ใหญ่กลางภาพ
    ctx.fillStyle = theme.accentLight;
    ctx.font = "bold 66px 'Prompt', 'Segoe UI', sans-serif";
    const tLines = wrapCanvasText(ctx, data.brandName, 920);
    ctx.fillText(tLines[0] || data.brandName, W / 2, 225);

    drawBusinessShowcaseIllustration(ctx, data.brandName, theme, 90, 265, 900, 310);

    // 3 เหตุผลสั้นกระชับ
    ctx.fillStyle = theme.cardBg;
    drawRoundedRect(ctx, 90, 605, 900, 265, 26);
    ctx.fill();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 30px 'Prompt', 'Segoe UI', sans-serif";
    ctx.fillText(`⭐ 1. ${wrapCanvasText(ctx, data.b1, 800)[0]}`, 130, 670);
    ctx.fillText(`⭐ 2. ${wrapCanvasText(ctx, data.b2, 800)[0]}`, 130, 740);
    ctx.fillText(`⭐ 3. ${wrapCanvasText(ctx, data.b3, 800)[0]}`, 130, 810);

    // ปุ่มชี้เข้าโปรไฟล์
    ctx.fillStyle = theme.accent;
    drawRoundedRect(ctx, 90, 905, 900, 110, 55);
    ctx.fill();
    ctx.fillStyle = "#090d16";
    ctx.font = "bold 36px 'Prompt', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`🎁 ทักแชทรับโปรทันที! โทร ${data.phone}`, W / 2, 972);
  }

  // ================= 3. FLASH DEAL / LINE OA RICH MESSAGE (1080x1080) =================
  const lineCanvas = document.getElementById("graphicCanvasLine");
  if (lineCanvas) {
    const ctx = lineCanvas.getContext("2d");
    const W = 1080;
    const H = 1080;

    const bg = ctx.createRadialGradient(W / 2, H / 3, 50, W / 2, H / 2, 750);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(1, "#090d16");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 36);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = theme.accent;
    ctx.font = "bold 36px 'Prompt', 'Segoe UI', sans-serif";
    ctx.fillText("⚡ EXCLUSIVE VIP PROMOTION ⚡", W / 2, 120);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px 'Prompt', 'Segoe UI', sans-serif";
    const bLines = wrapCanvasText(ctx, data.brandName, 900);
    ctx.fillText(bLines[0] || data.brandName, W / 2, 205);

    drawBusinessShowcaseIllustration(ctx, data.brandName, theme, 90, 245, 900, 280);

    // กล่องคูปองสิทธิพิเศษ
    ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
    drawRoundedRect(ctx, 90, 555, 900, 300, 28);
    ctx.fill();
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = theme.accentLight;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = theme.accentLight;
    ctx.font = "bold 42px 'Prompt', 'Segoe UI', sans-serif";
    ctx.fillText("🎁 สิทธิพิเศษสำหรับลูกค้าที่ทักแชทวันนี้!", W / 2, 625);

    ctx.fillStyle = "#ffffff";
    ctx.font = "600 31px 'Prompt', 'Segoe UI', sans-serif";
    ctx.fillText(`• ต่อที่ 1: ${wrapCanvasText(ctx, data.b1, 800)[0]}`, W / 2, 695);
    ctx.fillText(`• ต่อที่ 2: ปรึกษาและประเมินราคาฟรี ไม่มีค่าใช้จ่าย!`, W / 2, 755);
    ctx.fillText(`• ต่อที่ 3: รับส่วนลดโปรโมชันพิเศษประจำเดือนทันที`, W / 2, 815);

    ctx.fillStyle = "#10b981";
    drawRoundedRect(ctx, 90, 890, 900, 118, 28);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px 'Prompt', 'Segoe UI', sans-serif";
    ctx.fillText(`💬 แอด LINE: ${data.lineLabel} | โทร ${data.phone}`, W / 2, 962);
  }
}

const CLIENT_WATERMARK_FREE_PHOTOS = {
  builtin: [
    "/images/builtin/builtin_tv_wall.jpg",
    "/images/builtin/builtin_walkin_closet.jpg",
    "/images/builtin/builtin_kitchen.jpg"
  ],
  construction: [
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=90",
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=90",
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=90"
  ],
  airwash: [
    "https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=1200&q=90",
    "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1200&q=90"
  ],
  bag: [
    "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1200&q=90",
    "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1200&q=90"
  ]
};

function getGoogleFlowPromptForBrand(brandName = "") {
  if (/(สร้างบ้าน|รีโนเวท|construction)/i.test(brandName)) {
    return "Ultra-realistic architectural exterior photography of a modern luxury two-story tropical house in Chiang Mai Thailand, warm teak wood and white concrete facade, golden hour sunset lighting, landscaped garden, 8k resolution, photorealistic, no text, no watermark";
  }
  if (/(แอร์|AIR)/i.test(brandName)) {
    return "Bright modern minimalist living room with a sleek white wall-mounted air conditioner, crystal clear refreshing cool atmosphere, sunlight streaming onto a cozy sofa, 8k commercial photography, no text, no watermark";
  }
  if (/(กระเป๋า|Bag)/i.test(brandName)) {
    return "High-end commercial product photography of a luxury designer leather handbag resting on a travertine marble podium, soft warm studio lighting, 8k resolution, no text, no watermark";
  }
  return "Ultra-realistic architectural interior photography of a luxury modern built-in living room in Chiang Mai Thailand, custom walnut wood slat wall, white Carrara marble TV backdrop with warm recessed LED strip lighting, 8k resolution, photorealistic, no text, no watermark";
}

function toggleCleanPhotoOnlyMode() {
  cleanPhotoOnlyMode = !cleanPhotoOnlyMode;
  const campaign = getCurrentCampaign();
  if (!cachedAiBgImage) {
    loadAiPhotoIntoGraphics();
  } else {
    renderAiGraphicStudio(campaign, appState.selectedStepAgentId);
  }
  showToast(
    cleanPhotoOnlyMode
      ? "🧼 เปิดโหมดภาพถ่ายเพียวๆ (ไร้ลายน้ำและไม่ใส่ตัวหนังสือทับภาพ) สำหรับนำไปแต่งใน Canva!"
      : "🎨 เปิดโหมดโปสเตอร์พร้อมกรอบข้อความโฆษณาภาษาไทย!"
  );
}

async function openGoogleFlowStudio(target = "flow") {
  const campaign = getCurrentCampaign();
  const data = getCampaignGraphicData(campaign);
  const promptEl = document.getElementById("googleFlowPromptInput");
  const promptText = (promptEl?.value || getGoogleFlowPromptForBrand(data.brandName)).trim();

  try {
    await navigator.clipboard.writeText(promptText);
    showToast("🎬 คัดลอก Prompt ไร้ลายน้ำเข้า Clipboard แล้ว! พอหน้า Google Flow เปิดขึ้นมา กด Ctrl+V เพื่อเจนภาพ/วิดีโอได้เลย!");
  } catch (e) {
    showToast("🎬 กำลังเปิดหน้า Google Flow...");
  }

  const url =
    target === "imagefx"
      ? "https://labs.google/fx/tools/image-fx"
      : "https://labs.google/fx/tools/flow";
  window.open(url, "_blank");
}

function handleGoogleFlowImageSelected(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  const campaign = getCurrentCampaign();
  const data = getCampaignGraphicData(campaign);

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      cachedAiBgImage = img;
      cachedAiBgBrand = data.brandName;
      drawAllMarketingCanvases(data);
      showToast("✨ นำภาพจาก Google Flow (ไร้ลายน้ำ 100%) เข้ามาใส่ในแบนเนอร์ทั้ง 3 ขนาดเรียบร้อย! กด '🎨 แต่งต่อใน Canva' หรือคัดลอกไปโพสต์ได้เลย");
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function loadAiPhotoIntoGraphics() {
  const campaign = getCurrentCampaign();
  const data = getCampaignGraphicData(campaign);
  showToast("✨ กำลังโหลดภาพถ่ายสตูดิโอ 8K (ไร้ลายน้ำ 100%) ลงในแบนเนอร์...");

  let cat = "builtin";
  if (/(สร้างบ้าน|รีโนเวท|construction)/i.test(data.brandName)) cat = "construction";
  else if (/(แอร์|AIR)/i.test(data.brandName)) cat = "airwash";
  else if (/(กระเป๋า|Bag)/i.test(data.brandName)) cat = "bag";

  const pool = CLIENT_WATERMARK_FREE_PHOTOS[cat] || CLIENT_WATERMARK_FREE_PHOTOS.builtin;
  cleanPhotoIndex = (cleanPhotoIndex + 1) % pool.length;
  const imgUrl = pool[cleanPhotoIndex];

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    cachedAiBgImage = img;
    cachedAiBgBrand = data.brandName;
    drawAllMarketingCanvases(data);
    showToast("✅ อัปเดตภาพสตูดิโอ 8K (ไร้ลายน้ำ 100%) ลงในแบนเนอร์ทั้ง 3 รูปเรียบร้อย!");
  };
  img.onerror = () => {
    const keys = Object.keys(GRAPHIC_THEMES);
    const nextIdx = (keys.indexOf(currentGraphicTheme) + 1) % keys.length;
    setGraphicTheme(keys[nextIdx]);
  };
  img.src = imgUrl;
}

async function copyGraphicCanvasToClipboard(canvasId, openFbAfter = false) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  try {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (navigator.clipboard && window.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      showToast("🖼️ คัดลอกรูปภาพกราฟิกเข้า Clipboard แล้ว! กด Ctrl+V วางรูปในช่องโพสต์เพจได้เลย!");
    } else {
      downloadGraphicCanvas(canvasId, "Banner");
    }
  } catch (err) {
    downloadGraphicCanvas(canvasId, "Banner");
  }

  if (openFbAfter) {
    const activeBrand = getActiveBrandProfile() || {};
    const fbUrl = activeBrand.fbUrl || "https://facebook.com";
    window.open(fbUrl, "_blank");
  }
}

function downloadGraphicCanvas(canvasId, suffix = "Graphic") {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const activeBrand = getActiveBrandProfile() || {};
  const cleanName = (activeBrand.brandName || "Campaign").replace(/\s+/g, "-");
  const link = document.createElement("a");
  link.download = `${cleanName}-${suffix}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  showToast(`⬇️ ดาวน์โหลดไฟล์รูปภาพ ${cleanName}-${suffix}.png เรียบร้อยแล้ว!`);
}

async function openCanvaWithGraphic(canvasId, type = "facebook") {
  const canvas = document.getElementById(canvasId);
  if (canvas) {
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      }
    } catch (e) {
      // ignore
    }
  }

  const activeBrand = getActiveBrandProfile() || {};
  const customTemplate = (
    document.getElementById("canvaTemplateUrlInput")?.value ||
    activeBrand.canvaTemplateUrl ||
    ""
  ).trim();

  let targetCanvaUrl = "https://www.canva.com/create/facebook-posts/";
  if (customTemplate && customTemplate.startsWith("http")) {
    targetCanvaUrl = customTemplate;
  } else if (type === "tiktok") {
    targetCanvaUrl = "https://www.canva.com/create/tiktok-videos/";
  } else if (type === "line") {
    targetCanvaUrl = "https://www.canva.com/create/instagram-posts/";
  }

  showToast("🎨 คัดลอกรูปกราฟิกเข้า Clipboard แล้ว! พอหน้า Canva เปิดขึ้นมา กด Ctrl+V วางรูปแต่งต่อได้ทันที!");
  window.open(targetCanvaUrl, "_blank");
}

async function saveBrandCanvaTemplateUrl() {
  const activeBrand = getActiveBrandProfile();
  if (!activeBrand) return;
  const urlVal = (document.getElementById("canvaTemplateUrlInput")?.value || "").trim();
  activeBrand.canvaTemplateUrl = urlVal;

  try {
    const res = await fetch("/api/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save", profile: activeBrand })
    });
    const data = await res.json();
    if (data.brandProfiles) {
      appState.brandProfiles = data.brandProfiles;
    }
    showToast("💾 บันทึกลิงก์แม่แบบ Canva ประจำเพจเรียบร้อยแล้ว!");
  } catch (err) {
    showToast("เกิดข้อผิดพลาดในการบันทึกลิงก์ Canva: " + err.message);
  }
}

function exportCanvaBulkCsv() {
  const campaign = getCurrentCampaign();
  const data = getCampaignGraphicData(campaign);

  const rows = [
    ["Day", "Brand", "Headline", "Highlight_1", "Highlight_2", "Highlight_3", "Promo_Offer", "CTA_Contact"],
    [
      "Day 1",
      data.brandName,
      `เปิดตัวจุดเด่น ${data.brandName}`,
      data.b1,
      data.b2,
      data.b3,
      `ปรึกษาและประเมินราคาฟรี • ${data.goal}`,
      `โทร ${data.phone} | LINE: ${data.lineLabel}`
    ],
    [
      "Day 2",
      data.brandName,
      `3 เหตุผลที่ลูกค้าเลือก ${data.brandName}`,
      data.b1,
      data.b2,
      data.b3,
      `รับประกันคุณภาพมาตรฐานมืออาชีพ`,
      `โทร ${data.phone} | LINE: ${data.lineLabel}`
    ],
    [
      "Day 3",
      data.brandName,
      `รีวิวผลงานจริงจาก ${data.brandName}`,
      data.b2,
      data.b1,
      data.b3,
      `คุมงบได้จริง ไม่บานปลาย`,
      `โทร ${data.phone} | LINE: ${data.lineLabel}`
    ],
    [
      "Day 4",
      data.brandName,
      `ทำไมต้องทำกับ ${data.brandName}?`,
      data.b3,
      data.b1,
      data.b2,
      `ดูแลครบวงจรโดยทีมช่างเชี่ยวชาญ`,
      `โทร ${data.phone} | LINE: ${data.lineLabel}`
    ],
    [
      "Day 5",
      data.brandName,
      `โปรโมชันพิเศษประจำเดือน!`,
      data.b1,
      data.b2,
      data.b3,
      `จองคิววันนี้ รับส่วนลดพิเศษทันที`,
      `โทร ${data.phone} | LINE: ${data.lineLabel}`
    ],
    [
      "Day 6",
      data.brandName,
      `FLASH DEAL เฉพาะสุดสัปดาห์นี้`,
      data.b2,
      data.b3,
      data.b1,
      `รับสิทธิ์ประเมินหน้างานฟรี!`,
      `โทร ${data.phone} | LINE: ${data.lineLabel}`
    ],
    [
      "Day 7",
      data.brandName,
      `โค้งสุดท้าย! ปิดรับคิวโปรเดือนนี้`,
      data.b1,
      data.b2,
      data.b3,
      `ทักแชทล็อกคิวด่วนก่อนเต็ม`,
      `โทร ${data.phone} | LINE: ${data.lineLabel}`
    ]
  ];

  const escapeCsv = (val) => `"${String(val || "").replace(/"/g, '""')}"`;
  const csvContent = "\uFEFF" + rows.map((r) => r.map(escapeCsv).join(",")).join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const cleanName = (data.brandName || "Campaign").replace(/\s+/g, "-");
  link.href = URL.createObjectURL(blob);
  link.download = `${cleanName}-Canva-Bulk-Create-7Days.csv`;
  link.click();
  showToast("📊 ดาวน์โหลดไฟล์ CSV สำหรับโยนเข้าเมนู Bulk Create (สร้างจำนวนมาก) ใน Canva เรียบร้อยแล้ว!");
}

function renderDeliverablesWorkspace(campaign) {
  const titleEl = document.getElementById("deliverablesCampaignTitle");
  const metaEl = document.getElementById("deliverablesCampaignMeta");
  const sidebarEl = document.getElementById("deliverablesSidebarTabs");
  const activeHeaderEl = document.getElementById("deliverablesActiveHeader");
  const contentAreaEl = document.getElementById("deliverablesContentArea");

  if (!campaign) {
    titleEl.textContent = "ยังไม่มีแคมเปญที่รันไว้";
    metaEl.textContent = "ไปที่แท็บ 'ศูนย์บัญชาการหลัก' เพื่อสั่งงานแคมเปญแรกของคุณ";
    sidebarEl.innerHTML = "";
    activeHeaderEl.innerHTML = "";
    contentAreaEl.textContent = "ยังไม่มีข้อมูลผลงาน";
    return;
  }

  const ch = campaign.brief?.channels || {};
  titleEl.textContent = `📂 คลังผลงาน: ${campaign.brief?.productName || "แคมเปญการตลาด"}`;
  const linkedSummary = [
    ch.fbUrl ? `FB: ${ch.fbUrl}` : "",
    ch.lineUrl ? `LINE: ${ch.lineUrl}` : "",
    ch.tiktokUrl ? `TikTok: ${ch.tiktokUrl}` : "",
    ch.igUrl ? `IG: ${ch.igUrl}` : ""
  ].filter(Boolean).join(" | ");
  metaEl.textContent = linkedSummary || "พร้อมสั่งโพสต์ลงเพจจริง";

  sidebarEl.innerHTML = (campaign.steps || [])
    .map((s, idx) => {
      const isSelected = s.agentId === appState.selectedStepAgentId;
      const badge = s.status === "completed" ? "✅" : s.status === "working" ? "⏳" : "⚪";
      return `
        <button class="deliverable-tab-btn ${isSelected ? "active" : ""}" onclick="selectAgentStep('${s.agentId}')">
          <span style="font-size:22px;">${s.avatar}</span>
          <div style="flex:1;">
            <div style="font-size:13px; font-weight:600;">${idx + 1}. ${escapeHtml(s.agentName)}</div>
            <div style="font-size:11px; color:#94a3b8;">${escapeHtml(s.role)}</div>
          </div>
          <span>${badge}</span>
        </button>
      `;
    })
    .join("");

  const activeStep =
    campaign.steps.find((s) => s.agentId === appState.selectedStepAgentId) || campaign.steps[0];

  if (activeStep) {
    activeHeaderEl.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="font-size:24px;">${activeStep.avatar}</span>
        <div>
          <strong style="font-size:15px;">${escapeHtml(activeStep.agentName)}</strong>
          <div style="font-size:12px; color:#94a3b8;">${escapeHtml(activeStep.role)}</div>
        </div>
      </div>
    `;
    contentAreaEl.textContent = activeStep.output || "กำลังรอประมวลผล...";
  }
}

// ตรวจสอบลิงก์เพจที่ผู้ใช้ใส่ในหน้า Command Center
async function handleInspectLinks() {
  const badge = document.getElementById("linkInspectResult");
  badge.classList.remove("hidden");
  badge.textContent = "🔍 กำลังตรวจสอบลิงก์เพจของคุณ...";

  const profile = {
    fbUrl: document.getElementById("inputFbUrl").value.trim(),
    tiktokUrl: document.getElementById("inputTiktokUrl").value.trim(),
    igUrl: document.getElementById("inputIgUrl").value.trim(),
    lineUrl: document.getElementById("inputLineUrl").value.trim(),
    websiteUrl: document.getElementById("inputShopUrl").value.trim()
  };

  try {
    const res = await fetch("/api/brands/inspect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile })
    });
    const data = await res.json();
    const info = data.info || {};
    badge.innerHTML = `✅ <strong>ผูกลิงก์เพจพร้อมใช้งานแล้ว:</strong> 📘 FB: <code>${escapeHtml(info.fbHandle || "-")}</code> | 🎵 TikTok: <code>${escapeHtml(info.tiktokHandle || "-")}</code> | 📸 IG: <code>${escapeHtml(info.igHandle || "-")}</code> | 💬 LINE: <code>${escapeHtml(info.lineHandle || "-")}</code> (ทีม AI จะนำลิงก์เหล่านี้ไปใส่ในแผนงานและท้ายโพสต์ทั้งหมด)`;
  } catch (err) {
    badge.textContent = "⚠️ ตรวจสอบลิงก์ไม่สำเร็จ: " + err.message;
  }
}

// สั่งรันแคมเปญใหม่จาก Single Command Center พร้อมส่งลิงก์เพจ
async function handleRunCampaign(e) {
  e.preventDefault();
  const btn = document.getElementById("btnRunCampaign");
  btn.disabled = true;
  btn.innerHTML = `<span>⚡ กำลังส่งคำสั่งและลิงก์เพจให้หัวหน้าทีม AI (CMO)...</span>`;

  try {
    const platforms = Array.from(
      document.querySelectorAll("#platformCheckboxes input[type='checkbox']:checked")
    ).map((cb) => cb.value);

    const channels = {
      fbUrl: document.getElementById("inputFbUrl").value.trim(),
      tiktokUrl: document.getElementById("inputTiktokUrl").value.trim(),
      igUrl: document.getElementById("inputIgUrl").value.trim(),
      lineUrl: document.getElementById("inputLineUrl").value.trim(),
      shopUrl: document.getElementById("inputShopUrl").value.trim(),
      websiteUrl: document.getElementById("inputShopUrl").value.trim(),
      contactPhone: document.getElementById("inputContactPhone").value.trim()
    };

    const payload = {
      productName: document.getElementById("inputProductName").value.trim(),
      goal: document.getElementById("inputGoal").value.trim(),
      targetAudience: document.getElementById("inputAudience").value.trim(),
      budget: document.getElementById("inputBudget").value.trim(),
      platforms,
      commandText: document.getElementById("inputCommandText").value.trim(),
      channels
    };

    const res = await fetch("/api/campaigns/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.brandProfiles) {
      appState.brandProfiles = data.brandProfiles;
      renderBrandChannelsAndPublishLogs();
    }
    if (data.campaign) {
      upsertCampaign(data.campaign);
      showToast("🚀 เริ่มเดินเครื่องทีม AI ทั้ง 7 แผนกสำหรับเพจของคุณแล้ว!");
    }
  } catch (err) {
    showToast("เกิดข้อผิดพลาด: " + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<span>🚀 สั่งทีม AI ทั้ง 7 แผนกเริ่มทำงานให้เพจของเราทันที</span>`;
  }
}

function fillPreset(presetKey) {
  const p = PRESETS[presetKey];
  if (!p) return;
  document.getElementById("inputProductName").value = p.productName;
  document.getElementById("inputGoal").value = p.goal;
  document.getElementById("inputAudience").value = p.targetAudience;
  document.getElementById("inputBudget").value = p.budget;
  document.getElementById("inputCommandText").value = p.commandText;

  if (p.fbUrl) document.getElementById("inputFbUrl").value = p.fbUrl;
  if (p.tiktokUrl) document.getElementById("inputTiktokUrl").value = p.tiktokUrl;
  if (p.igUrl) document.getElementById("inputIgUrl").value = p.igUrl;
  if (p.lineUrl) document.getElementById("inputLineUrl").value = p.lineUrl;
  if (p.shopUrl) document.getElementById("inputShopUrl").value = p.shopUrl;
  if (p.contactPhone) document.getElementById("inputContactPhone").value = p.contactPhone;

  document.querySelectorAll("#platformCheckboxes input[type='checkbox']").forEach((cb) => {
    cb.checked = p.platforms.includes(cb.value);
  });

  handleInspectLinks();
  showToast(`✨ เติมโจทย์และลิงก์เพจตัวอย่าง "${p.productName}" เรียบร้อย!`);
}

// ================= BRAND CHANNELS & AUTO-POST HUB =================
let detectedFbPagesList = [];

async function handleAutoDetectFbPage() {
  const token = document.getElementById("brandFbToken").value.trim();
  const banner = document.getElementById("fbConnectStatusBanner");
  if (!token) {
    return showToast("⚠️ กรุณาวางรหัส Facebook Access Token (EAA...) ในช่องก่อนกดปุ่มดึงเพจครับ");
  }
  if (banner) {
    banner.classList.remove("hidden");
    banner.textContent = "🔍 กำลังเชื่อมต่อกับ Facebook Graph API และดึงข้อมูลเพจของคุณ...";
  }
  try {
    const res = await fetch("/api/brands/verify-fb", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken: token })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      if (banner) {
        banner.innerHTML = `⚠️ <strong>เชื่อมต่อไม่สำเร็จ:</strong> ${escapeHtml(data.error || "ไม่สามารถดึง Page ID ได้")}`;
      }
      return showToast("⚠️ " + (data.error || "ไม่สามารถดึง Page ID ได้"));
    }

    if (data.brandProfiles) {
      appState.brandProfiles = data.brandProfiles;
    }

    if (data.pageId) {
      document.getElementById("brandFbPageId").value = data.pageId;
    }
    if (data.pageName) {
      document.getElementById("brandNameInput").value = data.pageName;
    }
    if (data.pageAccessToken) {
      document.getElementById("brandFbToken").value = data.pageAccessToken;
    }
    if (data.pageLink) {
      document.getElementById("brandFbUrl").value = data.pageLink;
    }

    // กรณีผู้ใช้เป็นแอดมินหลายเพจ แสดงตัวเลือกให้เลือกเพจได้
    const pickerRow = document.getElementById("fbPagesPickerRow");
    const selectEl = document.getElementById("fbPageSelectDropdown");
    if (data.allPages && data.allPages.length > 1 && pickerRow && selectEl) {
      detectedFbPagesList = data.allPages;
      pickerRow.classList.remove("hidden");
      selectEl.innerHTML = data.allPages
        .map((p) => `<option value="${escapeHtml(p.id)}">📘 ${escapeHtml(p.name)} (Page ID: ${escapeHtml(p.id)})</option>`)
        .join("");
    }

    if (banner) {
      banner.innerHTML = `✅ <strong>เชื่อมต่อเพจ Facebook สำเร็จแล้ว!</strong> เพจ: <strong>${escapeHtml(data.pageName || "")}</strong> (Page ID: <code>${escapeHtml(data.pageId)}</code>) — บันทึกเข้าสู่ระบบให้อัตโนมัติแล้ว พร้อมกดสั่งโพสต์ขึ้นเพจจริงได้ทันที!`;
    }
    populateCommandChannelLinksFromActiveBrand();
    renderHeaderBadges();
    showToast(`✅ เชื่อมต่อเพจ "${data.pageName || data.pageId}" สำเร็จและบันทึกอัตโนมัติแล้ว!`);
  } catch (err) {
    if (banner) banner.textContent = "⚠️ เกิดข้อผิดพลาด: " + err.message;
    showToast("⚠️ เกิดข้อผิดพลาด: " + err.message);
  }
}

function handleSelectDetectedFbPage(selectedPageId) {
  const found = detectedFbPagesList.find((p) => p.id === selectedPageId);
  if (!found) return;
  document.getElementById("brandFbPageId").value = found.id;
  document.getElementById("brandNameInput").value = found.name;
  document.getElementById("brandFbToken").value = found.access_token;
  document.getElementById("brandFbUrl").value = found.link;
  showToast(`📘 เลือกเพจ "${found.name}" แล้ว กดปุ่มบันทึกด้านล่างเพื่อยืนยันได้เลยครับ`);
}

function renderBrandChannelsAndPublishLogs() {
  const b = getActiveBrandProfile() || {};
  document.getElementById("brandProfileId").value = b.id || "brand_default_1";
  document.getElementById("brandNameInput").value = b.brandName || "";
  document.getElementById("brandPhoneInput").value = b.contactPhone || "";
  document.getElementById("brandFbUrl").value = b.fbUrl || "";
  document.getElementById("brandTiktokUrl").value = b.tiktokUrl || "";
  document.getElementById("brandIgUrl").value = b.igUrl || "";
  document.getElementById("brandLineUrl").value = b.lineUrl || "";
  document.getElementById("brandWebsiteUrl").value = b.websiteUrl || "";
  document.getElementById("brandShopUrl").value = b.shopUrl || "";
  document.getElementById("brandFbPageId").value = b.fbPageId || "";
  document.getElementById("brandFbToken").value = b.fbPageAccessToken || "";
  const igAccEl = document.getElementById("brandIgAccountId");
  if (igAccEl) igAccEl.value = b.igAccountId || "";
  const ttTokEl = document.getElementById("brandTiktokToken");
  if (ttTokEl) ttTokEl.value = b.tiktokAccessToken || "";
  document.getElementById("brandWebhookUrl").value = b.automationWebhookUrl || "";

  const logContainer = document.getElementById("publishLogsContainer");
  if (!appState.publishLogs || appState.publishLogs.length === 0) {
    logContainer.innerHTML = `<div style="color:#64748b; font-size:13px; padding:12px;">ยังไม่มีประวัติการสั่งโพสต์ลงเพจ กดปุ่ม <strong>"📤 สั่งโพสต์ลงเพจ"</strong> เพื่อทดสอบส่งคอนเทนต์ขึ้นเพจได้ทันที!</div>`;
    return;
  }

  logContainer.innerHTML = appState.publishLogs
    .map((item) => {
      const resLines = (item.results || [])
        .map((r) => `<div>• <strong>${escapeHtml(r.platform)}:</strong> ${escapeHtml(r.message)}</div>`)
        .join("");
      return `
        <div class="line-log-card" style="border-left-color:#6366f1;">
          <div style="display:flex; justify-content:space-between;">
            <strong>📤 โพสต์ไปยังเพจ: ${escapeHtml(item.brandName)} (${(item.platforms || []).join(", ")})</strong>
            <span style="font-size:11px; color:#94a3b8;">${new Date(item.timestamp).toLocaleString("th-TH")}</span>
          </div>
          <div style="color:#a5b4fc; font-size:12px; margin-top:6px;">${resLines}</div>
          <div class="line-log-preview">${escapeHtml(item.contentPreview || "")}</div>
        </div>
      `;
    })
    .join("");
}

async function handleSaveBrandProfile(e) {
  e.preventDefault();
  const profile = {
    id: document.getElementById("brandProfileId").value || "brand_default_1",
    brandName: document.getElementById("brandNameInput").value.trim(),
    contactPhone: document.getElementById("brandPhoneInput").value.trim(),
    fbUrl: document.getElementById("brandFbUrl").value.trim(),
    tiktokUrl: document.getElementById("brandTiktokUrl").value.trim(),
    igUrl: document.getElementById("brandIgUrl").value.trim(),
    lineUrl: document.getElementById("brandLineUrl").value.trim(),
    websiteUrl: document.getElementById("brandWebsiteUrl").value.trim(),
    shopUrl: document.getElementById("brandShopUrl").value.trim(),
    fbPageId: document.getElementById("brandFbPageId").value.trim(),
    fbPageAccessToken: document.getElementById("brandFbToken").value.trim(),
    igAccountId: (document.getElementById("brandIgAccountId")?.value || "").trim(),
    tiktokAccessToken: (document.getElementById("brandTiktokToken")?.value || "").trim(),
    automationWebhookUrl: document.getElementById("brandWebhookUrl").value.trim()
  };

  const res = await fetch("/api/brands", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "save", profile })
  });
  const data = await res.json();
  if (data.brandProfiles) {
    appState.brandProfiles = data.brandProfiles;
    appState.settings.activeBrandId = data.activeBrandId;
    populateCommandChannelLinksFromActiveBrand();
    renderHeaderBadges();
    renderBrandChannelsAndPublishLogs();
    showToast("💾 บันทึกข้อมูลเพจหลักและลิงก์ช่องทางเรียบร้อยแล้ว!");
  }
}

function openPublishModal() {
  const campaign = getCurrentCampaign();
  const copyStep =
    campaign?.steps?.find((s) => s.agentId === "content_copywriter" && s.output) ||
    campaign?.steps?.find((s) => s.agentId === appState.selectedStepAgentId && s.output);

  const defaultPostText =
    copyStep?.output ||
    `🔥 โปรโมชันพิเศษจาก ${document.getElementById("inputProductName")?.value || "เพจของเรา"}!\n\n✅ การันตีคุณภาพ คุ้มค่าทุกการใช้งาน\n💬 ทักแชทรับสิทธิ์พิเศษวันนี้ที่ LINE: ${document.getElementById("inputLineUrl")?.value || ""}\n📘 Facebook: ${document.getElementById("inputFbUrl")?.value || ""}`;

  document.getElementById("publishContentInput").value = defaultPostText;
  document.getElementById("publishModal").classList.remove("hidden");
}

function closePublishModal() {
  document.getElementById("publishModal").classList.add("hidden");
}

async function handleConfirmSocialPublish(e) {
  e.preventDefault();
  const btn = document.getElementById("btnConfirmPublish");
  btn.disabled = true;
  btn.textContent = "⏳ กำลังส่งโพสต์ไปยังเพจที่เชื่อมไว้...";

  try {
    const platforms = Array.from(
      document.querySelectorAll("#publishModalPlatforms input[type='checkbox']:checked")
    ).map((cb) => cb.value);

    const contentText = document.getElementById("publishContentInput").value.trim();
    const campaign = getCurrentCampaign();

    const res = await fetch("/api/social/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platforms,
        contentText,
        campaignTitle: campaign?.brief?.productName || "แคมเปญการตลาด"
      })
    });
    const data = await res.json();
    if (data.publishLogs) {
      appState.publishLogs = data.publishLogs;
      renderBrandChannelsAndPublishLogs();
    }
    closePublishModal();
    showToast("📤 สั่งโพสต์คอนเทนต์ไปยังเพจที่เลือกเรียบร้อยแล้ว!");
  } catch (err) {
    showToast("⚠️ เกิดข้อผิดพลาดในการโพสต์: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "🚀 ยืนยันส่งโพสต์เข้าเพจทันที";
  }
}

// คัดลอกผลงานของ Agent ที่เลือกอยู่
function copyCurrentPreviewOutput() {
  const campaign = getCurrentCampaign();
  if (!campaign) return showToast("ยังไม่มีผลงานให้คัดลอก");
  const step = campaign.steps.find((s) => s.agentId === appState.selectedStepAgentId);
  if (!step || !step.output) return showToast("แผนกนี้ยังไม่มีข้อความผลงาน");

  navigator.clipboard.writeText(step.output);
  showToast(`📋 คัดลอกผลงานของ ${step.agentName} เรียบร้อยแล้ว!`);
}

// ดาวน์โหลดรายงานทั้งหมดของแคมเปญเป็นไฟล์ Markdown (.md)
function exportFullCampaignMarkdown() {
  const campaign = getCurrentCampaign();
  if (!campaign) return showToast("ยังไม่มีแคมเปญให้ดาวน์โหลด");

  const ch = campaign.brief?.channels || {};
  const lines = [
    `# 🚀 รายงานแผนการตลาดออนไลน์ครบวงจร (AI Marketing Agency Report)`,
    `- **แบรนด์ / สินค้า:** ${campaign.brief?.productName}`,
    `- **เป้าหมายแคมเปญ:** ${campaign.brief?.goal}`,
    `- **กลุ่มเป้าหมาย:** ${campaign.brief?.targetAudience}`,
    `- **งบประมาณ:** ${campaign.brief?.budget}`,
    `- **เพจ Facebook:** ${ch.fbUrl || "-"}`,
    `- **ช่อง TikTok:** ${ch.tiktokUrl || "-"}`,
    `- **Instagram:** ${ch.igUrl || "-"}`,
    `- **LINE OA:** ${ch.lineUrl || "-"}`,
    `- **วันที่สร้างรายงาน:** ${new Date(campaign.createdAt).toLocaleString("th-TH")}`,
    `\n---\n`
  ];

  for (const step of campaign.steps || []) {
    lines.push(`## ${step.avatar} ${step.agentName} (${step.role})\n`);
    lines.push(step.output || "_ยังไม่มีข้อมูล_");
    lines.push(`\n---\n`);
  }

  const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `AI-Marketing-Report-${(campaign.brief?.productName || "Campaign").replace(/\s+/g, "-")}.md`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("📥 ดาวน์โหลดไฟล์รายงานฉบับเต็ม (.md) เรียบร้อยแล้ว!");
}

// สั่งปรับแก้ผลงานเฉพาะ Agent (Refine Modal)
function openRefineModal() {
  const campaign = getCurrentCampaign();
  if (!campaign) return showToast("กรุณาสั่งรันแคมเปญก่อน");
  const step = campaign.steps.find((s) => s.agentId === appState.selectedStepAgentId);
  if (!step) return;

  document.getElementById("refineModalTitle").textContent = `✨ สั่งปรับแก้ผลงาน: ${step.avatar} ${step.agentName}`;
  document.getElementById("refineInstructionInput").value = "";
  document.getElementById("refineModal").classList.remove("hidden");
}

function closeRefineModal() {
  document.getElementById("refineModal").classList.add("hidden");
}

async function handleConfirmRefine(e) {
  e.preventDefault();
  const campaign = getCurrentCampaign();
  if (!campaign) return;

  const instruction = document.getElementById("refineInstructionInput").value.trim();
  const btn = document.getElementById("btnSubmitRefine");
  btn.disabled = true;
  btn.textContent = "⏳ กำลังประมวลผลใหม่...";

  try {
    const res = await fetch("/api/campaigns/rerun-step", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        campaignId: campaign.id,
        agentId: appState.selectedStepAgentId,
        customInstruction: instruction
      })
    });
    const data = await res.json();
    if (data.campaign) {
      upsertCampaign(data.campaign);
      showToast("✅ อัปเดตผลงานของแผนกนี้เรียบร้อยแล้ว!");
    }
    closeRefineModal();
  } catch (err) {
    showToast("เกิดข้อผิดพลาด: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "🚀 สั่ง Agent ประมวลผลใหม่ทันที";
  }
}

// ================= AGENT STUDIO =================
function renderAgentStudio() {
  const grid = document.getElementById("agentStudioGrid");
  grid.innerHTML = appState.agents
    .map((agent, idx) => {
      const providerBadge =
        agent.preferredProvider && agent.preferredProvider !== "default"
          ? agent.preferredProvider.toUpperCase()
          : "ใช้ค่ายหลัก (Default)";
      return `
        <div class="agent-card">
          <div>
            <div class="agent-card-top">
              <div class="agent-identity">
                <div class="agent-avatar-lg" style="border: 1px solid ${agent.color || "#6366f1"}">${agent.avatar}</div>
                <div>
                  <span style="font-size:11px; color:#818cf8; font-weight:600;">ลำดับที่ ${idx + 1} • ${escapeHtml(agent.department || "")}</span>
                  <h4 style="font-size:15px;">${escapeHtml(agent.name)}</h4>
                  <p style="font-size:12px; color:#94a3b8;">${escapeHtml(agent.role)}</p>
                </div>
              </div>
            </div>
            <p style="font-size:12.5px; margin: 10px 0; color:#cbd5e1;">${escapeHtml(agent.description || "")}</p>
            <div class="agent-prompt-preview">
              <strong>System Prompt:</strong><br/>
              ${escapeHtml(agent.systemPrompt)}
            </div>
          </div>

          <div class="agent-card-footer">
            <span style="font-size:11.5px; color:#94a3b8;">🧠 โมเดล: <strong>${escapeHtml(providerBadge)}</strong></span>
            <div style="display:flex; gap:6px;">
              <button class="btn-secondary btn-sm" onclick="openAgentModal('${agent.id}')">⚙️ แก้ไข Prompt / หน้าที่</button>
              ${
                agent.id.startsWith("custom_")
                  ? `<button class="btn-secondary btn-sm" onclick="deleteCustomAgent('${agent.id}')">🗑️</button>`
                  : ""
              }
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function openAgentModal(agentId = null) {
  const modal = document.getElementById("agentModal");
  if (agentId) {
    const agent = appState.agents.find((a) => a.id === agentId);
    if (!agent) return;
    document.getElementById("agentModalTitle").textContent = `⚙️ แก้ไขหน้าที่และคำสั่งของ ${agent.name}`;
    document.getElementById("editAgentId").value = agent.id;
    document.getElementById("editAgentName").value = agent.name;
    document.getElementById("editAgentAvatar").value = agent.avatar || "🤖";
    document.getElementById("editAgentColor").value = agent.color || "#6366f1";
    document.getElementById("editAgentRole").value = agent.role || "";
    document.getElementById("editAgentDept").value = agent.department || "";
    document.getElementById("editAgentProvider").value = agent.preferredProvider || "default";
    document.getElementById("editAgentTemp").value = agent.temperature ?? 0.7;
    document.getElementById("editAgentDesc").value = agent.description || "";
    document.getElementById("editAgentPrompt").value = agent.systemPrompt || "";
  } else {
    document.getElementById("agentModalTitle").textContent = "➕ สร้าง Agent ตำแหน่งใหม่เข้าทีมการตลาด";
    document.getElementById("editAgentId").value = "";
    document.getElementById("editAgentName").value = "";
    document.getElementById("editAgentAvatar").value = "🎯";
    document.getElementById("editAgentColor").value = "#ec4899";
    document.getElementById("editAgentRole").value = "";
    document.getElementById("editAgentDept").value = "Specialized Marketing";
    document.getElementById("editAgentProvider").value = "default";
    document.getElementById("editAgentTemp").value = 0.7;
    document.getElementById("editAgentDesc").value = "";
    document.getElementById("editAgentPrompt").value =
      "คุณคือผู้เชี่ยวชาญเฉพาะทางในทีมการตลาดออนไลน์ อ้างอิงจากโจทย์แคมเปญและข้อมูลของทีมก่อนหน้า ให้วิเคราะห์และสรุปแผนปฏิบัติการเป็นภาษาไทยในรูปแบบ Markdown";
  }
  modal.classList.remove("hidden");
}

function closeAgentModal() {
  document.getElementById("agentModal").classList.add("hidden");
}

async function handleSaveAgentModal(e) {
  e.preventDefault();
  const id = document.getElementById("editAgentId").value;
  const agentData = {
    id: id || undefined,
    name: document.getElementById("editAgentName").value.trim(),
    avatar: document.getElementById("editAgentAvatar").value.trim() || "🤖",
    color: document.getElementById("editAgentColor").value,
    role: document.getElementById("editAgentRole").value.trim(),
    department: document.getElementById("editAgentDept").value.trim(),
    preferredProvider: document.getElementById("editAgentProvider").value,
    temperature: Number(document.getElementById("editAgentTemp").value) || 0.7,
    description: document.getElementById("editAgentDesc").value.trim(),
    systemPrompt: document.getElementById("editAgentPrompt").value.trim()
  };

  const res = await fetch("/api/agents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: id ? "update" : "create",
      agent: agentData
    })
  });
  const data = await res.json();
  if (data.agents) {
    appState.agents = data.agents;
    renderAgentStudio();
    renderPipelineVisualizer(getCurrentCampaign());
    closeAgentModal();
    showToast("💾 บันทึกข้อมูล Agent เรียบร้อยแล้ว!");
  }
}

async function deleteCustomAgent(agentId) {
  const res = await fetch("/api/agents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "delete", agentId })
  });
  const data = await res.json();
  if (data.agents) {
    appState.agents = data.agents;
    renderAgentStudio();
    showToast("🗑️ ลบ Agent เรียบร้อยแล้ว");
  }
}

async function resetDefaultAgents() {
  const res = await fetch("/api/agents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "reset" })
  });
  const data = await res.json();
  if (data.agents) {
    appState.agents = data.agents;
    renderAgentStudio();
    showToast("🔄 คืนค่าเริ่มต้นของทีม AI ทั้ง 7 แผนกเรียบร้อยแล้ว");
  }
}

// ================= LINE REPORTING =================
async function handleVerifyLineToken() {
  const token = document.getElementById("lineChannelToken").value.trim();
  const badge = document.getElementById("lineVerifyBadge");
  if (!token) {
    return showToast("⚠️ กรุณาวางรหัส Channel Access Token ในช่องก่อนกดตรวจสอบครับ");
  }
  badge.classList.remove("hidden");
  badge.textContent = "🔍 กำลังตรวจสอบ Token กับ LINE Server...";
  try {
    const res = await fetch("/api/line/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channelAccessToken: token })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      badge.innerHTML = `⚠️ <strong>ตรวจสอบไม่ผ่าน:</strong> ${escapeHtml(data.error || "Token ไม่ถูกต้อง")}`;
      return;
    }
    badge.innerHTML = `✅ <strong>เชื่อมต่อ LINE OA สำเร็จ!</strong> ชื่อบอท: <strong>${escapeHtml(data.displayName)}</strong> (${escapeHtml(data.basicId || "")}) — กดปุ่มบันทึกและทดสอบส่งข้อความได้เลย!`;
    showToast(`✅ เชื่อมต่อกับ LINE "${data.displayName}" สำเร็จ!`);
  } catch (err) {
    badge.textContent = "⚠️ เกิดข้อผิดพลาด: " + err.message;
  }
}

function renderLineSettingsAndLogs() {
  const line = appState.settings.line || {};
  const notifyStart = line.notifyOnStart !== false;
  const notifyStep = line.notifyOnEachStep !== false;
  const notifyDone = line.autoSendOnComplete !== false;

  const setCheck = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.checked = val;
  };
  setCheck("lineNotifyOnStart", notifyStart);
  setCheck("lineNotifyOnStep", notifyStep);
  setCheck("lineAutoSend", notifyDone);

  setCheck("quickLineStart", notifyStart);
  setCheck("quickLineStep", notifyStep);
  setCheck("quickLineDone", notifyDone);

  document.getElementById("lineChannelToken").value = line.channelAccessToken || "";
  document.getElementById("lineSendMode").value = line.sendMode || "broadcast";
  document.getElementById("lineTargetId").value = line.targetId || "";

  const container = document.getElementById("lineLogsContainer");
  if (!appState.lineLogs || appState.lineLogs.length === 0) {
    container.innerHTML = `<div style="color:#64748b; font-size:13px; padding:12px;">ยังไม่มีประวัติการส่งรายงานเข้า LINE</div>`;
    return;
  }

  container.innerHTML = appState.lineLogs
    .map(
      (log) => `
      <div class="line-log-card">
        <div style="display:flex; justify-content:space-between;">
          <strong>📲 ${escapeHtml(log.campaignTitle || "รายงาน LINE")}</strong>
          <span style="font-size:11px; color:#94a3b8;">${new Date(log.timestamp).toLocaleString("th-TH")}</span>
        </div>
        <div style="color:#4ade80; font-size:12px; margin-top:4px;">สถานะ: ${escapeHtml(log.details)}</div>
        <div class="line-log-preview">${escapeHtml(log.preview || "")}</div>
      </div>
    `
    )
    .join("");
}

async function handleQuickToggleLineTrack() {
  const lineConfig = {
    ...(appState.settings.line || {}),
    enabled: true,
    notifyOnStart: document.getElementById("quickLineStart")?.checked !== false,
    notifyOnEachStep: document.getElementById("quickLineStep")?.checked !== false,
    autoSendOnComplete: document.getElementById("quickLineDone")?.checked !== false
  };
  const res = await fetch("/api/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ line: lineConfig })
  });
  const data = await res.json();
  if (data.settings) {
    appState.settings = data.settings;
    renderLineSettingsAndLogs();
    showToast("📲 อัปเดตการตั้งค่าแจ้งเตือนความคืบหน้า LINE OA แล้ว");
  }
}

async function handleSaveLineSettings(e) {
  e.preventDefault();
  const lineConfig = {
    enabled: true,
    notifyOnStart: document.getElementById("lineNotifyOnStart")?.checked !== false,
    notifyOnEachStep: document.getElementById("lineNotifyOnStep")?.checked !== false,
    autoSendOnComplete: document.getElementById("lineAutoSend").checked,
    channelAccessToken: document.getElementById("lineChannelToken").value.trim(),
    sendMode: document.getElementById("lineSendMode").value,
    targetId: document.getElementById("lineTargetId").value.trim()
  };

  const res = await fetch("/api/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ line: lineConfig })
  });
  const data = await res.json();
  if (data.settings) {
    appState.settings = data.settings;
    renderHeaderBadges();
    renderLineSettingsAndLogs();
    showToast("💾 บันทึกการตั้งค่าติดตามงานผ่าน LINE OA เรียบร้อยแล้ว!");
  }
}

async function triggerSendLiveStatusToLine() {
  const campaign = getCurrentCampaign();
  if (!campaign) return showToast("กรุณาสั่งรันแคมเปญก่อนส่งเช็กสถานะเข้า LINE");

  try {
    const res = await fetch("/api/line/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId: campaign.id, mode: "status_check" })
    });
    const data = await res.json();
    if (data.lineLogs) {
      appState.lineLogs = data.lineLogs;
      renderLineSettingsAndLogs();
    }
    showToast(`📡 ส่งอัปเดตสถานะความคืบหน้าปัจจุบันเข้า LINE OA แล้ว!`);
  } catch (err) {
    showToast("⚠️ เกิดข้อผิดพลาดในการส่ง LINE: " + err.message);
  }
}

async function handleTestLineSend() {
  const lineConfig = {
    enabled: true,
    autoSendOnComplete: document.getElementById("lineAutoSend").checked,
    channelAccessToken: document.getElementById("lineChannelToken").value.trim(),
    sendMode: document.getElementById("lineSendMode").value,
    targetId: document.getElementById("lineTargetId").value.trim()
  };

  try {
    const res = await fetch("/api/line/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lineConfig })
    });
    const data = await res.json();
    if (data.lineLogs) {
      appState.lineLogs = data.lineLogs;
      renderLineSettingsAndLogs();
    }
    showToast(`📲 ${data.result?.message || "ส่งรายงานเรียบร้อย"}`);
  } catch (err) {
    showToast("⚠️ ส่ง LINE ไม่สำเร็จ: " + err.message);
  }
}

async function triggerSendCurrentCampaignToLine() {
  const campaign = getCurrentCampaign();
  if (!campaign) return showToast("กรุณาสั่งรันแคมเปญก่อนส่งรายงานเข้า LINE");

  try {
    const res = await fetch("/api/line/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId: campaign.id })
    });
    const data = await res.json();
    if (data.lineLogs) {
      appState.lineLogs = data.lineLogs;
      renderLineSettingsAndLogs();
    }
    showToast(`📲 ${data.result?.message || "สร้างรายงานสรุปเข้า LINE สำเร็จ!"}`);
  } catch (err) {
    showToast("⚠️ เกิดข้อผิดพลาดในการส่ง LINE: " + err.message);
  }
}

// ================= MULTI-LLM SETTINGS =================
function renderLLMSettings() {
  const s = appState.settings || {};
  document.getElementById("settingActiveProvider").value = s.activeProvider || "simulation";
  document.getElementById("keyGemini").value = s.apiKeys?.gemini || "";
  document.getElementById("keyOpenAI").value = s.apiKeys?.openai || "";
  document.getElementById("keyClaude").value = s.apiKeys?.claude || "";
  document.getElementById("modelGemini").value = s.models?.gemini || "gemini-2.5-flash";
  document.getElementById("modelOpenAI").value = s.models?.openai || "gpt-4o-mini";
  document.getElementById("modelClaude").value = s.models?.claude || "claude-3-7-sonnet-latest";
}

async function handleSaveLLMSettings(e) {
  e.preventDefault();
  const payload = {
    activeProvider: document.getElementById("settingActiveProvider").value,
    apiKeys: {
      gemini: document.getElementById("keyGemini").value.trim(),
      openai: document.getElementById("keyOpenAI").value.trim(),
      claude: document.getElementById("keyClaude").value.trim()
    },
    models: {
      gemini: document.getElementById("modelGemini").value.trim() || "gemini-2.5-flash",
      openai: document.getElementById("modelOpenAI").value.trim() || "gpt-4o-mini",
      claude: document.getElementById("modelClaude").value.trim() || "claude-3-7-sonnet-latest"
    }
  };

  const res = await fetch("/api/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (data.settings) {
    appState.settings = data.settings;
    renderHeaderBadges();
    showToast("💾 บันทึกการตั้งค่าค่าย AI & API Keys เรียบร้อยแล้ว!");
  }
}

// Navigation
function switchMainTab(tabName) {
  document.querySelectorAll(".tab-panel").forEach((el) => el.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach((el) => el.classList.remove("active"));

  const targetSection = document.getElementById(`tab-${tabName}`);
  if (targetSection) targetSection.classList.add("active");

  const settingsGroup = ["settings", "channels", "line", "agents"];
  const isSettingsGroup = settingsGroup.includes(tabName);
  const sidebarKey = isSettingsGroup ? "settings" : tabName;

  const navBtn = document.querySelector(`.nav-item[data-tab="${sidebarKey}"]`);
  if (navBtn) navBtn.classList.add("active");

  const subNav = document.getElementById("settingsSubNav");
  if (subNav) {
    subNav.style.display = isSettingsGroup ? "flex" : "none";
    subNav.classList.toggle("hidden", !isSettingsGroup);
    subNav.querySelectorAll(".settings-sub-btn").forEach((btn) => {
      const active = btn.getAttribute("data-subtab") === tabName;
      btn.style.background = active ? "linear-gradient(135deg,#6366f1,#4f46e5)" : "";
      btn.style.color = active ? "#ffffff" : "";
      btn.style.borderColor = active ? "#818cf8" : "";
    });
  }
}

function showToast(message) {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4000);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}


async function handleTestMakeWebhook() {
  const urlInput = document.getElementById("brandWebhookUrl");
  const banner = document.getElementById("makeWebhookStatusBanner");
  const webhookUrl = (urlInput?.value || "").trim();
  if (!webhookUrl) {
    showToast("⚠️ กรุณาวางลิงก์ Webhook URL จาก Make.com ก่อนครับ");
    if (urlInput) urlInput.focus();
    return;
  }

  if (banner) {
    banner.classList.remove("hidden");
    banner.textContent = "⏳ กำลังบันทึกลิงก์และส่งข้อมูลตัวอย่างไปที่ Make.com...";
  }

  try {
    const res = await fetch("/api/social/test-webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        webhookUrl,
        brandId: appState.settings.activeBrandId,
        applyToAll: true
      })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || "ไม่สามารถส่งข้อมูลไปที่ Make.com ได้");
    }
    if (data.brandProfiles) {
      appState.brandProfiles = data.brandProfiles;
    }
    if (banner) {
      banner.innerHTML = `✅ <strong>เชื่อมต่อ Make.com สำเร็จ!</strong> ยิงข้อมูลตัวอย่าง (` + "<code>message</code>, <code>brandName</code>, <code>fbPageId</code>" + `) เข้า Make.com และบันทึกให้ทุกโปรเจกต์เรียบร้อยแล้ว`;
    }
    showToast(data.message || "✅ เชื่อมต่อ Make.com สำเร็จ!");
  } catch (err) {
    if (banner) {
      banner.textContent = "❌ เกิดข้อผิดพลาด: " + err.message;
    }
    showToast("❌ " + err.message);
  }
}


const CLIENT_AGENT_TOOLS = {
  cmo_orchestrator: "🧭 Autopilot + Make.com",
  market_researcher: "🔎 Meta Ad Library + Trends",
  seo_specialist: "📈 Google SEO & Maps",
  ad_strategist: "🎯 Meta Ads Manager",
  content_copywriter: "✍️ Viral Copy Engine",
  creative_director: "🎬 Google Flow + Canva (ไร้ลายน้ำ)",
  social_scheduler: "📤 LINE Approval + Make.com"
};

function getAgentConnectedToolBadge(agentId) {
  return CLIENT_AGENT_TOOLS[agentId] || "🔗 AI Connected";
}

function renderApprovalGateBox(campaign) {
  const box = document.getElementById("lineApprovalGateBox");
  if (!box) return;
  if (!campaign || (campaign.status !== "awaiting_approval" && !campaign.visualAssets)) {
    box.classList.add("hidden");
    return;
  }

  const isWaiting = campaign.status === "awaiting_approval";
  const imgUrl = campaign.visualAssets?.fbBannerImageUrl || "";
  const canvaUrl = campaign.visualAssets?.canva?.fbTemplateUrl || "https://www.canva.com/";

  box.classList.remove("hidden");
  box.innerHTML = `
    <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
      ${imgUrl ? `<img src="${escapeHtml(imgUrl)}" alt="AI Poster" style="width:110px; height:64px; object-fit:cover; border-radius:8px; border:1px solid rgba(255,255,255,0.2);" />` : ""}
      <div style="flex:1; min-width:200px;">
        <div style="font-weight:700; font-size:13px; color:#6ee7b7;">
          ${isWaiting ? "📲 ส่งการ์ดรูปโปสเตอร์ + แคปชันให้คุณตรวจใน LINE OA แล้ว!" : "🎨 รูปโปสเตอร์ AI + Canva ประจำแคมเปญพร้อมใช้งาน"}
        </div>
        <div style="font-size:11.5px; color:#e2e8f0; margin-top:2px;">
          ${isWaiting ? "กดปุ่มยืนยันในแชท LINE หรือกดปุ่มสีเขียวด้านล่างเพื่อปล่อยโพสต์ลง FB / IG / TikTok (Make.com) และ LINE OA ทันที" : "อนุมัติและส่งโพสต์ไปยังแพลตฟอร์มที่เชื่อมไว้เรียบร้อยแล้ว"}
        </div>
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        ${isWaiting ? `
          <button type="button" class="btn-primary btn-sm" style="background:#10b981; border:none; font-weight:700;" onclick="handleApproveCampaignNow('${escapeHtml(campaign.id)}')">
            ✅ ยืนยันงาน & โพสต์ลงทุกเพจเดี๋ยวนี้
          </button>
        ` : ""}
        <a href="${escapeHtml(canvaUrl)}" target="_blank" class="btn-secondary btn-sm" style="text-decoration:none; border-color:#00c4cc; color:#67e8f9;">
          🎨 เปิดแต่งใน Canva
        </a>
        <button type="button" class="btn-line btn-sm" onclick="handleResendLineApprovalCard('${escapeHtml(campaign.id)}')">
          📲 ส่งการ์ดเข้า LINE อีกครั้ง
        </button>
        <button type="button" class="btn-secondary btn-sm" onclick="jumpToGraphicStudio()">
          🖼️ ดูรูปทั้ง 3 ขนาด
        </button>
      </div>
    </div>
  `;
}

async function handleTriggerAutopilot(requireLineApproval = true) {
  const activeBrand = getActiveBrandProfile() || {};
  const btnApprove = document.getElementById("btnRunAutopilotApprove");
  const btnDirect = document.getElementById("btnRunAutopilotDirect");
  if (btnApprove) btnApprove.disabled = true;
  if (btnDirect) btnDirect.disabled = true;

  showToast(
    requireLineApproval
      ? `🤖 AI Autopilot กำลังคิดแคมเปญให้ "${activeBrand.brandName || "เพจ"}" + ออกแบบ Canva/AI + ส่งเข้า LINE ให้คุณกดยืนยัน...`
      : `⚡ AI Autopilot กำลังคิดแคมเปญ + ออกแบบรูป + เตรียมโพสต์ลงทุกเพจอัตโนมัติ...`
  );

  try {
    const res = await fetch("/api/campaigns/autopilot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandId: appState.settings.activeBrandId,
        requireLineApproval
      })
    });
    const data = await res.json();
    if (data.campaign) {
      appState.currentCampaignId = data.campaign.id;
      upsertCampaign(data.campaign);
      populateCommandChannelLinksFromActiveBrand();
    }
  } catch (err) {
    showToast("❌ เกิดข้อผิดพลาด: " + err.message);
  } finally {
    if (btnApprove) btnApprove.disabled = false;
    if (btnDirect) btnDirect.disabled = false;
  }
}

async function handleApproveCampaignNow(campaignId) {
  const targetId = campaignId || appState.currentCampaignId;
  showToast("✅ ยืนยันอนุมัติงานแล้ว! กำลังปล่อยโพสต์ลง Facebook, IG, TikTok (Make.com) และ LINE OA...");
  try {
    const res = await fetch("/api/campaigns/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId: targetId })
    });
    const data = await res.json();
    if (data.campaign) {
      upsertCampaign(data.campaign);
    }
  } catch (err) {
    showToast("❌ เกิดข้อผิดพลาดในการอนุมัติโพสต์: " + err.message);
  }
}


const BUILTIN_SCENES = {
  tv_wall: {
    name: "📺 ผนังทีวีบิ้วอิน + ตู้โชว์กระจกซ่อนไฟ LED สูงชนฝ้า",
    img: "/images/builtin/builtin_tv_wall.jpg",
    headline: "งานบิ้วอินผนังทีวี Luxury Modern • ตู้โชว์ซ่อนไฟ LED สูงชนฝ้า",
    sub: "ระแนงไม้วอลนัทสลับหินอ่อนขาว สั่งทำพอดีผนังทุกองศา ไม่ทิ้งช่องว่าง",
    b1: "ระแนงไม้แท้สลับหินอ่อนขาว ผนังทีวีแขวนลอยซ่อนสายไฟ 100%",
    b2: "ตู้โชว์กระจกชาทองกรอบอลูมิเนียม พร้อมไฟเส้น Warm LED ทุกชั้น",
    b3: "ฟิตอินพอดีขนาดห้องเป๊ะๆ วัดพื้นที่และประเมินราคาฟรี!",
    prompt: "Floor-to-ceiling custom fitted walnut wood slat TV wall unit, white marble feature center slab, floating media console, and glass-door display cabinets with warm recessed interior LED strip shelf lighting, luxury Thai modern living room, 8k architectural photography, no text, no watermark"
  },
  walkin_closet: {
    name: "👗 ตู้เสื้อผ้าบิ้วอิน / Walk-in Closet หน้าบานกระจกชาทอง",
    img: "/images/builtin/builtin_walkin_closet.jpg",
    headline: "บิ้วอินตู้เสื้อผ้า Walk-in Closet • บานกระจกชาทองกรอบอลูมิเนียม",
    sub: "ฟังก์ชันจัดเต็ม ช่องเก็บของฟิตอินสั่งทำ พร้อมโต๊ะเครื่องแป้งบิ้วอินในตัว",
    b1: "ตู้เสื้อผ้าสูงชนฝ้าเต็มผนัง บานกระจกชาทองกรอบทอง Slim Profile",
    b2: "ไฟ Warm LED ส่องสว่างอัตโนมัติในตู้ แยกช่องกระเป๋าและเครื่องประดับ",
    b3: "โต๊ะเครื่องแป้งบิ้วอินเชื่อมต่อกระจกโค้งซ่อนไฟ สวยหรูตรงปก",
    prompt: "Bespoke floor-to-ceiling fitted wardrobe cabinetry with tinted bronze glass doors, slim gold aluminum frames, warm internal LED shelving lights, and an integrated built-in floating dressing table with an arched backlit vanity mirror, 8k luxury bedroom, no text, no watermark"
  },
  kitchen: {
    name: "🍳 เคาน์เตอร์ครัวบิ้วอิน-ฟิตอินสั่งทำ สูงชนฝ้า ท็อปหินควอตซ์",
    img: "/images/builtin/builtin_kitchen.jpg",
    headline: "ชุดครัวบิ้วอิน-ฟิตอินสั่งทำ • ตู้ลอยสูงชนฝ้า ท็อปหินควอตซ์แท้",
    sub: "ใช้วัสดุ HMR กันชื้นเกรดพรีเมียม ซ่อนไฟ LED ใต้ตู้ ทนทานใช้งานได้จริง",
    b1: "ตู้ครัวฟิตอินเต็มพื้นที่ชนฝ้า ไร้ซอกฝุ่นจับ เช็ดล้างทำความสะอาดง่าย",
    b2: "ท็อปหินควอตซ์กันรอย ทนกรด ทนด่าง ซ่อนไฟ LED ใต้ตู้ทำอาหาร",
    b3: "โครงสร้าง HMR เกรดกันชื้นพิเศษ มาตรฐานงานช่างเชียงใหม่ ประเมินฟรี!",
    prompt: "Seamless floor-to-ceiling fitted kitchen cabinetry combining matte cream upper cabinets, rich warm wood veneer lower cabinets, white quartz countertop, and warm concealed under-cabinet LED strip lighting, 8k custom carpentry, no text, no watermark"
  }
};

let currentBuiltinSceneKey = "tv_wall";

function setBuiltinScene(sceneKey) {
  const scene = BUILTIN_SCENES[sceneKey];
  if (!scene) return;
  currentBuiltinSceneKey = sceneKey;

  const campaign = getCurrentCampaign();
  const data = getCampaignGraphicData(campaign);
  data.b1 = scene.b1;
  data.b2 = scene.b2;
  data.b3 = scene.b3;

  const promptInput = document.getElementById("googleFlowPromptInput");
  if (promptInput) promptInput.value = scene.prompt;

  showToast(`🪵 เลือกงานบิ้วอิน: ${scene.name} (ภาพตรงกับงานจริง 100% ไร้ลายน้ำ)`);

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    cachedAiBgImage = img;
    cachedAiBgBrand = data.brandName;
    drawAllMarketingCanvases(data);
  };
  img.src = scene.img;
}


async function handleResendLineApprovalCard(campaignId) {
  const targetId = campaignId || appState.currentCampaignId;
  showToast("📲 กำลังส่งการ์ดตรวจงานและปุ่มยืนยันเข้า LINE OA ของคุณ...");
  try {
    const res = await fetch("/api/campaigns/resend-line-card", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId: targetId })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "ส่งเข้า LINE ไม่สำเร็จ");
    showToast(data.message || "✅ ส่งการ์ดตรวจงานเข้า LINE OA เรียบร้อยแล้ว!");
  } catch (err) {
    showToast("❌ " + err.message);
  }
}


// ==========================================
// ⚡ Easy 1-Click Auto-Run Control Bar
// ==========================================
function renderEasyAutoControls() {
  const scheduler = appState.settings?.scheduler || {
    enabled: true,
    dailyTime: "09:30",
    autoPostWithoutApproval: false,
    runAllProjects: false
  };

  const toggleEl = document.getElementById("autoRunEnabledToggle");
  const modeEl = document.getElementById("autoRunModeSelect");
  const scopeEl = document.getElementById("autoRunScopeSelect");
  const pillEl = document.getElementById("autopilotStatusPill");
  const headerTextEl = document.getElementById("headerAutoBadgeText");
  const lastInfoEl = document.getElementById("autoRunLastInfo");

  const isEnabled = scheduler.enabled !== false;
  if (toggleEl) toggleEl.checked = isEnabled;
  if (modeEl) modeEl.value = scheduler.autoPostWithoutApproval ? "full_auto" : "approval";
  if (scopeEl) scopeEl.value = scheduler.runAllProjects ? "all" : "active";

  if (pillEl) {
    pillEl.textContent = isEnabled ? "AUTOPILOT ON" : "AUTOPILOT PAUSED";
    pillEl.style.background = isEnabled ? "#10b981" : "#64748b";
    pillEl.style.color = isEnabled ? "#022c22" : "#f8fafc";
  }

  if (headerTextEl) {
    headerTextEl.textContent = isEnabled
      ? `ออโต้ทุกวัน ${scheduler.dailyTime || "09:30"} น.`
      : "ปิดรันออโต้ชั่วคราว";
  }

  if (lastInfoEl) {
    if (scheduler.lastRunAt) {
      const lastDateStr = new Date(scheduler.lastRunAt).toLocaleString("th-TH", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      });
      lastInfoEl.textContent = `✅ รันออโต้ล่าสุด: ${lastDateStr} • รอบถัดไป 09:30 น.`;
    } else {
      lastInfoEl.textContent = "☁️ Cloud Auto-Wake 09:30 น. ทุกวัน (ปิดคอมก็รัน)";
    }
  }

  renderPerPageAutoToggles();
}

function renderPerPageAutoToggles() {
  const container = document.getElementById("perPageAutoToggles");
  const countBadge = document.getElementById("autoPagesCountBadge");
  if (!container) return;

  const brands = appState.brandProfiles || [];
  const enabledCount = brands.filter((b) => b.autoRunEnabled !== false).length;

  if (countBadge) {
    countBadge.textContent = `เปิด Auto ${enabledCount} / ${brands.length} เพจ`;
    countBadge.style.color = enabledCount > 0 ? "#6ee7b7" : "#fbbf24";
  }

  container.innerHTML = brands
    .map((b) => {
      const isOn = b.autoRunEnabled !== false;
      const bg = isOn ? "rgba(16,185,129,0.14)" : "rgba(30,41,59,0.55)";
      const border = isOn ? "rgba(16,185,129,0.45)" : "rgba(255,255,255,0.1)";
      const textColor = isOn ? "#ecfdf5" : "#94a3b8";
      const pillBg = isOn ? "#10b981" : "#475569";
      const pillColor = isOn ? "#022c22" : "#e2e8f0";
      const pillText = isOn ? "AUTO ON" : "พักไว้";
      return `
        <button type="button" onclick="handleToggleBrandAutoRun('${b.id}', ${!isOn})"
          style="display:inline-flex; align-items:center; gap:7px; padding:6px 11px; border-radius:9px; background:${bg}; border:1px solid ${border}; color:${textColor}; font-size:12px; font-family:inherit; cursor:pointer; transition:all 0.15s ease;">
          <span>${isOn ? "☑️" : "⬜"}</span>
          <span>${b.icon || "📁"}</span>
          <span style="font-weight:500; max-width:210px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(b.brandName)}</span>
          <span style="font-size:10px; font-weight:700; padding:2px 6px; border-radius:99px; background:${pillBg}; color:${pillColor};">${pillText}</span>
        </button>
      `;
    })
    .join("");
}

async function handleToggleBrandAutoRun(brandId, nextState) {
  try {
    const res = await fetch("/api/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_auto",
        brandId,
        autoRunEnabled: nextState
      })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "อัปเดตไม่สำเร็จ");
    if (data.brandProfiles) {
      appState.brandProfiles = data.brandProfiles;
    }
    renderProjectSwitcherBar();
    renderEasyAutoControls();
    const target = (appState.brandProfiles || []).find((b) => b.id === brandId);
    showToast(
      nextState
        ? `🟢 เปิดรัน Auto ให้เพจ "${target?.brandName || ""}" เรียบร้อยแล้ว`
        : `⏸️ ปิดรัน Auto (พักไว้) สำหรับเพจ "${target?.brandName || ""}" แล้ว`
    );
  } catch (err) {
    showToast("❌ เกิดข้อผิดพลาด: " + err.message);
  }
}

async function handleSaveEasyAutoSettings() {
  const toggleEl = document.getElementById("autoRunEnabledToggle");
  const modeEl = document.getElementById("autoRunModeSelect");
  const scopeEl = document.getElementById("autoRunScopeSelect");

  const payload = {
    enabled: toggleEl ? toggleEl.checked : true,
    dailyTime: appState.settings?.scheduler?.dailyTime || "09:30",
    autoPostWithoutApproval: modeEl ? modeEl.value === "full_auto" : false,
    runAllProjects: scopeEl ? scopeEl.value === "all" : false
  };

  try {
    const res = await fetch("/api/scheduler", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.scheduler) {
      appState.settings.scheduler = data.scheduler;
      renderEasyAutoControls();
      const modeText = payload.autoPostWithoutApproval ? "ออโต้ 100% โพสต์ให้เลย" : "ส่งตรวจใน LINE ก่อนโพสต์";
      const scopeText = payload.runAllProjects ? "เฉพาะเพจที่ติ๊กเปิด Auto" : "เฉพาะเพจที่กำลังเปิดดู";
      showToast(
        payload.enabled
          ? `✅ บันทึกโหมดออโต้แล้ว: ${modeText} (${scopeText})`
          : "⏸️ ปิดการรันออโต้ประจำวันชั่วคราวแล้ว"
      );
    }
  } catch (err) {
    showToast("❌ บันทึกตั้งค่าออโต้ไม่สำเร็จ: " + err.message);
  }
}

async function handleRunEasyAutoNow() {
  const modeEl = document.getElementById("autoRunModeSelect");
  const scopeEl = document.getElementById("autoRunScopeSelect");
  const btn = document.getElementById("btnRunAutopilotEasy");

  const autoPostWithoutApproval = modeEl ? modeEl.value === "full_auto" : false;
  const runAllProjects = scopeEl ? scopeEl.value === "all" : false;

  if (runAllProjects) {
    const enabledCount = (appState.brandProfiles || []).filter((b) => b.autoRunEnabled !== false).length;
    if (enabledCount === 0) {
      showToast("⚠️ ยังไม่ได้ติ๊กเปิด Auto ให้เพจไหนเลย กรุณาคลิกเลือกอย่างน้อย 1 เพจด้านล่างก่อนครับ");
      return;
    }
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = "<span>⏳ กำลังเดินเครื่อง AI...</span>";
  }

  const enabledCountForMsg = (appState.brandProfiles || []).filter((b) => b.autoRunEnabled !== false).length;
  showToast(
    runAllProjects
      ? `🚀 กำลังสั่ง AI วิเคราะห์เพจจริงและรันออโต้ให้ครบ ${enabledCountForMsg} เพจที่เปิด Auto...`
      : autoPostWithoutApproval
      ? "⚡ กำลังวิเคราะห์เพจจริง คิดคอนเทนต์ เจนรูป และโพสต์อัตโนมัติ 100%..."
      : "🤖 กำลังวิเคราะห์เพจจริง คิดคอนเทนต์ เจนรูป 8K และส่งตรวจเข้า LINE..."
  );

  try {
    const res = await fetch("/api/cron/daily-run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        force: true,
        source: "dashboard-1click",
        waitForCompletion: false,
        autoPostWithoutApproval,
        runAllProjects,
        brandId: runAllProjects ? null : appState.settings.activeBrandId
      })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "สั่งรันไม่สำเร็จ");
    if (data.scheduler) {
      appState.settings.scheduler = data.scheduler;
      renderEasyAutoControls();
    }
    await loadInitialState();
  } catch (err) {
    showToast("❌ เกิดข้อผิดพลาด: " + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = "<span>⚡ สั่งรันออโต้ตอนนี้ทันที</span>";
    }
  }
}

function renderDeepPageAnalysisCard() {
  const box = document.getElementById("deepPageAnalysisCard");
  if (!box) return;
  const activeBrand = getActiveBrandProfile();
  const currentCamp = getCurrentCampaign();
  const a = activeBrand?.lastPageAnalysis || currentCamp?.pageAnalysis || null;
  if (!a) {
    box.classList.add("hidden");
    return;
  }

  box.classList.remove("hidden");
  const esc = (s) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const perf = a.performance || {};
  const todayIdx = a.todayPlan?.dayIndex;

  const strengthsHtml = (a.strengths || []).map((s) => `<li>✅ ${esc(s)}</li>`).join("");
  const gapsHtml = (a.gaps || []).map((g) => `<li style="color:#fcd34d;">⚠️ ${esc(g)}</li>`).join("");
  const competitorsHtml = (a.competitors || []).map((c) => `<li>⚔️ ${esc(c)}</li>`).join("");
  const howToWinHtml = (a.howToWin || []).map((w, i) => `<li>🏆 <strong>ท่าไม้ตาย ${i + 1}:</strong> ${esc(w)}</li>`).join("");

  const weeklyHtml = (a.weeklyPlan || [])
    .map((d) => {
      const isToday = d.dayIndex === todayIdx;
      return `
        <div style="padding:9px 11px; border-radius:9px; background:${isToday ? "rgba(16,185,129,0.14)" : "rgba(30,41,59,0.55)"}; border:1px solid ${isToday ? "rgba(16,185,129,0.5)" : "rgba(255,255,255,0.07)"};">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
            <strong style="color:${isToday ? "#6ee7b7" : "#e2e8f0"}; font-size:12px;">${esc(d.dayName)}${isToday ? " ⭐ (วันนี้)" : ""}</strong>
            <span style="font-size:10.5px; color:#94a3b8;">⏰ ${esc(d.bestTime)} • ${esc(d.pillar)}</span>
          </div>
          <div style="color:#f8fafc; font-weight:600; font-size:12px; margin-bottom:3px;">${esc(d.title)}</div>
          <div style="color:#94a3b8; font-size:11.5px;">🎬 รูปแบบ: ${esc(d.format)} | 🎯 CTA: ${esc(d.cta)}</div>
        </div>
      `;
    })
    .join("");

  box.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
      <div>
        <strong style="color:#a5b4fc; font-size:14.5px;">🔍 วิเคราะห์ตลาด คู่แข่ง แผน 7 วัน & รายงานผล: ${esc(a.pageName)}</strong>
        <div style="font-size:11.5px; color:#94a3b8; margin-top:2px;">${esc(a.nicheLabel || "")}</div>
      </div>
      <span style="font-size:11.5px; padding:3px 10px; border-radius:99px; background:rgba(16,185,129,0.18); color:#6ee7b7; font-weight:600;">
        ${esc(a.stageLabel)} • ${esc(a.postActivitySummary)}
      </span>
    </div>

    <!-- Performance Report Bar -->
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:8px; margin-bottom:12px;">
      <div style="background:rgba(30,41,59,0.7); padding:9px 12px; border-radius:9px; border:1px solid rgba(255,255,255,0.07);">
        <div style="font-size:11px; color:#94a3b8;">ผู้ติดตามล่าสุด</div>
        <strong style="font-size:15px; color:#f8fafc;">${perf.followers !== null && perf.followers !== undefined ? perf.followers.toLocaleString() + " คน" : "รอเชื่อม FB Token"}</strong>
      </div>
      <div style="background:rgba(30,41,59,0.7); padding:9px 12px; border-radius:9px; border:1px solid rgba(255,255,255,0.07);">
        <div style="font-size:11px; color:#94a3b8;">แคมเปญที่รันแล้ว</div>
        <strong style="font-size:15px; color:#93c5fd;">${perf.totalCampaignsRun || 0} แคมเปญ</strong>
      </div>
      <div style="background:rgba(30,41,59,0.7); padding:9px 12px; border-radius:9px; border:1px solid rgba(255,255,255,0.07);">
        <div style="font-size:11px; color:#94a3b8;">โพสต์จริง (FB / LINE)</div>
        <strong style="font-size:15px; color:#6ee7b7;">FB ${perf.fbRealPostsCount || 0} / LINE ${perf.lineRealPostsCount || 0}</strong>
      </div>
      <div style="background:rgba(30,41,59,0.7); padding:9px 12px; border-radius:9px; border:1px solid rgba(255,255,255,0.07);">
        <div style="font-size:11px; color:#94a3b8;">สถานะเชื่อมต่อ FB</div>
        <strong style="font-size:13px; color:${perf.hasLiveFbToken ? "#6ee7b7" : "#fbbf24"};">${perf.hasLiveFbToken ? "🟢 เชื่อมสดแล้ว" : "🟡 รอ Token เพจนี้"}</strong>
      </div>
    </div>

    <!-- Market & Competitor Battle Plan -->
    ${a.marketOverview ? `
    <div style="background:rgba(99,102,241,0.09); border:1px solid rgba(129,140,248,0.28); border-radius:10px; padding:12px 14px; margin-bottom:12px;">
      <div style="font-weight:700; color:#c7d2fe; margin-bottom:6px; font-size:13px;">⚔️ วิเคราะห์ตลาด คู่แข่ง และวิธีเอาชนะคู่แข่ง</div>
      <p style="margin:0 0 8px; color:#e2e8f0;"><strong>ภาพรวมตลาด:</strong> ${esc(a.marketOverview)}</p>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(250px, 1fr)); gap:10px;">
        <div>
          <div style="font-weight:600; color:#fca5a5; margin-bottom:4px;">จุดอ่อนคู่แข่งในตลาด:</div>
          <ul style="margin:0; padding-left:0; list-style:none;">${competitorsHtml}</ul>
        </div>
        <div>
          <div style="font-weight:600; color:#6ee7b7; margin-bottom:4px;">กลยุทธ์เอาชนะคู่แข่ง (Battle Plan):</div>
          <ul style="margin:0; padding-left:0; list-style:none;">${howToWinHtml}</ul>
        </div>
      </div>
    </div>` : ""}

    <!-- 7-Day Pro Content Calendar -->
    ${weeklyHtml ? `
    <div style="margin-bottom:12px;">
      <div style="font-weight:700; color:#6ee7b7; margin-bottom:8px; font-size:13px;">📅 แผนลงคอนเทนต์ระดับเทพ รายวัน (จันทร์–อาทิตย์)</div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:8px;">
        ${weeklyHtml}
      </div>
    </div>` : ""}

    <!-- Strengths, Gaps & KPI Target -->
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:12px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.08);">
      <div>
        <div style="font-weight:600; color:#86efac; margin-bottom:4px;">จุดแข็งของเพจนี้:</div>
        <ul style="margin:0; padding-left:0; list-style:none;">${strengthsHtml}</ul>
      </div>
      <div>
        <div style="font-weight:600; color:#fcd34d; margin-bottom:4px;">จุดที่ตรวจพบ / ควรปรับปรุง:</div>
        <ul style="margin:0; padding-left:0; list-style:none;">${gapsHtml || "<li>✅ พร้อมลุยเต็มที่</li>"}</ul>
      </div>
    </div>
    ${perf.weeklyTarget ? `<div style="margin-top:10px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.08); color:#c7d2fe;">📈 <strong>รายงานผล & เป้าหมายสัปดาห์นี้:</strong> ${esc(perf.weeklyTarget)}</div>` : ""}
  `;
}

async function handleDeepAnalyzeCurrentPage(sendToLine = true) {
  const btn = document.getElementById("btnDeepAnalyzePage");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = "<span>⏳ กำลังวิเคราะห์ตลาด+คู่แข่ง & แผน 7 วัน...</span>";
  }
  showToast("🔍 กำลังวิเคราะห์เพจ ตลาด คู่แข่ง วางแผน 7 วัน และสรุปรายงานผล...");
  try {
    const res = await fetch("/api/brands/deep-analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandId: appState.settings.activeBrandId,
        sendToLine
      })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "วิเคราะห์เพจไม่สำเร็จ");
    if (data.brandProfiles) {
      appState.brandProfiles = data.brandProfiles;
    }
    renderDeepPageAnalysisCard();
    showToast("✅ วิเคราะห์ตลาด+คู่แข่ง วางแผน 7 วัน และส่งรายงานผลเข้า LINE OA เรียบร้อยแล้ว!");
  } catch (err) {
    showToast("❌ วิเคราะห์เพจไม่สำเร็จ: " + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = "<span>🔍 วิเคราะห์ตลาด+คู่แข่ง & แผน 7 วัน</span>";
    }
  }
}

// ==========================================
// 💎 GROWTH HUB (Lead Magnets, CRM, Sales Scripts, Meta Ads, Gemini Brain)
// ==========================================
let latestGrowthKit = null;

async function loadGrowthHub() {
  try {
    const brandId = appState.settings?.activeBrandId || "";
    const res = await fetch(`/api/growth/kit?brandId=${encodeURIComponent(brandId)}`);
    if (!res.ok) return;
    const data = await res.json();
    latestGrowthKit = data;
    if (Array.isArray(data.leads)) {
      appState.leads = data.leads;
    }
    renderGrowthLeadMagnets(data);
    renderCrmLeads();
    renderSalesScripts(data.salesKit);
    renderMetaAdsBlueprint(data.adsBlueprint);
    renderGrowthGeminiStatus(data.aiBrainStatus);
  } catch (err) {
    console.warn("loadGrowthHub error:", err.message);
  }
}

function copyGrowthText(text, successMsg = "คัดลอกข้อความเรียบร้อยแล้ว!") {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast("📋 " + successMsg)).catch(() => {
      prompt("คัดลอกข้อความด้านล่าง:", text);
    });
  } else {
    prompt("คัดลอกข้อความด้านล่าง:", text);
  }
}

function renderGrowthLeadMagnets(data) {
  const container = document.getElementById("growthLeadMagnetList");
  if (!container || !data) return;
  const links = data.allLeadMagnetLinks || [];
  container.innerHTML = links
    .map((item) => {
      const isActive = item.brandId === appState.settings?.activeBrandId;
      const safeUrl = escapeHtml(item.url);
      return `
        <div style="background:rgba(15,23,42,0.85); border:1px solid ${isActive ? "rgba(16,185,129,0.6)" : "rgba(255,255,255,0.1)"}; border-radius:12px; padding:12px 14px; display:flex; flex-direction:column; gap:8px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
            <strong style="font-size:13px; color:#f8fafc;">${item.icon} ${escapeHtml(item.brandName)}</strong>
            ${isActive ? `<span style="font-size:10px; background:#10b981; color:#022c22; padding:2px 7px; border-radius:99px; font-weight:700;">เพจที่เลือก</span>` : ""}
          </div>
          <div style="font-size:11.5px; color:#38bdf8; word-break:break-all; background:rgba(30,41,59,0.7); padding:6px 8px; border-radius:7px;">${safeUrl}</div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn-primary btn-sm" style="flex:1; border-radius:8px;" onclick="copyGrowthText('${item.url.replace(/'/g, "\\'")}', 'คัดลอกลิงก์หน้าคำนวณราคาแล้ว!')">📋 คัดลอกลิงก์</button>
            <a href="${safeUrl}" target="_blank" class="btn-secondary btn-sm" style="flex:1; text-align:center; text-decoration:none; border-radius:8px;">🚀 เปิดลองเล่นจริง</a>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderCrmLeads() {
  const container = document.getElementById("crmLeadsContainer");
  if (!container) return;
  const leads = appState.leads || [];
  if (leads.length === 0) {
    container.innerHTML = `<div style="padding:18px; text-align:center; color:#94a3b8; font-size:13px; background:rgba(15,23,42,0.5); border-radius:10px; border:1px dashed rgba(255,255,255,0.12);">ยังไม่มีรายชื่อลูกค้าใน CRM — กดเปิดลองกรอกหน้าคำนวณราคาด้านบน หรือกด "💬 สแกนคอมเมนต์หาลูกค้าสนใจ" ได้เลยครับ!</div>`;
    return;
  }

  const statusLabels = {
    new: { label: "🔥 ทักใหม่", color: "#fbbf24" },
    contacted: { label: "📞 คุยแล้ว/นัดวัด", color: "#38bdf8" },
    quoted: { label: "📄 ส่งใบเสนอราคา", color: "#a78bfa" },
    won: { label: "🎉 ปิดการขายแล้ว", color: "#34d399" },
    lost: { label: "⏸️ พักไว้", color: "#94a3b8" }
  };

  container.innerHTML = leads
    .map((l) => {
      const st = statusLabels[l.status] || statusLabels.new;
      const dateStr = l.createdAt ? new Date(l.createdAt).toLocaleString("th-TH", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
      const followUpScript = (latestGrowthKit?.salesKit?.scripts || []).slice(-1)[0]?.text || `สวัสดีครับคุณ ${l.name} แวะมาสอบถามเพิ่มเติมครับ`;
      return `
        <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.09); border-left:4px solid ${st.color}; border-radius:10px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="flex:1; min-width:220px;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="color:#f8fafc; font-size:14px;">👤 ${escapeHtml(l.name)}</strong>
              <span style="color:#6ee7b7; font-size:13px; font-weight:600;">📞 ${escapeHtml(l.contact)}</span>
              <span style="font-size:11px; color:#94a3b8; background:rgba(255,255,255,0.06); padding:2px 7px; border-radius:99px;">${escapeHtml(l.brandName || "-")}</span>
              <span style="font-size:11px; color:#64748b;">🕒 ${dateStr}</span>
            </div>
            ${l.estimateSummary ? `<div style="font-size:12.5px; color:#cbd5e1; margin-top:4px;">🧮 ${escapeHtml(l.estimateSummary)}</div>` : ""}
            ${l.note ? `<div style="font-size:12px; color:#94a3b8; margin-top:2px;">📝 ${escapeHtml(l.note)}</div>` : ""}
          </div>
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <select onchange="handleUpdateLeadStatus('${l.id}', this.value)" style="background:#1e293b; color:${st.color}; border:1px solid rgba(255,255,255,0.16); border-radius:8px; padding:5px 8px; font-size:12px; font-family:inherit; font-weight:600;">
              <option value="new" ${l.status === "new" ? "selected" : ""}>🔥 ทักใหม่</option>
              <option value="contacted" ${l.status === "contacted" ? "selected" : ""}>📞 คุยแล้ว/นัดวัด</option>
              <option value="quoted" ${l.status === "quoted" ? "selected" : ""}>📄 ส่งใบเสนอราคา</option>
              <option value="won" ${l.status === "won" ? "selected" : ""}>🎉 ปิดการขายแล้ว</option>
              <option value="lost" ${l.status === "lost" ? "selected" : ""}>⏸️ พักไว้</option>
            </select>
            <button type="button" class="btn-secondary btn-sm" onclick="copyGrowthText(${JSON.stringify(followUpScript).replace(/"/g, "&quot;")}, 'คัดลอกข้อความทักตามลูกค้าแล้ว!')">📋 ก๊อปข้อความทักตาม</button>
            <button type="button" class="btn-secondary btn-sm" style="color:#fca5a5;" onclick="handleDeleteLead('${l.id}')">🗑️</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderSalesScripts(kit) {
  const titleEl = document.getElementById("salesKitTitle");
  const container = document.getElementById("salesScriptsContainer");
  if (!container || !kit) return;
  if (titleEl) titleEl.textContent = `💬 3. ${kit.title || "คลังสคริปต์ปิดการขาย"}`;
  container.innerHTML = (kit.scripts || [])
    .map(
      (s, idx) => `
      <div style="background:rgba(15,23,42,0.75); border:1px solid rgba(255,255,255,0.08); border-radius:10px; padding:11px 13px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
          <div>
            <strong style="color:#fcd34d; font-size:12.5px;">${escapeHtml(s.tag)}</strong>
            <div style="font-size:11px; color:#94a3b8;">ใช้เมื่อ: ${escapeHtml(s.trigger)}</div>
          </div>
          <button type="button" class="btn-primary btn-sm" style="border-radius:8px; white-space:nowrap;" onclick="copyGrowthText(latestGrowthKit.salesKit.scripts[${idx}].text, 'คัดลอกสคริปต์ปิดการขายแล้ว!')">📋 คัดลอก</button>
        </div>
        <div style="font-size:12px; color:#e2e8f0; white-space:pre-line; background:rgba(30,41,59,0.6); padding:8px 10px; border-radius:8px; line-height:1.55;">${escapeHtml(s.text)}</div>
      </div>
    `
    )
    .join("");
}

function renderMetaAdsBlueprint(bp) {
  const container = document.getElementById("metaAdsBlueprintContainer");
  if (!container || !bp) return;
  const interestsText = (bp.interests || []).join(", ");
  container.innerHTML = `
    <div style="background:rgba(14,165,233,0.08); border:1px solid rgba(56,189,248,0.25); border-radius:10px; padding:11px 13px; margin-bottom:10px;">
      <div><strong>💰 งบแนะนำ:</strong> ${escapeHtml(bp.dailyBudget)}</div>
      <div><strong>🎯 วัตถุประสงค์:</strong> ${escapeHtml(bp.objective)}</div>
      <div><strong>📍 พื้นที่:</strong> ${escapeHtml(bp.location)} | <strong>อายุ:</strong> ${escapeHtml(bp.ageGender)}</div>
      <div style="margin-top:6px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="color:#7dd3fc;">🔍 กลุ่มเป้าหมาย (Interests):</strong>
          <button type="button" class="btn-secondary btn-sm" onclick="copyGrowthText(${JSON.stringify(interestsText).replace(/"/g, "&quot;")}, 'คัดลอกกลุ่มเป้าหมาย Interests แล้ว!')">📋 ก๊อป Interests</button>
        </div>
        <ul style="margin:4px 0 0; padding-left:18px; font-size:12px; color:#cbd5e1;">
          ${(bp.interests || []).map((i) => `<li>${escapeHtml(i)}</li>`).join("")}
        </ul>
      </div>
    </div>

    <div style="font-weight:700; color:#7dd3fc; margin-bottom:6px;">🧪 แคปชันยิงแอด A/B Test (3 เวอร์ชัน):</div>
    <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:10px;">
      ${(bp.abTests || [])
        .map(
          (ab, idx) => `
        <div style="background:rgba(15,23,42,0.75); border:1px solid rgba(255,255,255,0.08); border-radius:9px; padding:9px 11px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
            <strong style="color:#bae6fd; font-size:12px;">${escapeHtml(ab.version)}</strong>
            <button type="button" class="btn-secondary btn-sm" onclick="copyGrowthText(latestGrowthKit.adsBlueprint.abTests[${idx}].hook + '\\n👉 ' + latestGrowthKit.adsBlueprint.abTests[${idx}].cta, 'คัดลอกข้อความแอดแล้ว!')">📋 ก๊อปแอด</button>
          </div>
          <div style="font-size:12px; color:#f8fafc;"><strong>Hook:</strong> ${escapeHtml(ab.hook)}</div>
          <div style="font-size:11.5px; color:#94a3b8;"><strong>ภาพ/คลิป:</strong> ${escapeHtml(ab.visual)} | <strong>ปุ่ม:</strong> ${escapeHtml(ab.cta)}</div>
        </div>
      `
        )
        .join("")}
    </div>

    <div style="background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.25); border-radius:9px; padding:9px 11px; font-size:12px;">
      <strong style="color:#6ee7b7;">📏 เกณฑ์ตัดสินใจ (ปิดแอดแพง / อัดงบแอดชนะ):</strong>
      <ul style="margin:4px 0 0; padding-left:16px; list-style:none;">
        ${(bp.decisionRules || []).map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
      </ul>
    </div>
  `;
}

function renderGrowthGeminiStatus(status) {
  const el = document.getElementById("growthGeminiStatusText");
  if (!el || !status) return;
  if (status.hasGeminiKey && status.activeProvider === "gemini") {
    el.innerHTML = `<span style="color:#6ee7b7; font-weight:600;">🟢 เชื่อมต่อ Google Gemini API เรียบร้อยแล้ว!</span> ทีม AI ทั้ง 7 แผนกกำลังใช้สมอง AI จริงสร้างแคปชันสดใหม่ทุกวัน`;
  } else {
    el.innerHTML = `<span style="color:#fcd34d; font-weight:600;">⚡ ตอนนี้ใช้ Smart Simulator</span> — ขอ <strong>Gemini API Key ฟรี</strong> แล้วใส่ใน Render Environment ชื่อ <code>GEMINI_API_KEY</code> (หรือวางในหน้าตั้งค่า AI) ระบบจะอัปเกรดเป็นสมอง AI จริงทันที!`;
  }
}

async function handleQuickAddLead(e) {
  e.preventDefault();
  const activeBrand = getActiveBrandProfile() || {};
  const name = document.getElementById("crmNewName").value.trim();
  const contact = document.getElementById("crmNewContact").value.trim();
  const note = document.getElementById("crmNewNote").value.trim();
  if (!name || !contact) return;

  try {
    const res = await fetch("/api/leads/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandId: activeBrand.id,
        brandName: activeBrand.brandName,
        name,
        contact,
        note,
        source: "manual_crm"
      })
    });
    const data = await res.json();
    if (data.leads) {
      appState.leads = data.leads;
      renderCrmLeads();
      document.getElementById("crmNewName").value = "";
      document.getElementById("crmNewContact").value = "";
      document.getElementById("crmNewNote").value = "";
      showToast("✅ บันทึกลูกค้าเข้า CRM และส่งแจ้งเตือนเข้า LINE เรียบร้อย!");
    }
  } catch (err) {
    showToast("❌ เพิ่มลูกค้าไม่สำเร็จ: " + err.message);
  }
}

async function handleUpdateLeadStatus(leadId, status) {
  try {
    const res = await fetch("/api/leads/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, status })
    });
    const data = await res.json();
    if (data.leads) {
      appState.leads = data.leads;
      renderCrmLeads();
      showToast(status === "won" ? "🎉 ยินดีด้วย! อัปเดตปิดการขายสำเร็จแล้ว!" : "✅ อัปเดตสถานะลูกค้าเรียบร้อย");
    }
  } catch (err) {
    showToast("❌ อัปเดตสถานะไม่สำเร็จ: " + err.message);
  }
}

async function handleDeleteLead(leadId) {
  if (!confirm("ต้องการลบรายชื่อลูกค้านี้ออกจาก CRM ใช่ไหมครับ?")) return;
  try {
    const res = await fetch("/api/leads/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", leadId })
    });
    const data = await res.json();
    if (data.leads) {
      appState.leads = data.leads;
      renderCrmLeads();
      showToast("🗑️ ลบรายชื่อลูกค้าออกจาก CRM แล้ว");
    }
  } catch (err) {
    showToast("❌ ลบไม่สำเร็จ: " + err.message);
  }
}

async function handleScanFacebookComments(autoReply = false) {
  const btn = document.getElementById("btnScanFbComments");
  if (btn) btn.disabled = true;
  showToast(autoReply ? "⚡ กำลังสแกนคอมเมนต์สนใจและตอบกลับอัตโนมัติ..." : "💬 กำลังสแกนคอมเมนต์หาลูกค้าสนใจบนเพจ Facebook...");
  try {
    const res = await fetch("/api/leads/scan-comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandId: appState.settings.activeBrandId,
        autoReply
      })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "สแกนคอมเมนต์ไม่สำเร็จ");
    if (data.leads) {
      appState.leads = data.leads;
      renderCrmLeads();
    }
    showToast(
      data.newLeadsCount > 0
        ? `🔥 พบคอมเมนต์ลูกค้าสนใจใหม่ ${data.newLeadsCount} ราย! เก็บเข้า CRM และแจ้ง LINE แล้ว`
        : `✅ สแกน ${data.scannedPosts || 0} โพสต์ล่าสุดแล้ว ยังไม่มีคอมเมนต์สนใจใหม่`
    );
  } catch (err) {
    showToast("⚠️ " + err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleSendCrmFollowUpToLine() {
  showToast("🔔 กำลังส่งรายการติดตามลูกค้า CRM เข้า LINE OA...");
  try {
    const res = await fetch("/api/leads/send-followup", { method: "POST" });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "ส่งแจ้งเตือนไม่สำเร็จ");
    showToast("✅ ส่งรายงานแจ้งเตือนติดตามลูกค้าเข้า LINE OA เรียบร้อยแล้ว!");
  } catch (err) {
    showToast("❌ " + err.message);
  }
}

// ==========================================
// 🎨 AI GRAPHIC STUDIO PRO & BRAND KIT
// ==========================================
let currentBrandKit = null;
let studioSelectedPhotoIdx = "";

async function loadGraphicStudio() {
  try {
    const brandId = appState.settings?.activeBrandId || "";
    const res = await fetch(`/api/brands/brand-kit?brandId=${encodeURIComponent(brandId)}`);
    if (!res.ok) return;
    const data = await res.json();
    currentBrandKit = data.brandKit || {};
    studioSelectedPhotoIdx = "";

    const labelEl = document.getElementById("studioBrandLabel");
    if (labelEl) {
      labelEl.textContent = `กำลังออกแบบโปสเตอร์ให้เพจ: ${data.brandName || "เพจหลัก"} (ส่งเข้า LINE และ Facebook จริง)`;
    }

    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el && v !== undefined) el.value = v;
    };
    setVal("bkBadgeText", currentBrandKit.badgeText || "");
    setVal("bkPromoBadge", currentBrandKit.promoBadge || "");
    setVal("bkPriceHighlight", currentBrandKit.priceHighlight || "");
    setVal("bkCtaText", currentBrandKit.ctaText || "");
    setVal("bkFooterPhone", currentBrandKit.footerPhone || "");
    setVal("bkFooterLine", currentBrandKit.footerLine || "");
    setVal("bkBullets", (currentBrandKit.bullets || []).join("\n"));
    setVal("bkPrimaryColor", currentBrandKit.primaryColor || "#0b132b");
    setVal("bkAccentColor", currentBrandKit.accentColor || "#d4af37");
    setVal("bkThemeStyle", currentBrandKit.themeStyle || "luxury_editorial");

    renderStudioRealPhotosGrid();
    const poolBadge = document.getElementById("studioPhotoPoolBadge");
    if (poolBadge) {
      const totalP = (currentBrandKit.realPhotos || []).length;
      const usedP = (currentBrandKit.usedPhotoKeys || []).length;
      poolBadge.textContent = totalP > 0
        ? `🃏 คลังรูปจริงทั้งหมด ${totalP} รูป • สลับไม่ซ้ำอัตโนมัติ (ใช้ไปแล้ว ${Math.min(usedP, totalP)}/${totalP} รูป • โพสต์ละสูงสุด 6 รูป)`
        : `💡 กดปุ่ม "📘 ดูดรูปจริง + โลโก้จากเพจ FB" เพื่อดึงรูปผลงานจริงสูงสุด 60 รูปอัตโนมัติ`;
    }
    refreshStudioPosterPreview();
    if (typeof refreshReelsStudioSlides === "function") refreshReelsStudioSlides();
    const toggleCloserEl = document.getElementById("toggleLineAiCloser");
    if (toggleCloserEl) {
      toggleCloserEl.checked = appState.settings?.line?.aiSalesCloserEnabled !== false;
    }
  } catch (err) {
    console.warn("loadGraphicStudio error:", err.message);
  }
}

function refreshStudioPosterPreview(overrideTheme = null) {
  const imgEl = document.getElementById("studioPosterPreviewImg");
  const dlEl = document.getElementById("studioDownloadLink");
  if (!imgEl) return;

  const brandId = appState.settings?.activeBrandId || "";
  const theme = overrideTheme || document.getElementById("bkThemeStyle")?.value || currentBrandKit?.themeStyle || "";
  const headline = (document.getElementById("studioTestHeadline")?.value || "").trim();

  const params = new URLSearchParams();
  if (brandId) params.set("brandId", brandId);
  if (theme) params.set("theme", theme);
  if (headline) params.set("headline", headline);
  if (studioSelectedPhotoIdx !== "") params.set("photoIdx", studioSelectedPhotoIdx);
  params.set("t", String(Date.now()));

  const url = `/api/posters/preview.png?${params.toString()}`;
  imgEl.src = url;
  if (dlEl) {
    dlEl.href = url;
    dlEl.download = `poster-${brandId || "kpn"}.png`;
  }
}

async function handleStudioSelectTheme(themeKey) {
  const sel = document.getElementById("bkThemeStyle");
  if (sel) sel.value = themeKey;
  if (currentBrandKit) currentBrandKit.themeStyle = themeKey;
  refreshStudioPosterPreview(themeKey);
  showToast(`🎨 สลับสไตล์โปสเตอร์เป็น "${themeKey}" แล้ว (กดบันทึก Brand Kit เพื่อใช้เป็นค่าประจำเพจนี้)`);
}

async function handleSaveBrandKit(e) {
  if (e) e.preventDefault();
  const brandId = appState.settings?.activeBrandId || "";
  const bulletsRaw = (document.getElementById("bkBullets")?.value || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const brandKit = {
    ...(currentBrandKit || {}),
    badgeText: document.getElementById("bkBadgeText")?.value.trim() || "",
    promoBadge: document.getElementById("bkPromoBadge")?.value.trim() || "",
    priceHighlight: document.getElementById("bkPriceHighlight")?.value.trim() || "",
    ctaText: document.getElementById("bkCtaText")?.value.trim() || "",
    footerPhone: document.getElementById("bkFooterPhone")?.value.trim() || "",
    footerLine: document.getElementById("bkFooterLine")?.value.trim() || "",
    bullets: bulletsRaw,
    primaryColor: document.getElementById("bkPrimaryColor")?.value || "#0b132b",
    accentColor: document.getElementById("bkAccentColor")?.value || "#d4af37",
    themeStyle: document.getElementById("bkThemeStyle")?.value || "luxury_editorial"
  };

  try {
    const res = await fetch("/api/brands/brand-kit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brandId, brandKit })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "บันทึกไม่สำเร็จ");
    currentBrandKit = data.brandKit;
    if (data.brandProfiles) appState.brandProfiles = data.brandProfiles;
    refreshStudioPosterPreview();
    showToast("✅ บันทึก Brand Kit และอัปเดตโปสเตอร์เรียบร้อยแล้ว!");
  } catch (err) {
    showToast("❌ บันทึก Brand Kit ไม่สำเร็จ: " + err.message);
  }
}

function compressImageFileToDataUri(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(mime, quality));
      };
      img.onerror = () => resolve(reader.result);
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleUploadBrandLogo(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    showToast("🏷️ กำลังอัปโหลดโลโก้เพจ...");
    const dataUri = await compressImageFileToDataUri(file, 400, 0.9);
    const brandId = appState.settings?.activeBrandId || "";
    const res = await fetch("/api/brands/brand-kit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandId,
        brandKit: { ...(currentBrandKit || {}), logoUrl: dataUri }
      })
    });
    const data = await res.json();
    if (data.brandKit) {
      currentBrandKit = data.brandKit;
      refreshStudioPosterPreview();
      showToast("✅ อัปโหลดโลโก้เพจเรียบร้อย! โลโก้แสดงบนโปสเตอร์แล้ว");
    }
  } catch (err) {
    showToast("❌ อัปโหลดโลโก้ไม่สำเร็จ: " + err.message);
  }
  event.target.value = "";
}

async function handleUploadRealPhotos(event) {
  const files = [...(event.target.files || [])].slice(0, 6);
  if (files.length === 0) return;
  try {
    showToast(`📸 กำลังอัปโหลดรูปจริง ${files.length} รูปเข้าคลังของเพจ...`);
    const uploaded = [];
    for (const f of files) {
      uploaded.push(await compressImageFileToDataUri(f, 1200, 0.82));
    }
    const brandId = appState.settings?.activeBrandId || "";
    const existing = Array.isArray(currentBrandKit?.realPhotos) ? currentBrandKit.realPhotos : [];
    const merged = [...uploaded, ...existing].slice(0, 12);
    const res = await fetch("/api/brands/brand-kit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandId,
        brandKit: { ...(currentBrandKit || {}), realPhotos: merged }
      })
    });
    const data = await res.json();
    if (data.brandKit) {
      currentBrandKit = data.brandKit;
      studioSelectedPhotoIdx = "0";
      renderStudioRealPhotosGrid();
      refreshStudioPosterPreview();
      showToast(`✅ เพิ่มรูปจริง ${uploaded.length} รูปเรียบร้อย! AI จะหยิบรูปจริงเหล่านี้ไปแต่งโปสเตอร์อัตโนมัติ`);
    }
  } catch (err) {
    showToast("❌ อัปโหลดรูปไม่สำเร็จ: " + err.message);
  }
  event.target.value = "";
}

function renderStudioRealPhotosGrid() {
  const grid = document.getElementById("studioRealPhotosGrid");
  if (!grid) return;
  const photos = Array.isArray(currentBrandKit?.realPhotos) ? currentBrandKit.realPhotos : [];
  if (photos.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1; font-size:12px; color:#94a3b8; background:rgba(15,23,42,0.5); border:1px dashed rgba(255,255,255,0.14); border-radius:9px; padding:12px; text-align:center;">ยังไม่มีรูปที่อัปโหลดเอง (ตอนนี้ระบบใช้ภาพ 8K ประจำเพจให้อัตโนมัติ — กด "+ อัปโหลดรูปจริง" เพื่อใช้รูปงานจริงของร้านคุณ!)</div>`;
    return;
  }

  grid.innerHTML = photos
    .map((src, idx) => {
      const isSelected = String(studioSelectedPhotoIdx) === String(idx);
      return `
        <div style="position:relative; border-radius:9px; overflow:hidden; aspect-ratio:1/1; border:2px solid ${isSelected ? "#10b981" : "rgba(255,255,255,0.12)"}; cursor:pointer;" onclick="studioSelectedPhotoIdx='${idx}'; renderStudioRealPhotosGrid(); refreshStudioPosterPreview();">
          <img src="${src}" alt="Real photo ${idx + 1}" style="width:100%; height:100%; object-fit:cover; display:block;" />
          <button type="button" onclick="event.stopPropagation(); handleDeleteRealPhoto(${idx});" title="ลบรูปนี้" style="position:absolute; top:4px; right:4px; background:rgba(15,23,42,0.85); color:#fca5a5; border:none; border-radius:6px; width:22px; height:22px; font-size:11px; cursor:pointer;">✕</button>
        </div>
      `;
    })
    .join("");
}

async function handleDeleteRealPhoto(idx) {
  const photos = [...(currentBrandKit?.realPhotos || [])];
  photos.splice(idx, 1);
  const brandId = appState.settings?.activeBrandId || "";
  try {
    const res = await fetch("/api/brands/brand-kit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandId,
        brandKit: { ...(currentBrandKit || {}), realPhotos: photos }
      })
    });
    const data = await res.json();
    if (data.brandKit) {
      currentBrandKit = data.brandKit;
      studioSelectedPhotoIdx = "";
      renderStudioRealPhotosGrid();
      refreshStudioPosterPreview();
      showToast("🗑️ ลบรูปออกจากคลังแล้ว");
    }
  } catch (err) {
    showToast("❌ ลบรูปไม่สำเร็จ: " + err.message);
  }
}

async function handleGenerateFreshAiBackground() {
  const btn = document.getElementById("btnGenAiBg");
  const promptInput = document.getElementById("studioAiBgPrompt");
  const prompt = (promptInput?.value || "").trim();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "⏳ กำลังเจนภาพ AI...";
  }
  const aspectRatio = document.getElementById("studioAiBgRatio")?.value || "1:1";
  showToast(`✨ กำลังสั่ง Google Imagen / AI เจนภาพถ่าย 8K (${aspectRatio})...`);
  try {
    const res = await fetch("/api/posters/generate-ai-bg", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandId: appState.settings?.activeBrandId || "",
        prompt,
        aspectRatio
      })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "เจนภาพไม่สำเร็จ");
    if (data.brandKit) {
      currentBrandKit = data.brandKit;
      studioSelectedPhotoIdx = "0";
      renderStudioRealPhotosGrid();
      refreshStudioPosterPreview();
      if (typeof refreshReelsStudioSlides === "function") refreshReelsStudioSlides();
      const eng = data.generatorUsed && data.generatorUsed.includes("imagen") ? `Google Imagen (${data.generatorUsed})` : "AI Flux HD";
      showToast(`🎉 เจนภาพ 8K ด้วย ${eng} (${aspectRatio}) และอัปเดตลงโปสเตอร์+คลิป Reels แล้ว!`);
    }
  } catch (err) {
    showToast("❌ เจนภาพไม่สำเร็จ: " + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "✨ เจนภาพ 8K";
    }
  }
}

function renderCloudSyncStatus() {
  const box = document.getElementById("cloudSyncStatusBox");
  if (!box) return;
  const cs = appState.cloudSync || { provider: "local_only", connected: false };
  if (cs.connected) {
    const syncTime = cs.lastSyncAt ? new Date(cs.lastSyncAt).toLocaleString("th-TH") : "พร้อมซิงก์อัตโนมัติ";
    box.innerHTML = `<span style="color:#6ee7b7; font-weight:700;">🟢 เชื่อมต่อ Cloud Database ถาวรแล้ว (${escapeHtml(cs.provider)})</span> — ซิงก์ล่าสุด: ${escapeHtml(syncTime)} (รายชื่อลูกค้า CRM, รูปจริง และ Brand Kit ปลอดภัย 100% แม้ Render รีสตาร์ต)`;
  } else {
    box.innerHTML = `
      <div style="color:#fcd34d; font-weight:600; margin-bottom:4px;">🟡 โหมดจัดเก็บในเครื่อง (Render ฟรีจะรีเซ็ตเมื่ออัปเดตโค้ด)</div>
      <div style="font-size:12px; color:#cbd5e1;">
        วิธีเปิด Cloud DB ฟรีตลอดชีพใน 1 นาที: ใส่ตัวแปรใดตัวแปรหนึ่งใน <strong>Render → Environment</strong>:<br/>
        • <strong>แบบที่ 1 (แนะนำ — Upstash Redis ฟรี):</strong> ใส่ <code>UPSTASH_REDIS_REST_URL</code> + <code>UPSTASH_REDIS_REST_TOKEN</code><br/>
        • <strong>แบบที่ 2 (ใช้ GitHub เดิม):</strong> ใส่ <code>GITHUB_GIST_TOKEN</code> + <code>GITHUB_GIST_ID</code> (Private Gist ที่มีไฟล์ <code>kpn_db.json</code>)<br/>
        หรือกดปุ่ม <strong>"⬇️ สำรองข้อมูล (Backup JSON)"</strong> ด้านบนเพื่อเก็บไฟล์ไว้ในเครื่องได้ทุกเมื่อครับ
      </div>`;
  }
}

async function handleRestoreBackupFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const snapshot = JSON.parse(text);
    const res = await fetch("/api/system/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "กู้คืนไม่สำเร็จ");
    showToast("✅ " + (data.message || "กู้คืนข้อมูลเรียบร้อย!"));
    await loadInitialState();
  } catch (err) {
    showToast("❌ กู้คืนไฟล์ Backup ไม่สำเร็จ: " + err.message);
  }
  event.target.value = "";
}

async function handleAnalyzeWinningPosts(sendToLine = true) {
  const btn = document.getElementById("btnAnalyzeWinners");
  const card = document.getElementById("winnerPerformanceCard");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = "<span>⏳ กำลังดึงยอดไลก์/แชร์จริง...</span>";
  }
  showToast("🏆 กำลังดึงสถิติโพสต์จริงจาก Facebook เพื่อหาโพสต์ชนะและให้ AI เรียนรู้...");
  try {
    const res = await fetch("/api/performance/analyze-winners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true, sendToLine })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "ดึงสถิติไม่สำเร็จ");
    if (data.brandProfiles) appState.brandProfiles = data.brandProfiles;

    if (card && Array.isArray(data.results)) {
      card.classList.remove("hidden");
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <strong style="color:#fde68a; font-size:14px;">🏆 รายงานวัดผลโพสต์จริง & AI เรียนรู้โพสต์ชนะ (ส่งเข้า LINE แล้ว)</strong>
          <span style="font-size:11px; color:#6ee7b7;">🔥 โพสต์ถัดไปใช้อัลบั้มหลายรูป + แปะลิงก์คอมเมนต์แรกอัตโนมัติ</span>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:10px;">
          ${data.results
            .map((r) => {
              const li = r.learningInsights;
              if (!r.ok || !li) {
                return `<div style="background:rgba(30,41,59,0.65); padding:10px 12px; border-radius:10px; border:1px solid rgba(255,255,255,0.08);">
                  <strong style="color:#f8fafc;">📘 ${escapeHtml(r.brandName)}</strong>
                  <div style="color:#fbbf24; font-size:12px; margin-top:4px;">🟡 ${escapeHtml(r.reason || "รอเชื่อม FB Token")}</div>
                </div>`;
              }
              return `<div style="background:rgba(30,41,59,0.7); padding:11px 13px; border-radius:10px; border:1px solid rgba(245,158,11,0.3);">
                <strong style="color:#f8fafc; font-size:13px;">📘 ${escapeHtml(r.brandName)}</strong>
                <div style="margin:5px 0; font-size:12px; color:#93c5fd;">👍 ${li.totalLikes} ไลก์ • 💬 ${li.totalComments} คอมเมนต์ • 🔁 ${li.totalShares} แชร์ (${li.analyzedPostsCount} โพสต์)</div>
                ${li.topPost ? `<div style="font-size:11.5px; color:#fde68a;">🥇 ชนะอันดับ 1 [${escapeHtml(li.topPost.date)}]: ${escapeHtml(li.topPost.snippet.slice(0, 68))}...</div>` : ""}
                <div style="font-size:11.5px; color:#6ee7b7; margin-top:4px;">🧠 แนวที่ชนะ: <strong>${escapeHtml(li.winningPillar)}</strong></div>
              </div>`;
            })
            .join("")}
        </div>
      `;
    }
    showToast("✅ วิเคราะห์โพสต์ชนะครบทุกเพจและส่งรายงานเข้า LINE เรียบร้อย!");
  } catch (err) {
    showToast("❌ วัดผลไม่สำเร็จ: " + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = "<span>🏆 วัดผลโพสต์ชนะ</span>";
    }
  }
}

// ==========================================
// 📘 AUTO-PULL REAL FACEBOOK PHOTOS & LOGO
// ==========================================
async function handleSyncFbRealPhotos() {
  const btn = document.getElementById("btnSyncFbPhotos");
  const brandId = appState.settings?.activeBrandId || "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "⏳ กำลังดูดรูปจริงจากเพจ FB...";
  }
  showToast("📘 กำลังดึงรูปผลงานจริง + โลโก้เพจจาก Facebook Graph API...");
  try {
    const res = await fetch("/api/brands/sync-fb-photos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brandId, all: false })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "ดูดรูปไม่สำเร็จ");
    const r0 = (data.results || [])[0];
    if (r0 && !r0.ok) {
      showToast("⚠️ " + (r0.error || "เพจนี้ยังไม่ได้เชื่อม FB Token หรือยังไม่มีรูปในอัลบั้ม"));
      return;
    }
    if (data.brandProfiles) appState.brandProfiles = data.brandProfiles;
    if (data.brandKit) currentBrandKit = data.brandKit;
    renderStudioRealPhotosGrid();
    const poolBadge = document.getElementById("studioPhotoPoolBadge");
    if (poolBadge) {
      const totalP = (currentBrandKit.realPhotos || []).length;
      const usedP = (currentBrandKit.usedPhotoKeys || []).length;
      poolBadge.textContent = totalP > 0
        ? `🃏 คลังรูปจริงทั้งหมด ${totalP} รูป • สลับไม่ซ้ำอัตโนมัติ (ใช้ไปแล้ว ${Math.min(usedP, totalP)}/${totalP} รูป • โพสต์ละสูงสุด 6 รูป)`
        : `💡 กดปุ่ม "📘 ดูดรูปจริง + โลโก้จากเพจ FB" เพื่อดึงรูปผลงานจริงสูงสุด 60 รูปอัตโนมัติ`;
    }
    refreshStudioPosterPreview();
    refreshReelsStudioSlides();
    showToast(`✅ ดูดรูปหน้างานจริง ${r0?.addedPhotos || 0} รูป${r0?.logoUrl ? " + โลโก้เพจ" : ""} สำเร็จ! อัปเดตลงโปสเตอร์ & คลิป Reels แล้ว`);
  } catch (err) {
    showToast("❌ ดูดรูปจาก Facebook ไม่สำเร็จ: " + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "📘 ดูดรูปจริง + โลโก้จากเพจ FB";
    }
  }
}

// ==========================================
// 🎬 AI REELS & TIKTOK 9:16 VIDEO STUDIO (KEN BURNS 30FPS + RE-ROLL & PER-FRAME SWAP)
// ==========================================
let currentReelsSlideUrls = [];
let reelsAnimRunning = false;
let lastReelsBlobUrl = "";
let reelsRerollSeed = 0;
let reelsPerFrameOffsets = [0, 0, 0, 0];

function handleRerollReels() {
  reelsRerollSeed += 1;
  reelsPerFrameOffsets = [0, 0, 0, 0];
  refreshReelsStudioSlides();
  showToast(`🎲 รีคลิปใหม่รอบที่ #${reelsRerollSeed} — เปลี่ยนพาดหัว Hook + ชุดภาพใหม่ครบทั้ง 4 เฟรมแล้ว!`);
}

let currentReelsRawUrls = [];
let currentReelsStoryboard = null;
let reelsCustomMp3File = null;

function handleSelectCustomReelsMp3(e) {
  const f = e?.target?.files?.[0] || null;
  reelsCustomMp3File = f;
  const lbl = document.getElementById("reelsCustomMp3Label");
  if (lbl) {
    if (f) {
      lbl.style.display = "block";
      lbl.textContent = `🎵 ใช้เพลง MP3 ของคุณเอง: "${f.name}" (จะมิกซ์ฝังลงคลิปอัตโนมัติตอนกดพรีวิว/เรนเดอร์)`;
    } else {
      lbl.style.display = "none";
    }
  }
  if (f) showToast(`🎵 เลือกเพลง "${f.name}" เรียบร้อย พร้อมมิกซ์ลงคลิป 9:16!`);
}

function handleSwapSingleReelSlide(slideIdxZeroBased) {
  const idx = Math.max(0, Math.min(3, Number(slideIdxZeroBased) || 0));
  reelsPerFrameOffsets[idx] = (reelsPerFrameOffsets[idx] || 0) + 1;
  const brandId = appState.settings?.activeBrandId || "";
  const headline = (document.getElementById("studioTestHeadline")?.value || "").trim();
  const photoMode = document.getElementById("reelsPhotoModeSelect")?.value || "clean_8k";
  const qs = new URLSearchParams({
    brandId,
    photoMode,
    seed: String(reelsRerollSeed),
    photoOffset: String(reelsPerFrameOffsets[idx]),
    t: String(Date.now())
  });
  if (headline) qs.set("headline", headline);

  const newJpgUrl = `/api/reels/preview/${idx + 1}.jpg?${qs.toString()}`;
  const newPngUrl = `/api/reels/preview/${idx + 1}.png?${qs.toString()}`;
  const newRawUrl = `/api/reels/raw-photo/${idx + 1}.jpg?${qs.toString()}`;
  currentReelsSlideUrls[idx] = newJpgUrl;
  currentReelsRawUrls[idx] = newRawUrl;

  const imgEl = document.querySelector(`#reelsSlidesGrid img.reels-slide-img[data-slide-idx="${idx}"]`);
  if (imgEl) {
    imgEl.src = newJpgUrl;
    if (idx === 0) {
      imgEl.addEventListener("load", () => {
        const canvas = document.getElementById("reelsMotionCanvas");
        if (canvas && imgEl.naturalWidth > 0) {
          const ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
        }
      }, { once: true });
    }
  }
  const dlA = document.querySelector(`#reelsSlidesGrid a[data-slide-dl="${idx}"]`);
  if (dlA) dlA.href = newPngUrl;
  showToast(`🔄 สลับภาพใหม่เฉพาะเฟรม ${idx + 1} เรียบร้อย! (กดซ้ำเพื่อวนภาพถัดไปได้เรื่อยๆ)`);
}

async function refreshReelsStudioSlides() {
  const grid = document.getElementById("reelsSlidesGrid");
  if (!grid) return;

  const brandId = appState.settings?.activeBrandId || "";
  const headline = (document.getElementById("studioTestHeadline")?.value || "").trim();
  const photoMode = document.getElementById("reelsPhotoModeSelect")?.value || "clean_8k";
  const qs = new URLSearchParams({ photoMode, seed: String(reelsRerollSeed) });
  if (brandId) qs.set("brandId", brandId);
  if (headline) qs.set("headline", headline);

  try {
    const res = await fetch(`/api/reels/storyboard?${qs.toString()}`);
    if (!res.ok) return;
    const data = await res.json();
    currentReelsStoryboard = data.storyboard || null;
    const slides = currentReelsStoryboard?.slides || [];
    const ts = Date.now();
    currentReelsSlideUrls = slides.map((s, idx) => `${s.jpgUrl || s.pngUrl}&photoOffset=${reelsPerFrameOffsets[idx] || 0}&t=${ts}`);
    currentReelsRawUrls = slides.map((s, idx) => `${s.rawPhotoUrl || s.jpgUrl}&photoOffset=${reelsPerFrameOffsets[idx] || 0}&t=${ts}`);

    // ปรับอารมณ์เพลงอัตโนมัติตามเพจ (ถ้าผู้ใช้ยังไม่ได้เลือกเพลงเอง)
    const musicSel = document.getElementById("reelsMusicModeSelect");
    if (musicSel && !reelsCustomMp3File) {
      if (currentReelsStoryboard?.niche === "pet") musicSel.value = "cozy";
      else if (currentReelsStoryboard?.niche === "construction") musicSel.value = "upbeat";
      else musicSel.value = "luxury";
    }

    grid.innerHTML = slides
      .map((s, idx) => {
        const imgUrl = currentReelsSlideUrls[idx];
        const pngDl = `${s.pngUrl}&photoOffset=${reelsPerFrameOffsets[idx] || 0}&t=${ts}`;
        return `
          <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.12); border-radius:12px; overflow:hidden; display:flex; flex-direction:column;">
            <div style="aspect-ratio:9/16; background:#060b18; overflow:hidden;">
              <img class="reels-slide-img" data-slide-idx="${idx}" src="${imgUrl}" crossorigin="anonymous" alt="Slide ${s.index}" style="width:100%; height:100%; object-fit:cover; display:block;" />
            </div>
            <div style="padding:7px 8px; display:flex; flex-direction:column; gap:5px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
                <span style="font-size:11px; color:#f9a8d4; font-weight:600;">เฟรม ${s.index}/4</span>
                <a data-slide-dl="${idx}" href="${pngDl}" download="reels-slide-${s.index}.png" style="font-size:11px; color:#7dd3fc; text-decoration:none; font-weight:600;">⬇️ PNG</a>
              </div>
              <button type="button" class="btn-secondary btn-sm" style="width:100%; padding:4px 6px; font-size:11px; border-radius:7px;" onclick="handleSwapSingleReelSlide(${idx})">🔄 เปลี่ยนรูปเฟรมนี้</button>
            </div>
          </div>
        `;
      })
      .join("");

    const firstImgEl = grid.querySelector("img.reels-slide-img");
    if (firstImgEl) {
      const drawCover = () => {
        const canvas = document.getElementById("reelsMotionCanvas");
        if (canvas && firstImgEl.naturalWidth > 0) {
          const ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(firstImgEl, 0, 0, canvas.width, canvas.height);
        }
      };
      if (firstImgEl.complete && firstImgEl.naturalWidth > 0) drawCover();
      else firstImgEl.addEventListener("load", drawCover, { once: true });
    }
  } catch (err) {
    console.warn("refreshReelsStudioSlides error:", err.message);
  }
}

function loadCanvasImage(url, existingImgEl = null) {
  return new Promise((resolve, reject) => {
    if (existingImgEl && existingImgEl.complete && existingImgEl.naturalWidth > 0) {
      return resolve(existingImgEl);
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => reject(new Error("โหลดภาพสไลด์นานเกินไป กรุณากดลองใหม่อีกครั้ง")), 25000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error("โหลดภาพสไลด์ไม่สำเร็จ"));
    };
    img.src = url;
  });
}

// ==========================================
// 🎵 WEB AUDIO STUDIO MUSIC ENGINE + MP3 MIXER
// ==========================================
async function startReelsAudioTrack(mood, durationSec, customFile) {
  if (mood === "none" && !customFile) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  if (ctx.state === "suspended") {
    try { await ctx.resume(); } catch (e) {}
  }

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.45, ctx.currentTime + 0.6);
  master.gain.setValueAtTime(0.45, ctx.currentTime + Math.max(1, durationSec - 1.2));
  master.gain.linearRampToValueAtTime(0.001, ctx.currentTime + durationSec);

  const dest = ctx.createMediaStreamDestination();
  master.connect(dest);
  master.connect(ctx.destination);

  // 1) ถ้าผู้ใช้อัปโหลดไฟล์ MP3 เอง
  if (customFile) {
    try {
      const arrBuf = await customFile.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrBuf);
      const src = ctx.createBufferSource();
      src.buffer = decoded;
      src.loop = true;
      src.connect(master);
      src.start(ctx.currentTime);
      src.stop(ctx.currentTime + durationSec + 0.2);
      return {
        stream: dest.stream,
        stop: () => {
          try { src.stop(); } catch (e) {}
          try { ctx.close(); } catch (e) {}
        }
      };
    } catch (err) {
      console.warn("Custom MP3 decode fallback to built-in synth:", err.message);
    }
  }

  // 2) สร้างเสียงดนตรีระดับโฆษณาไร้ลิขสิทธิ์ 3 สไตล์ (Luxury Chill / Modern Upbeat / Cute Cozy)
  const now = ctx.currentTime;
  const playTone = (freq, start, dur, type = "sine", vol = 0.14) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  };

  if (mood === "cozy") {
    // น่ารักละมุนสไตล์คาเฟ่/สัตว์เลี้ยง (C Major Pentatonic Music-box + Warm Pad)
    const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 880.0, 783.99, 659.25, 523.25, 587.33, 659.25];
    const chords = [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66]
    ];
    for (let bar = 0; bar < 4; bar++) {
      const t0 = now + bar * 2.8;
      chords[bar % 4].forEach((f) => playTone(f, t0, 2.7, "triangle", 0.09));
      for (let step = 0; step < 8; step++) {
        const nf = notes[(bar * 3 + step) % notes.length];
        playTone(nf, t0 + step * 0.35, 0.45, "sine", 0.11);
      }
    }
  } else if (mood === "upbeat") {
    // สนุกทันสมัยสไตล์โฆษณาโปรโมชัน (Modern Pluck + Soft Sub Kick)
    const bass = [110.0, 146.83, 130.81, 164.81];
    const arp = [440, 523.25, 659.25, 783.99, 659.25, 523.25];
    for (let beat = 0; beat < Math.ceil(durationSec * 2.1); beat++) {
      const t = now + beat * 0.46;
      const bFreq = bass[Math.floor(beat / 4) % bass.length];
      if (beat % 2 === 0) playTone(bFreq, t, 0.32, "triangle", 0.22);
      playTone(arp[beat % arp.length], t, 0.24, "sine", 0.11);
      playTone(arp[(beat + 2) % arp.length] * 0.5, t + 0.23, 0.2, "triangle", 0.08);
    }
  } else {
    // Luxury Architectural Lounge (Warm Maj7 Rhodes Chords + Deep Warm Sub)
    const chords = [
      [130.81, 261.63, 329.63, 392.0, 493.88], // Cmaj7
      [110.0, 220.0, 261.63, 329.63, 392.0],   // Am7
      [174.61, 220.0, 261.63, 329.63, 440.0],  // Fmaj7
      [146.83, 246.94, 293.66, 392.0, 440.0]   // G6
    ];
    for (let bar = 0; bar < 4; bar++) {
      const t0 = now + bar * 2.85;
      const ch = chords[bar % chords.length];
      ch.forEach((f, idx) => {
        playTone(f, t0 + idx * 0.05, 2.8, idx === 0 ? "sine" : "triangle", idx === 0 ? 0.16 : 0.085);
      });
      // Delicate high piano shimmer
      playTone(ch[ch.length - 1] * 2, t0 + 0.7, 1.2, "sine", 0.055);
      playTone(ch[ch.length - 2] * 2, t0 + 1.5, 1.1, "sine", 0.05);
    }
  }

  return {
    stream: dest.stream,
    stop: () => {
      try { ctx.close(); } catch (e) {}
    }
  };
}

// ==========================================
// ✨ KINETIC TYPOGRAPHY & LAYERED CINEMATIC HELPERS
// ==========================================
function easeOutCubic(x) {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapCanvasThaiLines(ctx, text, maxWidth, maxLines = 3) {
  const clean = String(text || "").replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, "").trim();
  if (!clean) return [];
  let words = [];
  try {
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      words = [...new Intl.Segmenter("th", { granularity: "word" }).segment(clean)].map((s) => s.segment);
    } else {
      words = clean.split(/(\s+)/);
    }
  } catch (e) {
    words = clean.split(/(\s+)/);
  }
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur + w;
    if (ctx.measureText(test.trim()).width <= maxWidth || !cur.trim()) {
      cur = test;
    } else {
      lines.push(cur.trim());
      cur = w.trimStart();
      if (lines.length >= maxLines) break;
    }
  }
  if (cur.trim() && lines.length < maxLines) lines.push(cur.trim());
  return lines;
}

function drawCoverCinematicPhoto(ctx, img, W, H, sceneIdx, localT) {
  if (!img || !img.naturalWidth) return;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = W / H;
  let baseW, baseH;
  if (imgRatio > canvasRatio) {
    baseH = H;
    baseW = H * imgRatio;
  } else {
    baseW = W;
    baseH = W / imgRatio;
  }

  // Alternating cinematic camera moves per scene
  let scale = 1.04 + localT * 0.08;
  let panX = 0;
  let panY = 0;
  if (sceneIdx === 1) {
    scale = 1.12;
    panX = (localT - 0.5) * 44;
  } else if (sceneIdx === 2) {
    scale = 1.12 - localT * 0.07;
    panX = (0.5 - localT) * 38;
  } else if (sceneIdx === 3) {
    scale = 1.03 + localT * 0.09;
    panY = -localT * 22;
  }

  const dw = baseW * scale;
  const dh = baseH * scale;
  const dx = (W - dw) / 2 + panX;
  const dy = (H - dh) / 2 + panY;
  ctx.drawImage(img, dx, dy, dw, dh);
}

const BOKEH_PARTICLES = Array.from({ length: 14 }, (_, i) => ({
  x: ((i * 73 + 41) % 100) / 100,
  y: ((i * 37 + 19) % 100) / 100,
  r: 4 + (i % 5) * 4,
  speed: 0.04 + (i % 4) * 0.02,
  phase: i * 1.1
}));

function drawKineticReelsFrame(ctx, W, H, { storyboard, rawImages, logoImg, elapsed, slideDurationMs, fadeMs, totalDurationMs }) {
  const slides = storyboard?.slides || [];
  const accent = storyboard?.accentColor || "#d4af37";
  const brandName = storyboard?.brandName || "KPN Studio";
  const sceneIdx = Math.min(rawImages.length - 1, Math.floor(elapsed / slideDurationMs));
  const localMs = elapsed % slideDurationMs;
  const localT = Math.min(1, localMs / slideDurationMs);
  const slide = slides[sceneIdx] || slides[0] || {};

  // 1. Layer 1: Full-Bleed Cinematic Moving Background Photo + Smooth Crossfade
  ctx.clearRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  drawCoverCinematicPhoto(ctx, rawImages[sceneIdx], W, H, sceneIdx, localT);

  const timeLeft = slideDurationMs - localMs;
  if (timeLeft < fadeMs && sceneIdx < rawImages.length - 1) {
    ctx.globalAlpha = Math.max(0, Math.min(1, 1 - timeLeft / fadeMs));
    drawCoverCinematicPhoto(ctx, rawImages[sceneIdx + 1], W, H, sceneIdx + 1, 0);
    ctx.globalAlpha = 1;
  }

  // 2. Layer 2: Silky Editorial Vignette (80% photo stays crisp & clear!)
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "rgba(5,9,20,0.62)");
  grad.addColorStop(0.24, "rgba(5,9,20,0.06)");
  grad.addColorStop(0.55, "rgba(5,9,20,0.12)");
  grad.addColorStop(0.8, "rgba(5,9,20,0.68)");
  grad.addColorStop(1, "rgba(5,9,20,0.94)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 3. Layer 3: Subtle Floating Gold Bokeh Shimmer
  const secTotal = elapsed / 1000;
  for (const p of BOKEH_PARTICLES) {
    const px = p.x * W + Math.sin(secTotal * 1.1 + p.phase) * 18;
    const py = (((p.y - secTotal * p.speed) % 1) + 1) % 1 * H;
    const alpha = 0.08 + 0.1 * (0.5 + 0.5 * Math.sin(secTotal * 2.2 + p.phase));
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(247, 220, 136, ${alpha.toFixed(3)})`;
    ctx.fill();
  }

  // 4. Layer 4: Smooth Live Story Progress Bar (Top)
  const barGap = 10;
  const barPad = 28;
  const segW = (W - barPad * 2 - barGap * 3) / 4;
  for (let i = 0; i < 4; i++) {
    const bx = barPad + i * (segW + barGap);
    drawRoundedRectPath(ctx, bx, 32, segW, 5, 2.5);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fill();
    const fillPct = i < sceneIdx ? 1 : i === sceneIdx ? localT : 0;
    if (fillPct > 0) {
      drawRoundedRectPath(ctx, bx, 32, Math.max(5, segW * fillPct), 5, 2.5);
      ctx.fillStyle = accent;
      ctx.fill();
    }
  }

  // 5. Layer 5: Floating Circular Page Logo + Brand Name
  const logoCx = 62;
  const logoCy = 86;
  ctx.save();
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, 28, 0, Math.PI * 2);
  ctx.fillStyle = "#0b132b";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = accent;
  ctx.stroke();
  if (logoImg && logoImg.naturalWidth > 0) {
    ctx.clip();
    ctx.drawImage(logoImg, logoCx - 26, logoCy - 26, 52, 52);
  } else {
    ctx.fillStyle = accent;
    ctx.font = "700 18px Prompt, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(brandName.slice(0, 3), logoCx, logoCy + 1);
  }
  ctx.restore();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(0,0,0,0.65)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 22px Prompt, sans-serif";
  ctx.fillText(brandName.slice(0, 32), 104, 83);
  ctx.fillStyle = accent;
  ctx.font = "600 15px Prompt, sans-serif";
  ctx.fillText(slide.badge || `0${sceneIdx + 1} / 04`, 104, 105);
  ctx.shadowBlur = 0;

  // 6. Layer 6: TRUE KINETIC ANIMATED THAI TYPOGRAPHY PER SCENE!
  const pPill = easeOutCubic((localT - 0.04) / 0.18);
  const pHead = easeOutCubic((localT - 0.12) / 0.22);
  const pSub = easeOutCubic((localT - 0.26) / 0.22);

  if (sceneIdx === 0) {
    // SCENE 1: Bold Full-Bleed Viral Hook + Expanding Gold Rule
    const kicker = String(slide.kicker || "โปรโมชันพิเศษ").replace(/[\u{1F000}-\u{1FFFF}]/gu, "").trim();
    ctx.save();
    ctx.globalAlpha = pPill;
    ctx.font = "700 20px Prompt, sans-serif";
    const pillW = Math.min(W - 88, ctx.measureText(kicker).width + 44);
    const pillY = 795 + (1 - pPill) * 26;
    drawRoundedRectPath(ctx, 44, pillY, pillW, 44, 22);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = "#0b132b";
    ctx.fillText(kicker, 66, pillY + 29);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = pHead;
    ctx.font = "700 48px Prompt, sans-serif";
    const hLines = wrapCanvasThaiLines(ctx, slide.title, W - 88, 3);
    ctx.shadowColor = "rgba(0,0,0,0.75)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#ffffff";
    hLines.forEach((line, i) => {
      const liProg = easeOutCubic((localT - (0.12 + i * 0.08)) / 0.2);
      ctx.globalAlpha = liProg;
      ctx.fillText(line, 44, 902 + i * 62 + (1 - liProg) * 34);
    });
    ctx.restore();

    // Expanding Gold Editorial Rule
    const ruleProg = easeOutCubic((localT - 0.24) / 0.2);
    const ruleY = 902 + Math.max(1, hLines.length) * 62 + 8;
    drawRoundedRectPath(ctx, 44, ruleY, Math.max(4, 130 * ruleProg), 5, 2.5);
    ctx.fillStyle = accent;
    ctx.fill();

    // Subtitle
    ctx.save();
    ctx.globalAlpha = pSub;
    ctx.font = "600 24px Prompt, sans-serif";
    const subLines = wrapCanvasThaiLines(ctx, slide.subtitle, W - 88, 2);
    ctx.fillStyle = "#fde68a";
    subLines.forEach((l, i) => ctx.fillText(l, 44, ruleY + 42 + i * 34 + (1 - pSub) * 18));
    ctx.restore();
  } else if (sceneIdx === 1) {
    // SCENE 2: Floating Glass Proof Card
    ctx.save();
    ctx.globalAlpha = pPill;
    const cardY = 855 + (1 - pPill) * 40;
    drawRoundedRectPath(ctx, 32, cardY, W - 64, 340, 28);
    ctx.fillStyle = "rgba(8,14,30,0.58)";
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.stroke();

    drawRoundedRectPath(ctx, 56, cardY + 26, 220, 36, 18);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = "#0b132b";
    ctx.font = "700 18px Prompt, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ผลงานจริง • รีวิวจริง", 166, cardY + 50);

    ctx.textAlign = "left";
    ctx.globalAlpha = pHead;
    ctx.font = "700 40px Prompt, sans-serif";
    const tLines = wrapCanvasThaiLines(ctx, slide.title, W - 112, 2);
    ctx.fillStyle = "#ffffff";
    tLines.forEach((l, i) => ctx.fillText(l, 56, cardY + 114 + i * 52));

    ctx.globalAlpha = pSub;
    ctx.font = "400 23px Prompt, sans-serif";
    const sLines = wrapCanvasThaiLines(ctx, slide.subtitle, W - 112, 3);
    ctx.fillStyle = "#e2e8f0";
    sLines.forEach((l, i) => ctx.fillText(l, 56, cardY + 114 + tLines.length * 52 + 16 + i * 34));
    ctx.restore();
  } else if (sceneIdx === 2) {
    // SCENE 3: 3 Sequential Sliding Glassmorphic Checkmark Cards!
    ctx.save();
    ctx.globalAlpha = pPill;
    ctx.font = "700 38px Prompt, sans-serif";
    ctx.shadowColor = "rgba(0,0,0,0.7)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#ffffff";
    const tLines = wrapCanvasThaiLines(ctx, slide.title, W - 80, 2);
    tLines.forEach((l, i) => ctx.fillText(l, 40, 770 + i * 48 + (1 - pPill) * 20));
    ctx.shadowBlur = 0;

    const baseCardY = 770 + tLines.length * 48 + 20;
    const bullets = (slide.bullets || []).slice(0, 3);
    bullets.forEach((b, idx) => {
      const bProg = easeOutCubic((localT - (0.14 + idx * 0.16)) / 0.22);
      ctx.save();
      ctx.globalAlpha = bProg;
      const offsetX = (1 - bProg) * -70;
      const y = baseCardY + idx * 94;
      drawRoundedRectPath(ctx, 36 + offsetX, y, W - 72, 80, 20);
      ctx.fillStyle = "rgba(8,14,30,0.66)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(255,255,255,0.24)";
      ctx.stroke();

      // Gold checkmark circle
      ctx.beginPath();
      ctx.arc(76 + offsetX, y + 40, 18, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(68 + offsetX, y + 40);
      ctx.lineTo(74 + offsetX, y + 46);
      ctx.lineTo(85 + offsetX, y + 34);
      ctx.strokeStyle = "#0b132b";
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.stroke();

      ctx.font = "600 20px Prompt, sans-serif";
      ctx.fillStyle = "#ffffff";
      const blines = wrapCanvasThaiLines(ctx, b, W - 165, 2);
      blines.forEach((bl, li) => {
        ctx.fillText(bl, 108 + offsetX, y + (blines.length === 1 ? 47 : 34 + li * 26));
      });
      ctx.restore();
    });
    ctx.restore();
  } else {
    // SCENE 4: Pulsing Gold Commercial CTA Closer with Shimmer Sweep!
    ctx.save();
    ctx.globalAlpha = pPill;
    const cardY = 735 + (1 - pPill) * 40;
    drawRoundedRectPath(ctx, 34, cardY, W - 68, 465, 32);
    ctx.fillStyle = "rgba(8,14,30,0.66)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.stroke();

    // Top kicker pill
    const kicker = String(slide.kicker || "สิทธิ์มีจำนวนจำกัด").replace(/[\u{1F000}-\u{1FFFF}]/gu, "").trim();
    ctx.font = "700 19px Prompt, sans-serif";
    const kw = Math.min(W - 140, ctx.measureText(kicker).width + 50);
    drawRoundedRectPath(ctx, (W - kw) / 2, cardY + 32, kw, 40, 20);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = "#0b132b";
    ctx.textAlign = "center";
    ctx.fillText(kicker, W / 2, cardY + 59);

    // Big headline
    ctx.globalAlpha = pHead;
    ctx.font = "700 42px Prompt, sans-serif";
    ctx.fillStyle = "#ffffff";
    const hLines = wrapCanvasThaiLines(ctx, slide.title, W - 120, 2);
    hLines.forEach((l, i) => ctx.fillText(l, W / 2, cardY + 138 + i * 54));

    // Pulsing CTA Button + Animated Light Sheen
    const pulse = 1 + 0.028 * Math.sin(secTotal * 6);
    const btnW = (W - 128) * pulse;
    const btnH = 78 * pulse;
    const btnX = (W - btnW) / 2;
    const btnY = cardY + 258 - (btnH - 78) / 2;
    ctx.save();
    drawRoundedRectPath(ctx, btnX, btnY, btnW, btnH, 39);
    const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY);
    btnGrad.addColorStop(0, accent);
    btnGrad.addColorStop(1, "#f7dc88");
    ctx.fillStyle = btnGrad;
    ctx.fill();
    ctx.clip();
    // Diagonal white shimmer sweep across CTA button
    const sweepX = btnX - 120 + ((localT * 1.8) % 1) * (btnW + 240);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.moveTo(sweepX, btnY);
    ctx.lineTo(sweepX + 55, btnY);
    ctx.lineTo(sweepX + 20, btnY + btnH);
    ctx.lineTo(sweepX - 35, btnY + btnH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#0b132b";
    ctx.font = "700 25px Prompt, sans-serif";
    ctx.textAlign = "center";
    const ctaClean = String(slide.cta || "ทักแชทประเมินราคาฟรี").replace(/[\u{1F000}-\u{1FFFF}]/gu, "").trim();
    ctx.fillText(ctaClean, W / 2, cardY + 306);

    // Contact Info
    const contact = [slide.phone ? `โทร: ${slide.phone}` : "", slide.line ? `LINE: ${slide.line}` : ""].filter(Boolean).join("  |  ");
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 22px Prompt, sans-serif";
    ctx.fillText(contact || "ทักแชทหน้าเพจได้ตลอด 24 ชม.", W / 2, cardY + 388);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "400 17px Prompt, sans-serif";
    ctx.fillText("กดลิงก์ในคอมเมนต์แรก หรือ Bio เพื่อคำนวณราคาฟรี 30 วิ", W / 2, cardY + 428);
    ctx.restore();
  }
}

function createBestMediaRecorder(stream) {
  const hasAudio = stream && stream.getAudioTracks && stream.getAudioTracks().length > 0;
  const candidates = hasAudio
    ? ["video/webm;codecs=vp8,opus", "video/webm;codecs=vp9,opus", "video/webm", "video/mp4"]
    : ["video/webm;codecs=vp8", "video/webm;codecs=vp9", "video/webm", "video/mp4"];
  for (const mime of candidates) {
    try {
      if (typeof MediaRecorder.isTypeSupported === "function" && MediaRecorder.isTypeSupported(mime)) {
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3200000 });
        return { recorder: rec, mimeType: mime };
      }
    } catch (e) {}
  }
  const rec = new MediaRecorder(stream);
  return { recorder: rec, mimeType: rec.mimeType || "video/webm" };
}

async function handlePlayReelsPreview(recordAndDownload = false) {
  if (reelsAnimRunning) return;
  const canvas = document.getElementById("reelsMotionCanvas");
  const overlay = document.getElementById("reelsStatusOverlay");
  const dlLink = document.getElementById("reelsDownloadVideoLink");
  const videoPlayer = document.getElementById("reelsRecordedVideoPlayer");
  const playBtn = document.getElementById("btnPlayReelsPreview");
  const expBtn = document.getElementById("btnExportReelsVideo");
  if (!canvas) return;

  if (!currentReelsRawUrls || currentReelsRawUrls.length === 0 || !currentReelsStoryboard) {
    await refreshReelsStudioSlides();
  }
  if (!currentReelsRawUrls || currentReelsRawUrls.length === 0) {
    showToast("⚠️ ยังไม่มีสไลด์ 9:16 กรุณากดรีเฟรชสไลด์ก่อนครับ");
    return;
  }

  reelsAnimRunning = true;
  if (playBtn) playBtn.disabled = true;
  if (expBtn) expBtn.disabled = true;
  if (dlLink) dlLink.classList.add("hidden");
  if (videoPlayer) videoPlayer.classList.add("hidden");
  if (overlay) overlay.textContent = "⏳ กำลังโหลดภาพพื้นหลัง 8K + ฟอนต์ + เพลงประกอบ...";

  let audioEngine = null;
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    // โหลดภาพพื้นหลังคลีนๆ (ไม่มีตัวหนังสือแปะ) เพื่อทำ Kinetic Motion แยกเลเยอร์!
    const rawImages = [];
    for (let i = 0; i < currentReelsRawUrls.length; i++) {
      if (overlay) overlay.textContent = `⏳ เตรียมฉากภาพยนตร์ ${i + 1}/${currentReelsRawUrls.length}...`;
      const img = await loadCanvasImage(currentReelsRawUrls[i]);
      rawImages.push(img);
    }

    let logoImg = null;
    if (currentReelsStoryboard?.logoUrl) {
      try { logoImg = await loadCanvasImage(currentReelsStoryboard.logoUrl); } catch (e) {}
    }

    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const slideDurationMs = 2850;
    const fadeMs = 420;
    const totalDurationMs = rawImages.length * slideDurationMs;
    const totalDurationSec = totalDurationMs / 1000;

    // เริ่มเครื่องเล่นเพลงประกอบ (Luxury / Upbeat / Cozy / Custom MP3)
    const musicMood = document.getElementById("reelsMusicModeSelect")?.value || "luxury";
    try {
      audioEngine = await startReelsAudioTrack(musicMood, totalDurationSec, reelsCustomMp3File);
    } catch (ae) {
      console.warn("Audio synth skipped:", ae.message);
    }

    // วาดเฟรมแรกก่อนเริ่มอัดเสมอ
    drawKineticReelsFrame(ctx, W, H, {
      storyboard: currentReelsStoryboard,
      rawImages,
      logoImg,
      elapsed: 0,
      slideDurationMs,
      fadeMs,
      totalDurationMs
    });

    let recorder = null;
    let chosenMime = "video/webm";
    const chunks = [];

    if (recordAndDownload) {
      if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") {
        throw new Error("เบราว์เซอร์นี้ไม่รองรับการเรนเดอร์วิดีโอ (แนะนำเปิดด้วย Chrome หรือ Edge)");
      }
      const videoStream = canvas.captureStream(30);
      const combinedTracks = [...videoStream.getVideoTracks()];
      if (audioEngine?.stream) {
        combinedTracks.push(...audioEngine.stream.getAudioTracks());
      }
      const combinedStream = new MediaStream(combinedTracks);
      const created = createBestMediaRecorder(combinedStream);
      recorder = created.recorder;
      chosenMime = created.mimeType;
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.start(250);
      showToast("🎬 กำลังเรนเดอร์คลิป Kinetic Motion + เพลงประกอบ (11.4 วิ)...");
    }

    const startTime = performance.now();

    await new Promise((resolve) => {
      const iv = setInterval(() => {
        const elapsed = performance.now() - startTime;
        if (elapsed >= totalDurationMs) {
          clearInterval(iv);
          resolve();
          return;
        }
        drawKineticReelsFrame(ctx, W, H, {
          storyboard: currentReelsStoryboard,
          rawImages,
          logoImg,
          elapsed,
          slideDurationMs,
          fadeMs,
          totalDurationMs
        });

        if (overlay) {
          const sec = (elapsed / 1000).toFixed(1);
          const idx = Math.min(rawImages.length, Math.floor(elapsed / slideDurationMs) + 1);
          overlay.textContent = recordAndDownload
            ? `🔴 เรนเดอร์ Kinetic + เสียง... ${sec}s / ${totalDurationSec.toFixed(0)}s`
            : `▶️ พรีวิว Kinetic Reels (${idx}/4) • ${sec}s`;
        }
      }, 33);
    });

    if (audioEngine) {
      audioEngine.stop();
      audioEngine = null;
    }

    if (recorder) {
      await new Promise((resolve) => {
        recorder.onstop = resolve;
        try {
          if (recorder.state === "recording") {
            if (typeof recorder.requestData === "function") recorder.requestData();
            recorder.stop();
          } else {
            resolve();
          }
        } catch (e) {
          resolve();
        }
      });

      const blob = new Blob(chunks, { type: chosenMime });
      if (blob.size < 1000) {
        throw new Error("เบราว์เซอร์อัดไฟล์วิดีโอไม่ได้ (ได้ 0 ไบต์) แนะนำเปิดผ่าน Google Chrome / Edge ครับ");
      }

      if (lastReelsBlobUrl) URL.revokeObjectURL(lastReelsBlobUrl);
      const blobUrl = URL.createObjectURL(blob);
      lastReelsBlobUrl = blobUrl;

      const ext = chosenMime.includes("mp4") ? "mp4" : "webm";
      const fileName = `kpn-kinetic-reels-${Date.now()}.${ext}`;
      const sizeMb = (blob.size / (1024 * 1024)).toFixed(2);

      if (dlLink) {
        dlLink.href = blobUrl;
        dlLink.download = fileName;
        dlLink.textContent = `⬇️ กดบันทึกคลิป Kinetic+เพลง (${sizeMb} MB • .${ext})`;
        dlLink.classList.remove("hidden");
      }
      if (videoPlayer) {
        videoPlayer.src = blobUrl;
        videoPlayer.classList.remove("hidden");
      }

      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = fileName;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 1500);

      if (overlay) overlay.textContent = `✅ เสร็จแล้ว (${sizeMb} MB พร้อมเสียงเพลง)! กดปุ่มสีส้มด้านล่างถ้าไม่เด้งโหลด`;
      showToast(`✅ เรนเดอร์คลิป Kinetic Motion + เพลงเสร็จแล้ว (${sizeMb} MB)!`);
    } else if (overlay) {
      overlay.textContent = "✅ จบพรีวิว Kinetic Reels — กด '🎬 เรนเดอร์ & ดาวน์โหลดคลิป' ได้เลย!";
    }
  } catch (err) {
    if (audioEngine) audioEngine.stop();
    if (overlay) overlay.textContent = "❌ " + err.message;
    showToast("❌ " + err.message);
  } finally {
    reelsAnimRunning = false;
    if (playBtn) playBtn.disabled = false;
    if (expBtn) expBtn.disabled = false;
  }
}

// ==========================================
// 🤖 24/7 GEMINI LINE AI SALES CLOSER
// ==========================================
async function handleToggleLineAiCloser(enabled) {
  try {
    const res = await fetch("/api/line/ai-closer/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: Boolean(enabled) })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "อัปเดตไม่สำเร็จ");
    if (data.settings) appState.settings = data.settings;
    showToast(enabled ? "✅ เปิด AI พนักงานขายตอบลูกค้า LINE OA 24 ชม. แล้ว!" : "⏸️ ปิด AI ตอบลูกค้า LINE OA ชั่วคราวแล้ว");
  } catch (err) {
    showToast("❌ " + err.message);
  }
}

async function handleTestLineAiCloser() {
  const input = document.getElementById("lineCloserTestInput");
  const out = document.getElementById("lineCloserTestResult");
  const btn = document.getElementById("btnTestLineCloser");
  const msg = (input?.value || "").trim() || "อยากสร้างบ้านงบ 1 ล้านที่ลำพูน กู้ธนาคารได้ไหม เบอร์ 089-123-4567";

  if (btn) {
    btn.disabled = true;
    btn.textContent = "⏳ AI กำลังตอบลูกค้า...";
  }
  if (out) {
    out.style.display = "block";
    out.textContent = "🤖 AI น้องเอมี่ (Gemini 3.5 Flash) กำลังวิเคราะห์คำถามลูกค้า...";
  }
  try {
    const res = await fetch("/api/line/ai-closer/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: msg, sessionId: "web_sim_test" })
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || "ทดสอบไม่สำเร็จ");
    if (out) {
      const badges = [
        `🧠 สมองที่ใช้: ${data.model || data.provider}`,
        `📁 เพจที่ตรงคำถาม: ${data.matchedBrand?.brandName || "-"}`,
        data.extractedPhone ? `📞 ดักเบอร์โทรได้อัตโนมัติ: ${data.extractedPhone} (บันทึกลง CRM ทันที!)` : "",
        data.isHotLead ? `🔥 สถานะ: ลูกค้าสนใจสูง (Hot Lead)` : ""
      ]
        .filter(Boolean)
        .join("  |  ");
      out.innerHTML = `<div style="font-size:11.5px; color:#6ee7b7; margin-bottom:8px; padding-bottom:6px; border-bottom:1px solid rgba(255,255,255,0.1);">${escapeHtml(badges)}</div><div>${escapeHtml(data.replyText)}</div>`;
    }
  } catch (err) {
    if (out) out.textContent = "❌ " + err.message;
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "🧪 ทดสอบคุยกับ AI น้องเอมี่";
    }
  }
}
