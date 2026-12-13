// src/fbPhotoSync.js
// ระบบดูดรูปผลงานหน้างานจริงแบบเจาะลึก (Deep Multi-Album & Paginated Sync สูงสุด 60 รูป/เพจ)
// + ระบบสลับโปรเจกต์ไม่ให้รูปซ้ำมุมเดิมติดกัน (Project-Interleaved)
// + ระบบ Shuffle-Bag Anti-Repeat จำรูปที่ใช้ไปแล้ว จะไม่วนซ้ำจนกว่าจะใช้ครบทุกรูปในคลัง!

function getPhotoFingerprint(url = "") {
  if (!url || typeof url !== "string") return "";
  if (url.startsWith("data:image/")) {
    return `data_${url.length}_${url.slice(30, 70)}`;
  }
  try {
    const u = new URL(url);
    // Facebook CDN เปลี่ยน query token (oh/oe) เป็นระยะ แต่ pathname (ชื่อไฟล์รูป) คงเดิม
    const base = u.pathname.split("/").pop() || u.pathname;
    return base.replace(/\?.*$/, "");
  } catch (e) {
    return url.slice(0, 100);
  }
}

function extractImageFromAttachmentMedia(media) {
  if (!media || !media.image || !media.image.src) return null;
  const w = Number(media.image.width) || 0;
  const h = Number(media.image.height) || 0;
  if (w > 0 && w < 380) return null; // ข้ามไอคอน/thumbnail เล็กเกินไป
  return { url: media.image.src, width: w || 1080, height: h || 1080 };
}

// ดึงรูปผลงานจริงแบบลึก: ทั้ง /posts (แตกอัลบั้ม subattachments หลายโปรเจกต์) + /photos?type=uploaded แบบแบ่งหน้า (Pagination)
async function fetchFacebookPageRealPhotosAndLogo(brandProfile = {}, { maxPhotos = 60 } = {}) {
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
  const seenKeys = new Set();
  const projectBuckets = []; // เก็บแยกตามโพสต์/โปรเจกต์เพื่อเอามาสลับแบบ Interleave (ไม่ซ้ำบ้านหลังเดิมติดกัน!)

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

  // 2. เจาะดึงรูปจากโพสต์อัลบั้มงานจริงย้อนหลัง 25 โพสต์ (attachments + subattachments)
  // วิธีนี้ได้รูปหลากหลายโปรเจกต์มากที่สุด และแยกเป็นกลุ่มโปรเจกต์ได้ชัดเจน!
  try {
    const postFields = "id,message,created_time,full_picture,attachments{media,subattachments.limit(12){media}}";
    const postRes = await fetch(
      `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/posts?fields=${encodeURIComponent(postFields)}&limit=25&access_token=${encodeURIComponent(token)}`
    );
    const postData = await postRes.json();
    if (postRes.ok && Array.isArray(postData.data)) {
      for (const p of postData.data) {
        const bucket = [];
        const addIfUnique = (imgObj) => {
          if (!imgObj || !imgObj.url) return;
          const fp = getPhotoFingerprint(imgObj.url);
          if (!fp || seenKeys.has(fp)) return;
          seenKeys.add(fp);
          bucket.push({
            url: imgObj.url,
            width: imgObj.width,
            height: imgObj.height,
            postId: p.id,
            caption: String(p.message || "").slice(0, 120),
            createdAt: p.created_time || ""
          });
        };

        const atts = p.attachments?.data || [];
        for (const att of atts) {
          const subs = att.subattachments?.data || [];
          if (subs.length > 0) {
            for (const sub of subs) {
              addIfUnique(extractImageFromAttachmentMedia(sub.media));
            }
          } else {
            addIfUnique(extractImageFromAttachmentMedia(att.media));
          }
        }
        if (bucket.length === 0 && p.full_picture) {
          addIfUnique({ url: p.full_picture, width: 1080, height: 1080 });
        }
        if (bucket.length > 0) {
          projectBuckets.push(bucket);
        }
      }
    }
  } catch (e) {
    console.warn("[FBPhotoSync] Posts subattachments warning:", e.message);
  }

  // สลับรูปจากแต่ละโปรเจกต์ (Round-Robin Interleave: โปรเจกต์ A รูป 1 -> โปรเจกต์ B รูป 1 -> โปรเจกต์ C รูป 1 -> โปรเจกต์ A รูป 2 ...)
  const photos = [];
  let round = 0;
  let addedInRound = true;
  while (photos.length < maxPhotos && addedInRound) {
    addedInRound = false;
    for (const bucket of projectBuckets) {
      if (photos.length >= maxPhotos) break;
      if (bucket[round]) {
        photos.push(bucket[round]);
        addedInRound = true;
      }
    }
    round++;
  }

  // 3. ดึงเสริมจาก /photos?type=uploaded (แบ่งหน้าสูงสุด 2 รอบ = 100 รูป) เผื่อเพจมีรูปในอัลบั้มที่ไม่ได้ขึ้นฟีด
  try {
    let nextUrl = `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/photos?type=uploaded&fields=id,images,name,created_time&limit=50&access_token=${encodeURIComponent(token)}`;
    for (let pageNum = 0; pageNum < 2 && photos.length < maxPhotos && nextUrl; pageNum++) {
      const phRes = await fetch(nextUrl);
      const phData = await phRes.json();
      if (!phRes.ok || !Array.isArray(phData.data)) break;

      for (const item of phData.data) {
        if (photos.length >= maxPhotos) break;
        const imgs = Array.isArray(item.images) ? item.images : [];
        if (imgs.length === 0) continue;
        const sorted = [...imgs].sort((a, b) => (b.width || 0) - (a.width || 0));
        const best = sorted.find((im) => (im.width || 0) >= 500 && (im.height || 0) >= 400) || sorted[0];
        if (!best?.source) continue;
        const fp = getPhotoFingerprint(best.source);
        if (!fp || seenKeys.has(fp)) continue;
        seenKeys.add(fp);
        photos.push({
          url: best.source,
          width: best.width || 0,
          height: best.height || 0,
          caption: String(item.name || "").slice(0, 120),
          createdAt: item.created_time || ""
        });
      }
      nextUrl = phData.paging?.next || "";
    }
  } catch (e) {
    console.warn("[FBPhotoSync] Uploaded photos pagination warning:", e.message);
  }

  return {
    ok: Boolean(logoUrl || photos.length > 0),
    logoUrl,
    photos,
    projectCount: projectBuckets.length,
    photoUrls: photos.map((p) => p.url)
  };
}

// อัปเดต Brand Kit ของเพจด้วยรูปผลงานจริงสูงสุด 60 รูป + โลโก้จริง (เก็บรูปอัปโหลดเอง data: ไว้ครบ)
async function syncRealPhotosIntoBrandKit(brandProfile, { forceRefresh = false, maxPhotos = 60 } = {}) {
  if (!brandProfile) return { ok: false, error: "ไม่พบข้อมูลเพจ" };
  if (!brandProfile.brandKit) brandProfile.brandKit = {};

  const existingReal = Array.isArray(brandProfile.brandKit.realPhotos) ? brandProfile.brandKit.realPhotos : [];
  const manualUploads = existingReal
    .filter((u) => typeof u === "string" && u.startsWith("data:image/"))
    .slice(0, 12);

  const lastSyncMs = brandProfile.brandKit.fbPhotosSyncedAt
    ? new Date(brandProfile.brandKit.fbPhotosSyncedAt).getTime()
    : 0;
  if (!forceRefresh && existingReal.length >= 20 && Date.now() - lastSyncMs < 12 * 60 * 60 * 1000) {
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

  if (fetched.logoUrl && (!brandProfile.brandKit.logoUrl || !brandProfile.brandKit.logoUrl.startsWith("data:image/"))) {
    brandProfile.brandKit.logoUrl = fetched.logoUrl;
  }

  const merged = [...manualUploads];
  const mergedKeys = new Set(merged.map(getPhotoFingerprint));
  for (const url of fetched.photoUrls || []) {
    const fp = getPhotoFingerprint(url);
    if (fp && !mergedKeys.has(fp)) {
      mergedKeys.add(fp);
      merged.push(url);
    }
  }

  brandProfile.brandKit.realPhotos = merged.slice(0, 65);
  brandProfile.brandKit.fbPhotosSyncedAt = new Date().toISOString();
  brandProfile.brandKit.fbSyncedPhotoCount = (fetched.photoUrls || []).length;
  brandProfile.brandKit.fbProjectBucketsCount = fetched.projectCount || 0;

  return {
    ok: true,
    cached: false,
    logoUrl: brandProfile.brandKit.logoUrl || "",
    addedPhotos: (fetched.photoUrls || []).length,
    projectCount: fetched.projectCount || 0,
    totalPhotos: brandProfile.brandKit.realPhotos.length,
    photoUrls: brandProfile.brandKit.realPhotos
  };
}

// =========================================================================
// 🃏 ระบบ Shuffle-Bag Anti-Repeat: หยิบรูปจริงที่ "ยังไม่เคยใช้" ออกมาก่อนเสมอ!
// จะไม่วนรูปเดิมซ้ำเลยจนกว่าจะใช้ครบทั้งคลัง (เช่น มี 60 รูป -> วนไม่ซ้ำยาวๆ 15-30 วัน!)
// =========================================================================
function pickFreshPhotosForBrand(brandProfile = {}, count = 5, { markUsed = false, seed = null } = {}) {
  const kit = brandProfile.brandKit || {};
  const pool = Array.isArray(kit.realPhotos) ? kit.realPhotos.filter(Boolean) : [];
  if (pool.length === 0) return [];

  if (!Array.isArray(kit.usedPhotoKeys)) kit.usedPhotoKeys = [];
  const usedSet = new Set(kit.usedPhotoKeys);

  let unused = pool.filter((u) => !usedSet.has(getPhotoFingerprint(u)));

  // ถ้าใช้ครบทั้งคลังแล้ว (หรือเหลือไม่พอ) ให้รีเซ็ตสำรับใหม่แล้วดึงต่ออย่างเนียน
  let picked = [];
  if (unused.length >= count) {
    // หยิบแบบกระจาย (ถ้าระบุ seed จะได้ deterministic ต่อแคมเปญ, ถ้าไม่ระบุจะสุ่มสดไม่ซ้ำ)
    const offset = seed !== null ? Math.abs(Number(seed) || 0) % unused.length : 0;
    for (let i = 0; i < count; i++) {
      picked.push(unused[(offset + i) % unused.length]);
    }
  } else {
    picked = [...unused];
    const remainingPool = pool.filter((u) => !picked.includes(u));
    const offset = seed !== null ? Math.abs(Number(seed) || 0) % Math.max(remainingPool.length, 1) : 0;
    for (let i = 0; picked.length < Math.min(count, pool.length) && i < remainingPool.length; i++) {
      picked.push(remainingPool[(offset + i) % remainingPool.length]);
    }
    if (markUsed) {
      kit.usedPhotoKeys = []; // รีเซ็ตสำรับเมื่อใช้ครบทั้งคลังแล้ว
    }
  }

  if (markUsed && brandProfile.brandKit) {
    if (!Array.isArray(brandProfile.brandKit.usedPhotoKeys)) brandProfile.brandKit.usedPhotoKeys = [];
    for (const u of picked) {
      const fp = getPhotoFingerprint(u);
      if (fp && !brandProfile.brandKit.usedPhotoKeys.includes(fp)) {
        brandProfile.brandKit.usedPhotoKeys.push(fp);
      }
    }
    // กันอาเรย์โตเกินขนาดคลัง
    if (brandProfile.brandKit.usedPhotoKeys.length >= pool.length) {
      brandProfile.brandKit.usedPhotoKeys = brandProfile.brandKit.usedPhotoKeys.slice(-Math.min(count, pool.length));
    }
  }

  return picked;
}

module.exports = {
  getPhotoFingerprint,
  fetchFacebookPageRealPhotosAndLogo,
  syncRealPhotosIntoBrandKit,
  pickFreshPhotosForBrand
};
