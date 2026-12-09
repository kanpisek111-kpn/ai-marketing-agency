// src/pageAnalyzer.js
// ระบบวิเคราะห์เพจ Facebook เชิงลึกจากข้อมูลจริง (Facebook Graph API + Public Meta Fallback)
// ดึงยอดผู้ติดตาม, การเคลื่อนไหวล่าสุด, โพสต์เก่า, หมวดหมู่, จุดขายจริง, เบอร์โทรจริง และจุดที่ควรปรับปรุงก่อนสร้างคอนเทนต์ทุกครั้ง

function decodeHtmlEntities(str = "") {
  return String(str)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractPhoneFromText(text = "") {
  const m = String(text).match(/(?:0[689]\d[\s-]?\d{3}[\s-]?\d{4}|\+66\d{9})/);
  return m ? m[0].replace(/^\+66/, "0") : "";
}

function daysBetween(isoDateStr) {
  if (!isoDateStr) return null;
  const d = new Date(isoDateStr);
  if (Number.isNaN(d.getTime())) return null;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24)));
}

async function fetchPublicFacebookPageMeta(fbUrl, pageId) {
  const targetUrl =
    fbUrl && fbUrl.startsWith("http")
      ? fbUrl
      : pageId
      ? `https://www.facebook.com/profile.php?id=${encodeURIComponent(pageId)}`
      : "";
  if (!targetUrl) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(targetUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    const ogDescMatch = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);

    const title = decodeHtmlEntities(titleMatch ? titleMatch[1] : "").replace(/\s*\|\s*Facebook.*$/i, "").trim();
    const metaDesc = decodeHtmlEntities(descMatch ? descMatch[1] : "").trim();
    const ogDesc = decodeHtmlEntities(ogDescMatch ? ogDescMatch[1] : "").trim();

    let followersEstimate = null;
    const folMatch = metaDesc.match(/ผู้ติดตาม\s*([\d,]+)\s*คน|([\d,]+)\s*followers/i);
    if (folMatch) {
      followersEstimate = parseInt((folMatch[1] || folMatch[2] || "0").replace(/,/g, ""), 10);
    }

    return {
      title,
      about: metaDesc || ogDesc,
      followersCount: followersEstimate
    };
  } catch (e) {
    return null;
  }
}

async function analyzeBrandPageDeeply(brandProfile = {}) {
  const brandName = brandProfile.brandName || "เพจธุรกิจของคุณ";
  const pageId = (brandProfile.fbPageId || "").trim();
  const token = (brandProfile.fbPageAccessToken || "").trim();

  let source = "profile_data";
  let liveProfile = null;
  let recentPosts = [];

  // 1. ดึงข้อมูลสดจาก Facebook Graph API (ถ้ามี Page ID + Token)
  if (pageId && token) {
    try {
      const fields = [
        "id",
        "name",
        "category",
        "about",
        "description",
        "fan_count",
        "followers_count",
        "talking_about_count",
        "phone",
        "website",
        "single_line_address"
      ].join(",");

      const [profRes, postsRes] = await Promise.all([
        fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}?fields=${fields}&access_token=${encodeURIComponent(token)}`),
        fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/published_posts?fields=message,created_time&limit=10&access_token=${encodeURIComponent(token)}`)
      ]);

      const profData = await profRes.json();
      if (profData && !profData.error && profData.id) {
        liveProfile = profData;
        source = "facebook_graph_api";
      }

      const postsData = await postsRes.json();
      if (postsData && !postsData.error && Array.isArray(postsData.data)) {
        recentPosts = postsData.data.map((p) => ({
          createdAt: p.created_time || "",
          dateOnly: (p.created_time || "").slice(0, 10),
          daysAgo: daysBetween(p.created_time),
          message: (p.message || "").trim(),
          snippet: (p.message || "[โพสต์รูปภาพไม่มีข้อความ]").replace(/\s+/g, " ").slice(0, 120)
        }));
      }
    } catch (err) {
      console.warn("[PageAnalyzer] Graph API error:", err.message);
    }
  }

  // 2. Fallback: ดึงข้อมูลหน้าเพจสาธารณะ (กรณีเพจใหม่ยังไม่ได้ผูก Token เช่น บ้านรักน้องหมา)
  if (!liveProfile) {
    const publicMeta = await fetchPublicFacebookPageMeta(brandProfile.fbUrl, pageId);
    if (publicMeta) {
      source = "facebook_public_meta";
      liveProfile = {
        id: pageId,
        name: publicMeta.title || brandName,
        about: publicMeta.about || brandProfile.commandDefault || "",
        followers_count: publicMeta.followersCount,
        fan_count: publicMeta.followersCount,
        talking_about_count: null,
        category: ""
      };
    }
  }

  const pageName = liveProfile?.name || brandName;
  const followers = liveProfile?.followers_count ?? liveProfile?.fan_count ?? null;
  const talkingAbout = liveProfile?.talking_about_count ?? null;
  const category = liveProfile?.category || "";
  const aboutText = [liveProfile?.about || "", liveProfile?.description || ""].filter(Boolean).join("\n").trim();
  const realPhone =
    (liveProfile?.phone ? String(liveProfile.phone).replace(/^\+66/, "0") : "") ||
    extractPhoneFromText(aboutText) ||
    brandProfile.contactPhone ||
    "";
  const address = liveProfile?.single_line_address || "";
  const website = liveProfile?.website || brandProfile.websiteUrl || "";

  // 3. วิเคราะห์สถานะเพจ (Stage, Activity, Strengths, Gaps, Recommended Strategy)
  let stageLabel = "เพจธุรกิจทั่วไป";
  let stageStrategy = "สร้างคอนเทนต์ให้ความรู้สลับรีวิวผลงานและโปรโมชันปิดการขาย";
  if (followers !== null) {
    if (followers < 100) {
      stageLabel = `เพจเปิดใหม่ (${followers.toLocaleString()} ผู้ติดตาม)`;
      stageStrategy = "โฟกัสสร้างความน่าเชื่อถือ + คอนเทนต์แชร์ง่าย/ให้ความรู้ + โชว์สินค้าจริง เพื่อปั้นฐานผู้ติดตามแรกให้ถึง 1,000 คน";
    } else if (followers < 2000) {
      stageLabel = `เพจกำลังเติบโต (${followers.toLocaleString()} ผู้ติดตาม)`;
      stageStrategy = "โฟกัสโพสต์แก้ Pain Point + รีวิวเคสจริง + Call-to-Action ชวนทักแชท/LINE เพื่อเปลี่ยนคนติดตามเป็นยอดขาย";
    } else {
      stageLabel = `เพจใหญ่ฐานแน่น (${followers.toLocaleString()} ผู้ติดตาม)`;
      stageStrategy = "โฟกัสปิดการขายตรงกลุ่ม + โปรโมชันจำกัดสิทธิ์/สินเชื่อ/รีวิวจริง + ดึงคนเก่ากลับมาทักแชทซ้ำ";
    }
  }

  const latestPost = recentPosts[0] || null;
  const daysSinceLastPost = latestPost ? latestPost.daysAgo : null;
  const textlessPostsCount = recentPosts.filter((p) => !p.message).length;

  const strengths = [];
  const gaps = [];

  if (followers !== null && followers >= 1000) {
    strengths.push(`มีฐานผู้ติดตามพร้อมขายสูงถึง ${followers.toLocaleString()} คน`);
  }
  if (aboutText) {
    strengths.push(`ข้อมูลหน้าเพจชัดเจน: "${aboutText.replace(/\s+/g, " ").slice(0, 95)}${aboutText.length > 95 ? "..." : ""}"`);
  }
  if (realPhone) {
    strengths.push(`มีเบอร์ติดต่อตรงของเพจ (${realPhone})`);
  }
  if (address) {
    strengths.push(`ระบุพิกัดหน้าร้าน/พื้นที่ชัดเจน (${address})`);
  }
  if (strengths.length === 0) {
    strengths.push(`มีจุดขายเฉพาะกลุ่มในแบรนด์ "${pageName}" พร้อมสร้างภาพจำใหม่`);
  }

  // ตรวจจุดอ่อน / จุดที่ต้องแก้ทันที
  if (source !== "facebook_graph_api") {
    gaps.push("ยังไม่ได้เชื่อมต่อสิทธิ์ Token ของเพจนี้ (ระบบอ่านจากข้อมูลสาธารณะ — ต้องเพิ่มสิทธิ์เพจนี้ใน Facebook Token เพื่อให้โพสต์ออโต้ได้)");
  }
  if (daysSinceLastPost === null && source === "facebook_graph_api") {
    gaps.push("เพจยังไม่มีประวัติโพสต์เลย — ต้องเริ่มลงโพสต์แนะนำตัวและสินค้าหลักทันทีเพื่อเปิดการมองเห็น");
  } else if (daysSinceLastPost !== null && daysSinceLastPost > 30) {
    gaps.push(`เพจร้างโพสต์มานาน ${daysSinceLastPost} วัน (ล่าสุด ${latestPost.dateOnly}) — ต้องทำโพสต์ปลุกการมองเห็น (Re-Engagement) ทันที`);
  }
  if (talkingAbout === 0 && followers !== null && followers >= 100) {
    gaps.push("ยอดการมีส่วนร่วมช่วงนี้เป็น 0 คน — ควรใส่คำถามชวนคอมเมนต์และภาพคุณภาพสูงหยุดนิ้ว");
  }
  if (textlessPostsCount >= 2) {
    gaps.push(`พบโพสต์เก่าแบบไม่มีแคปชัน ${textlessPostsCount} โพสต์ — ทำให้ลูกค้าไม่รู้ราคา/จุดขายและไม่ทักแชท`);
  }
  const lowerName = pageName.toLowerCase();
  if ((lowerName.includes("bag") || lowerName.includes("กระเป๋า")) && category.includes("ร้านอาหาร")) {
    gaps.push(`หมวดหมู่เพจตั้งผิดเป็น "${category}" — ควรแก้ในตั้งค่าเพจเป็น "ร้านกระเป๋า/ช้อปปิ้ง" เพื่อให้ Facebook นำส่งตรงกลุ่มลูกค้า!`);
  }
  if (!realPhone) {
    gaps.push("หน้าเพจยังไม่มีเบอร์โทรติดต่อ — ควรใส่ช่องทางทักแชท/LINE ชัดเจนทุกโพสต์");
  }
  if (!website) {
    gaps.push("ยังไม่ได้ผูกเว็บไซต์หรือลิงก์ LINE OA ไว้ในข้อมูลหน้าเพจ");
  }

  // ตรวจสอบหัวข้อโพสต์เก่าเพื่อเลี่ยงการโพสต์ซ้ำ
  const recentTopics = recentPosts
    .filter((p) => p.message)
    .slice(0, 4)
    .map((p) => `[${p.dateOnly}] ${p.snippet.slice(0, 75)}`);

  const postActivitySummary =
    daysSinceLastPost !== null
      ? `โพสต์ล่าสุดเมื่อ ${daysSinceLastPost} วันที่แล้ว (${latestPost.dateOnly})`
      : source === "facebook_graph_api"
      ? "ยังไม่มีโพสต์ในเพจ"
      : "อ่านข้อมูลจากหน้าเพจสาธารณะ";

  const summaryMarkdown = [
    `### 🔍 รายงานวิเคราะห์เพจเชิงลึก: ${pageName}`,
    `- **แหล่งข้อมูล:** ${source === "facebook_graph_api" ? "ดึงสดจาก Facebook Graph API ✅" : source === "facebook_public_meta" ? "ดึงสดจากหน้าเพจสาธารณะ 🌐" : "ข้อมูลโปรไฟล์ในระบบ"}`,
    `- **ระดับเพจ:** ${stageLabel}${category ? ` | หมวดหมู่: ${category}` : ""}`,
    `- **ความเคลื่อนไหว:** ${postActivitySummary}${talkingAbout !== null ? ` | คนพูดถึงช่วงนี้: ${talkingAbout} คน` : ""}`,
    `- **เบอร์โทรจริงของเพจ:** ${realPhone || "ยังไม่ได้ระบุ"}`,
    aboutText ? `- **ข้อมูลหน้าเพจ (About/Bio):** ${aboutText.replace(/\s+/g, " ").slice(0, 180)}` : "",
    `\n**✅ จุดแข็งของเพจนี้:**\n${strengths.map((s) => `- ${s}`).join("\n")}`,
    gaps.length > 0 ? `\n**⚠️ จุดที่พบปัญหา / ควรปรับปรุง:**\n${gaps.map((g) => `- ${g}`).join("\n")}` : "",
    recentTopics.length > 0 ? `\n**📜 โพสต์เก่าล่าสุด (ใช้เทียบเพื่อไม่ให้คิดซ้ำ):**\n${recentTopics.map((t) => `- ${t}`).join("\n")}` : "",
    `\n**🎯 กลยุทธ์ที่ AI เลือกใช้สำหรับโพสต์รอบนี้:**\n- ${stageStrategy}`
  ]
    .filter(Boolean)
    .join("\n");

  return {
    analyzedAt: new Date().toISOString(),
    source,
    pageId,
    pageName,
    category,
    followers,
    talkingAbout,
    realPhone,
    address,
    website,
    aboutText,
    stageLabel,
    stageStrategy,
    daysSinceLastPost,
    postActivitySummary,
    recentPostsCount: recentPosts.length,
    recentPosts: recentPosts.slice(0, 5),
    recentTopics,
    strengths,
    gaps,
    summaryMarkdown
  };
}

function formatDeepPageAnalysisLineMessage(analysis, chosenAngle = "") {
  if (!analysis) return "";
  const lines = [
    `🔍 [วิเคราะห์เพจเชิงลึกก่อนส่งงานตรวจ]`,
    `━━━━━━━━━━━━━━━━━━`,
    `📘 เพจ: ${analysis.pageName}`,
    `📊 สถานะ: ${analysis.stageLabel}${analysis.category ? ` (${analysis.category})` : ""}`,
    `🕒 ความเคลื่อนไหว: ${analysis.postActivitySummary}`,
    analysis.realPhone ? `📞 เบอร์ติดต่อจริงจากเพจ: ${analysis.realPhone}` : "",
    analysis.aboutText ? `📝 ข้อมูลหน้าเพจ: ${analysis.aboutText.replace(/\s+/g, " ").slice(0, 130)}` : "",
    ``,
    `✅ จุดแข็งที่ดึงมาขยี้:`,
    ...analysis.strengths.slice(0, 3).map((s) => `• ${s}`),
    ...(analysis.gaps.length > 0
      ? [``, `⚠️ จุดที่ตรวจพบ / ควรปรับปรุง:`, ...analysis.gaps.slice(0, 3).map((g) => `• ${g}`)]
      : []),
    ...(analysis.recentTopics.length > 0
      ? [``, `📜 โพสต์เก่าล่าสุด (เลี่ยงไม่ให้ซ้ำ):`, ...analysis.recentTopics.slice(0, 2).map((t) => `• ${t}`)]
      : []),
    ``,
    `🎯 กลยุทธ์รอบนี้:`,
    `• ${analysis.stageStrategy}`,
    chosenAngle ? `• หัวข้อที่เลือกทำ: "${chosenAngle}"` : "",
    `━━━━━━━━━━━━━━━━━━`,
    `👇 ดูรูปและแคปชันที่ออกแบบจากผลวิเคราะห์นี้ในการ์ดด้านล่างได้เลยครับ`
  ];
  return lines.filter((l) => l !== "").join("\n");
}

module.exports = {
  analyzeBrandPageDeeply,
  formatDeepPageAnalysisLineMessage
};
