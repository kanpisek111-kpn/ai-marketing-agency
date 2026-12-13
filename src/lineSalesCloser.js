// src/lineSalesCloser.js
// ระบบ AI พนักงานขายปิดการขายใน LINE OA อัตโนมัติ 24 ชม. (ขับเคลื่อนด้วย Google Gemini 3.5 Flash)
// - ตอบคำถามลูกค้าผ่าน LINE Reply API (ฟรี 100% ไม่กินโควตา 300 ข้อความ/เดือน!)
// - จดจำบทสนทนาของลูกค้าแต่ละคนได้ 8 ข้อความล่าสุด
// - ดักเบอร์โทร / ความสนใจสูง (บิ้วอิน / สร้างบ้าน / กู้สินเชื่อ / เตียงน้องหมา) บันทึกเข้า CRM อัตโนมัติ!

const { getLeadMagnetUrl } = require("./growthSuite");

const chatMemory = new Map(); // userId -> Array<{ role: "user"|"model", text: string }>
const MAX_MEMORY_USERS = 200;

function getUserHistory(userId) {
  if (!userId) return [];
  return chatMemory.get(userId) || [];
}

function appendUserHistory(userId, role, text) {
  if (!userId || !text) return;
  if (chatMemory.size > MAX_MEMORY_USERS && !chatMemory.has(userId)) {
    const firstKey = chatMemory.keys().next().value;
    chatMemory.delete(firstKey);
  }
  const list = chatMemory.get(userId) || [];
  list.push({ role, text: String(text).slice(0, 600) });
  chatMemory.set(userId, list.slice(-8));
}

function extractThaiPhone(text = "") {
  const m = String(text).match(/(?:0[689]\d[-.\s]?\d{3}[-.\s]?\d{4}|0[2-7]\d[-.\s]?\d{3}[-.\s]?\d{3,4})/);
  return m ? m[0].replace(/[\s.]/g, "") : "";
}

function detectMatchingBrand(userText = "", brandProfiles = []) {
  const lower = String(userText || "").toLowerCase();
  if (/(หมา|สุนัข|เบาะ|เตียงน้อง|สัตว์เลี้ยง|พุดเดิ้ล|ปอม|คอร์กี้|ชิวาวา|pet|dog)/i.test(lower)) {
    return (
      brandProfiles.find((b) => /น้องหมา|pet|dog/i.test(b.brandName || "")) ||
      brandProfiles[0]
    );
  }
  if (/(บิ้วอิน|built-in|builtin|ผนังทีวี|ครัว|ตู้เสื้อผ้า|walk-in|ตกแต่งภายใน|เฟอร์นิเจอร์)/i.test(lower)) {
    return (
      brandProfiles.find((b) => /บิ้วอิน/i.test(b.brandName || "")) ||
      brandProfiles[0]
    );
  }
  if (/(สร้างบ้าน|รีโนเวท|ต่อเติม|สินเชื่อ|ยื่นกู้|กู้บ้าน|ที่ดิน|แบบบ้าน|1\s*ล้าน|วิศวกร|construction)/i.test(lower)) {
    return (
      brandProfiles.find((b) => /สร้างบ้าน|construction/i.test(b.brandName || "")) ||
      brandProfiles[0]
    );
  }
  return brandProfiles[0] || {};
}

function isHotBuyingMessage(userText = "") {
  const lower = String(userText || "").toLowerCase();
  return /(สนใจ|ราคา|เท่าไหร่|ประเมิน|นัดวัด|ยื่นกู้|สินเชื่อ|สร้างบ้าน|บิ้วอิน|รีโนเวท|สั่งซื้อ|จองคิว|ขอแบบ|ติดต่อ|เบอร์|โทร|พิกัด|งบ)/i.test(lower);
}

function buildKnowledgePrompt(brandProfiles = [], baseUrl = "https://kpn-ai-marketing-agency.onrender.com") {
  const brandLines = (brandProfiles || []).map((b, idx) => {
    const kit = b.brandKit || {};
    const quoteUrl = getLeadMagnetUrl(b, baseUrl);
    return [
      `${idx + 1}. แบรนด์: ${b.brandName}`,
      `   - บริการ/สินค้า: ${b.commandDefault || b.productDefault || "-"}`,
      `   - จุดเด่น: ${(kit.bullets || []).join(" | ") || "-"}`,
      `   - โปรโมชันเด่น: ${kit.promoBadge || "-"} / ${kit.priceHighlight || "-"}`,
      `   - โทรติดต่อ: ${b.contactPhone || kit.footerPhone || "061-579-5630"}`,
      `   - ลิงก์คำนวณราคา/เช็กสิทธิ์ 30 วิ: ${quoteUrl}`
    ].join("\n");
  });

  return [
    `คุณคือ "น้องเอมี่" ที่ปรึกษาการขายมืออาชีพประจำ LINE OA ของกลุ่มธุรกิจ KPN เชียงใหม่-ภาคเหนือ (และแบรนด์ในเครือ)`,
    `บุคลิก: สุภาพ อบอุ่น เป็นกันเอง ตอบไว กระชับ เหมือนแอดมินมือโปรที่เก่งปิดการขายจริงๆ (ห้ามตอบยาวเป็นเรียงความ และห้ามใช้ Markdown เช่น ** หรือ ### เพราะใน LINE ไม่เรนเดอร์ Markdown)`,
    ``,
    `ข้อมูลธุรกิจและโปรโมชันจริงของเรา:`,
    ...brandLines,
    ``,
    `กติกาการตอบเพื่อปิดการขายให้ได้จริง:`,
    `1. ตอบคำถามลูกค้าให้ตรงประเด็นทันทีภายใน 4-7 บรรทัด อ่านง่ายบนมือถือ (ใช้อีโมจิพอเหมาะ)`,
    `2. ถามคำถามคัดกรองสั้นๆ 1-2 ข้อเพื่อให้ลูกค้าคุยต่อ (เช่น พื้นที่อำเภอไหน / อยากทำจุดไหน / มีที่ดินหรือยัง / พันธุ์น้องหมา)`,
    `3. แนบลิงก์คำนวณราคา/เช็กวงเงินกู้ 30 วิ ที่ตรงกับบริการที่ลูกค้าถามเสมอเมื่อลูกค้าถามเรื่องราคา งบ หรือสินเชื่อ`,
    `4. ถ้าลูกค้าดูสนใจ ให้ชวนทิ้ง "ชื่อ + เบอร์โทร" ไว้เพื่อนัดวัดหน้างาน/ปรึกษาวิศวกรฟรี หรือรับราคาโปรโมชัน`,
    `5. ห้ามแต่งราคาสุ่มสี่สุ่มห้าเกินจริง ให้บอกเป็นช่วงคร่าวๆ (เช่น บิ้วอินประเมินตามขนาดจริง ฟรีวัดหน้างาน+ฟรีแบบ 3D / สร้างบ้านเริ่มต้นงบไม่เกิน 1 ล้าน ช่วยยื่นกู้ฟรี) และเชิญส่งรูปหรือกดลิงก์คำนวณ`
  ].join("\n");
}

function buildSmartFallbackReply({ userText, matchedBrand, baseUrl }) {
  const name = matchedBrand?.brandName || "KPN เชียงใหม่";
  const phone = matchedBrand?.contactPhone || matchedBrand?.brandKit?.footerPhone || "061-579-5630";
  const quoteUrl = getLeadMagnetUrl(matchedBrand, baseUrl);
  const extractedPhone = extractThaiPhone(userText);

  if (extractedPhone) {
    return [
      `ได้รับเบอร์ติดต่อ ${extractedPhone} เรียบร้อยแล้วครับ 🙏✨`,
      `ทีมงาน ${name} บันทึกคิวไว้ให้แล้ว เดี๋ยวเจ้าหน้าที่รีบโทรกลับไปให้คำปรึกษาและประเมินราคาฟรีให้นะครับ`,
      `ระหว่างรอ สามารถกดดูงบประมาณเบื้องต้นได้ทันทีที่นี่ครับ 👇`,
      quoteUrl
    ].join("\n");
  }

  if (/น้องหมา|หมา|เตียง|เบาะ/i.test(userText)) {
    return [
      `สวัสดีค่า ยินดีต้อนรับสู่ ${name} นะคะ 🐶💕`,
      `เตียงน้องหมาของเราได้ครบชุดเบาะนุ่ม + หมอนเข้าชุด ดีไซน์มินิมอล นอนสบายรองรับข้อต่อน้องหมาเลยค่า`,
      `ไม่ทราบว่าน้องหมาพันธุ์อะไร และน้ำหนักประมาณกี่กิโลคะ? หรือกดเลือกไซส์ใน 10 วิ + รับราคาโปรเปิดตัวตรงนี้ได้เลยค่า 👇`,
      quoteUrl
    ].join("\n");
  }

  if (/สร้างบ้าน|รีโนเวท|กู้|สินเชื่อ|ที่ดิน/i.test(userText)) {
    return [
      `สวัสดีครับ ยินดีให้คำปรึกษาจาก ${name} ครับ 🏗️✨`,
      `เรารับสร้างบ้าน-รีโนเวท (มีแบบ 2 นอน 2 น้ำ งบไม่เกิน 1 ล้าน) พร้อมช่วยเดินเรื่องยื่นกู้ธนาคาร ฟรีออกแบบ + ฟรีขออนุญาตครับ`,
      `ไม่ทราบว่าลูกค้ามีที่ดินอยู่ที่อำเภอไหน และตั้งงบประมาณไว้คร่าวๆ เท่าไหร่ครับ?`,
      `🏦 กดเช็กวงเงินกู้ & ประเมินงบฟรี 30 วิ: ${quoteUrl}`,
      `📞 หรือฝากเบอร์โทรไว้ / โทรด่วน: ${phone}`
    ].join("\n");
  }

  return [
    `สวัสดีครับ ยินดีให้บริการจาก ${name} ครับ 🏠✨`,
    `เรารับออกแบบและทำบิ้วอิน (ผนังทีวี / ครัว / ตู้เสื้อผ้า) และงานสร้างบ้าน-รีโนเวท พร้อมฟรีวัดพื้นที่หน้างาน + ฟรีแบบ 3D ครับ`,
    `ลูกค้าสนใจทำจุดไหน และอยู่แถวไหนแจ้งได้เลยครับ หรือกดคำนวณราคาเบื้องต้นฟรี 30 วิ ได้ที่นี่ 👇`,
    quoteUrl,
    `📞 ฝากชื่อ+เบอร์โทรไว้ให้ทีมช่างติดต่อกลับได้เลยครับ (โทรด่วน: ${phone})`
  ].join("\n");
}

async function generateLineAiCloserReply({
  userId = "guest",
  userText = "",
  settings = {},
  brandProfiles = [],
  baseUrl = "https://kpn-ai-marketing-agency.onrender.com"
}) {
  const cleanText = String(userText || "").trim();
  const matchedBrand = detectMatchingBrand(cleanText, brandProfiles);
  const extractedPhone = extractThaiPhone(cleanText);
  const isHotLead = Boolean(extractedPhone) || isHotBuyingMessage(cleanText);

  const geminiKey = (settings?.apiKeys?.gemini || process.env.GEMINI_API_KEY || "").trim();
  const systemPrompt = buildKnowledgePrompt(brandProfiles, baseUrl);
  const history = getUserHistory(userId);

  let replyText = "";
  let provider = "smart-fallback";
  let model = "rule-based";

  if (geminiKey) {
    const requested = settings?.models?.gemini && settings.models.gemini !== "gemini-2.5-flash"
      ? settings.models.gemini
      : "gemini-3.5-flash";
    const candidates = [...new Set([requested, "gemini-3.5-flash", "gemini-3.5-flash-lite"])];

    const contents = [
      ...history.map((h) => ({
        role: h.role === "model" ? "model" : "user",
        parts: [{ text: h.text }]
      })),
      { role: "user", parts: [{ text: cleanText }] }
    ];

    for (const modelName of candidates) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 14000);
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 0.6,
              maxOutputTokens: 550
            }
          })
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const data = await res.json();
        const out = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("\n").trim();
        if (out) {
          replyText = out.replace(/\*\*/g, "").replace(/^#+\s*/gm, "").trim();
          provider = "gemini";
          model = modelName;
          break;
        }
      } catch (e) {
        console.warn(`[LineSalesCloser] Gemini ${modelName} error:`, e.message);
      }
    }
  }

  if (!replyText) {
    replyText = buildSmartFallbackReply({ userText: cleanText, matchedBrand, baseUrl });
  }

  appendUserHistory(userId, "user", cleanText);
  appendUserHistory(userId, "model", replyText);

  return {
    replyText,
    extractedPhone,
    isHotLead,
    matchedBrand,
    provider,
    model
  };
}

// ส่งตอบกลับลูกค้าทันทีผ่าน LINE Reply API (ฟรี 100% ไม่นับโควตารายเดือน!)
async function replyLineMessage({ channelAccessToken, replyToken, messages }) {
  const token = String(channelAccessToken || "").trim();
  if (!token || !replyToken) return { ok: false, error: "Missing token or replyToken" };

  const res = await fetch("https://api.line.me/v2/bot/message/reply", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      replyToken,
      messages: Array.isArray(messages) ? messages : [{ type: "text", text: String(messages || "").slice(0, 4900) }]
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    return { ok: false, status: res.status, error: errText };
  }
  return { ok: true };
}

// ดึงชื่อโปรไฟล์ลูกค้าใน LINE (เพื่อบันทึกชื่อจริงลง CRM)
async function fetchLineUserDisplayName({ channelAccessToken, userId }) {
  if (!channelAccessToken || !userId) return "";
  try {
    const res = await fetch(`https://api.line.me/v2/bot/profile/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${channelAccessToken}` }
    });
    if (!res.ok) return "";
    const data = await res.json();
    return data.displayName || "";
  } catch (e) {
    return "";
  }
}

module.exports = {
  generateLineAiCloserReply,
  replyLineMessage,
  fetchLineUserDisplayName,
  extractThaiPhone
};
