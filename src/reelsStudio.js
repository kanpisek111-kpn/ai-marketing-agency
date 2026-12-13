// src/reelsStudio.js
// ระบบ AI Reels & TikTok 9:16 Vertical Video Storyboard Engine (1080x1920 PNG & JPEG)
// เรนเดอร์ชุดสไลด์แนวตั้ง 9:16 ระดับเอเจนซี่ 4 เฟรม (Hook -> Proof -> Offer -> CTA) พร้อมฟอนต์ไทย Prompt คมชัด
// ใช้คู่กับตัวเล่น/เรนเดอร์คลิป 30fps Ken Burns บนหน้าเว็บ และส่งลง TikTok Photo Carousel / IG Carousel / FB Reels ได้ทันที!

const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");
const jpeg = require("jpeg-js");
const { getDefaultBrandKit, detectNiche } = require("./posterDesigner");
const { pickFreshPhotosForBrand } = require("./fbPhotoSync");

const ROOT_DIR = path.join(__dirname, "..");
const FONTS_DIR = path.join(ROOT_DIR, "public", "fonts");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const REELS_CACHE_DIR = path.join(ROOT_DIR, "data", "reels_cache");

const FONT_FILES = [
  path.join(FONTS_DIR, "Prompt-Regular.ttf"),
  path.join(FONTS_DIR, "Prompt-SemiBold.ttf"),
  path.join(FONTS_DIR, "Prompt-Bold.ttf")
].filter((f) => fs.existsSync(f));

function escapeXml(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function stripEmoji(str = "") {
  return String(str || "")
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function visualLen(str = "") {
  let len = 0;
  for (const ch of String(str)) {
    if (/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(ch)) continue;
    if (/[A-Z0-9ก-ฮ]/.test(ch)) len += 1.0;
    else if (/[a-z]/.test(ch)) len += 0.8;
    else if (/\s/.test(ch)) len += 0.45;
    else len += 0.7;
  }
  return len;
}

function wrapThai(text = "", maxChars = 19, maxLines = 3) {
  const clean = stripEmoji(text);
  if (!clean) return [];
  let segments = [];
  try {
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      segments = [...new Intl.Segmenter("th", { granularity: "word" }).segment(clean)].map((s) => s.segment);
    } else {
      segments = clean.split(/(\s+)/);
    }
  } catch (e) {
    segments = clean.split(/(\s+)/);
  }
  const lines = [];
  let cur = "";
  for (const w of segments) {
    const cand = cur + w;
    if (visualLen(cand.trim()) <= maxChars || !cur.trim()) {
      cur = cand;
    } else {
      lines.push(cur.trim());
      cur = w.trimStart();
      if (lines.length >= maxLines) break;
    }
  }
  if (cur.trim() && lines.length < maxLines) lines.push(cur.trim());
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    if (visualLen(last) > maxChars + 2) {
      while (visualLen(last) > maxChars - 1 && last.length > 4) last = last.slice(0, -1);
      lines[maxLines - 1] = last.trim() + "...";
    }
  }
  return lines;
}

function getFallbackPhotosForNiche(niche) {
  if (niche === "builtin") {
    return [
      "images/builtin/builtin_thai_tv_wall.jpg",
      "images/builtin/builtin_thai_modern_kitchen.jpg",
      "images/builtin/builtin_thai_walkin_closet.jpg",
      "images/builtin/builtin_thai_bedroom_headboard.jpg"
    ];
  }
  if (niche === "construction") {
    return [
      "images/construction/thai_modern_house_chiangmai.jpg",
      "images/builtin/builtin_thai_tv_wall.jpg",
      "images/builtin/builtin_thai_modern_kitchen.jpg",
      "images/construction/thai_modern_house_chiangmai.jpg"
    ];
  }
  if (niche === "pet") {
    return [
      "images/pet/cozy_dog_bed_minimal.jpg",
      "images/pet/cozy_dog_bed_minimal.jpg",
      "images/pet/cozy_dog_bed_minimal.jpg",
      "images/pet/cozy_dog_bed_minimal.jpg"
    ];
  }
  return [
    "images/builtin/builtin_thai_tv_wall.jpg",
    "images/construction/thai_modern_house_chiangmai.jpg",
    "images/builtin/builtin_thai_modern_kitchen.jpg",
    "images/builtin/builtin_thai_walkin_closet.jpg"
  ];
}

async function loadPhotoDataUri(src = "", fallbackRel = "") {
  try {
    if (src && src.startsWith("data:image/")) return src;
    if (src && src.includes("/images/")) {
      const rel = src.slice(src.indexOf("/images/"));
      const lp = path.join(PUBLIC_DIR, rel);
      if (fs.existsSync(lp)) {
        const ext = path.extname(lp).toLowerCase();
        const mime = ext === ".png" ? "image/png" : "image/jpeg";
        return `data:${mime};base64,${fs.readFileSync(lp).toString("base64")}`;
      }
    }
    if (src && src.startsWith("http")) {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 8000);
      const r = await fetch(src, { headers: { "User-Agent": "Mozilla/5.0" }, signal: ac.signal });
      clearTimeout(t);
      if (r.ok) {
        const ct = (r.headers.get("content-type") || "image/jpeg").split(";")[0];
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 2000) return `data:${ct};base64,${buf.toString("base64")}`;
      }
    }
  } catch (e) {}

  if (fallbackRel) {
    const fp = path.join(PUBLIC_DIR, fallbackRel);
    if (fs.existsSync(fp)) {
      const ext = path.extname(fp).toLowerCase();
      const mime = ext === ".png" ? "image/png" : "image/jpeg";
      return `data:${mime};base64,${fs.readFileSync(fp).toString("base64")}`;
    }
  }
  return "";
}

function buildReelsStoryboard(brandProfile = {}, campaign = null, overrideHeadline = "") {
  const niche = detectNiche(brandProfile);
  const kit = getDefaultBrandKit(brandProfile);
  const todayPlan = campaign?.pageAnalysis?.todayPlan || brandProfile?.lastPageAnalysis?.todayPlan || null;
  const mainHeadline =
    overrideHeadline ||
    todayPlan?.title ||
    campaign?.brief?.autonomousAngle ||
    kit.tagline ||
    brandProfile.brandName;

  const bullets = Array.isArray(kit.bullets) && kit.bullets.length >= 3
    ? kit.bullets.slice(0, 3)
    : [
        "งานคุณภาพพรีเมียม ตรงปก 100%",
        "คุมงบได้จริง มีสัญญาชัดเจน",
        "ปรึกษาและประเมินราคาฟรี!"
      ];

  const proofCopy =
    niche === "builtin"
      ? "เห็นภาพ 3D เสมือนจริงก่อนผลิต วัสดุไม้ HMR กันชื้น + Soft-Close เกรดพรีเมียม"
      : niche === "construction"
      ? "ดูแลครบตั้งแต่เขียนแบบ ขออนุญาต ช่วยยื่นกู้ธนาคาร จนส่งมอบบ้านพร้อมอยู่"
      : niche === "pet"
      ? "เบาะหนานุ่มพิเศษไม่ยุบแบนง่าย ถนอมข้อต่อน้องหมา พร้อมหมอนเข้าชุดสุดคิ้วท์"
      : kit.tagline;

  const slide2Title =
    niche === "builtin"
      ? "ทำไมลูกค้าเชียงใหม่เลือกเรา?"
      : niche === "construction"
      ? "สร้างบ้านงบไม่บานปลาย มีจริง!"
      : niche === "pet"
      ? "เพราะเจ้าตัวเล็กก็อยากนอนสบาย"
      : "มาตรฐานงานระดับมืออาชีพ";

  const slide3Title =
    niche === "builtin"
      ? "3 เหตุผลที่คุ้มค่าที่สุด"
      : niche === "construction"
      ? "ครบ จบ ในที่เดียว ไม่ทิ้งงาน"
      : niche === "pet"
      ? "ดีไซน์มินิมอล วางมุมไหนก็สวย"
      : "จุดเด่นที่คุณวางใจได้";

  const slide4Title =
    niche === "builtin"
      ? "จองคิววัดหน้างาน + แบบ 3D ฟรี!"
      : niche === "construction"
      ? "เช็กวงเงินกู้ & ขอแปลนบ้านฟรี!"
      : niche === "pet"
      ? "ทักแชทรับราคาโปรเปิดตัววันนี้!"
      : "ทักแชทประเมินราคาฟรีวันนี้!";

  return {
    niche,
    brandName: kit.badgeText || brandProfile.brandName || "KPN Marketing",
    slides: [
      {
        index: 1,
        durationSec: 3.0,
        badge: "01 / 04 • ไฮไลต์เด็ด",
        kicker: kit.promoBadge || "โปรโมชันพิเศษ",
        title: mainHeadline,
        subtitle: kit.priceHighlight || kit.tagline
      },
      {
        index: 2,
        durationSec: 3.0,
        badge: "02 / 04 • ผลงานจริง",
        kicker: kit.badgeText || brandProfile.brandName,
        title: slide2Title,
        subtitle: proofCopy
      },
      {
        index: 3,
        durationSec: 3.2,
        badge: "03 / 04 • จุดเด่น 3 ข้อ",
        kicker: kit.priceHighlight || "การันตีคุณภาพ",
        title: slide3Title,
        bullets
      },
      {
        index: 4,
        durationSec: 3.2,
        badge: "04 / 04 • ติดต่อด่วน",
        kicker: kit.promoBadge || "สิทธิ์มีจำนวนจำกัด",
        title: slide4Title,
        cta: kit.ctaText || "ทักแชทประเมินราคาฟรี",
        phone: kit.footerPhone || brandProfile.contactPhone || "",
        line: kit.footerLine || "@742srmne"
      }
    ]
  };
}

function buildReelsSlideSvg({ slide, kit, bgDataUri, logoDataUri }) {
  const primary = kit.primaryColor || "#0b132b";
  const accent = kit.accentColor || "#d4af37";
  const isCozy = kit.themeStyle === "cozy_cute";
  const brandLabel = escapeXml(stripEmoji(kit.badgeText || "KPN"));

  // แถบ Progress ด้านบนสไตล์ IG Reels / Stories (4 ท่อน)
  const segWidth = 236;
  const segGap = 14;
  const startX = 48;
  const progressBars = [1, 2, 3, 4]
    .map((n, idx) => {
      const x = startX + idx * (segWidth + segGap);
      const fill = n <= slide.index ? accent : "rgba(255,255,255,0.28)";
      return `<rect x="${x}" y="52" width="${segWidth}" height="8" rx="4" fill="${fill}" />`;
    })
    .join("\n");

  const logoMarkup = logoDataUri
    ? `<defs><clipPath id="rLogoClip"><circle cx="96" cy="136" r="42" /></clipPath></defs>
       <circle cx="96" cy="136" r="45" fill="${accent}" />
       <image href="${logoDataUri}" x="54" y="94" width="84" height="84" preserveAspectRatio="xMidYMid slice" clip-path="url(#rLogoClip)" />`
    : `<circle cx="96" cy="136" r="42" fill="${primary}" stroke="${accent}" stroke-width="4" />
       <text x="96" y="148" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="30" fill="${accent}">${escapeXml(stripEmoji(kit.badgeText || "KP").slice(0, 3))}</text>`;

  let centerBody = "";

  if (slide.index === 1) {
    const titleLines = wrapThai(slide.title, 16, 3);
    const subLines = wrapThai(slide.subtitle, 28, 2);
    const titleSvg = titleLines
      .map((l, i) => `<text x="68" y="${1270 + i * 94}" font-family="Prompt" font-weight="700" font-size="76" fill="#ffffff">${escapeXml(l)}</text>`)
      .join("\n");
    const subStartY = 1270 + titleLines.length * 94 + 26;
    const subSvg = subLines
      .map((l, i) => `<text x="68" y="${subStartY + i * 48}" font-family="Prompt" font-weight="600" font-size="36" fill="${accent}">${escapeXml(l)}</text>`)
      .join("\n");

    centerBody = `
      <rect x="68" y="1095" width="${Math.min(944, Math.max(380, visualLen(stripEmoji(slide.kicker)) * 24 + 80))}" height="68" rx="34" fill="${accent}" />
      <text x="108" y="1141" font-family="Prompt" font-weight="700" font-size="32" fill="#0b132b">${escapeXml(stripEmoji(slide.kicker))}</text>
      ${titleSvg}
      ${subSvg}
      <rect x="68" y="1720" width="944" height="106" rx="53" fill="rgba(11,19,43,0.82)" stroke="${accent}" stroke-width="3" />
      <text x="540" y="1786" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="34" fill="#ffffff">ปัดดูผลงาน &amp; รายละเอียดต่อ &gt;&gt;</text>
    `;
  } else if (slide.index === 2) {
    const titleLines = wrapThai(slide.title, 18, 2);
    const subLines = wrapThai(slide.subtitle, 27, 3);
    const titleSvg = titleLines
      .map((l, i) => `<text x="86" y="${1335 + i * 82}" font-family="Prompt" font-weight="700" font-size="64" fill="#ffffff">${escapeXml(l)}</text>`)
      .join("\n");
    const subStartY = 1335 + titleLines.length * 82 + 24;
    const subSvg = subLines
      .map((l, i) => `<text x="86" y="${subStartY + i * 50}" font-family="Prompt" font-weight="400" font-size="35" fill="#e2e8f0">${escapeXml(l)}</text>`)
      .join("\n");

    centerBody = `
      <rect x="48" y="1190" width="984" height="620" rx="44" fill="rgba(11,19,43,0.88)" stroke="${accent}" stroke-width="3" />
      <rect x="86" y="1225" width="320" height="48" rx="24" fill="${accent}" />
      <text x="246" y="1259" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="26" fill="#0b132b">ผลงานจริง • รีวิวจริง</text>
      ${titleSvg}
      ${subSvg}
    `;
  } else if (slide.index === 3) {
    const titleLines = wrapThai(slide.title, 19, 2);
    const titleSvg = titleLines
      .map((l, i) => `<text x="86" y="${1135 + i * 78}" font-family="Prompt" font-weight="700" font-size="60" fill="#ffffff">${escapeXml(l)}</text>`)
      .join("\n");

    const bulletBaseY = 1135 + titleLines.length * 78 + 38;
    const bulletsSvg = (slide.bullets || [])
      .slice(0, 3)
      .map((b, idx) => {
        const y = bulletBaseY + idx * 145;
        const bLines = wrapThai(b, 26, 2);
        return `
          <rect x="86" y="${y}" width="908" height="122" rx="26" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.18)" stroke-width="2" />
          <circle cx="144" cy="${y + 61}" r="28" fill="${accent}" />
          <path d="M${132} ${y + 61} L${141} ${y + 70} L${158} ${y + 52}" fill="none" stroke="#0b132b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
          ${bLines
            .map(
              (bl, li) =>
                `<text x="196" y="${y + (bLines.length === 1 ? 72 : 52 + li * 42)}" font-family="Prompt" font-weight="600" font-size="32" fill="#f8fafc">${escapeXml(bl)}</text>`
            )
            .join("\n")}
        `;
      })
      .join("\n");

    centerBody = `
      <rect x="48" y="990" width="984" height="840" rx="44" fill="rgba(11,19,43,0.9)" stroke="${accent}" stroke-width="3" />
      <text x="86" y="1055" font-family="Prompt" font-weight="700" font-size="28" fill="${accent}">${escapeXml(stripEmoji(slide.kicker))}</text>
      ${titleSvg}
      ${bulletsSvg}
    `;
  } else {
    const titleLines = wrapThai(slide.title, 16, 3);
    const titleSvg = titleLines
      .map((l, i) => `<text x="540" y="${1085 + i * 86}" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="68" fill="#ffffff">${escapeXml(l)}</text>`)
      .join("\n");

    const contactLine = [
      slide.phone ? `โทร: ${stripEmoji(slide.phone)}` : "",
      slide.line ? `LINE: ${stripEmoji(slide.line)}` : ""
    ]
      .filter(Boolean)
      .join("   |   ");

    const ctaY = Math.max(1340, 1085 + titleLines.length * 86 + 38);
    centerBody = `
      <rect x="56" y="885" width="968" height="860" rx="48" fill="rgba(11,19,43,0.9)" stroke="${accent}" stroke-width="4" />
      <rect x="270" y="945" width="540" height="62" rx="31" fill="${accent}" />
      <text x="540" y="987" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="30" fill="#0b132b">${escapeXml(stripEmoji(slide.kicker))}</text>
      ${titleSvg}
      <rect x="116" y="${ctaY}" width="848" height="124" rx="62" fill="${accent}" />
      <text x="540" y="${ctaY + 75}" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="38" fill="#0b132b">${escapeXml(stripEmoji(slide.cta))}</text>
      <text x="540" y="${ctaY + 195}" text-anchor="middle" font-family="Prompt" font-weight="600" font-size="34" fill="#f8fafc">${escapeXml(contactLine || "ทักแชทหน้าเพจได้ตลอด 24 ชม.")}</text>
      <text x="540" y="${ctaY + 265}" text-anchor="middle" font-family="Prompt" font-weight="400" font-size="27" fill="#cbd5e1">กดลิงก์ในคอมเมนต์แรก หรือ Bio เพื่อคำนวณราคาฟรี 30 วิ</text>
    `;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <defs>
    <linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${isCozy ? "#3b2316" : "#060b18"}" stop-opacity="0.88" />
      <stop offset="30%" stop-color="${isCozy ? "#3b2316" : "#060b18"}" stop-opacity="0.18" />
      <stop offset="58%" stop-color="${isCozy ? "#3b2316" : "#060b18"}" stop-opacity="0.45" />
      <stop offset="100%" stop-color="${isCozy ? "#2d1a10" : "#060b18"}" stop-opacity="0.96" />
    </linearGradient>
  </defs>

  <rect width="1080" height="1920" fill="${primary}" />
  ${bgDataUri ? `<image href="${bgDataUri}" x="0" y="0" width="1080" height="1920" preserveAspectRatio="xMidYMid slice" />` : ""}
  <rect width="1080" height="1920" fill="url(#topFade)" />

  ${progressBars}

  ${logoMarkup}
  <text x="160" y="128" font-family="Prompt" font-weight="700" font-size="34" fill="#ffffff">${brandLabel}</text>
  <text x="160" y="168" font-family="Prompt" font-weight="600" font-size="24" fill="${accent}">${escapeXml(slide.badge)}</text>

  ${centerBody}
</svg>`;
}

async function renderReelsSlideBuffer({
  brandProfile = {},
  campaign = null,
  slideIndex = 1,
  overrideHeadline = "",
  format = "png",
  cacheKey = null
}) {
  if (!fs.existsSync(REELS_CACHE_DIR)) fs.mkdirSync(REELS_CACHE_DIR, { recursive: true });

  const idx = Math.max(1, Math.min(4, parseInt(slideIndex, 10) || 1));
  const ext = format === "jpg" ? "jpg" : "png";

  if (cacheKey) {
    const safeKey = String(cacheKey).replace(/[^a-zA-Z0-9_-]/g, "");
    const cacheFile = path.join(REELS_CACHE_DIR, `${safeKey}_s${idx}.${ext}`);
    if (fs.existsSync(cacheFile)) return fs.readFileSync(cacheFile);
  }

  const kit = getDefaultBrandKit(brandProfile);
  const storyboard = buildReelsStoryboard(brandProfile, campaign, overrideHeadline);
  const slide = storyboard.slides[idx - 1] || storyboard.slides[0];

  const seed = campaign?.id
    ? Math.abs(campaign.id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0))
    : Math.floor(Date.now() / 60000);
  const freshPhotos = pickFreshPhotosForBrand(brandProfile, 4, { markUsed: false, seed });
  const fallbacks = getFallbackPhotosForNiche(storyboard.niche);
  const chosenPhoto = freshPhotos.length > 0 ? freshPhotos[(idx - 1) % freshPhotos.length] : fallbacks[(idx - 1) % fallbacks.length];
  const fallbackRel = fallbacks[(idx - 1) % fallbacks.length];

  const bgDataUri = await loadPhotoDataUri(chosenPhoto, fallbackRel);
  const logoDataUri = kit.logoUrl ? await loadPhotoDataUri(kit.logoUrl, "") : "";

  const svg = buildReelsSlideSvg({ slide, kit, bgDataUri, logoDataUri });
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: 1080 },
    font: {
      fontFiles: FONT_FILES,
      loadSystemFonts: false,
      defaultFontFamily: "Prompt"
    }
  });
  const rendered = resvg.render();
  let outBuf;
  if (ext === "jpg") {
    const enc = jpeg.encode({ data: rendered.pixels, width: rendered.width, height: rendered.height }, 88);
    outBuf = Buffer.from(enc.data);
  } else {
    outBuf = rendered.asPng();
  }

  if (cacheKey) {
    const safeKey = String(cacheKey).replace(/[^a-zA-Z0-9_-]/g, "");
    const cacheFile = path.join(REELS_CACHE_DIR, `${safeKey}_s${idx}.${ext}`);
    try {
      fs.writeFileSync(cacheFile, outBuf);
    } catch (e) {}
  }

  return outBuf;
}

function clearReelsCache(prefix = "") {
  try {
    if (!fs.existsSync(REELS_CACHE_DIR)) return;
    for (const f of fs.readdirSync(REELS_CACHE_DIR)) {
      if (!prefix || f.startsWith(prefix)) fs.unlinkSync(path.join(REELS_CACHE_DIR, f));
    }
  } catch (e) {}
}

module.exports = {
  buildReelsStoryboard,
  renderReelsSlideBuffer,
  clearReelsCache
};
