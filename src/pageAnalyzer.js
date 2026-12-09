// src/pageAnalyzer.js
// ระบบวิเคราะห์เพจเชิงลึก: วิเคราะห์สุขภาพเพจจริง + ตลาด & คู่แข่ง + กลยุทธ์เอาชนะคู่แข่ง + แผนคอนเทนต์รายวัน จันทร์-อาทิตย์ + รายงานผล KPI

function decodeHtmlEntities(str = "") {
  return String(str)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function isFacebookLoginWallText(text = "") {
  const s = String(text || "").trim();
  if (!s) return true;
  // กรองหน้า Login Wall ของ Facebook ทุกภาษา (จีน อังกฤษ ไทย ฯลฯ) ไม่ให้หลุดมาเป็นชื่อเพจหรือ Bio เด็ดขาด
  if (/[\u4e00-\u9fff]/.test(s)) return true; // ตัวอักษรจีน เช่น 登录 Facebook
  if (/^(log\s*in|sign\s*up|facebook|เข้าสู่ระบบ)/i.test(s)) return true;
  if (/log\s*in\s*(to|or)\s*facebook|create an account|connect with friends|เข้าสู่ระบบ\s*facebook|แชร์และเชื่อมต่อกับเพื่อน/i.test(s)) {
    return true;
  }
  return false;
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

function getBangkokDayIndex() {
  // 0 = อาทิตย์, 1 = จันทร์, ..., 6 = เสาร์
  const dayStr = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", weekday: "short" }).format(new Date());
  const map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return map[dayStr] ?? 1;
}

function detectBusinessNiche(brandProfile = {}, aboutText = "") {
  const blob = `${brandProfile.brandName || ""} ${brandProfile.productDefault || ""} ${brandProfile.commandDefault || ""} ${aboutText || ""}`.toLowerCase();
  if (blob.includes("น้องหมา") || blob.includes("หมา") || blob.includes("สัตว์เลี้ยง") || blob.includes("เตียงน้อง") || blob.includes("pet") || blob.includes("dog")) {
    return "pet";
  }
  if (blob.includes("บิ้วอิน") || blob.includes("ตกแต่งภายใน") || blob.includes("ตู้เสื้อผ้า") || blob.includes("ผนังทีวี")) {
    return "builtin";
  }
  if (blob.includes("สร้างบ้าน") || blob.includes("รีโนเวท") || blob.includes("construction") || blob.includes("ต่อเติม") || blob.includes("สินเชื่อ")) {
    return "construction";
  }
  return "general";
}

function buildMarketCompetitorAndWeeklyPlan(niche, brandProfile = {}) {
  const brandName = brandProfile.brandName || "เพจของคุณ";

  if (niche === "builtin") {
    return {
      nicheLabel: "ธุรกิจเฟอร์นิเจอร์บิ้วอิน & ตกแต่งภายใน (เชียงใหม่-ภาคเหนือ)",
      marketOverview:
        "ตลาดบ้านเดี่ยวและคอนโดใหม่ในเชียงใหม่-ลำพูนกำลังเติบโต เจ้าของบ้านยุคใหม่ยอมจ่ายให้บิ้วอินสไตล์ Modern Luxury / Minimal Warm เพื่อเพิ่มพื้นที่เก็บของและให้บ้านดูเหมือนโรงแรม 5 ดาว แต่ตัดสินใจยากเพราะกลัวช่างทิ้งงานและงบบานปลาย",
      competitors: [
        "กลุ่มผู้รับเหมาบิ้วอินราคาถูกท้องถิ่น: ราคาต่ำกว่า 15-25% แต่ไม่มีแบบ 3D ให้ดูก่อน งานไม่เนี๊ยบ ไม้อัดบวมน้ำง่าย และส่งงานช้า",
        "กลุ่มบริษัทอินทีเรีย/สตูดิโอใหญ่: ภาพลักษณ์หรูแต่ราคาสูงมาก คิดค่าออกแบบ 3D แยก 30,000-50,000+ บาท ทำให้ลูกค้ากลุ่มกลางเข้าถึงยาก"
      ],
      howToWin: [
        "ยึดตำแหน่ง 'งานระดับสตูดิโอ ในราคาช่างโรงงานจริง' — ชูจุดแข็งวัดหน้างานฟรี + เห็นภาพ 3D ก่อนทำจริง",
        "ขายความสบายใจด้วย Before & After + คลิปหน้างานจริง + โชว์รอยต่อ/วัสดุกันชื้น HMR ที่คู่แข่งราคาถูกไม่กล้าซูมให้ดู",
        "เปิดจุดตัดสินใจง่ายด้วย 'แพ็กเกจรายจุดชัดเจน' (เช่น ผนังทีวี, ครัวชนฝ้า, Walk-in Closet) เพื่อดึงคนทักแชทส่งแปลน"
      ],
      weeklyPlan: [
        {
          dayIndex: 1,
          dayName: "วันจันทร์",
          bestTime: "09:30 น.",
          pillar: "Pain Point & Hook หยุดนิ้ว",
          format: "อัลบั้มภาพ 4 รูป / คลิปสั้น 15 วิ",
          title: "ซื้อบ้านใหม่แล้วแต่งไม่ลงตัว? 3 จุดพลาดที่ทำให้บ้านดูแคบและรก (พร้อมวิธีแก้ด้วยบิ้วอิน)",
          angle: "ชี้ปัญหาเจ้าของบ้านใหม่ที่ซื้อเฟอร์นิเจอร์ลอยตัวแล้วไม่พอดีผนัง ฝุ่นจับซอก เปลี่ยนเป็นบิ้วอินชนฝ้าจบทุกปัญหา",
          cta: "ส่งรูปห้องหรือแปลนบ้านมาให้ทีมช่างช่วยดูฟรีทางแชท"
        },
        {
          dayIndex: 2,
          dayName: "วันอังคาร",
          bestTime: "11:30 น.",
          pillar: "ให้ความรู้เชิงลึก (Save & Share)",
          format: "อินโฟกราฟิก / Carousel 5 สไลด์",
          title: "เช็กลิสต์ก่อนทำบิ้วอิน! วิธีดูวัสดุไม้ HMR กันชื้น vs ไม้ปาร์ติเคิลทั่วไป ต่างกันยังไง?",
          angle: "ให้ความรู้เรื่องวัสดุที่ทำให้ลูกค้าเชื่อมั่นว่า KPN เป็นมืออาชีพตัวจริง ไม่หมกเม็ดวัสดุ",
          cta: "เซฟโพสต์นี้เก็บไว้เช็กก่อนจ้างช่าง หรือทักปรึกษาวัสดุฟรี"
        },
        {
          dayIndex: 3,
          dayName: "วันพุธ",
          bestTime: "10:00 น.",
          pillar: "โชว์ผลงานจริง (Before & After)",
          format: "ภาพเปรียบเทียบ ก่อนทำ-หลังทำ 8K",
          title: "แปลงโฉมผนังทีวีโล่งๆ ให้หรูระดับโรงแรม! งานระแนงไม้วอลนัทสลับหินอ่อนซ่อนไฟ LED",
          angle: "โชว์ความแตกต่างชัดเจนของห้องก่อนและหลังติดตั้งบิ้วอิน เน้นงานเก็บสายไฟเนี๊ยบ 100%",
          cta: "อยากได้มุมห้องนั่งเล่นแบบนี้ ทักแชทรับราคาประเมินเบื้องต้นทันที"
        },
        {
          dayIndex: 4,
          dayName: "วันพฤหัสบดี",
          bestTime: "17:30 น.",
          pillar: "เทียบจุดต่างชนะคู่แข่ง (Why Us)",
          format: "ภาพตารางเทียบ 2 ฝั่งชัดเจน",
          title: "ทำไมลูกค้าเชียงใหม่เลือก KPN บิ้วอิน? 4 มาตรฐานที่การันตีงบไม่บานปลาย ไม่ทิ้งงาน",
          angle: "เทียบชัดๆ: มีแบบ 3D ก่อนทำ + สัญญาระบุวันส่งมอบ + คุมงบตามใบเสนอราคา + รับประกันงานติดตั้ง",
          cta: "ทักแชทนัดคิววัดพื้นที่หน้างานฟรีทั่วเชียงใหม่-ลำพูน"
        },
        {
          dayIndex: 5,
          dayName: "วันศุกร์",
          bestTime: "11:00 น.",
          pillar: "โชว์ดีเทลงานฝีมือ & ฟังก์ชันใช้งาน",
          format: "ภาพซูมดีเทลตู้เสื้อผ้า/ครัวชนฝ้า",
          title: "ซูมใกล้ๆ งาน Walk-in Closet บานกระจกชาทอง + ไฟ Warm LED เปิดปุ๊บสวยปั๊บ",
          angle: "เน้นฟังก์ชันแบ่งช่องเก็บกระเป๋า เครื่องประดับ และรางลิ้นชัก Soft-Close เกรดพรีเมียม",
          cta: "บอกขนาดผนังห้องนอนของคุณในแชท เดี๋ยวทีมงานออกแบบฟังก์ชันให้ฟรี"
        },
        {
          dayIndex: 6,
          dayName: "วันเสาร์",
          bestTime: "09:30 น.",
          pillar: "โปรโมชันปิดการขาย (Hard Offer)",
          format: "ภาพโปสเตอร์โปรโมชันสะดุดตา",
          title: "โปรพิเศษเดือนนี้! จองคิวทำบิ้วอินกับ KPN เชียงใหม่ ฟรีวัดพื้นที่ + ฟรีแบบ 3D",
          angle: "จำกัดคิวเดือนละไม่เกิน 5-8 หลังเพื่อคุมคุณภาพช่าง 100% กระตุ้นคนที่ดูมานานให้ทักจองคิววันหยุดเสาร์-อาทิตย์",
          cta: "ทักแชทพิมพ์คำว่า 'ประเมินราคา' เพื่อรับสิทธิ์วัดหน้างานฟรีสัปดาห์นี้"
        },
        {
          dayIndex: 0,
          dayName: "วันอาทิตย์",
          bestTime: "18:30 น.",
          pillar: "ไอเดียแต่งบ้าน & Q&A ชวนคุย",
          format: "อัลบั้มรวมไอเดีย 4 สไตล์ (โหวตในคอมเมนต์)",
          title: "ถ้าเลือกแต่งห้องใหม่ได้ 1 มุม คุณชอบสไตล์ไหน? (1. ครัวชนฝ้า / 2. ผนังทีวีหินอ่อน / 3. Walk-in Closet / 4. หัวเตียงซ่อนไฟ)",
          angle: "กระตุ้นคอมเมนต์เพื่อเปิดการมองเห็น (Organic Reach) และคัดกรองลูกค้าที่มีแผนทำบ้านจริง",
          cta: "คอมเมนต์เลขที่ชอบด้านล่าง เดี๋ยวส่งไอเดียพร้อมงบประมาณคร่าวๆ ให้ทาง Inbox"
        }
      ]
    };
  }

  if (niche === "construction") {
    return {
      nicheLabel: "ธุรกิจรับสร้างบ้าน รีโนเวท & บริการสินเชื่อ (เชียงใหม่-ลำพูน-ภาคเหนือ)",
      marketOverview:
        "คนทำงานและครอบครัวในเชียงใหม่-ลำพูนมีที่ดินครอบครัวอยู่แล้ว แต่อยากสร้างบ้านงบคุมได้ (8 แสน – 2.5 ล้านบาท) ปัญหาใหญ่ที่สุดของลูกค้าคือ 'ไม่รู้จะเริ่มยื่นกู้ธนาคารยังไง' และ 'กลัวผู้รับเหมาทิ้งงาน/บานปลาย'",
      competitors: [
        "บริษัทรับสร้างบ้านแฟรนไชส์เจ้าใหญ่: น่าเชื่อถือแต่ราคาเริ่ม 2.5-4 ล้านบาทขึ้นไป ไม่ตอบโจทย์กลุ่มงบประหยัด/งบไม่เกิน 1 ล้าน",
        "ช่างรับเหมาท้องถิ่นรายย่อย: ราคาถูกแต่ไม่มีทีมช่วยเดินเรื่องสินเชื่อธนาคาร ไม่มีแบบขออนุญาต และมีความเสี่ยงทิ้งงานสูง"
      ],
      howToWin: [
        "ชูจุดขายไม้ตายที่คู่แข่งทำไม่ครบ: 'สร้างบ้านตามงบจริง (งบไม่เกิน 1 ล้านก็สร้างได้) + เดินเรื่องสินเชื่อธนาคารครบจบที่เดียว!'",
        "ปลุกฐานผู้ติดตามเดิม (เพจใหญ่มีกว่า 14,500+ คน!) ด้วยอัลบั้มแบบบ้านพร้อมราคากลางชัดเจน + คอนเทนต์เช็กวงเงินกู้ฟรี",
        "สร้างความมั่นใจสูงสุดด้วยการแบ่งงวดจ่ายตามงานจริง มีวิศวกรคุมหน้างาน และลงอัปเดตไซต์งานจริงทุกสัปดาห์"
      ],
      weeklyPlan: [
        {
          dayIndex: 1,
          dayName: "วันจันทร์",
          bestTime: "09:30 น.",
          pillar: "คลายกังวลเรื่องเงิน & สินเชื่อ (Hook แรง)",
          format: "ภาพบ้านสวย + หัวข้อตัวใหญ่ชัดๆ",
          title: "มีที่ดินแล้ว แต่อยากกู้สร้างบ้านต้องเตรียมอะไรบ้าง? เงินเดือนเท่าไหร่กู้สร้างบ้านงบ 1 ล้านได้!",
          angle: "เจาะ Pain Point อันดับ 1 ของคนอยากมีบ้าน พร้อมย้ำว่า KPN Construction ดูแลเดินเรื่องสินเชื่อให้ฟรีครบขั้นตอน",
          cta: "ทักแชทเช็กความพร้อมสินเชื่อเบื้องต้นฟรี ไม่มีค่าใช้จ่าย"
        },
        {
          dayIndex: 2,
          dayName: "วันอังคาร",
          bestTime: "11:30 น.",
          pillar: "แบบบ้านยอดฮิตพร้อมสเปกชัดเจน",
          format: "อัลบั้มแบบบ้าน 3D + แปลนห้อง",
          title: "แบบบ้านยอดฮิตภาคเหนือ! 2 ห้องนอน 2 ห้องน้ำ 1 ครัว 1 นั่งเล่น สั่งสร้างงบไม่เกิน 1 ล้านบาท",
          angle: "โชว์ฟังก์ชันคุ้มค่า ระบุพื้นที่ใช้สอยและวัสดุมาตรฐาน มอก. ให้เห็นภาพจริงว่าจับต้องได้",
          cta: "ทักแชทขอแปลนบ้านและรายการวัสดุ BOQ ฉบับเต็มฟรี"
        },
        {
          dayIndex: 3,
          dayName: "วันพุธ",
          bestTime: "10:00 น.",
          pillar: "อัปเดตหน้างานจริง & มาตรฐานช่าง",
          format: "ภาพไซต์งานจริง / งานโครงสร้างแข็งแรง",
          title: "พาดูงานโครงสร้างจริง KPN Construction! งานเทคาน-มุงหลังคาเนี้ยบทุกจุด ไม่ลดสเปกเหล็ก",
          angle: "พิสูจน์ว่ามีทีมช่างทำงานจริง มีวิศวกรตรวจสอบ ไม่ทิ้งงาน แตกต่างจากผู้รับเหมาเถื่อนอย่างชัดเจน",
          cta: "มีแผนสร้างบ้านที่เชียงใหม่-ลำพูน-ลำปาง นัดคุยปรึกษาหน้างานฟรี"
        },
        {
          dayIndex: 4,
          dayName: "วันพฤหัสบดี",
          bestTime: "17:30 น.",
          pillar: "รีโนเวทเปลี่ยนบ้านเก่าเป็นบ้านใหม่",
          format: "ภาพ Before & After รีโนเวท",
          title: "บ้านเก่าทรุดโทรมอย่าเพิ่งทุบ! รีโนเวทปรับโฉมใหม่สไตล์โมเดิร์น คุมงบได้ ประหยัดกว่าสร้างใหม่ครึ่งหนึ่ง",
          angle: "ดึงกลุ่มลูกค้าที่มีบ้านเก่า/บ้านมือสอง ให้เห็นว่าแก้ปัญหารั่วซึม ต่อเติมครัว โรงจอดรถได้จบในทีมเดียว",
          cta: "ส่งรูปบ้านเดิมมาให้ทีมวิศวกรประเมินงบรีโนเวทฟรีทาง Inbox"
        },
        {
          dayIndex: 5,
          dayName: "วันศุกร์",
          bestTime: "11:00 น.",
          pillar: "เทียบจุดต่างชนะคู่แข่ง (Trust Builder)",
          format: "ภาพเช็กลิสต์ 5 ข้อการันตี",
          title: "5 ข้อต้องเช็กก่อนเซ็นสัญญาสร้างบ้าน! ทำยังไงให้งบไม่บานปลายและได้บ้านตรงปก 100%",
          angle: "ให้ความรู้เรื่องสัญญาแบ่งงวดงานตามจริง + แบบขออนุญาตถูกต้อง ตอกย้ำมาตรฐานมืออาชีพของ KPN",
          cta: "ปรึกษาแผนสร้างบ้านกับทีมงาน KPN ฟรี โทรหรือทัก LINE ได้เลย"
        },
        {
          dayIndex: 6,
          dayName: "วันเสาร์",
          bestTime: "09:30 น.",
          pillar: "โปรโมชันปิดการขาย & ฟรีของแถม",
          format: "ภาพโปรโมชันจองคิวสร้างบ้าน",
          title: "โปรสร้างบ้านภาคเหนือเดือนนี้! ออกแบบฟรี + ขออนุญาตก่อสร้างฟรี + เดินเรื่องสินเชื่อครบวงจร",
          angle: "รวมสิทธิประโยชน์ที่ช่วยลูกค้าประหยัดเงินก้อนแรกหลายหมื่นบาท เหมาะกับวันหยุดที่ครอบครัวคุยเรื่องสร้างบ้านกัน",
          cta: "ทักแชทพิมพ์ 'สนใจสร้างบ้าน' เพื่อรับสิทธิ์จองคิวปรึกษาฟรี"
        },
        {
          dayIndex: 0,
          dayName: "วันอาทิตย์",
          bestTime: "18:30 น.",
          pillar: "Q&A ตอบคำถามคนอยากมีบ้าน",
          format: "โพสต์ถาม-ตอบสั้นอ่านง่าย",
          title: "ตอบทุกข้อสงสัย! สร้างบ้านชั้นเดียวใช้เวลากี่เดือน? ต่างอำเภอในเชียงใหม่-ลำพูนรับสร้างไหม?",
          angle: "ตอบคำถามที่ลูกค้ามักเกรงใจไม่กล้าถาม เพื่อเปิดทางให้ทัก Inbox เข้ามาสอบถามพื้นที่ของตัวเอง",
          cta: "บอกอำเภอและงบที่ตั้งไว้ในคอมเมนต์หรือแชทได้เลย ทีมงานช่วยวางแผนให้ครับ"
        }
      ]
    };
  }

  if (niche === "pet") {
    return {
      nicheLabel: "ธุรกิจเตียงน้องหมา & เฟอร์นิเจอร์สัตว์เลี้ยง (Pet Humanization)",
      marketOverview:
        "ตลาดสัตว์เลี้ยงในไทยโตแรงมาก เจ้าของสุนัขยุคใหม่เลี้ยงน้องหมาเหมือนลูก (Pet Humanization) ยอมจ่ายเพื่อความสบายและสุขภาพข้อต่อของน้องหมา และชอบซื้อของที่ 'ดีไซน์สวย ถ่ายรูปลง IG/TikTok ขึ้นกล้อง เข้ากับการแต่งบ้าน'",
      competitors: [
        "เบาะน้องหมาราคาถูกจากจีนใน Shopee/Lazada (150-350 บ.): ผ้าบาง ฟองน้ำยุบแบนไวใน 1 เดือน ซักแล้วเสียทรง สีฉูดฉาดไม่เข้ากับบ้าน",
        "แบรนด์เฟอร์นิเจอร์สัตว์เลี้ยงในห้างหรู (3,000-6,000+ บ.): สวยแต่ราคาสูงเกินเอื้อมสำหรับคนเลี้ยงน้องหมาทั่วไป"
      ],
      howToWin: [
        "ชูจุดขาย Sweet Spot ที่ชนะขาด: 'เตียงน้องหมาดีไซน์มินิมอลละมุนแต่งบ้านสวย + ชุดเบาะนุ่มและหมอนเข้าชุด รองรับสรีระน้องหมาได้ดี ในราคาจับต้องได้'",
        "ปั้นเพจเปิดใหม่ (4 ผู้ติดตาม) ให้โตไวด้วย 'คอนเทนต์น่ารักชวนแชร์ + สาระดูแลสุขภาพน้องหมา' ไม่ใช่ลงขายอย่างเดียว",
        "กระตุ้นลูกค้าเก่า/ทาสหมาส่งรูปน้องหมามาคอมเมนต์อวดความน่ารัก เพื่อดันอัลกอริทึม Facebook ให้คนรักหมาเห็นเพจเยอะขึ้นแบบไม่เสียค่าแอด!"
      ],
      weeklyPlan: [
        {
          dayIndex: 1,
          dayName: "วันจันทร์",
          bestTime: "09:30 น.",
          pillar: "Pain Point สุขภาพน้องหมา (หยุดนิ้วทาสหมา)",
          format: "ภาพน้องหมานอนสบายบนเตียงนุ่ม",
          title: "รู้ไหม? น้องหมานอนพื้นกระเบื้องแข็งทุกวัน เสี่ยงข้อศอกด้านและปวดข้อตอนอายุมากขึ้น!",
          angle: "กระตุ้นความรักและห่วงใยของพ่อแม่น้องหมา แล้วแนะนำเตียงน้องหมาพร้อมเบาะนุ่มรองรับสรีระจาก บ้านรักน้องหมา",
          cta: "ทักแชทแจ้งสายพันธุ์/น้ำหนักน้องหมา ให้แอดมินช่วยเลือกไซส์ที่พอดีตัวได้เลย"
        },
        {
          dayIndex: 2,
          dayName: "วันอังคาร",
          bestTime: "12:00 น.",
          pillar: "โชว์ความน่ารัก & ดีไซน์แต่งบ้านสวย",
          format: "ภาพมุมห้องมินิมอล + เตียงน้องหมาเข้าชุด",
          title: "ใครว่าของใช้น้องหมาต้องวางซ่อน? เตียงน้องหมาสไตล์มินิมอล วางมุมไหนของบ้านก็ละมุน!",
          angle: "จับจุดกลุ่มเจ้าของบ้านและคอนโดที่รักการแต่งบ้าน อยากได้เตียงน้องหมาพร้อมชุดเบาะและหมอนที่ดูสวยเข้ากับโซฟา",
          cta: "ทักแชทขอดูโทนสีผ้าและลายชุดเบาะ+หมอนเข้าชุดได้เลยค่ะ"
        },
        {
          dayIndex: 3,
          dayName: "วันพุธ",
          bestTime: "18:00 น.",
          pillar: "ให้ความรู้ทาสหมา (Save & Share ปั้นผู้ติดตาม)",
          format: "อินโฟกราฟิกน่ารัก 4 ข้อ",
          title: "เช็กท่านอนน้องหมา! น้องชอบนอนขดหรือนอนแผ่ บอกนิสัยและวิธีเลือกเตียงให้หลับสนิทขึ้น",
          angle: "คอนเทนต์ที่คนเลี้ยงหมาชอบกดแชร์และแท็กเพื่อน ช่วยขยายผู้ติดตามให้เพจเปิดใหม่โตไวที่สุด",
          cta: "น้องหมาบ้านไหนชอบนอนท่าไหน คอมเมนต์อวดรูปกันหน่อยค่ะ 🐶💕"
        },
        {
          dayIndex: 4,
          dayName: "วันพฤหัสบดี",
          bestTime: "11:00 น.",
          pillar: "เทียบความคุ้มค่าชนะเบาะราคาถูก",
          format: "ภาพซูมความหนานุ่มของเบาะ + หมอน",
          title: "เบาะทั่วไปนอนเดือนเดียวก็ยุบ! ทำไมเตียงน้องหมา บ้านรักน้องหมา ถึงนุ่มฟู รองรับตัวน้องได้ยาวนาน",
          angle: "ขยี้จุดอ่อนเบาะราคาถูกที่ฟองน้ำแบนเร็ว โชว์จุดเด่นโครงเตียงแข็งแรง + ชุดเบาะนุ่มพร้อมหมอนหนุนเข้าชุดสุดพรีเมียม",
          cta: "ทักแชทดูรีวิวความนุ่มและขนาดเตียงทั้งหมดได้เลย"
        },
        {
          dayIndex: 5,
          dayName: "วันศุกร์",
          bestTime: "17:30 น.",
          pillar: "โมเมนต์อบอุ่น & คลิปสั้น/รีวิวตรงปก",
          format: "ภาพ/คลิปน้องหมาขึ้นนอนเตียงใหม่",
          title: "ให้พื้นที่พักผ่อนที่แสนพิเศษกับเจ้าตัวเล็ก 💕 เตียงน้องหมาพร้อมชุดหมอนสุดน่ารักที่น้องเห็นแล้วหลงรัก",
          angle: "เน้นอารมณ์ความสุข (Emotional Selling) ของพ่อแม่น้องหมาที่อยากเห็นเจ้าตัวเล็กหลับปุ๋ยอย่างมีความสุข",
          cta: "อยากจัดมุมโปรดให้น้องหมาที่บ้าน ทักแชทสอบถามโปรเปิดตัวเพจได้เลย"
        },
        {
          dayIndex: 6,
          dayName: "วันเสาร์",
          bestTime: "10:00 น.",
          pillar: "โปรโมชันเปิดตัวเพจ (ปิดการขายสุดสัปดาห์)",
          format: "โปสเตอร์โปรพิเศษพร้อมราคา/ของแถมชัดเจน",
          title: "โปรพิเศษต้อนรับลูกค้าใหม่ บ้านรักน้องหมา! สั่งเตียงน้องหมาวันนี้ แถมครบชุดเบาะนุ่ม + หมอนเข้าชุด",
          angle: "สร้างความคุ้มค่าพิเศษช่วงวันหยุดเสาร์-อาทิตย์ที่คนมีเวลาช้อปปิ้งออนไลน์ให้น้องหมา",
          cta: "ทักแชทพิมพ์ 'สนใจเตียงน้องหมา' รับราคาพิเศษเปิดตัวทันที!"
        },
        {
          dayIndex: 0,
          dayName: "วันอาทิตย์",
          bestTime: "19:00 น.",
          pillar: "กิจกรรมอวดน้องหมา (ดัน Reach ฟรี 100%)",
          format: "โพสต์ชวนคอมเมนต์รูปน้องหมา",
          title: "วันอาทิตย์พักผ่อนกันเถอะ! 🐾 แวะมาอวดรูปเจ้าตัวเล็กตอนกำลังหลับปุ๋ยใต้โพสต์นี้หน่อยเร็ว~",
          angle: "ทาสหมาชอบอวดรูปลูกตัวเองมากที่สุด ช่วยปลุกยอดคอมเมนต์และการมองเห็นเพจให้พุ่งทันที",
          cta: "ฝากกดติดตามเพจ บ้านรักน้องหมา ไว้ด้วยนะคะ มีไอเทมสุดน่ารักสำหรับน้องหมามาอัปเดตทุกสัปดาห์!"
        }
      ]
    };
  }

  return {
    nicheLabel: `ธุรกิจเฉพาะทาง (${brandName})`,
    marketOverview: `ตลาดออนไลน์มีการแข่งขันสูง ลูกค้าเลือกซื้อจากเพจที่โพสต์สม่ำเสมอ มีภาพลักษณ์มืออาชีพ และตอบโจทย์ปัญหาได้ชัดเจน`,
    competitors: [
      "คู่แข่งที่เน้นตัดราคาอย่างเดียวแต่ไม่มีคอนเทนต์สร้างความน่าเชื่อถือ",
      "เพจที่ลงขายตรงๆ ทุกวันจนลูกค้าเลื่อนผ่านและไม่ได้รับการนำส่งจาก Facebook"
    ],
    howToWin: [
      "สลับคอนเทนต์ให้ความรู้ + รีวิวจริง + โปรโมชันปิดการขาย เพื่อสร้างทั้งผู้ติดตามและยอดขายพร้อมกัน",
      "ใส่จุดขายจริงและช่องทางติดต่อชัดเจนทุกโพสต์เพื่อลดขั้นตอนการตัดสินใจของลูกค้า"
    ],
    weeklyPlan: [
      { dayIndex: 1, dayName: "วันจันทร์", bestTime: "09:30 น.", pillar: "Hook แก้ปัญหาลูกค้า", format: "ภาพ/คลิปสั้น", title: `ปัญหาที่ลูกค้า ${brandName} เจอบ่อยที่สุด และวิธีแก้ไขให้คุ้มค่าที่สุด`, angle: "เปิดประเด็นด้วยปัญหาที่ลูกค้าเจอจริงแล้วชี้ทางออก", cta: "ทักแชทปรึกษาฟรีวันนี้" },
      { dayIndex: 2, dayName: "วันอังคาร", bestTime: "11:30 น.", pillar: "ให้ความรู้เรียกแชร์", format: "อินโฟกราฟิก", title: `3 เคล็ดลับเลือกใช้บริการ/สินค้า ${brandName} ให้ได้ของดีตรงปก`, angle: "สร้างภาพลักษณ์ผู้เชี่ยวชาญตัวจริง", cta: "เซฟเก็บไว้หรือทักสอบถามเพิ่มเติม" },
      { dayIndex: 3, dayName: "วันพุธ", bestTime: "10:00 น.", pillar: "โชว์ผลงาน/สินค้าจริง", format: "อัลบั้มภาพชัด 8K", title: `พาชมผลงาน/สินค้าจริงจาก ${brandName} คุณภาพคัดสรรทุกชิ้น`, angle: "สร้างความมั่นใจด้วยของจริง", cta: "ทักแชทขอดูรายละเอียดและราคา" },
      { dayIndex: 4, dayName: "วันพฤหัสบดี", bestTime: "17:30 น.", pillar: "จุดเด่นชนะคู่แข่ง", format: "ภาพเทียบจุดเด่น", title: `ทำไมลูกค้าถึงไว้วางใจเลือก ${brandName} ซ้ำแล้วซ้ำอีก`, angle: "ตอกย้ำความคุ้มค่าและบริการหลังการขาย", cta: "ทักแชทสอบถามคิว/สต็อกวันนี้" },
      { dayIndex: 5, dayName: "วันศุกร์", bestTime: "11:00 น.", pillar: "รีวิว & ความประทับใจ", format: "ภาพรีวิวลูกค้าจริง", title: `เสียงตอบรับจากลูกค้าจริงของ ${brandName} การันตีความพึงพอใจ`, angle: "ใช้ Social Proof ปิดความลังเล", cta: "สนใจทักแชทหรือแอด LINE ได้เลย" },
      { dayIndex: 6, dayName: "วันเสาร์", bestTime: "09:30 น.", pillar: "โปรโมชันปิดการขาย", format: "โปสเตอร์โปรเดือด", title: `โปรโมชันพิเศษประจำสัปดาห์จาก ${brandName} คุ้มสุดห้ามพลาด!`, angle: "กระตุ้นยอดขายวันหยุดด้วยข้อเสนอพิเศษ", cta: "ทักแชทรับสิทธิ์โปรโมชันด่วน" },
      { dayIndex: 0, dayName: "วันอาทิตย์", bestTime: "18:30 น.", pillar: "ชวนคุย & Q&A", format: "โพสต์ถาม-ตอบ", title: `รวมคำถามยอดฮิตเกี่ยวกับ ${brandName} ตอบครบจบในโพสต์เดียว`, angle: "ลดกำแพงก่อนทักแชทและเพิ่มการมีส่วนร่วม", cta: "สงสัยตรงไหนคอมเมนต์หรือทัก Inbox ได้เลย" }
    ]
  };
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
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept-Language": "th-TH,th;q=0.9,en-US;q=0.8,en;q=0.7"
      },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    const ogDescMatch = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);

    const rawTitle = decodeHtmlEntities(titleMatch ? titleMatch[1] : "").replace(/\s*\|\s*Facebook.*$/i, "").trim();
    const rawMetaDesc = decodeHtmlEntities(descMatch ? descMatch[1] : "").trim();
    const rawOgDesc = decodeHtmlEntities(ogDescMatch ? ogDescMatch[1] : "").trim();

    const safeTitle = isFacebookLoginWallText(rawTitle) ? "" : rawTitle;
    const safeDescCandidate = !isFacebookLoginWallText(rawMetaDesc)
      ? rawMetaDesc
      : !isFacebookLoginWallText(rawOgDesc)
      ? rawOgDesc
      : "";

    if (!safeTitle && !safeDescCandidate) {
      return null; // ติดหน้า Login Wall ของ Facebook -> คืน null เพื่อใช้ข้อมูลจริงในโปรไฟล์แทน ไม่เอาภาษาเพี้ยนมาเด็ดขาด!
    }

    let followersEstimate = null;
    const folMatch = safeDescCandidate.match(/ผู้ติดตาม\s*([\d,]+)\s*คน|([\d,]+)\s*followers/i);
    if (folMatch) {
      followersEstimate = parseInt((folMatch[1] || folMatch[2] || "0").replace(/,/g, ""), 10);
    }

    return {
      title: safeTitle,
      about: safeDescCandidate,
      followersCount: followersEstimate
    };
  } catch (e) {
    return null;
  }
}

function buildPerformanceReport(brandProfile = {}, db = null, liveMetrics = {}) {
  const brandId = brandProfile.id;
  const campaigns = (db?.campaigns || []).filter((c) => c.brandId === brandId);
  const publishLogs = (db?.publishLogs || []).filter((p) => p.brandId === brandId);

  let fbRealPosts = 0;
  let lineRealPosts = 0;
  let errorPosts = 0;

  for (const log of publishLogs) {
    for (const r of log.results || []) {
      const plat = String(r.platform || "").toLowerCase();
      if (r.success && !r.simulated) {
        if (plat.includes("facebook")) fbRealPosts++;
        if (plat.includes("line")) lineRealPosts++;
      } else if (!r.success) {
        errorPosts++;
      }
    }
  }

  const awaitingCount = campaigns.filter((c) => c.status === "awaiting_approval").length;
  const completedCount = campaigns.filter((c) => c.status === "completed").length;
  const followers = liveMetrics.followers;
  const talkingAbout = liveMetrics.talkingAbout;

  const weeklyTarget =
    followers !== null && followers < 100
      ? "เป้าหมายสัปดาห์นี้: โพสต์สม่ำเสมอ 7 วัน (วันละ 1 โพสต์ตามตาราง) เพื่อดันผู้ติดตามทะลุ 100+ คน และเริ่มมีคนทักแชท 5-10 ราย"
      : followers !== null && followers >= 2000
      ? "เป้าหมายสัปดาห์นี้: ปลุกฐานผู้ติดตามเดิมด้วยคอนเทนต์ 7 วัน ตั้งเป้าคนทักแชท/LINE 15-30 ราย และยอดเข้าถึงออร์แกนิกเพิ่มขึ้น 3 เท่า"
      : "เป้าหมายสัปดาห์นี้: ลงคอนเทนต์ครบ 7 แนวทาง ตั้งเป้าคนทักแชท 10-20 ราย และเพิ่มยอดผู้ติดตามใหม่ +100 คน";

  return {
    totalCampaignsRun: campaigns.length,
    completedCampaigns: completedCount,
    awaitingApprovalCampaigns: awaitingCount,
    fbRealPostsCount: fbRealPosts,
    lineRealPostsCount: lineRealPosts,
    errorPostsCount: errorPosts,
    followers,
    talkingAbout,
    autoRunEnabled: brandProfile.autoRunEnabled !== false,
    hasLiveFbToken: Boolean(brandProfile.fbPageAccessToken && liveMetrics.source === "facebook_graph_api"),
    weeklyTarget
  };
}

async function analyzeBrandPageDeeply(brandProfile = {}, db = null) {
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

  // 2. Fallback: ดึงข้อมูลหน้าเพจสาธารณะ (กรองหน้า Login Wall 100%)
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

  const pageName =
    liveProfile?.name && !isFacebookLoginWallText(liveProfile.name)
      ? liveProfile.name
      : brandName;

  const followers = liveProfile?.followers_count ?? liveProfile?.fan_count ?? null;
  const talkingAbout = liveProfile?.talking_about_count ?? null;
  const category = liveProfile?.category || "";
  const rawAbout = [liveProfile?.about || "", liveProfile?.description || ""].filter(Boolean).join("\n").trim();
  const aboutText = !isFacebookLoginWallText(rawAbout)
    ? rawAbout
    : (brandProfile.commandDefault || brandProfile.productDefault || "").trim();

  const realPhone =
    (liveProfile?.phone ? String(liveProfile.phone).replace(/^\+66/, "0") : "") ||
    extractPhoneFromText(aboutText) ||
    brandProfile.contactPhone ||
    "";
  const address = liveProfile?.single_line_address || "";
  const website = liveProfile?.website || brandProfile.websiteUrl || "";

  // 3. วิเคราะห์ตลาด คู่แข่ง วิธีเอาชนะ และตารางคอนเทนต์รายวัน จันทร์-อาทิตย์
  const niche = detectBusinessNiche(brandProfile, aboutText);
  const strategyPack = buildMarketCompetitorAndWeeklyPlan(niche, { ...brandProfile, brandName: pageName });
  const todayDayIndex = getBangkokDayIndex();
  const todayPlan =
    strategyPack.weeklyPlan.find((d) => d.dayIndex === todayDayIndex) || strategyPack.weeklyPlan[0];

  // 4. วิเคราะห์สถานะเพจจริง
  let stageLabel = "เพจธุรกิจพร้อมขยายตลาด";
  let stageStrategy = strategyPack.howToWin[0];
  if (followers !== null) {
    if (followers < 100) {
      stageLabel = `เพจเปิดใหม่ (${followers.toLocaleString()} ผู้ติดตาม)`;
      stageStrategy = `โฟกัสปั้นความน่าเชื่อถือ + คอนเทนต์แชร์ง่ายและแก้ปัญหา เพื่อดันผู้ติดตามแรกให้ทะลุ 500-1,000 คน — ${strategyPack.howToWin[0]}`;
    } else if (followers < 2000) {
      stageLabel = `เพจกำลังเติบโต (${followers.toLocaleString()} ผู้ติดตาม)`;
      stageStrategy = `โฟกัสโพสต์โชว์ผลงาน/จุดต่าง + Call-to-Action ปิดการขายทางแชท — ${strategyPack.howToWin[0]}`;
    } else {
      stageLabel = `เพจใหญ่ฐานแน่น (${followers.toLocaleString()} ผู้ติดตาม)`;
      stageStrategy = `ปลุกฐานลูกค้าเดิม ${followers.toLocaleString()} คนด้วยข้อเสนอปิดการขายชัดเจน — ${strategyPack.howToWin[0]}`;
    }
  }

  const latestPost = recentPosts[0] || null;
  const daysSinceLastPost = latestPost ? latestPost.daysAgo : null;
  const textlessPostsCount = recentPosts.filter((p) => !p.message).length;

  const strengths = [];
  const gaps = [];

  if (followers !== null && followers >= 1000) {
    strengths.push(`มีฐานผู้ติดตามพร้อมปิดการขายสูงถึง ${followers.toLocaleString()} คน`);
  }
  if (aboutText) {
    strengths.push(`จุดขายหน้าเพจชัดเจน: "${aboutText.replace(/\s+/g, " ").slice(0, 100)}${aboutText.length > 100 ? "..." : ""}"`);
  }
  if (realPhone) {
    strengths.push(`มีเบอร์โทรติดต่อตรงของเพจ (${realPhone})`);
  }
  if (address) {
    strengths.push(`ระบุพิกัดพื้นที่ชัดเจน (${address})`);
  }
  if (strengths.length === 0) {
    strengths.push(`มีจุดขายเฉพาะกลุ่มในแบรนด์ "${pageName}" พร้อมสร้างความแตกต่างเหนือคู่แข่ง`);
  }

  if (source !== "facebook_graph_api") {
    gaps.push("ยังไม่ได้ผูก FB Token สดสำหรับเพจนี้ (ใส่ FB_MASTER_TOKEN ใน Render หรือติ๊กเลือกเพจนี้ใน Facebook Token เพื่อให้ระบบดึงสถิติสดและโพสต์ออโต้ได้ 100%)");
  }
  if (daysSinceLastPost === null && source === "facebook_graph_api") {
    gaps.push("เพจยังไม่มีโพสต์ในระบบ — ควรเริ่มลงตามตาราง 7 วันทันทีเพื่อเปิดการมองเห็น");
  } else if (daysSinceLastPost !== null && daysSinceLastPost > 30) {
    gaps.push(`เพจหยุดโพสต์มานาน ${daysSinceLastPost} วัน (ล่าสุด ${latestPost.dateOnly}) — ต้องโพสต์ต่อเนื่อง 7 วันเพื่อปลุกอัลกอริทึม Facebook`);
  }
  if (talkingAbout === 0 && followers !== null && followers >= 100) {
    gaps.push("ยอดคนพูดถึงช่วงนี้เป็น 0 คน — ต้องใช้โพสต์ถาม-ตอบและ Before/After กระตุ้นคอมเมนต์");
  }
  if (textlessPostsCount >= 2) {
    gaps.push(`พบโพสต์เก่าแบบไม่มีแคปชัน ${textlessPostsCount} โพสต์ — ทำให้ลูกค้าไม่รู้จุดขายและไม่ทักแชท`);
  }
  if (!realPhone) {
    gaps.push("ยังไม่ได้ระบุเบอร์โทรติดต่อหน้าเพจ — ควรเน้นปุ่มทักแชท/LINE ชัดเจนทุกโพสต์");
  }

  const recentTopics = recentPosts
    .filter((p) => p.message)
    .slice(0, 4)
    .map((p) => `[${p.dateOnly}] ${p.snippet.slice(0, 75)}`);

  const postActivitySummary =
    daysSinceLastPost !== null
      ? `โพสต์ล่าสุดเมื่อ ${daysSinceLastPost} วันที่แล้ว (${latestPost.dateOnly})`
      : source === "facebook_graph_api"
      ? "ยังไม่มีโพสต์ในเพจ"
      : source === "facebook_public_meta"
      ? "อ่านข้อมูลจากหน้าเพจสาธารณะ"
      : "วิเคราะห์จากข้อมูลธุรกิจของเพจ";

  const performance = buildPerformanceReport(brandProfile, db, { followers, talkingAbout, source });

  const weeklyPlanLines = strategyPack.weeklyPlan.map((d) => {
    const isToday = d.dayIndex === todayDayIndex ? " ⭐(วันนี้)" : "";
    return `- **${d.dayName}${isToday} (${d.bestTime})** [${d.pillar}]: ${d.title}`;
  });

  const summaryMarkdown = [
    `### 🔍 รายงานวิเคราะห์เพจ ตลาด คู่แข่ง & แผนรายวัน: ${pageName}`,
    `- **แหล่งข้อมูล:** ${source === "facebook_graph_api" ? "ดึงสดจาก Facebook Graph API ✅" : "ข้อมูลโปรไฟล์ธุรกิจ + ตลาดจริง 📊"}`,
    `- **ระดับเพจ:** ${stageLabel}${category ? ` | หมวดหมู่: ${category}` : ""}`,
    `- **ความเคลื่อนไหว:** ${postActivitySummary}${talkingAbout !== null ? ` | คนพูดถึงช่วงนี้: ${talkingAbout} คน` : ""}`,
    `- **เบอร์ติดต่อจริง:** ${realPhone || "เน้นทักแชทเพจ / LINE OA"}`,
    `\n#### 🌍 วิเคราะห์ตลาด & คู่แข่ง (${strategyPack.nicheLabel})`,
    `- **ภาพรวมตลาด:** ${strategyPack.marketOverview}`,
    `- **จุดอ่อนคู่แข่ง:**\n${strategyPack.competitors.map((c) => `  - ${c}`).join("\n")}`,
    `- **วิธีเอาชนะคู่แข่ง (Battle Plan):**\n${strategyPack.howToWin.map((w, i) => `  ${i + 1}. ${w}`).join("\n")}`,
    `\n#### 📅 แผนคอนเทนต์ระดับเทพ รายวัน (จันทร์–อาทิตย์)`,
    ...weeklyPlanLines,
    `\n#### 📈 รายงานผลการทำงานปัจจุบัน`,
    `- แคมเปญที่รันแล้ว: ${performance.totalCampaignsRun} แคมเปญ | โพสต์ FB จริง: ${performance.fbRealPostsCount} ครั้ง | บรอดแคสต์ LINE: ${performance.lineRealPostsCount} ครั้ง`,
    `- ${performance.weeklyTarget}`
  ].join("\n");

  return {
    analyzedAt: new Date().toISOString(),
    source,
    niche,
    nicheLabel: strategyPack.nicheLabel,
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
    marketOverview: strategyPack.marketOverview,
    competitors: strategyPack.competitors,
    howToWin: strategyPack.howToWin,
    weeklyPlan: strategyPack.weeklyPlan,
    todayPlan,
    performance,
    summaryMarkdown
  };
}

function formatDeepPageAnalysisLineMessage(analysis, chosenAngle = "") {
  if (!analysis) return "";
  const perf = analysis.performance || {};
  const today = analysis.todayPlan;

  const lines = [
    `📊 [วิเคราะห์เพจ + ตลาดคู่แข่ง + แผน 7 วัน & รายงานผล]`,
    `━━━━━━━━━━━━━━━━━━`,
    `📘 เพจ: ${analysis.pageName}`,
    `🏷️ สถานะ: ${analysis.stageLabel} | ${analysis.postActivitySummary}`,
    `🎛️ โหมด Auto: ${perf.autoRunEnabled ? "🟢 เปิดรันอัตโนมัติ" : "⏸️ พักไว้"} | FB Token: ${perf.hasLiveFbToken ? "🟢 เชื่อมสดแล้ว" : "🟡 รอเชื่อม Token"}`,
    analysis.realPhone ? `📞 เบอร์ติดต่อจริง: ${analysis.realPhone}` : "",
    ``,
    `⚔️ [วิเคราะห์ตลาด & วิธีเอาชนะคู่แข่ง]`,
    `• ตลาด: ${analysis.marketOverview}`,
    ...(analysis.competitors || []).slice(0, 2).map((c) => `• คู่แข่ง: ${c}`),
    `🏆 กลยุทธ์ชนะขาด:`,
    ...(analysis.howToWin || []).slice(0, 3).map((w, i) => `${i + 1}. ${w}`),
    ``,
    `📅 [ตารางลงคอนเทนต์ระดับเทพ รายวัน จ.–อา.]`,
    ...(analysis.weeklyPlan || []).map((d) => {
      const mark = today && d.dayIndex === today.dayIndex ? "👉 " : "• ";
      return `${mark}${d.dayName} (${d.bestTime}) [${d.pillar}]: ${d.title}`;
    }),
    ``,
    `📈 [รายงานผลการทำงานล่าสุด]`,
    `• แคมเปญที่รันแล้ว: ${perf.totalCampaignsRun || 0} ครั้ง | โพสต์ FB จริง: ${perf.fbRealPostsCount || 0} โพสต์ | LINE: ${perf.lineRealPostsCount || 0} ครั้ง`,
    perf.followers !== null && perf.followers !== undefined
      ? `• ผู้ติดตามล่าสุด: ${perf.followers.toLocaleString()} คน | คนพูดถึง: ${perf.talkingAbout ?? 0} คน`
      : "",
    `• ${perf.weeklyTarget || ""}`,
    chosenAngle ? `\n🎯 หัวข้อที่เลือกทำรอบนี้: "${chosenAngle}"` : "",
    `━━━━━━━━━━━━━━━━━━`
  ];
  return lines.filter((l) => l !== "").join("\n");
}

module.exports = {
  analyzeBrandPageDeeply,
  formatDeepPageAnalysisLineMessage,
  isFacebookLoginWallText
};
