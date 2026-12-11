// src/performanceTracker.js
// ระบบวัดผลโพสต์จริงจาก Facebook Graph API (Like / Comment / Share) + AI เรียนรู้โพสต์ชนะเอง (Self-Optimizing Engine)

function classifyPostPillar(text = "") {
  const t = String(text || "").toLowerCase();
  if (/before|after|แปลงโฉม|ผนังทีวี|walk-in|ตู้เสื้อผ้า|ครัว|หน้างาน/.test(t)) return "โชว์ผลงานจริง & Before-After";
  if (/1 ล้าน|สินเชื่อ|กู้|งบไม่เกิน|pure white|แบบบ้าน/.test(t)) return "แบบบ้านงบคุมได้ & บริการสินเชื่อ";
  if (/โปร|ฟรี|ส่วนลด|จองคิว|เปิดตัว/.test(t)) return "โปรโมชันปิดการขาย (Hard Offer)";
  if (/เช็ก|วิธี|เหตุผล|รู้ไหม|ข้อต้อง|วัสดุ|hmr/.test(t)) return "ให้ความรู้ & เช็กลิสต์ (Save & Share)";
  if (/เตียงน้องหมา|น้องหมา|เบาะ|หมอน/.test(t)) return "เตียงน้องหมา & โมเมนต์อบอุ่น";
  return "คอนเทนต์สร้างแบรนด์ & รีวิว";
}

async function fetchBrandPostPerformance(brandProfile = {}) {
  const pageId = (brandProfile.fbPageId || "").trim();
  const token = (brandProfile.fbPageAccessToken || "").trim();

  if (!pageId || !token) {
    return {
      ok: false,
      brandId: brandProfile.id,
      brandName: brandProfile.brandName,
      reason: "ยังไม่ได้เชื่อม Facebook Page Token สำหรับเพจนี้",
      posts: [],
      learningInsights: brandProfile.learningInsights || null
    };
  }

  let rawPosts = [];
  let hasMetrics = false;

  // ลองดึงพร้อมยอด reactions, comments, shares ก่อน
  try {
    const richUrl = `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/published_posts?fields=id,message,created_time,permalink_url,shares,reactions.summary(true),comments.summary(true)&limit=10&access_token=${encodeURIComponent(token)}`;
    const res = await fetch(richUrl);
    const data = await res.json();
    if (res.ok && Array.isArray(data.data)) {
      rawPosts = data.data;
      hasMetrics = true;
    } else {
      // Fallback: ดึงเฉพาะ fields พื้นฐานถ้า reactions.summary ถูกจำกัด
      const basicUrl = `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/published_posts?fields=id,message,created_time,permalink_url&limit=10&access_token=${encodeURIComponent(token)}`;
      const res2 = await fetch(basicUrl);
      const data2 = await res2.json();
      if (res2.ok && Array.isArray(data2.data)) {
        rawPosts = data2.data;
      } else {
        return {
          ok: false,
          brandId: brandProfile.id,
          brandName: brandProfile.brandName,
          reason: data?.error?.message || data2?.error?.message || "ไม่สามารถดึงโพสต์จาก Facebook ได้",
          posts: []
        };
      }
    }
  } catch (err) {
    return {
      ok: false,
      brandId: brandProfile.id,
      brandName: brandProfile.brandName,
      reason: err.message,
      posts: []
    };
  }

  const scoredPosts = rawPosts.map((p) => {
    const likes = p.reactions?.summary?.total_count || 0;
    const comments = p.comments?.summary?.total_count || 0;
    const shares = p.shares?.count || 0;
    // ให้คะแนนถ่วงน้ำหนัก: คอมเมนต์มีค่า 3 เท่า, แชร์มีค่า 5 เท่า (ใกล้เคียงโอกาสปิดการขายจริง)
    const score = likes + comments * 3 + shares * 5;
    const msg = (p.message || "").trim();
    return {
      id: p.id,
      date: (p.created_time || "").slice(0, 10),
      snippet: (msg || "[โพสต์รูปภาพไม่มีข้อความ]").replace(/\s+/g, " ").slice(0, 95),
      permalink: p.permalink_url || `https://www.facebook.com/${p.id}`,
      pillar: classifyPostPillar(msg),
      likes,
      comments,
      shares,
      score
    };
  });

  scoredPosts.sort((a, b) => b.score - a.score);

  const totalLikes = scoredPosts.reduce((s, p) => s + p.likes, 0);
  const totalComments = scoredPosts.reduce((s, p) => s + p.comments, 0);
  const totalShares = scoredPosts.reduce((s, p) => s + p.shares, 0);
  const topPost = scoredPosts[0] || null;

  // คำนวณ Pillar ที่ทำคะแนนรวมดีที่สุดเพื่อให้ AI เรียนรู้และเพิ่มสัดส่วนแนวนี้ในอนาคต
  const pillarTotals = {};
  for (const p of scoredPosts) {
    pillarTotals[p.pillar] = (pillarTotals[p.pillar] || 0) + (p.score || 1);
  }
  const bestPillarEntry = Object.entries(pillarTotals).sort((a, b) => b[1] - a[1])[0];
  const winningPillar = bestPillarEntry ? bestPillarEntry[0] : "โชว์ผลงานจริง & Before-After";

  const aiRecommendation =
    totalLikes + totalComments + totalShares > 0
      ? `AI เรียนรู้แล้ว: แนว "${winningPillar}" ทำยอดมีส่วนร่วมดีที่สุด (${topPost.likes} ไลก์, ${topPost.comments} คอมเมนต์, ${topPost.shares} แชร์) → รอบถัดไปจะเพิ่มน้ำหนักแนวนี้พร้อมแปะลิงก์ในคอมเมนต์แรก!`
      : `เพจเพิ่งเริ่มโพสต์หรือยอดมีส่วนร่วมยังน้อย — AI แนะนำอัดคอนเทนต์อัลบั้ม Before-After + โพสต์ถาม-ตอบปลายสัปดาห์เพื่อปลุก Reach!`;

  const learningInsights = {
    updatedAt: new Date().toISOString(),
    hasMetrics,
    analyzedPostsCount: scoredPosts.length,
    totalLikes,
    totalComments,
    totalShares,
    winningPillar,
    topPost,
    aiRecommendation
  };

  return {
    ok: true,
    brandId: brandProfile.id,
    brandName: brandProfile.brandName,
    posts: scoredPosts.slice(0, 5),
    learningInsights
  };
}

function formatWeeklyWinnerLineReport(brandResults = []) {
  const lines = [
    `🏆 [รายงานวิเคราะห์ผลโพสต์จริง & AI เรียนรู้โพสต์ชนะ]`,
    `━━━━━━━━━━━━━━━━━━`
  ];

  for (const r of brandResults) {
    lines.push(`\n📘 ${r.brandName}`);
    if (!r.ok || !r.learningInsights) {
      lines.push(`   • 🟡 ${r.reason || "รอเชื่อม Facebook Token"}`);
      continue;
    }
    const li = r.learningInsights;
    lines.push(`   • 📊 ตรวจ ${li.analyzedPostsCount} โพสต์ล่าสุด: 👍 ${li.totalLikes} ไลก์ | 💬 ${li.totalComments} คอมเมนต์ | 🔁 ${li.totalShares} แชร์`);
    if (li.topPost) {
      lines.push(`   • 🥇 โพสต์ชนะอันดับ 1 [${li.topPost.date}]: "${li.topPost.snippet.slice(0, 65)}..."`);
    }
    lines.push(`   • 🧠 แนวที่ชนะ: ${li.winningPillar}`);
    lines.push(`   • 👉 ${li.aiRecommendation}`);
  }

  lines.push(`\n━━━━━━━━━━━━━━━━━━`);
  lines.push(`✨ ระบบจดจำแนวคอนเทนต์ที่ชนะของแต่ละเพจไว้ปรับแผนอัตโนมัติในรอบถัดไปเรียบร้อยแล้วครับ!`);
  return lines.join("\n");
}

module.exports = {
  fetchBrandPostPerformance,
  formatWeeklyWinnerLineReport
};
