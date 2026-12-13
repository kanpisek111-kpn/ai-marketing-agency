// src/posterDesigner.js
// ระบบ AI Graphic Studio Pro: ออกแบบโปสเตอร์โฆษณาภาษาไทยระดับเอเจนซี่ (1200x1200 PNG)
// ใช้ @resvg/resvg-js + ฟอนต์ไทย Prompt (Regular/SemiBold/Bold) คมชัด 100% ทั้งบน Windows และ Render Linux
// รองรับ 4 ธีมแบรนด์, Brand Kit แยกเพจ, คลังรูปผลงานจริง, โลโก้เพจ และเจนภาพพื้นหลัง AI สด

const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");
const jpeg = require("jpeg-js");
const { pickFreshPhotosForBrand } = require("./fbPhotoSync");

const ROOT_DIR = path.join(__dirname, "..");
const FONTS_DIR = path.join(ROOT_DIR, "public", "fonts");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const CACHE_DIR = path.join(ROOT_DIR, "data", "posters_cache");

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

// ลบ Emoji ออกจากข้อความบน SVG (เพราะฟอนต์ Prompt ไม่มี Emoji glyphs ซึ่งจะกลายเป็นช่องว่าง/สี่เหลี่ยม)
function stripEmojisForPoster(str = "") {
  return String(str || "")
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// วัดความกว้างเชิงสัมพัทธ์ของสตริงไทย (ไม่นับสระบน/ล่างและวรรณยุกต์เป็นความกว้างเพิ่ม)
function visualCharLen(str = "") {
  let len = 0;
  for (const ch of String(str)) {
    if (/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(ch)) continue; // สระบน/ล่าง วรรณยุกต์ ไม่กินความกว้างแนวนอน
    if (/[A-Z0-9ก-ฮ]/.test(ch)) len += 1.0;
    else if (/[a-z]/.test(ch)) len += 0.8;
    else if (/\s/.test(ch)) len += 0.45;
    else len += 0.7;
  }
  return len;
}

// ตัดคำภาษาไทยอย่างสวยงามด้วย Intl.Segmenter เพื่อไม่ให้คำขาดกลางคำบนโปสเตอร์
function wrapThaiText(text = "", maxVisualChars = 26, maxLines = 2) {
  const clean = stripEmojisForPoster(text);
  if (!clean) return [];

  let segments = [];
  try {
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      const seg = new Intl.Segmenter("th", { granularity: "word" });
      segments = [...seg.segment(clean)].map((s) => s.segment);
    } else {
      segments = clean.split(/(\s+)/);
    }
  } catch (e) {
    segments = clean.split(/(\s+)/);
  }

  const lines = [];
  let current = "";

  for (const word of segments) {
    const candidate = current + word;
    if (visualCharLen(candidate.trim()) <= maxVisualChars || !current.trim()) {
      current = candidate;
    } else {
      lines.push(current.trim());
      current = word.trimStart();
      if (lines.length >= maxLines) break;
    }
  }
  if (current.trim() && lines.length < maxLines) {
    lines.push(current.trim());
  }

  // ถ้าบรรทัดสุดท้ายยาวเกินไป ให้ตัดอย่างสะอาด
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    if (visualCharLen(last) > maxVisualChars + 2) {
      while (visualCharLen(last) > maxVisualChars - 1 && last.length > 4) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = last.trim() + "...";
    }
  }

  return lines;
}

function detectNiche(brandProfile = {}) {
  const blob = `${brandProfile.brandName || ""} ${brandProfile.productDefault || ""} ${brandProfile.commandDefault || ""}`.toLowerCase();
  if (blob.includes("น้องหมา") || blob.includes("หมา") || blob.includes("สัตว์เลี้ยง") || blob.includes("pet") || blob.includes("dog")) {
    return "pet";
  }
  if (blob.includes("บิ้วอิน") || blob.includes("ตกแต่งภายใน") || blob.includes("ตู้เสื้อผ้า") || blob.includes("ผนังทีวี")) {
    return "builtin";
  }
  if (blob.includes("สร้างบ้าน") || blob.includes("รีโนเวท") || blob.includes("construction") || blob.includes("สินเชื่อ")) {
    return "construction";
  }
  return "general";
}

function getDefaultBrandKit(brandProfile = {}) {
  const niche = detectNiche(brandProfile);
  const existing = brandProfile.brandKit || {};

  if (niche === "builtin") {
    return {
      themeStyle: existing.themeStyle || "luxury_editorial",
      primaryColor: existing.primaryColor || "#0b132b",
      accentColor: existing.accentColor || "#d4af37",
      badgeText: existing.badgeText || "KPN บิ้วอิน เชียงใหม่",
      promoBadge: existing.promoBadge || "ฟรีวัดพื้นที่ + ฟรีแบบ 3D",
      priceHighlight: existing.priceHighlight || "คุมงบได้จริง ไม่บานปลาย",
      tagline: existing.tagline || "เฟอร์นิเจอร์บิ้วอินเกรดพรีเมียม มาตรฐานช่างเชียงใหม่",
      bullets:
        Array.isArray(existing.bullets) && existing.bullets.length > 0
          ? existing.bullets
          : [
              "ออกแบบ 3D ให้เห็นห้องจริงก่อนผลิต ตรงปก 100%",
              "วัสดุไม้ HMR กันชื้น + อุปกรณ์ Soft-Close เกรดพรีเมียม",
              "มีสัญญาชัดเจน ส่งงานตรงเวลา รับประกันงานติดตั้ง"
            ],
      footerPhone: existing.footerPhone || brandProfile.contactPhone || "061-579-5630",
      footerLine: existing.footerLine || "@742srmne",
      ctaText: existing.ctaText || "ทักแชทส่งแปลนประเมินราคาฟรี",
      logoUrl: existing.logoUrl || "",
      realPhotos: Array.isArray(existing.realPhotos) ? existing.realPhotos : [],
      useAiBgGeneration: Boolean(existing.useAiBgGeneration)
    };
  }

  if (niche === "construction") {
    const isMainLarge = String(brandProfile.fbPageId || "") === "101149255150165";
    return {
      themeStyle: existing.themeStyle || "clean_trust",
      primaryColor: existing.primaryColor || "#0f2942",
      accentColor: existing.accentColor || "#0ea5e9",
      badgeText: existing.badgeText || (isMainLarge ? "KPN Construction ภาคเหนือ" : "รับสร้างบ้านเชียงใหม่ ลำพูน"),
      promoBadge: existing.promoBadge || "งบไม่เกิน 1 ล้าน • ช่วยยื่นกู้ฟรี",
      priceHighlight: existing.priceHighlight || "ฟรีออกแบบ + ฟรีขออนุญาต",
      tagline: existing.tagline || "รับสร้างบ้าน รีโนเวท ต่อเติม พร้อมบริการสินเชื่อครบวงจร",
      bullets:
        Array.isArray(existing.bullets) && existing.bullets.length > 0
          ? existing.bullets
          : [
              "สร้างบ้านตามงบจริง (2 นอน 2 น้ำ งบไม่เกิน 1 ล้านบาท)",
              "บริการช่วยเดินเรื่องสินเชื่อธนาคารครบทุกขั้นตอนฟรี",
              "แบ่งจ่ายตามงวดงานจริง คุมงานโดยวิศวกร ไม่ทิ้งงาน"
            ],
      footerPhone: existing.footerPhone || brandProfile.contactPhone || "061-579-5630 (ออม)",
      footerLine: existing.footerLine || "LINE: kanpisek",
      ctaText: existing.ctaText || "ทักแชทเช็กวงเงินกู้ & ขอแปลนบ้านฟรี",
      logoUrl: existing.logoUrl || "",
      realPhotos: Array.isArray(existing.realPhotos) ? existing.realPhotos : [],
      useAiBgGeneration: Boolean(existing.useAiBgGeneration)
    };
  }

  if (niche === "pet") {
    return {
      themeStyle: existing.themeStyle || "cozy_cute",
      primaryColor: existing.primaryColor || "#5c3d2e",
      accentColor: existing.accentColor || "#e07a3f",
      badgeText: existing.badgeText || "บ้านรักน้องหมา",
      promoBadge: existing.promoBadge || "แถมครบชุดเบาะนุ่ม + หมอนเข้าชุด",
      priceHighlight: existing.priceHighlight || "โปรพิเศษเปิดตัวเพจใหม่!",
      tagline: existing.tagline || "เตียงน้องหมาดีไซน์มินิมอล นอนสบาย รองรับสรีระเจ้าตัวเล็ก",
      bullets:
        Array.isArray(existing.bullets) && existing.bullets.length > 0
          ? existing.bullets
          : [
              "เบาะหนานุ่มพิเศษ รองรับตัวและข้อต่อน้องหมาหลับสนิท",
              "ดีไซน์มินิมอลละมุน วางมุมไหนของบ้านก็สวยขึ้นกล้อง",
              "มาพร้อมชุดเบาะและหมอนเข้าชุด ทำความสะอาดง่าย"
            ],
      footerPhone: existing.footerPhone || brandProfile.contactPhone || "",
      footerLine: existing.footerLine || "Inbox เพจ: บ้านรักน้องหมา",
      ctaText: existing.ctaText || "ทักแชทเลือกไซส์ & โทนสีให้น้องหมาได้เลย",
      logoUrl: existing.logoUrl || "",
      realPhotos: Array.isArray(existing.realPhotos) ? existing.realPhotos : [],
      useAiBgGeneration: Boolean(existing.useAiBgGeneration)
    };
  }

  return {
    themeStyle: existing.themeStyle || "luxury_editorial",
    primaryColor: existing.primaryColor || "#111827",
    accentColor: existing.accentColor || "#10b981",
    badgeText: existing.badgeText || brandProfile.brandName || "KPN Marketing",
    promoBadge: existing.promoBadge || "โปรโมชันพิเศษเดือนนี้",
    priceHighlight: existing.priceHighlight || "ประเมินราคาฟรี",
    tagline: existing.tagline || brandProfile.commandDefault || "บริการคุณภาพ มาตรฐานมืออาชีพ",
    bullets:
      Array.isArray(existing.bullets) && existing.bullets.length > 0
        ? existing.bullets
        : [
            "มาตรฐานงานคุณภาพ ใส่ใจทุกรายละเอียด ตรงปก 100%",
            "ราคาโปร่งใส คุมงบได้จริง ปรึกษาฟรีไม่มีค่าใช้จ่าย",
            "ดูแลครบวงจรตั้งแต่เริ่มต้นจนส่งมอบงาน"
          ],
    footerPhone: existing.footerPhone || brandProfile.contactPhone || "",
    footerLine: existing.footerLine || "@742srmne",
    ctaText: existing.ctaText || "ทักแชทสอบถามรายละเอียดเพิ่มเติม",
    logoUrl: existing.logoUrl || "",
    realPhotos: Array.isArray(existing.realPhotos) ? existing.realPhotos : [],
    useAiBgGeneration: Boolean(existing.useAiBgGeneration)
  };
}

// โหลดรูปภาพเป็น Base64 Data URI (รองรับ data:, ไฟล์ในเครื่อง public/images/, และ URL ภายนอก)
async function resolveImageToDataUri(src = "", fallbackLocalRelPath = "") {
  try {
    if (src && src.startsWith("data:image/")) {
      return src;
    }
    // ถ้าระบุเป็น URL ของเซิร์ฟเวอร์เราเองที่มี /images/... ให้อ่านตรงจากดิสก์เลย (เร็ว 2ms ไม่ต้องยิง HTTP วนกลับมา)
    if (src && src.includes("/images/")) {
      const rel = src.slice(src.indexOf("/images/"));
      const localPath = path.join(PUBLIC_DIR, rel);
      if (fs.existsSync(localPath)) {
        const ext = path.extname(localPath).toLowerCase();
        const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
        return `data:${mime};base64,${fs.readFileSync(localPath).toString("base64")}`;
      }
    }
    if (src && src.startsWith("http")) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(src, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: controller.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const ct = (res.headers.get("content-type") || "image/jpeg").split(";")[0];
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 2000) {
          return `data:${ct};base64,${buf.toString("base64")}`;
        }
      }
    }
  } catch (e) {
    console.warn("[PosterDesigner] Image load warning:", e.message);
  }

  // Fallback ไปใช้ภาพความละเอียดสูงในเครื่อง
  if (fallbackLocalRelPath) {
    const fbPath = path.join(PUBLIC_DIR, fallbackLocalRelPath);
    if (fs.existsSync(fbPath)) {
      const ext = path.extname(fbPath).toLowerCase();
      const mime = ext === ".png" ? "image/png" : "image/jpeg";
      return `data:${mime};base64,${fs.readFileSync(fbPath).toString("base64")}`;
    }
  }
  return "";
}

function pickLocalFallbackPhoto(niche, textBlob = "") {
  const t = String(textBlob || "").toLowerCase();
  if (niche === "pet") {
    const p = "/images/pet/cozy_dog_bed_minimal.jpg";
    if (fs.existsSync(path.join(PUBLIC_DIR, p))) return p;
  }
  if (niche === "construction") {
    const p = "/images/construction/thai_modern_house_chiangmai.jpg";
    if (fs.existsSync(path.join(PUBLIC_DIR, p))) return p;
  }
  if (t.includes("ครัว") || t.includes("kitchen")) return "/images/builtin/builtin_thai_modern_kitchen.jpg";
  if (t.includes("ตู้เสื้อผ้า") || t.includes("closet")) return "/images/builtin/builtin_thai_walkin_closet.jpg";
  if (t.includes("เตียง") || t.includes("ห้องนอน") || t.includes("bedroom")) return "/images/builtin/builtin_thai_bedroom_headboard.jpg";
  if (t.includes("ทางเข้า") || t.includes("รองเท้า")) return "/images/builtin/builtin_thai_entryway_foyer.jpg";
  return "/images/builtin/builtin_thai_tv_wall.jpg";
}

// สร้าง SVG เครื่องหมายถูก (Vector Checkmark) คมชัด 100% ไม่พึ่ง Glyph ของฟอนต์
function svgCheckPath(cx, cy, strokeColor = "#ffffff") {
  return `<path d="M ${cx - 5.5} ${cy + 0.5} L ${cx - 1.5} ${cy + 4.5} L ${cx + 6} ${cy - 4}" fill="none" stroke="${strokeColor}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />`;
}

// คำนวณความกว้าง Pill ให้พอดีกับตัวอักษรไทยสมมาตรเป๊ะ
function calcPillWidth(text = "", fontSize = 24, padX = 56, minW = 190, maxW = 500) {
  const w = Math.round(visualCharLen(stripEmojisForPoster(text)) * (fontSize * 0.64) + padX);
  return Math.min(maxW, Math.max(minW, w));
}

// =========================================================================
// SVG POSTER BUILDERS (5 Agency-Grade Layouts — 1200 x 1200)
// =========================================================================
function buildPosterSvg({ themeStyle, kit, headline, subline, bullets, bgDataUri, bg2DataUri = "", bg3DataUri = "", logoDataUri }) {
  const W = 1200;
  const H = 1200;

  const rawBadge = stripEmojisForPoster(kit.badgeText || "KPN Studio").slice(0, 34);
  const rawPromo = stripEmojisForPoster(kit.promoBadge || "โปรโมชันพิเศษ").slice(0, 36);
  const rawPrice = stripEmojisForPoster(kit.priceHighlight || "").slice(0, 40);
  const badgeText = escapeXml(rawBadge);
  const promoBadge = escapeXml(rawPromo);
  const priceHighlight = escapeXml(rawPrice);
  const ctaText = escapeXml(stripEmojisForPoster(kit.ctaText || "ทักแชทสอบถามฟรี").slice(0, 42));
  const phoneClean = stripEmojisForPoster(kit.footerPhone || "");
  const lineClean = stripEmojisForPoster(kit.footerLine || "");
  const contactStr = escapeXml(
    [phoneClean ? `โทร ${phoneClean}` : "", lineClean ? `${lineClean}` : ""].filter(Boolean).join("   |   ") ||
      "ทักแชท Inbox เพจได้ตลอด 24 ชม."
  );

  // ปรับขนาดฟอนต์พาดหัวอัตโนมัติตามความยาวข้อความเพื่อไม่ให้ตัดคำกลางคัน
  const headVisLen = visualCharLen(stripEmojisForPoster(headline));
  const headFontSize = headVisLen > 54 ? 38 : headVisLen > 42 ? 41 : 44;
  const headMaxChars = headVisLen > 54 ? 33 : headVisLen > 42 ? 30 : 27;
  const headLines = wrapThaiText(headline, headMaxChars, 2);
  const subLines = wrapThaiText(subline, 52, 1);
  const cleanBullets = (bullets || []).slice(0, 3).map((b) => escapeXml(stripEmojisForPoster(b).slice(0, 62)));

  const logoSvg = logoDataUri
    ? `<rect x="44" y="38" width="74" height="74" rx="16" fill="#ffffff" fill-opacity="0.95" />
       <image href="${logoDataUri}" x="50" y="44" width="62" height="62" preserveAspectRatio="xMidYMid meet" />`
    : "";
  const badgeStartX = logoDataUri ? 132 : 44;

  // =====================================================================
  // THEME -2: EDITORIAL MINIMAL FULL-BLEED (โชว์รูปเต็มจอ 85% หรูแพงสไตล์นิตยสาร!)
  // =====================================================================
  if (themeStyle === "editorial_minimal") {
    const gold = kit.accentColor || "#d4af37";
    const brandPillW = calcPillWidth(rawBadge, 22, 54, 180, 440);
    const promoPillW = calcPillWidth(rawPromo, 21, 54, 210, 460);
    const edHeadLines = wrapThaiText(headline, 24, 2);
    const edHeadSize = headVisLen > 42 ? 46 : 52;
    const edHeadY = edHeadLines.length === 1 ? 948 : 906;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <defs>
        <linearGradient id="edVignette" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#050811" stop-opacity="0.58" />
          <stop offset="22%" stop-color="#050811" stop-opacity="0.04" />
          <stop offset="56%" stop-color="#050811" stop-opacity="0.06" />
          <stop offset="78%" stop-color="#050811" stop-opacity="0.62" />
          <stop offset="100%" stop-color="#050811" stop-opacity="0.93" />
        </linearGradient>
        <linearGradient id="edGold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${gold}" />
          <stop offset="100%" stop-color="#f7dc88" />
        </linearGradient>
      </defs>

      <!-- Full-bleed edge-to-edge hero photography -->
      <rect width="${W}" height="${H}" fill="#0b132b" />
      ${bgDataUri ? `<image href="${bgDataUri}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" />` : ""}
      <rect width="${W}" height="${H}" fill="url(#edVignette)" />

      <!-- Thin Architectural Hairline Frame -->
      <rect x="26" y="26" width="1148" height="1148" rx="22" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.5" />

      <!-- Minimal Floating Top Bar -->
      ${logoDataUri
        ? `<rect x="52" y="50" width="66" height="66" rx="33" fill="#ffffff" />
           <clipPath id="edLogoClip"><circle cx="85" cy="83" r="30" /></clipPath>
           <image href="${logoDataUri}" x="55" y="53" width="60" height="60" preserveAspectRatio="xMidYMid slice" clip-path="url(#edLogoClip)" />`
        : ""}
      <rect x="${logoDataUri ? 132 : 52}" y="56" width="${brandPillW}" height="52" rx="26" fill="rgba(10,15,28,0.55)" stroke="rgba(255,255,255,0.35)" stroke-width="1.4" />
      <text x="${(logoDataUri ? 132 : 52) + brandPillW / 2}" y="90" text-anchor="middle" font-family="Prompt" font-weight="600" font-size="22" fill="#ffffff">${badgeText}</text>

      <rect x="${W - 52 - promoPillW}" y="56" width="${promoPillW}" height="52" rx="26" fill="url(#edGold)" />
      <text x="${W - 52 - promoPillW / 2}" y="90" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="21" fill="#0b132b">${promoBadge}</text>

      <!-- Editorial Full-Bleed Typography (NO heavy box!) -->
      <rect x="56" y="${edHeadY - 62}" width="72" height="5" rx="2.5" fill="url(#edGold)" />
      ${priceHighlight ? `<text x="144" y="${edHeadY - 52}" font-family="Prompt" font-weight="600" font-size="24" fill="#f7dc88">${priceHighlight}</text>` : ""}

      ${edHeadLines
        .map(
          (line, idx) => `
          <text x="58" y="${edHeadY + idx * 64 + 3}" font-family="Prompt" font-weight="700" font-size="${edHeadSize}" fill="#000000" fill-opacity="0.55">${escapeXml(line)}</text>
          <text x="56" y="${edHeadY + idx * 64}" font-family="Prompt" font-weight="700" font-size="${edHeadSize}" fill="#ffffff">${escapeXml(line)}</text>
        `
        )
        .join("\n")}

      ${cleanBullets[0] ? `<text x="56" y="1028" font-family="Prompt" font-weight="400" font-size="22" fill="#e2e8f0">• ${cleanBullets[0]}   • ${cleanBullets[1] || ""}</text>` : ""}

      <!-- Ultra-Sleek Translucent Glass Footer Strip -->
      <rect x="52" y="1064" width="1096" height="84" rx="42" fill="rgba(6,11,24,0.72)" stroke="rgba(255,255,255,0.22)" stroke-width="1.5" />
      <rect x="64" y="1076" width="440" height="60" rx="30" fill="url(#edGold)" />
      <text x="284" y="1114" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="23" fill="#0b132b">${ctaText}</text>
      <text x="1118" y="1115" text-anchor="end" font-family="Prompt" font-weight="600" font-size="25" fill="#ffffff">${contactStr}</text>
    </svg>`;
  }

  // =====================================================================
  // THEME -1: BEFORE / AFTER SPLIT (แบ่งครึ่งก่อน-หลัง หยุดนิ้วสายรีโนเวท/บิ้วอิน!)
  // =====================================================================
  if (themeStyle === "before_after") {
    const gold = kit.accentColor || "#d4af37";
    const navy = kit.primaryColor || "#0b132b";
    const photoRight = bg2DataUri || bgDataUri;
    const baHeadLines = wrapThaiText(headline, 28, 2);
    const baHeadY = baHeadLines.length === 1 ? 956 : 932;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <defs>
        <clipPath id="baLeft"><rect x="0" y="0" width="596" height="850" /></clipPath>
        <clipPath id="baRight"><rect x="604" y="0" width="596" height="850" /></clipPath>
        <linearGradient id="baGold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${gold}" />
          <stop offset="100%" stop-color="#f5d57a" />
        </linearGradient>
        <linearGradient id="baFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#050811" stop-opacity="0.35" />
          <stop offset="65%" stop-color="#050811" stop-opacity="0.05" />
          <stop offset="100%" stop-color="${navy}" stop-opacity="1" />
        </linearGradient>
      </defs>

      <rect width="${W}" height="${H}" fill="${navy}" />

      <!-- Left: BEFORE / มุมที่ 1 -->
      ${bgDataUri ? `<image href="${bgDataUri}" x="0" y="0" width="600" height="850" preserveAspectRatio="xMidYMid slice" clip-path="url(#baLeft)" />` : ""}
      <rect x="0" y="0" width="596" height="850" fill="#1e293b" fill-opacity="0.28" />

      <!-- Right: AFTER / มุมที่ 2 -->
      ${photoRight ? `<image href="${photoRight}" x="600" y="0" width="600" height="850" preserveAspectRatio="xMidYMid slice" clip-path="url(#baRight)" />` : ""}
      <rect x="0" y="0" width="${W}" height="850" fill="url(#baFade)" />

      <!-- Glowing Gold Center Split Divider -->
      <rect x="596" y="0" width="8" height="850" fill="url(#baGold)" />
      <circle cx="600" cy="425" r="46" fill="${navy}" stroke="${gold}" stroke-width="5" />
      <text x="600" y="436" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="26" fill="#f5d57a">VS</text>

      <!-- Top Pills: BEFORE & AFTER -->
      <rect x="38" y="38" width="210" height="50" rx="25" fill="rgba(15,23,42,0.82)" stroke="rgba(255,255,255,0.35)" stroke-width="1.5" />
      <text x="143" y="71" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="22" fill="#e2e8f0">BEFORE • มุม 1</text>

      <rect x="${W - 268}" y="38" width="230" height="50" rx="25" fill="url(#baGold)" />
      <text x="${W - 153}" y="71" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="22" fill="#0b132b">AFTER • สวยจบจริง!</text>

      <!-- Bottom Transformation Strip -->
      <text x="52" y="876" font-family="Prompt" font-weight="600" font-size="22" fill="#f5d57a">${badgeText}   •   ${promoBadge}</text>
      ${baHeadLines
        .map(
          (line, idx) =>
            `<text x="52" y="${baHeadY + idx * 54}" font-family="Prompt" font-weight="700" font-size="${headFontSize}" fill="#ffffff">${escapeXml(line)}</text>`
        )
        .join("\n")}

      <rect x="44" y="1060" width="1112" height="96" rx="18" fill="#060b19" stroke="${gold}" stroke-width="1.6" stroke-opacity="0.55" />
      <rect x="62" y="1078" width="460" height="60" rx="14" fill="url(#baGold)" />
      <text x="292" y="1116" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="23" fill="#0b132b">${ctaText}</text>
      <text x="1132" y="1117" text-anchor="end" font-family="Prompt" font-weight="700" font-size="25" fill="#f5d57a">${contactStr}</text>
    </svg>`;
  }

  // =====================================================================
  // THEME 0: COLLAGE SHOWCASE (นิตยสารโชว์ผลงานจริง 3 มุมใน 1 โปสเตอร์!)
  // =====================================================================
  if (themeStyle === "collage_showcase" || themeStyle === "before_after") {
    const navy = kit.primaryColor || "#0b132b";
    const gold = kit.accentColor || "#d4af37";
    const headYStart = headLines.length === 1 ? 824 : 802;
    const brandPillW = calcPillWidth(rawBadge, 23, 56, 200, 460);
    const promoPillW = calcPillWidth(rawPromo, 22, 56, 220, 470);
    const photo2 = bg2DataUri || bgDataUri;
    const photo3 = bg3DataUri || bgDataUri;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <defs>
        <clipPath id="colMain"><rect x="40" y="128" width="684" height="584" rx="24" /></clipPath>
        <clipPath id="colTopR"><rect x="740" y="128" width="420" height="284" rx="22" /></clipPath>
        <clipPath id="colBotR"><rect x="740" y="428" width="420" height="284" rx="22" /></clipPath>
        <linearGradient id="colGold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${gold}" />
          <stop offset="100%" stop-color="#f5d57a" />
        </linearGradient>
      </defs>

      <rect width="${W}" height="${H}" fill="${navy}" />

      <!-- Top Header Bar -->
      ${logoDataUri
        ? `<rect x="40" y="34" width="72" height="72" rx="16" fill="#ffffff" />
           <image href="${logoDataUri}" x="46" y="40" width="60" height="60" preserveAspectRatio="xMidYMid meet" />`
        : ""}
      <rect x="${logoDataUri ? 126 : 40}" y="42" width="${brandPillW}" height="56" rx="28" fill="rgba(255,255,255,0.1)" stroke="${gold}" stroke-width="1.6" />
      <text x="${(logoDataUri ? 126 : 40) + brandPillW / 2}" y="78" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="23" fill="#ffffff">${badgeText}</text>

      <rect x="${W - 40 - promoPillW}" y="42" width="${promoPillW}" height="56" rx="28" fill="url(#colGold)" />
      <text x="${W - 40 - promoPillW / 2}" y="78" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="22" fill="#0b132b">${promoBadge}</text>

      <!-- 3-Photo Real Project Magazine Grid -->
      <rect x="40" y="128" width="684" height="584" rx="24" fill="#1e293b" />
      ${bgDataUri ? `<image href="${bgDataUri}" x="40" y="128" width="684" height="584" preserveAspectRatio="xMidYMid slice" clip-path="url(#colMain)" />` : ""}
      <rect x="40" y="128" width="684" height="584" rx="24" fill="none" stroke="${gold}" stroke-width="2.5" stroke-opacity="0.55" />

      <rect x="740" y="128" width="420" height="284" rx="22" fill="#1e293b" />
      ${photo2 ? `<image href="${photo2}" x="740" y="128" width="420" height="284" preserveAspectRatio="xMidYMid slice" clip-path="url(#colTopR)" />` : ""}
      <rect x="740" y="128" width="420" height="284" rx="22" fill="none" stroke="${gold}" stroke-width="2" stroke-opacity="0.45" />

      <rect x="740" y="428" width="420" height="284" rx="22" fill="#1e293b" />
      ${photo3 ? `<image href="${photo3}" x="740" y="428" width="420" height="284" preserveAspectRatio="xMidYMid slice" clip-path="url(#colBotR)" />` : ""}
      <rect x="740" y="428" width="420" height="284" rx="22" fill="none" stroke="${gold}" stroke-width="2" stroke-opacity="0.45" />

      <!-- Real Project Tag on Hero -->
      <rect x="60" y="652" width="236" height="42" rx="21" fill="rgba(11,19,43,0.86)" stroke="${gold}" stroke-width="1.5" />
      <text x="178" y="680" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="19" fill="#f5d57a">ผลงานหน้างานจริง 100%</text>

      <!-- Headline & Offer -->
      ${priceHighlight ? `<text x="48" y="746" font-family="Prompt" font-weight="600" font-size="22" fill="#f5d57a">${priceHighlight}</text>` : ""}
      ${headLines
        .map(
          (line, idx) =>
            `<text x="48" y="${headYStart + idx * 52}" font-family="Prompt" font-weight="700" font-size="${headFontSize}" fill="#ffffff">${escapeXml(line)}</text>`
        )
        .join("\n")}

      <!-- 3 Compact Value Bullets -->
      ${cleanBullets
        .map(
          (b, idx) => `
          <circle cx="62" cy="${922 + idx * 42}" r="10" fill="url(#colGold)" />
          ${svgCheckPath(62, 922 + idx * 42, "#0b132b")}
          <text x="86" y="${930 + idx * 42}" font-family="Prompt" font-weight="500" font-size="22" fill="#e2e8f0">${b}</text>
        `
        )
        .join("\n")}

      <!-- Footer Contact Bar -->
      <rect x="40" y="1062" width="1120" height="94" rx="16" fill="#060b19" stroke="${gold}" stroke-width="1.4" stroke-opacity="0.5" />
      <rect x="58" y="1079" width="460" height="60" rx="12" fill="url(#colGold)" />
      <text x="288" y="1117" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="23" fill="#0b132b">${ctaText}</text>
      <text x="1136" y="1118" text-anchor="end" font-family="Prompt" font-weight="700" font-size="25" fill="#f5d57a">${contactStr}</text>
    </svg>`;
  }

  // =====================================================================
  // THEME 1: COZY CUTE (สำหรับ บ้านรักน้องหมา — โทนครีมละมุน อบอุ่น น่ารัก)
  // =====================================================================
  if (themeStyle === "cozy_cute") {
    const accent = kit.accentColor || "#e07a3f";
    const darkBrown = kit.primaryColor || "#4a2e1f";
    const headYStart = headLines.length === 1 ? 820 : 792;
    const brandPillW = calcPillWidth(rawBadge, 25, 60, 200, 440);
    const promoPillW = calcPillWidth(rawPromo, 22, 60, 240, 480);
    const pricePillW = calcPillWidth(rawPrice, 23, 60, 240, 480);

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <defs>
        <clipPath id="petPhotoClip">
          <rect x="44" y="44" width="1112" height="656" rx="34" />
        </clipPath>
        <linearGradient id="petBgGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fffaf3" />
          <stop offset="100%" stop-color="#f7ead9" />
        </linearGradient>
        <linearGradient id="petPhotoFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#000000" stop-opacity="0.22" />
          <stop offset="35%" stop-color="#000000" stop-opacity="0" />
          <stop offset="100%" stop-color="#4a2e1f" stop-opacity="0.25" />
        </linearGradient>
      </defs>

      <!-- Warm Cream Poster Canvas -->
      <rect width="${W}" height="${H}" fill="url(#petBgGrad)" />
      <!-- Decorative Soft Circles -->
      <circle cx="1130" cy="1120" r="170" fill="${accent}" fill-opacity="0.09" />
      <circle cx="80" cy="1140" r="130" fill="#d4a373" fill-opacity="0.12" />

      <!-- Rounded Hero Photo -->
      <rect x="44" y="44" width="1112" height="656" rx="34" fill="#eadbc8" />
      ${bgDataUri ? `<image href="${bgDataUri}" x="44" y="44" width="1112" height="656" preserveAspectRatio="xMidYMid slice" clip-path="url(#petPhotoClip)" />` : ""}
      <rect x="44" y="44" width="1112" height="656" rx="34" fill="url(#petPhotoFade)" />
      <rect x="44" y="44" width="1112" height="656" rx="34" fill="none" stroke="#ffffff" stroke-width="6" />

      <!-- Top Floating Brand & Promo Pills -->
      ${logoSvg}
      <rect x="${badgeStartX + 22}" y="70" width="${brandPillW}" height="56" rx="28" fill="#ffffff" fill-opacity="0.95" />
      <text x="${badgeStartX + 22 + brandPillW / 2}" y="106" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="25" fill="${darkBrown}">${badgeText}</text>

      <rect x="${W - 68 - promoPillW}" y="70" width="${promoPillW}" height="56" rx="28" fill="${accent}" />
      <text x="${W - 68 - promoPillW / 2}" y="106" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="22" fill="#ffffff">${promoBadge}</text>

      <!-- Overlapping Warm Price Tag Pill -->
      ${priceHighlight ? `
      <rect x="74" y="666" width="${pricePillW}" height="54" rx="27" fill="${darkBrown}" />
      <text x="${74 + pricePillW / 2}" y="701" text-anchor="middle" font-family="Prompt" font-weight="600" font-size="23" fill="#fde68a">${priceHighlight}</text>
      ` : ""}

      <!-- Editorial Headline -->
      ${headLines
        .map(
          (line, idx) =>
            `<text x="64" y="${headYStart + idx * 56}" font-family="Prompt" font-weight="700" font-size="${headFontSize}" fill="${darkBrown}">${escapeXml(line)}</text>`
        )
        .join("\n")}

      <!-- 3 Clean Soft Feature Cards -->
      ${cleanBullets
        .map(
          (b, idx) => `
          <circle cx="78" cy="${902 + idx * 46}" r="12" fill="${accent}" />
          ${svgCheckPath(78, 902 + idx * 46, "#ffffff")}
          <text x="104" y="${910 + idx * 46}" font-family="Prompt" font-weight="500" font-size="24" fill="#5c4033">${b}</text>
        `
        )
        .join("\n")}

      <!-- Bottom Warm CTA Bar -->
      <rect x="44" y="1058" width="1112" height="98" rx="26" fill="${darkBrown}" />
      <rect x="64" y="1076" width="540" height="62" rx="31" fill="${accent}" />
      <text x="334" y="1116" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="24" fill="#ffffff">${ctaText}</text>
      <text x="1126" y="1116" text-anchor="end" font-family="Prompt" font-weight="600" font-size="24" fill="#fde68a">${contactStr}</text>
    </svg>`;
  }

  // =====================================================================
  // THEME 2: CLEAN TRUST (สำหรับ KPN Construction รับสร้างบ้าน & สินเชื่อ)
  // =====================================================================
  if (themeStyle === "clean_trust") {
    const primary = kit.primaryColor || "#0f2942";
    const accent = kit.accentColor || "#0ea5e9";
    const headYStart = headLines.length === 1 ? 775 : 750;
    const brandPillW = calcPillWidth(rawBadge, 25, 56, 240, 500);
    const promoPillW = calcPillWidth(rawPromo, 23, 56, 260, 500);

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <defs>
        <linearGradient id="houseFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0f172a" stop-opacity="0.38" />
          <stop offset="30%" stop-color="#0f172a" stop-opacity="0.05" />
          <stop offset="72%" stop-color="${primary}" stop-opacity="0.3" />
          <stop offset="100%" stop-color="${primary}" stop-opacity="1" />
        </linearGradient>
        <linearGradient id="blueBar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${accent}" />
          <stop offset="100%" stop-color="#2563eb" />
        </linearGradient>
      </defs>

      <!-- Top Full-Bleed Architectural Photo -->
      <rect width="${W}" height="${H}" fill="${primary}" />
      ${bgDataUri ? `<image href="${bgDataUri}" x="0" y="0" width="${W}" height="740" preserveAspectRatio="xMidYMid slice" />` : ""}
      <rect x="0" y="0" width="${W}" height="740" fill="url(#houseFade)" />

      <!-- Top Brand & Offer Badges -->
      ${logoSvg}
      <rect x="${badgeStartX}" y="42" width="${brandPillW}" height="58" rx="14" fill="${primary}" fill-opacity="0.92" stroke="${accent}" stroke-width="2" />
      <text x="${badgeStartX + brandPillW / 2}" y="79" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="25" fill="#ffffff">${badgeText}</text>

      <rect x="${W - 44 - promoPillW}" y="42" width="${promoPillW}" height="58" rx="29" fill="#f59e0b" />
      <text x="${W - 44 - promoPillW / 2}" y="79" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="23" fill="#0f172a">${promoBadge}</text>

      <!-- Architectural Divider Accent Line -->
      <rect x="52" y="680" width="110" height="7" rx="4" fill="#38bdf8" />
      ${priceHighlight ? `<text x="180" y="692" font-family="Prompt" font-weight="700" font-size="24" fill="#fde047">${priceHighlight}</text>` : ""}

      <!-- Bold Headline -->
      ${headLines
        .map(
          (line, idx) =>
            `<text x="52" y="${headYStart + idx * 56}" font-family="Prompt" font-weight="700" font-size="${headFontSize}" fill="#ffffff">${escapeXml(line)}</text>`
        )
        .join("\n")}

      <!-- 3 Crisp Checkpoints -->
      ${cleanBullets
        .map(
          (b, idx) => `
          <rect x="52" y="${868 + idx * 52}" width="26" height="26" rx="7" fill="#10b981" />
          ${svgCheckPath(65, 881 + idx * 52, "#ffffff")}
          <text x="92" y="${889 + idx * 52}" font-family="Prompt" font-weight="500" font-size="24" fill="#e2e8f0">${b}</text>
        `
        )
        .join("\n")}

      <!-- Bottom Solid Contact & CTA Bar -->
      <rect x="0" y="1062" width="${W}" height="138" fill="#071829" />
      <rect x="0" y="1062" width="${W}" height="4" fill="url(#blueBar)" />
      <rect x="48" y="1096" width="520" height="68" rx="16" fill="url(#blueBar)" />
      <text x="308" y="1139" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="25" fill="#ffffff">${ctaText}</text>
      <text x="1152" y="1122" text-anchor="end" font-family="Prompt" font-weight="700" font-size="26" fill="#fde047">${contactStr}</text>
      <text x="1152" y="1156" text-anchor="end" font-family="Prompt" font-weight="400" font-size="19" fill="#94a3b8">${escapeXml(stripEmojisForPoster(kit.tagline || "").slice(0, 62))}</text>
    </svg>`;
  }

  // =====================================================================
  // THEME 3: PROMO IMPACT (โปรโมชันปิดการขายวันหยุด / Flash Deal)
  // =====================================================================
  if (themeStyle === "promo_impact") {
    const accent = kit.accentColor || "#10b981";
    const headYStart = headLines.length === 1 ? 780 : 754;
    const brandPillW = calcPillWidth(rawBadge, 24, 56, 220, 480);

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <defs>
        <linearGradient id="promoFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#090d16" stop-opacity="0.45" />
          <stop offset="40%" stop-color="#090d16" stop-opacity="0.1" />
          <stop offset="100%" stop-color="#090d16" stop-opacity="0.98" />
        </linearGradient>
        <linearGradient id="promoRibbon" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#ef4444" />
        </linearGradient>
      </defs>

      <rect width="${W}" height="${H}" fill="#090d16" />
      ${bgDataUri ? `<image href="${bgDataUri}" x="0" y="0" width="${W}" height="760" preserveAspectRatio="xMidYMid slice" />` : ""}
      <rect x="0" y="0" width="${W}" height="760" fill="url(#promoFade)" />

      <!-- Bold Promo Top Bar -->
      <rect x="0" y="0" width="${W}" height="96" fill="url(#promoRibbon)" />
      <text x="600" y="61" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="33" fill="#ffffff">SPECIAL PROMOTION  •  ${promoBadge}</text>

      <!-- Brand Badge -->
      ${logoSvg}
      <rect x="48" y="124" width="${brandPillW}" height="52" rx="26" fill="#090d16" fill-opacity="0.82" stroke="#fbbf24" stroke-width="2" />
      <text x="${48 + brandPillW / 2}" y="158" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="24" fill="#fef08a">${badgeText}</text>

      <!-- Offer Highlight Box -->
      <rect x="48" y="638" width="1104" height="66" rx="14" fill="#10b981" fill-opacity="0.22" stroke="#10b981" stroke-width="2" />
      <text x="600" y="681" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="28" fill="#6ee7b7">${priceHighlight || promoBadge}</text>

      <!-- Headline -->
      ${headLines
        .map(
          (line, idx) =>
            `<text x="52" y="${headYStart + idx * 56}" font-family="Prompt" font-weight="700" font-size="${headFontSize}" fill="#ffffff">${escapeXml(line)}</text>`
        )
        .join("\n")}

      <!-- Bullets -->
      ${cleanBullets
        .map(
          (b, idx) => `
          <circle cx="66" cy="${884 + idx * 48}" r="11" fill="#f59e0b" />
          ${svgCheckPath(66, 884 + idx * 48, "#090d16")}
          <text x="92" y="${892 + idx * 48}" font-family="Prompt" font-weight="500" font-size="24" fill="#f1f5f9">${b}</text>
        `
        )
        .join("\n")}

      <!-- Bottom Urgent CTA -->
      <rect x="44" y="1062" width="1112" height="96" rx="20" fill="${accent}" />
      <text x="600" y="1106" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="30" fill="#022c22">${ctaText}</text>
      <text x="600" y="1142" text-anchor="middle" font-family="Prompt" font-weight="600" font-size="22" fill="#052e16">${contactStr}</text>
    </svg>`;
  }

  // =====================================================================
  // THEME 4 (DEFAULT): LUXURY EDITORIAL (สำหรับ KPN บิ้วอิน เชียงใหม่ — น้ำเงินเข้ม + ทองแชมเปญ)
  // =====================================================================
  const navy = kit.primaryColor || "#0b132b";
  const gold = kit.accentColor || "#d4af37";
  const headYStart = headLines.length === 1 ? 772 : 746;
  const brandPillW = calcPillWidth(rawBadge, 24, 56, 220, 480);
  const promoPillW = calcPillWidth(rawPromo, 22, 56, 240, 480);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <linearGradient id="luxFade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#050914" stop-opacity="0.45" />
        <stop offset="28%" stop-color="#050914" stop-opacity="0.05" />
        <stop offset="68%" stop-color="${navy}" stop-opacity="0.45" />
        <stop offset="100%" stop-color="${navy}" stop-opacity="1" />
      </linearGradient>
      <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#f3d27a" />
        <stop offset="50%" stop-color="${gold}" />
        <stop offset="100%" stop-color="#b8860b" />
      </linearGradient>
    </defs>

    <!-- Base Dark Luxury Canvas -->
    <rect width="${W}" height="${H}" fill="${navy}" />

    <!-- Full-Bleed Interior Photography -->
    ${bgDataUri ? `<image href="${bgDataUri}" x="0" y="0" width="${W}" height="740" preserveAspectRatio="xMidYMid slice" />` : ""}
    <rect x="0" y="0" width="${W}" height="740" fill="url(#luxFade)" />

    <!-- Luxury Thin Gold Frame Border -->
    <rect x="24" y="24" width="${W - 48}" height="${H - 48}" rx="18" fill="none" stroke="url(#goldGrad)" stroke-width="2" stroke-opacity="0.55" />

    <!-- Top Brand & Gold Promo Pill -->
    ${logoSvg}
    <rect x="${badgeStartX}" y="46" width="${brandPillW}" height="54" rx="10" fill="#090f1f" fill-opacity="0.86" stroke="${gold}" stroke-width="1.5" />
    <text x="${badgeStartX + brandPillW / 2}" y="81" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="24" fill="#f8fafc">${badgeText}</text>

    <rect x="${W - 46 - promoPillW}" y="46" width="${promoPillW}" height="54" rx="27" fill="url(#goldGrad)" />
    <text x="${W - 46 - promoPillW / 2}" y="81" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="22" fill="#0b132b">${promoBadge}</text>

    <!-- Gold Editorial Rule + Offer Tag -->
    <rect x="56" y="676" width="90" height="5" rx="3" fill="url(#goldGrad)" />
    ${priceHighlight ? `<text x="164" y="686" font-family="Prompt" font-weight="600" font-size="22" fill="#f3d27a">${priceHighlight}</text>` : ""}

    <!-- Main Bold Luxury Headline -->
    ${headLines
      .map(
        (line, idx) =>
          `<text x="56" y="${headYStart + idx * 54}" font-family="Prompt" font-weight="700" font-size="${headFontSize}" fill="#ffffff">${escapeXml(line)}</text>`
      )
      .join("\n")}

    ${subLines[0] ? `<text x="56" y="${headYStart + headLines.length * 54 + 6}" font-family="Prompt" font-weight="400" font-size="22" fill="#cbd5e1">${escapeXml(subLines[0])}</text>` : ""}

    <!-- 3 Key Luxury Value Points -->
    ${cleanBullets
      .map(
        (b, idx) => `
        <circle cx="68" cy="${888 + idx * 46}" r="11" fill="url(#goldGrad)" />
        ${svgCheckPath(68, 888 + idx * 46, "#0b132b")}
        <text x="92" y="${896 + idx * 46}" font-family="Prompt" font-weight="500" font-size="23" fill="#e2e8f0">${b}</text>
      `
      )
      .join("\n")}

    <!-- Bottom Luxury Contact Bar -->
    <rect x="44" y="1056" width="1112" height="96" rx="16" fill="#060b19" stroke="${gold}" stroke-width="1.2" stroke-opacity="0.45" />
    <rect x="62" y="1074" width="460" height="60" rx="12" fill="url(#goldGrad)" />
    <text x="292" y="1112" text-anchor="middle" font-family="Prompt" font-weight="700" font-size="23" fill="#0b132b">${ctaText}</text>
    <text x="1132" y="1113" text-anchor="end" font-family="Prompt" font-weight="700" font-size="25" fill="#f3d27a">${contactStr}</text>
  </svg>`;
}

// =========================================================================
// MAIN RENDERER: สร้างไฟล์ PNG โปสเตอร์จริงพร้อมแคช (คืน Buffer PNG)
// =========================================================================
async function renderBrandPosterPng({
  brandProfile = {},
  campaign = null,
  overrideTheme = null,
  overrideHeadline = null,
  overridePhotoUrl = null,
  cacheKey = null
}) {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }

  if (cacheKey) {
    const safeKey = String(cacheKey).replace(/[^a-zA-Z0-9_-]/g, "");
    const cacheFile = path.join(CACHE_DIR, `${safeKey}.png`);
    if (fs.existsSync(cacheFile)) {
      return fs.readFileSync(cacheFile);
    }
  }

  const niche = detectNiche(brandProfile);
  const kit = getDefaultBrandKit(brandProfile);
  const themeStyle = overrideTheme || kit.themeStyle || "luxury_editorial";

  const todayPlan = campaign?.pageAnalysis?.todayPlan || brandProfile?.lastPageAnalysis?.todayPlan || null;
  const headline =
    overrideHeadline ||
    todayPlan?.title ||
    campaign?.brief?.autonomousAngle ||
    campaign?.brief?.productName ||
    kit.tagline ||
    brandProfile.brandName;

  const subline = todayPlan?.angle || kit.tagline || "";

  // เลือกภาพพื้นหลังแบบไม่ซ้ำ (Shuffle-Bag Anti-Repeat): 1) รูปที่ระบุ 2) รูปจริงที่ยังไม่เคยใช้จากคลัง 60 รูป 3) รูปท้องถิ่น
  const seed = campaign?.id
    ? Math.abs(campaign.id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0))
    : Math.floor(Date.now() / 60000);
  const freshPool = pickFreshPhotosForBrand(brandProfile, 3, { markUsed: false, seed });
  let chosenBgSrc = overridePhotoUrl || freshPool[0] || "";
  if (!chosenBgSrc && campaign?.visualAssets?.rawPhotoUrl) {
    chosenBgSrc = campaign.visualAssets.rawPhotoUrl;
  }

  const localFallback = pickLocalFallbackPhoto(niche, `${headline} ${brandProfile.brandName || ""}`);
  const bgDataUri = await resolveImageToDataUri(chosenBgSrc || localFallback, localFallback);
  let bg2DataUri = "";
  let bg3DataUri = "";
  if (themeStyle === "collage_showcase" || themeStyle === "before_after") {
    const src2 = freshPool.find((u) => u && u !== chosenBgSrc) || freshPool[1] || localFallback;
    const src3 = freshPool.find((u) => u && u !== chosenBgSrc && u !== src2) || freshPool[2] || localFallback;
    [bg2DataUri, bg3DataUri] = await Promise.all([
      resolveImageToDataUri(src2, localFallback),
      resolveImageToDataUri(src3, localFallback)
    ]);
  }
  const logoDataUri = kit.logoUrl ? await resolveImageToDataUri(kit.logoUrl, "") : "";

  const svg = buildPosterSvg({
    themeStyle,
    kit,
    headline,
    subline,
    bullets: kit.bullets,
    bgDataUri,
    bg2DataUri,
    bg3DataUri,
    logoDataUri
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: 1200 },
    font: {
      fontFiles: FONT_FILES,
      loadSystemFonts: false,
      defaultFontFamily: "Prompt"
    }
  });

  const pngData = resvg.render();
  const pngBuffer = pngData.asPng();

  if (cacheKey) {
    const safeKey = String(cacheKey).replace(/[^a-zA-Z0-9_-]/g, "");
    const cacheFile = path.join(CACHE_DIR, `${safeKey}.png`);
    try {
      fs.writeFileSync(cacheFile, pngBuffer);
    } catch (e) {}
  }

  return pngBuffer;
}

// เรนเดอร์โปสเตอร์เป็นไฟล์ JPEG (image/jpeg) 100% ตามมาตรฐานที่ Instagram Graph API และ TikTok Photo API บังคับใช้
async function renderBrandPosterJpeg({
  brandProfile = {},
  campaign = null,
  overrideTheme = null,
  overrideHeadline = null,
  overridePhotoUrl = null,
  cacheKey = null
}) {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }

  if (cacheKey) {
    const safeKey = String(cacheKey).replace(/[^a-zA-Z0-9_-]/g, "");
    const cacheFile = path.join(CACHE_DIR, `${safeKey}.jpg`);
    if (fs.existsSync(cacheFile)) {
      return fs.readFileSync(cacheFile);
    }
  }

  const niche = detectNiche(brandProfile);
  const kit = getDefaultBrandKit(brandProfile);
  const themeStyle = overrideTheme || kit.themeStyle || "luxury_editorial";
  const todayPlan = campaign?.pageAnalysis?.todayPlan || brandProfile?.lastPageAnalysis?.todayPlan || null;
  const headline =
    overrideHeadline ||
    todayPlan?.title ||
    campaign?.brief?.autonomousAngle ||
    campaign?.brief?.productName ||
    kit.tagline ||
    brandProfile.brandName;
  const subline = todayPlan?.angle || kit.tagline || "";

  const seed = campaign?.id
    ? Math.abs(campaign.id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0))
    : Math.floor(Date.now() / 60000);
  const freshPool = pickFreshPhotosForBrand(brandProfile, 3, { markUsed: false, seed });
  let chosenBgSrc = overridePhotoUrl || freshPool[0] || "";
  if (!chosenBgSrc && campaign?.visualAssets?.rawPhotoUrl) {
    chosenBgSrc = campaign.visualAssets.rawPhotoUrl;
  }

  const localFallback = pickLocalFallbackPhoto(niche, `${headline} ${brandProfile.brandName || ""}`);
  const bgDataUri = await resolveImageToDataUri(chosenBgSrc || localFallback, localFallback);
  let bg2DataUri = "";
  let bg3DataUri = "";
  if (themeStyle === "collage_showcase" || themeStyle === "before_after") {
    const src2 = freshPool.find((u) => u && u !== chosenBgSrc) || freshPool[1] || localFallback;
    const src3 = freshPool.find((u) => u && u !== chosenBgSrc && u !== src2) || freshPool[2] || localFallback;
    [bg2DataUri, bg3DataUri] = await Promise.all([
      resolveImageToDataUri(src2, localFallback),
      resolveImageToDataUri(src3, localFallback)
    ]);
  }
  const logoDataUri = kit.logoUrl ? await resolveImageToDataUri(kit.logoUrl, "") : "";

  const svg = buildPosterSvg({
    themeStyle,
    kit,
    headline,
    subline,
    bullets: kit.bullets,
    bgDataUri,
    bg2DataUri,
    bg3DataUri,
    logoDataUri
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: 1200 },
    font: {
      fontFiles: FONT_FILES,
      loadSystemFonts: false,
      defaultFontFamily: "Prompt"
    }
  });

  const rendered = resvg.render();
  const jpegEncoded = jpeg.encode(
    {
      data: rendered.pixels,
      width: rendered.width,
      height: rendered.height
    },
    90
  );
  const jpgBuffer = Buffer.from(jpegEncoded.data);

  if (cacheKey) {
    const safeKey = String(cacheKey).replace(/[^a-zA-Z0-9_-]/g, "");
    const cacheFile = path.join(CACHE_DIR, `${safeKey}.jpg`);
    try {
      fs.writeFileSync(cacheFile, jpgBuffer);
    } catch (e) {}
  }

  return jpgBuffer;
}

function clearPosterCache(cacheKeyPrefix = "") {
  try {
    if (!fs.existsSync(CACHE_DIR)) return;
    for (const f of fs.readdirSync(CACHE_DIR)) {
      if (!cacheKeyPrefix || f.startsWith(cacheKeyPrefix)) {
        fs.unlinkSync(path.join(CACHE_DIR, f));
      }
    }
  } catch (e) {}
}

module.exports = {
  getDefaultBrandKit,
  renderBrandPosterPng,
  renderBrandPosterJpeg,
  clearPosterCache,
  detectNiche
};
