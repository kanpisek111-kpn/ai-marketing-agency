// src/fbPhotoSync.js
// ระบบดูดรูปผลงานหน้างานจริง + โลโก้เพจจาก Facebook Page Graph API อัตโนมัติ
// เพื่อนำมาใช้ทำโปสเตอร์ 1200x1200, อัลบั้ม Multi-Photo และคลิป 9:16 Reels โดยไม่ต้องอัปโหลดเองทีละรูป!

async function fetchFacebookPageRealPhotosAndLogo(brandProfile = {}, { maxPhotos = 8 } = {}) {
  const pageId = String(brandProfile.fbPageId || "").trim();
  const token = String(brandProfile.fbPageAccessToken || "").trim();

  if (!pageId || !token) {
    return {
      ok: false,
      error: "เพจนี้ยังไม่ได้เชื่อม Facebook Page Access Token",
      logoUrl: "",
      photos: []
    };
  }

  let logoUrl = "";
  const photos = [];
  const seenUrls = new Set();

  // 1. ดึงรูปโปรไฟล์เพจ (Logo จริงความละเอียดสูง)
  try {
    const picRes = await fetch(
      `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/picture?type=large&width=500&height=500&redirect=false&access_token=${encodeURIComponent(token)}`
    );
    const picData = await picRes.json();
    if (picRes.ok && picData?.data?.url && !picData.data.is_silhouette) {
      logoUrl = picData.data.url;
    }
  } catch (e) {
    console.warn("[FBPhotoSync] Logo fetch warning:", e.message);
  }

  // 2. ดึงรูปผลงานจริงที่เพจอัปโหลดไว้ (/photos?type=uploaded)
  try {
    const phRes = await fetch(
      `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/photos?type=uploaded&fields=id,images,name,created_time&limit=20&access_token=${encodeURIComponent(token)}`
    );
    const phData = await phRes.json();
    if (phRes.ok && Array.isArray(phData.data)) {
      for (const item of phData.data) {
        if (photos.length >= maxPhotos) break;
        const imgs = Array.isArray(item.images) ? item.images : [];
        if (imgs.length === 0) continue;
        // เรียงจากความละเอียดสูง -> ต่ำ แล้วเลือกรูปที่กว้างอย่างน้อย 500px
        const sorted = [...imgs].sort((a, b) => (b.width || 0) - (a.width || 0));
        const best = sorted.find((im) => (im.width || 0) >= 500 && (im.height || 0) >= 400) || sorted[0];
        if (best?.source && !seenUrls.has(best.source)) {
          seenUrls.add(best.source);
          photos.push({
            url: best.source,
            width: best.width || 0,
            height: best.height || 0,
            caption: String(item.name || "").slice(0, 120),
            createdAt: item.created_time || ""
          });
        }
      }
    }
  } catch (e) {
    console.warn("[FBPhotoSync] Uploaded photos warning:", e.message);
  }

  // 3. Fallback: ถ้า /photos?type=uploaded ได้น้อย ให้ดึง full_picture จากโพสต์ล่าสุด (/posts)
  if (photos.length < 3) {
    try {
      const postRes = await fetch(
        `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/posts?fields=id,full_picture,message,created_time&limit=15&access_token=${encodeURIComponent(token)}`
      );
      const postData = await postRes.json();
      if (postRes.ok && Array.isArray(postData.data)) {
        for (const p of postData.data) {
          if (photos.length >= maxPhotos) break;
          if (p.full_picture && !seenUrls.has(p.full_picture)) {
            seenUrls.add(p.full_picture);
            photos.push({
              url: p.full_picture,
              width: 1080,
              height: 1080,
              caption: String(p.message || "").slice(0, 120),
              createdAt: p.created_time || ""
            });
          }
        }
      }
    } catch (e) {
      console.warn("[FBPhotoSync] Post full_picture fallback warning:", e.message);
    }
  }

  return {
    ok: Boolean(logoUrl || photos.length > 0),
    logoUrl,
    photos,
    photoUrls: photos.map((p) => p.url)
  };
}

// อัปเดต Brand Kit ของเพจด้วยรูปผลงานจริง + โลโก้จริง (เก็บภาพที่ผู้ใช้อัปโหลดเองแบบ data: ไว้ข้างหน้าเสมอ)
async function syncRealPhotosIntoBrandKit(brandProfile, { forceRefresh = false, maxPhotos = 8 } = {}) {
  if (!brandProfile) return { ok: false, error: "ไม่พบข้อมูลเพจ" };
  if (!brandProfile.brandKit) brandProfile.brandKit = {};

  const existingReal = Array.isArray(brandProfile.brandKit.realPhotos) ? brandProfile.brandKit.realPhotos : [];
  const manualUploads = existingReal.filter((u) => typeof u === "string" && u.startsWith("data:image/"));

  // ถ้ามีรูปจาก FB อยู่แล้วและไม่ได้สั่ง forceRefresh (และซิงก์ไม่เกิน 12 ชม.) ให้ข้ามเพื่อความเร็ว
  const lastSyncMs = brandProfile.brandKit.fbPhotosSyncedAt
    ? new Date(brandProfile.brandKit.fbPhotosSyncedAt).getTime()
    : 0;
  if (!forceRefresh && existingReal.length >= 3 && Date.now() - lastSyncMs < 12 * 60 * 60 * 1000) {
    return {
      ok: true,
      cached: true,
      logoUrl: brandProfile.brandKit.logoUrl || "",
      addedPhotos: 0,
      totalPhotos: existingReal.length
    };
  }

  const fetched = await fetchFacebookPageRealPhotosAndLogo(brandProfile, { maxPhotos });
  if (!fetched.ok) {
    return fetched;
  }

  // อัปเดตโลโก้เฉพาะถ้ายังไม่ได้อัปโหลดโลโก้เองแบบ data:image/
  if (fetched.logoUrl && (!brandProfile.brandKit.logoUrl || !brandProfile.brandKit.logoUrl.startsWith("data:image/"))) {
    brandProfile.brandKit.logoUrl = fetched.logoUrl;
  }

  // รวมภาพที่อัปโหลดเอง + ภาพหน้างานจริงจาก Facebook (ไม่ซ้ำ สูงสุด 10 รูป)
  const merged = [...manualUploads];
  for (const url of fetched.photoUrls || []) {
    if (!merged.includes(url)) merged.push(url);
  }
  brandProfile.brandKit.realPhotos = merged.slice(0, 10);
  brandProfile.brandKit.fbPhotosSyncedAt = new Date().toISOString();
  brandProfile.brandKit.fbSyncedPhotoCount = (fetched.photoUrls || []).length;

  return {
    ok: true,
    cached: false,
    logoUrl: brandProfile.brandKit.logoUrl || "",
    addedPhotos: (fetched.photoUrls || []).length,
    totalPhotos: brandProfile.brandKit.realPhotos.length,
    photoUrls: brandProfile.brandKit.realPhotos
  };
}

module.exports = {
  fetchFacebookPageRealPhotosAndLogo,
  syncRealPhotosIntoBrandKit
};
