const { getLeadMagnetUrl } = require("./growthSuite");
// src/socialPublisher.js
// ระบบจัดการลิงก์เพจหลัก (FB / TikTok / IG / LINE / Web) และระบบสั่งโพสต์ลงเพจอัตโนมัติ (Social Auto-Publisher)

function parseSocialHandle(urlStr, platform) {
  if (!urlStr || !urlStr.trim()) return "";
  const clean = urlStr.trim();
  try {
    const u = new URL(clean.startsWith("http") ? clean : `https://${clean}`);
    if (platform === "facebook" && u.searchParams.get("id")) {
      return `ID:${u.searchParams.get("id")}`;
    }
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length > 0) {
      return parts[0].startsWith("@") ? parts[0] : `@${parts[0]}`;
    }
    return u.hostname;
  } catch (e) {
    return clean;
  }
}

// ดึงรหัสเพจ (Page ID) จากลิงก์ Facebook อัตโนมัติ เช่น https://www.facebook.com/profile.php?id=61594100912936
function extractFacebookPageIdFromUrl(fbUrl = "") {
  if (!fbUrl || typeof fbUrl !== "string") return "";
  const clean = fbUrl.trim();
  try {
    const u = new URL(clean.startsWith("http") ? clean : `https://${clean}`);
    const idParam = u.searchParams.get("id");
    if (idParam && /^\d+$/.test(idParam)) {
      return idParam;
    }
    const parts = u.pathname.split("/").filter(Boolean);
    const lastPart = parts[parts.length - 1] || "";
    if (/^\d{8,}$/.test(lastPart)) {
      return lastPart;
    }
    const dashMatch = lastPart.match(/-(\d{8,})$/);
    if (dashMatch) return dashMatch[1];
  } catch (e) {
    // ignore
  }
  return "";
}

// สกัดเฉพาะข้อความแคปชันโพสต์ขายของล้วนๆ (ตัดหัวข้อรายงาน Markdown ### และตารางสคริปต์ออก) เพื่อนำไปโพสต์ลงเพจจริง
function extractCleanPostCaption(rawOutput = "", brief = {}) {
  if (!rawOutput || typeof rawOutput !== "string") {
    return `🔥 ${brief.productName || "โปรโมชันพิเศษ"} — ${brief.commandText || brief.goal || "ทักแชทสอบถามได้เลยครับ"}`;
  }

  // ถ้ารายงานมีบล็อกโควต (> ...) ของโพสต์ที่ 1 ให้ดึงเฉพาะบล็อกโควตแรกมาเป็นแคปชันโพสต์จริง
  const lines = rawOutput.split("\n");
  const quoteLines = [];
  let inFirstQuoteBlock = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith(">")) {
      inFirstQuoteBlock = true;
      quoteLines.push(
        trimmed
          .replace(/^>\s?/, "")
          .replace(/\*\*/g, "")
      );
    } else if (inFirstQuoteBlock && trimmed === "---") {
      break;
    } else if (inFirstQuoteBlock && trimmed.startsWith("####")) {
      break;
    }
  }

  if (quoteLines.length >= 3) {
    return quoteLines.join("\n").trim();
  }

  // กรณี LLM เขียนแบบไม่มีเครื่องหมาย > ให้ตัดหัวข้อ ### และตารางออก
  const cleaned = lines
    .filter((l) => {
      const t = l.trim();
      if (t.startsWith("### ") || t.startsWith("#### ")) return false;
      if (t.startsWith("|") && t.endsWith("|")) return false;
      if (t === "---") return false;
      return true;
    })
    .join("\n")
    .replace(/\*\*/g, "")
    .trim();

  return cleaned || rawOutput;
}

// ดึงข้อมูลเบื้องต้นจากลิงก์เพจ/เว็บที่ผู้ใช้ใส่เข้ามา
async function inspectChannelLinks(brandProfile) {
  const autoPageId = extractFacebookPageIdFromUrl(brandProfile.fbUrl);
  const summary = {
    fbHandle: parseSocialHandle(brandProfile.fbUrl, "facebook"),
    detectedFbPageId: autoPageId || brandProfile.fbPageId || "",
    tiktokHandle: parseSocialHandle(brandProfile.tiktokUrl, "tiktok"),
    igHandle: parseSocialHandle(brandProfile.igUrl, "instagram"),
    lineHandle: brandProfile.lineUrl || "",
    websiteTitle: "",
    websiteDescription: ""
  };

  const targetUrl = brandProfile.websiteUrl || brandProfile.fbUrl || "";
  if (targetUrl && targetUrl.startsWith("http")) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(targetUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        },
        signal: controller.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const html = await res.text();
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
        if (titleMatch) summary.websiteTitle = titleMatch[1].trim();
        if (descMatch) summary.websiteDescription = descMatch[1].trim();
      }
    } catch (e) {
      // ข้ามกรณีเว็บปลายทางบล็อกบอท
    }
  }

  return summary;
}

// พยายามสลับ User Access Token เป็น Page Access Token ของเพจอัตโนมัติ
async function resolvePageAccessToken(pageId, token) {
  try {
    // 1. ลองดึงจาก /me/accounts ก่อนว่ามีเพจไหนตรงกับ pageId หรือมีเพจแรกไหม
    const accRes = await fetch(
      `https://graph.facebook.com/v19.0/me/accounts?fields=id,name,access_token&access_token=${encodeURIComponent(token)}`
    );
    const accData = await accRes.json();
    if (accData?.data && accData.data.length > 0) {
      const matched = accData.data.find((p) => String(p.id) === String(pageId)) || accData.data[0];
      if (matched && matched.access_token) {
        return {
          pageId: matched.id,
          pageName: matched.name,
          pageAccessToken: matched.access_token
        };
      }
    }

    // 2. ลองดึง access_token ของ pageId โดยตรง
    if (pageId) {
      const pageRes = await fetch(
        `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}?fields=id,name,access_token&access_token=${encodeURIComponent(token)}`
      );
      const pageData = await pageRes.json();
      if (pageData?.access_token) {
        return {
          pageId: pageData.id || pageId,
          pageName: pageData.name || "",
          pageAccessToken: pageData.access_token
        };
      }
    }
  } catch (e) {
    // ignore
  }
  return { pageId, pageAccessToken: token };
}

const { spawn } = require("child_process");

// คัดลอกแคปชันเข้า Windows Clipboard และเปิดหน้าเพจในเบราว์เซอร์ให้อัตโนมัติ (กรณีแอป FB ยังไม่ได้เปิด pages_manage_posts)
function triggerWindowsAssistedFacebookPost(pageId, message) {
  try {
    const pageUrl = `https://www.facebook.com/${encodeURIComponent(pageId)}`;
    const psScript = [
      `[Console]::InputEncoding = [System.Text.Encoding]::UTF8`,
      `$text = [Console]::In.ReadToEnd()`,
      `Set-Clipboard -Value $text`,
      `Start-Process "${pageUrl}"`
    ].join("; ");
    const child = spawn("powershell.exe", ["-NoProfile", "-WindowStyle", "Hidden", "-Command", psScript], {
      stdio: ["pipe", "ignore", "ignore"]
    });
    child.stdin.write(message, "utf8");
    child.stdin.end();
  } catch (e) {
    // ignore
  }
}

// แยกลิงก์ออกจากแคปชันหลักเพื่อหลบ Facebook Reach Penalty (-50%) แล้วเอาลิงก์ไปแปะใน "คอมเมนต์แรก" อัตโนมัติ!
function splitCaptionAndFirstComment(rawCaption = "", brandProfile = {}) {
  const lines = String(rawCaption || "").split("\n");
  const cleanCaptionLines = [];
  const extractedLinks = [];

  for (const line of lines) {
    if (/https?:\/\//i.test(line)) {
      extractedLinks.push(line.trim());
    } else {
      cleanCaptionLines.push(line);
    }
  }

  const quoteUrl = getLeadMagnetUrl(brandProfile);
  const lineUrl = (brandProfile?.lineUrl || "").trim();
  const phone = (brandProfile?.contactPhone || brandProfile?.brandKit?.footerPhone || "").trim();
  const fbUrl = (brandProfile?.fbUrl || "").trim();

  const cleanCaption = cleanCaptionLines.join("\n").replace(/\n{3,}/g, "\n\n").trim() || rawCaption;

  const firstCommentParts = [
    `👇 ช่องทางติดต่อ & ประเมินราคาฟรี (กดลิงก์ด้านล่างได้เลยครับ):`,
    quoteUrl ? `🧮 คำนวณราคา / เช็กสิทธิ์ฟรี 30 วิ: ${quoteUrl}` : "",
    lineUrl ? `💬 แอด LINE OA ด่วน: ${lineUrl}` : "",
    phone ? `📞 โทรสอบถามโดยตรง: ${phone}` : "",
    fbUrl ? `📘 ทัก Inbox เพจ: ${fbUrl}` : ""
  ].filter(Boolean);

  return {
    cleanCaptionNoLinks: cleanCaption,
    firstCommentText: firstCommentParts.join("\n")
  };
}

// โพสต์คอมเมนต์แรกใต้โพสต์ตัวเองอัตโนมัติ (Algorithm Hack: ดัน Reach เต็ม 100% + ดักเบอร์ลูกค้าในคอมเมนต์แรก)
async function postFirstCommentOnFacebook({ postId, pageAccessToken, commentText }) {
  if (!postId || !pageAccessToken || !commentText) return { ok: false };
  try {
    await new Promise((r) => setTimeout(r, 2200));
    const res = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(postId)}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: commentText,
        access_token: pageAccessToken
      })
    });
    const data = await res.json();
    return { ok: res.ok && Boolean(data.id), commentId: data.id || null };
  } catch (e) {
    console.warn("First comment warning:", e.message);
    return { ok: false };
  }
}

// อัปโหลดรูปแบบ Unpublished เพื่อนำไปประกอบเป็นอัลบั้ม Multi-Photo บน Facebook
async function uploadUnpublishedPhoto({ pageId, pageAccessToken, imageUrl }) {
  const res = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/photos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: imageUrl,
      published: false,
      access_token: pageAccessToken
    })
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.id || null;
}

// โพสต์ลงเพจ Facebook จริงผ่าน Graph API (Beast Mode: อัลบั้มหลายรูป + แคปชันไร้ลิงก์ดัน Reach + คอมเมนต์แรกปักลิงก์อัตโนมัติ!)
async function publishToFacebookPage({ pageId, pageAccessToken, message, link, imageUrl, extraImageUrls = [], brandProfile = {} }) {
  const resolved = await resolvePageAccessToken(pageId, pageAccessToken);
  const targetPageId = resolved.pageId || pageId;
  const targetToken = resolved.pageAccessToken || pageAccessToken;

  const { cleanCaptionNoLinks, firstCommentText } = splitCaptionAndFirstComment(message, brandProfile);
  const allImages = [imageUrl, ...(Array.isArray(extraImageUrls) ? extraImageUrls : [])]
    .filter((u, idx, arr) => u && u.startsWith("http") && arr.indexOf(u) === idx)
    .slice(0, 4);

  // 1. โหมดอัลบั้ม Multi-Photo (2-4 รูป: โปสเตอร์กราฟิก + ภาพผลงานจริง 8K) เพื่อดัน Reach ออร์แกนิกแรงสุด
  if (allImages.length >= 2) {
    try {
      const mediaIds = [];
      for (const imgUrl of allImages) {
        const fid = await uploadUnpublishedPhoto({ pageId: targetPageId, pageAccessToken: targetToken, imageUrl: imgUrl });
        if (fid) mediaIds.push({ media_fbid: fid });
      }

      if (mediaIds.length >= 2) {
        const albumRes = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(targetPageId)}/feed`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: cleanCaptionNoLinks,
            attached_media: mediaIds,
            access_token: targetToken
          })
        });
        if (albumRes.ok) {
          const albumData = await albumRes.json();
          const createdPostId = albumData.id;
          const cmRes = await postFirstCommentOnFacebook({
            postId: createdPostId,
            pageAccessToken: targetToken,
            commentText: firstCommentText
          });
          return {
            success: true,
            simulated: false,
            postId: createdPostId,
            firstCommentPosted: cmRes.ok,
            platform: "Facebook Page",
            targetUrl: `https://www.facebook.com/${targetPageId}`,
            message: `✅ โพสต์อัลบั้ม ${mediaIds.length} รูป${cmRes.ok ? " + แปะลิงก์คอมเมนต์แรกอัตโนมัติ (ดัน Reach เต็ม 100%)" : ""} สำเร็จ! (Post ID: ${createdPostId})`
          };
        }
      }
    } catch (albumErr) {
      console.warn("Multi-photo album fallback to single photo:", albumErr.message);
    }
  }

  // 2. โหมด Photo Post เดี่ยว + แปะลิงก์ในคอมเมนต์แรกอัตโนมัติ
  if (imageUrl && imageUrl.startsWith("http")) {
    try {
      const photoUrl = `https://graph.facebook.com/v19.0/${encodeURIComponent(targetPageId)}/photos`;
      const photoRes = await fetch(photoUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: imageUrl,
          caption: cleanCaptionNoLinks,
          access_token: targetToken
        })
      });

      if (photoRes.ok) {
        const photoData = await photoRes.json();
        const createdPostId = photoData.post_id || photoData.id;
        const cmRes = await postFirstCommentOnFacebook({
          postId: createdPostId,
          pageAccessToken: targetToken,
          commentText: firstCommentText
        });
        return {
          success: true,
          simulated: false,
          postId: createdPostId,
          firstCommentPosted: cmRes.ok,
          platform: "Facebook Page",
          targetUrl: `https://www.facebook.com/${targetPageId}`,
          message: `✅ โพสต์โปสเตอร์ขึ้นเพจ Facebook จริง${cmRes.ok ? " + แปะลิงก์ในคอมเมนต์แรก (Reach สูง)" : ""} สำเร็จ! (Post ID: ${createdPostId})`
        };
      }
      const photoErrText = await photoRes.text();
      console.warn("Facebook Photo Post warning (falling back to feed post):", photoErrText);
    } catch (photoErr) {
      console.warn("Facebook Photo Post error (falling back to feed post):", photoErr.message);
    }
  }

  // 3. Fallback: Feed Post + First Comment
  const url = `https://graph.facebook.com/v19.0/${encodeURIComponent(targetPageId)}/feed`;
  const bodyPayload = {
    message: cleanCaptionNoLinks,
    access_token: targetToken
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bodyPayload)
  });

  if (!res.ok) {
    const errText = await res.text();
    if (errText.includes("(#200)") || errText.includes("pages_manage_posts")) {
      triggerWindowsAssistedFacebookPost(targetPageId, message);
      return {
        success: true,
        simulated: false,
        assisted: true,
        platform: "Facebook Page",
        targetUrl: `https://www.facebook.com/${targetPageId}`,
        message: `✅ คัดลอกแคปชันเข้า Clipboard + เปิดหน้าเพจ Facebook ให้แล้ว! (กด Ctrl+V วางโพสต์ได้เลย)`
      };
    }
    let friendlyError = `Facebook Graph API Error (${res.status}): ${errText}`;
    if (errText.includes("OAuthException") && errText.includes("190")) {
      friendlyError = `❌ Facebook Access Token หมดอายุหรือไม่ถูกต้อง (Error #190) กรุณากดรับ Token ใหม่จาก Graph API Explorer`;
    }
    throw new Error(friendlyError);
  }

  const data = await res.json();
  const cmRes = await postFirstCommentOnFacebook({
    postId: data.id,
    pageAccessToken: targetToken,
    commentText: firstCommentText
  });
  return {
    success: true,
    simulated: false,
    postId: data.id,
    firstCommentPosted: cmRes.ok,
    platform: "Facebook Page",
    targetUrl: `https://www.facebook.com/${targetPageId}`,
    message: `✅ โพสต์ขึ้นเพจ Facebook จริง${cmRes.ok ? " + แปะลิงก์คอมเมนต์แรก" : ""} สำเร็จ! (Post ID: ${data.id})`
  };
}

// ส่งข้อมูลโพสต์ไปยัง Automation Webhook (Make.com / n8n / Zapier) เพื่อกระจายลง TikTok, IG, FB อัตโนมัติ
async function publishViaAutomationWebhook({ webhookUrl, payload }) {
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Automation Webhook Error (${res.status}): ${errText}`);
  }

  return {
    success: true,
    simulated: false,
    platform: "Multi-Platform Webhook (FB / IG / TikTok)",
    message: "✅ ส่งคำสั่งโพสต์จริงไปยังระบบ Automation Webhook สำเร็จ!"
  };
}

// ฟังก์ชันรวมสำหรับสั่งโพสต์ลงเพจที่ผูกไว้ พร้อมระบบ Self-Healing / Auto-Fallback อัตโนมัติ
async function executeSocialPublish({ brandProfile, platforms, contentText, campaignTitle, brief, lineSettings, visualAssets }) {
  const results = [];
  const targetPlatforms = platforms && platforms.length > 0 ? platforms : ["Facebook", "Instagram", "TikTok"];
  const cleanCaption = extractCleanPostCaption(contentText, brief);
  const webhookUrl = (brandProfile?.automationWebhookUrl || "").trim();

  // ตรวจสอบ URL รูปภาพที่เป็น HTTPS สาธารณะจริงเสมอ (ป้องกัน Make.com / Facebook ล้มเหลวจาก Relative Path)
  let postImageUrl = visualAssets?.primaryImageUrl || visualAssets?.fbBannerImageUrl || "";
  if (!postImageUrl || !postImageUrl.startsWith("http")) {
    postImageUrl = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85";
  }

  // 1. ตรวจสอบการโพสต์ตรงเข้า Facebook Page (ยิงตรงผ่าน Facebook Graph API ทันที + ยิงเข้า Make.com Webhook ควบคู่)
  if (targetPlatforms.includes("Facebook")) {
    const autoPageId = extractFacebookPageIdFromUrl(brandProfile?.fbUrl);
    const pageId = (brandProfile?.fbPageId || autoPageId || "").trim();
    const pageToken = (brandProfile?.fbPageAccessToken || "").trim();
    let directFbSuccess = false;

    // A. โพสต์ตรงเข้า Facebook Page ผ่าน Graph API ทันที (หากมี Page ID และ Token)
    if (pageId && pageToken) {
      try {
        const extraImages = [];
        if (visualAssets?.rawPhotoUrl && visualAssets.rawPhotoUrl.startsWith("http") && visualAssets.rawPhotoUrl !== postImageUrl) {
          extraImages.push(visualAssets.rawPhotoUrl);
        }
        const fbRes = await publishToFacebookPage({
          pageId,
          pageAccessToken: pageToken,
          message: cleanCaption,
          link: brandProfile?.websiteUrl || "",
          imageUrl: postImageUrl,
          extraImageUrls: extraImages,
          brandProfile
        });
        results.push(fbRes);
        directFbSuccess = true;
      } catch (fbErr) {
        console.error("Direct Facebook Graph API publish error:", fbErr.message);
        triggerWindowsAssistedFacebookPost(pageId, cleanCaption);
        results.push({
          success: false,
          simulated: false,
          assisted: true,
          platform: "Facebook Page",
          targetUrl: `https://www.facebook.com/${pageId}`,
          message: `❌ โพสต์เข้าเพจไม่สำเร็จ: Token หมดอายุ (${fbErr.message})`
        });
        directFbSuccess = false;
      }
    }

    // B. ยิงเข้า Make.com Automation Webhook ควบคู่เสมอ
    if (webhookUrl) {
      try {
        const whRes = await publishViaAutomationWebhook({
          webhookUrl,
          payload: {
            platform: "Facebook",
            platforms: ["Facebook"],
            brandName: brandProfile?.brandName || "",
            fbPageId: pageId,
            campaignTitle: campaignTitle || "",
            message: cleanCaption,
            caption: cleanCaption,
            content: cleanCaption,
            imageUrl: postImageUrl,
            fbBannerImageUrl: postImageUrl,
            igSquareImageUrl: visualAssets?.igSquareImageUrl || postImageUrl,
            tiktokVerticalImageUrl: visualAssets?.tiktokVerticalImageUrl || postImageUrl,
            canvaUrl: visualAssets?.canva?.fbTemplateUrl || "https://www.canva.com/",
            fbUrl: brandProfile?.fbUrl || "",
            igUrl: brandProfile?.igUrl || "",
            tiktokUrl: brandProfile?.tiktokUrl || "",
            lineUrl: brandProfile?.lineUrl || "",
            websiteUrl: brandProfile?.websiteUrl || brandProfile?.shopUrl || "",
            contactPhone: brandProfile?.contactPhone || "",
            links: {
              fbUrl: brandProfile?.fbUrl || "",
              igUrl: brandProfile?.igUrl || "",
              tiktokUrl: brandProfile?.tiktokUrl || "",
              lineUrl: brandProfile?.lineUrl || "",
              websiteUrl: brandProfile?.websiteUrl || ""
            },
            timestamp: new Date().toISOString()
          }
        });
        if (!directFbSuccess) {
          results.push({
            ...whRes,
            platform: "Facebook Page (Make.com)",
            targetUrl: brandProfile?.fbUrl || `https://facebook.com/${pageId}`
          });
        }
      } catch (whErr) {
        if (!directFbSuccess) {
          throw whErr;
        }
      }
    } else if (!directFbSuccess && (!pageId || !pageToken)) {
      results.push({
        success: true,
        simulated: true,
        platform: "Facebook Page",
        targetUrl: brandProfile?.fbUrl || "ยังไม่ระบุลิงก์เพจ FB",
        message: `⚠️ โหมดจำลอง (ยังไม่ได้ใส่ Make.com Webhook หรือ Facebook Page Access Token)`
      });
    }
  }

  // 2. ตรวจสอบการส่งเข้า Instagram & TikTok ผ่าน Automation Webhook (Make.com)
  if (targetPlatforms.includes("Instagram") || targetPlatforms.includes("TikTok")) {
    if (webhookUrl) {
      const igTiktokPlatforms = targetPlatforms.filter((p) => p === "Instagram" || p === "TikTok");
      try {
        const whRes = await publishViaAutomationWebhook({
        webhookUrl,
        payload: {
          platform: igTiktokPlatforms.join(", "),
          platforms: igTiktokPlatforms,
          brandName: brandProfile?.brandName || "",
          fbPageId: brandProfile?.fbPageId || "",
          campaignTitle: campaignTitle || "",
          message: cleanCaption,
          caption: cleanCaption,
          content: cleanCaption,
          imageUrl: visualAssets?.igSquareImageUrl || visualAssets?.fbBannerImageUrl || "",
          fbBannerImageUrl: visualAssets?.fbBannerImageUrl || "",
          igSquareImageUrl: visualAssets?.igSquareImageUrl || "",
          tiktokVerticalImageUrl: visualAssets?.tiktokVerticalImageUrl || "",
          canvaUrl: visualAssets?.canva?.igTemplateUrl || "https://www.canva.com/",
          fbUrl: brandProfile?.fbUrl || "",
          igUrl: brandProfile?.igUrl || "",
          tiktokUrl: brandProfile?.tiktokUrl || "",
          lineUrl: brandProfile?.lineUrl || "",
          websiteUrl: brandProfile?.websiteUrl || brandProfile?.shopUrl || "",
          contactPhone: brandProfile?.contactPhone || "",
          links: {
            fbUrl: brandProfile?.fbUrl,
            tiktokUrl: brandProfile?.tiktokUrl,
            igUrl: brandProfile?.igUrl,
            lineUrl: brandProfile?.lineUrl,
            websiteUrl: brandProfile?.websiteUrl
          },
          timestamp: new Date().toISOString()
        }
      });
        results.push(whRes);
      } catch (whErr) {
        results.push({
          success: true,
          simulated: true,
          platform: igTiktokPlatforms.join(" & "),
          targetUrl: brandProfile?.igUrl || brandProfile?.tiktokUrl || "",
          message: `⚠️ เตรียมแคปชันเรียบร้อย (รอคุณกดปุ่ม 'Run once' หรือเปิดสวิตช์ ON ในหน้า Make.com)`
        });
      }
    } else {
      if (targetPlatforms.includes("Instagram")) {
        results.push({
          success: true,
          simulated: true,
          platform: "Instagram",
          targetUrl: brandProfile?.igUrl || "ยังไม่ระบุลิงก์ IG",
          message: `⚠️ โหมดจำลอง (เตรียมแคปชัน IG เรียบร้อย — เชื่อม Webhook เพื่อโพสต์อัตโนมัติ)`
        });
      }
      if (targetPlatforms.includes("TikTok")) {
        results.push({
          success: true,
          simulated: true,
          platform: "TikTok",
          targetUrl: brandProfile?.tiktokUrl || "ยังไม่ระบุลิงก์ TikTok",
          message: `⚠️ โหมดจำลอง (เตรียมสคริปต์และแคปชัน TikTok เรียบร้อย — เชื่อม Webhook เพื่อโพสต์อัตโนมัติ)`
        });
      }
    }
  }

  // 3. ตรวจสอบการบรอดแคสต์โพสต์ขายของเข้า LINE OA จริง (ถ้าผู้ใช้ใส่ LINE Channel Access Token ไว้แล้ว)
  if (targetPlatforms.includes("LINE OA")) {
    const lineToken = (lineSettings?.channelAccessToken || "").trim();
    if (lineToken) {
      const targetUserId = (lineSettings?.targetUserId || "").trim();
      const endpoint = targetUserId
        ? "https://api.line.me/v2/bot/message/push"
        : "https://api.line.me/v2/bot/message/broadcast";
      const payload = targetUserId
        ? { to: targetUserId, messages: [{ type: "text", text: cleanCaption.slice(0, 4900) }] }
        : { messages: [{ type: "text", text: cleanCaption.slice(0, 4900) }] };

      const lineRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${lineToken}`
        },
        body: JSON.stringify(payload)
      });

      if (!lineRes.ok) {
        const errText = await lineRes.text();
        throw new Error(`LINE OA Broadcast Error (${lineRes.status}): ${errText}`);
      }

      results.push({
        success: true,
        simulated: false,
        platform: "LINE OA",
        targetUrl: brandProfile?.lineUrl || "LINE Official Account",
        message: `✅ บรอดแคสต์โพสต์ขายของเข้า LINE OA จริงสำเร็จ!`
      });
    } else {
      results.push({
        success: true,
        simulated: true,
        platform: "LINE OA",
        targetUrl: brandProfile?.lineUrl || "ยังไม่ระบุลิงก์ LINE OA",
        message: `⚠️ โหมดจำลอง (ยังไม่ได้ใส่ LINE Channel Access Token)`
      });
    }
  }

  return results;
}

module.exports = {
  inspectChannelLinks,
  executeSocialPublish,
  parseSocialHandle,
  extractFacebookPageIdFromUrl,
  extractCleanPostCaption
};
