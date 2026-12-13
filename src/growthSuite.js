// src/growthSuite.js
// ชุดเครื่องมือหาลูกค้าและปิดการขายครบวงจร (All-in-One Growth Suite):
// 1. หน้า Landing Page คำนวณราคา/เช็กวงเงินกู้/เลือกไซส์เตียงน้องหมา (/quote/:slug) + ดักเบอร์ส่งเข้า LINE & CRM
// 2. คลังสคริปต์ปิดการขาย & ตอบข้อโต้แย้ง (1-Click Copy) + ระบบสแกนคอมเมนต์ Facebook
// 3. สูตรยิงแอด Meta Ads งบประหยัด 100-300 บ./วัน พร้อม A/B Test & เกณฑ์ตัดสินใจ
// 4. ระบบติดตามลูกค้า CRM Follow-Up (วันที่ 1 / 3 / 7)

const { detectBusinessNiche } = (() => {
  function detect(brandProfile = {}) {
    const blob = `${brandProfile.brandName || ""} ${brandProfile.productDefault || ""} ${brandProfile.commandDefault || ""}`.toLowerCase();
    if (blob.includes("น้องหมา") || blob.includes("หมา") || blob.includes("สัตว์เลี้ยง") || blob.includes("pet") || blob.includes("dog")) {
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
  return { detectBusinessNiche: detect };
})();

function getLeadMagnetSlugForBrand(brandProfile = {}) {
  const niche = detectBusinessNiche(brandProfile);
  if (niche === "pet") return "pet";
  if (niche === "builtin") return "builtin";
  if (niche === "construction") return "construction";
  return brandProfile.id || "builtin";
}

function getLeadMagnetUrl(brandProfile = {}, baseUrl = "https://kpn-ai-marketing-agency.onrender.com") {
  const cleanBase = String(baseUrl || "https://kpn-ai-marketing-agency.onrender.com").replace(/\/$/, "");
  const slug = getLeadMagnetSlugForBrand(brandProfile);
  const brandParam = brandProfile?.id ? `?brandId=${encodeURIComponent(brandProfile.id)}` : "";
  return `${cleanBase}/quote/${slug}${brandParam}`;
}

// =========================================================================
// 1. คลังสคริปต์ปิดการขาย & ตอบข้อโต้แย้ง (AI Sales Closer Kit)
// =========================================================================
function getSalesCloserKit(brandProfile = {}) {
  const niche = detectBusinessNiche(brandProfile);
  const name = brandProfile.brandName || "เพจของเรา";
  const phone = brandProfile.contactPhone || "061-579-5630";

  if (niche === "builtin") {
    return {
      niche,
      title: `คลังสคริปต์ปิดการขาย — ${name}`,
      scripts: [
        {
          tag: "ทักเปิดแชท (ตอบไวใน 1 นาที)",
          trigger: "ลูกค้าทัก 'สนใจ / ราคาเท่าไหร่'",
          text: `สวัสดีครับ ยินดีให้บริการจาก ${name} ครับ 🏠✨\nเพื่อให้ทีมงานประเมินงบให้ตรงจุดที่สุด รบกวนขอข้อมูลสั้นๆ 2 อย่างครับ:\n1. อยากทำจุดไหนบ้างครับ (เช่น ผนังทีวี / ครัว / ตู้เสื้อผ้า Walk-in Closet)\n2. พื้นที่อยู่แถวไหน และมีรูปห้องหรือแปลนคร่าวๆ ไหมครับ?\nส่งมาได้เลยครับ ทีมงานช่วยประเมินราคาเบื้องต้น + นัดวัดหน้างานให้ฟรีครับ 😊`
        },
        {
          tag: "ตอบข้อโต้แย้ง: แพงไปไหม?",
          trigger: "ลูกค้าบอกราคาสูงกว่าเจ้าอื่น",
          text: `เข้าใจเลยครับว่าเรื่องงบสำคัญมาก 🙏 ของทาง ${name} เราใช้วัสดุไม้ HMR กันชื้นเกรดพรีเมียม + อุปกรณ์ Soft-Close ทั้งชุด และมีภาพ 3D ให้ตรวจก่อนผลิตจริงทุกจุดครับ เพื่อไม่ให้เกิดปัญหาบวมน้ำหรือต้องรื้อทำใหม่ภายหลัง\nถ้าลูกค้ามีงบในใจไว้ประมาณเท่าไหร่ แจ้งได้เลยครับ เดี๋ยวทีมออกแบบช่วยปรับสเปกวัสดุให้สวยหรูและอยู่ในงบที่ลูกค้าสบายใจที่สุดครับ ✨`
        },
        {
          tag: "ตอบข้อโต้แย้ง: กลัวช่างทิ้งงาน / ไม่ตรงปก",
          trigger: "ลูกค้ากังวลเรื่องความน่าเชื่อถือ",
          text: `เรื่องนี้ทางเราให้ความสำคัญอันดับ 1 เลยครับ 🛡️\n1. เรามีแบบ 3D เสมือนจริงให้ลูกค้าอนุมัติก่อนเริ่มผลิตทุกครั้ง\n2. มีสัญญาชัดเจน ระบุวันส่งมอบและแบ่งจ่ายตามความคืบหน้างานจริง\n3. มีรับประกันงานติดตั้งโดยทีมช่างประจำของ KPN เชียงใหม่ครับ\nสะดวกนัดทีมช่างเข้าไปวัดพื้นที่หน้างานฟรีวันไหนดีครับ จะได้นำตัวอย่างวัสดุจริงไปให้เลือกดูด้วยเลยครับ`
        },
        {
          tag: "สคริปต์ปิดนัดวัดหน้างาน (Closing)",
          trigger: "ลูกค้าดูสนใจและถามคิว",
          text: `เดือนนี้คิววัดพื้นที่หน้างานฟรีในเชียงใหม่-ลำพูน เหลือว่างวันพฤหัสฯ กับวันเสาร์นี้ครับ 📅\nลูกค้าสะดวกให้ทีมช่างเข้าไปวัดขนาด + นำตัวอย่างแผ่นลามิเนตจริงไปให้เลือกวันไหนดีครับ? ขอชื่อ เบอร์โทร และพิกัดบ้านไว้ได้เลยครับ เดี๋ยวล็อกคิวฟรีให้ทันที (โทรด่วน: ${phone})`
        },
        {
          tag: "ทักตามลูกค้า (Follow-Up วันที่ 1 / 3 / 7)",
          trigger: "ลูกค้าอ่านแล้วเงียบ",
          text: `สวัสดีครับคุณลูกค้า 😊 แวะมาสอบถามเพิ่มเติมจาก ${name} ครับ ไม่ทราบว่าได้ดูแบบ/งบคร่าวๆ ที่ส่งให้หรือยังครับ?\nช่วงนี้ทางเรายังมีสิทธิ์ "ฟรีค่าวัดพื้นที่ + ฟรีออกแบบ 3D" ให้สำหรับคิวเดือนนี้นะครับ หากอยากปรับแบบหรือลดงบส่วนไหนทักบอกได้เลย ยินดีดูแลให้เต็มที่ครับ 🏠✨`
        }
      ]
    };
  }

  if (niche === "construction") {
    return {
      niche,
      title: `คลังสคริปต์ปิดการขาย & สินเชื่อ — ${name}`,
      scripts: [
        {
          tag: "ทักเปิดแชท (คัดกรองที่ดิน & สินเชื่อ)",
          trigger: "ลูกค้าทัก 'สนใจสร้างบ้าน / รีโนเวท'",
          text: `สวัสดีครับ ยินดีให้คำปรึกษาจาก ${name} ครับ 🏗️✨\nเพื่อช่วยวางแผนงบและสินเชื่อให้แม่นยำ รบกวนสอบถามข้อมูลเบื้องต้น 3 ข้อนะครับ:\n1. สนใจสร้างบ้านใหม่ หรือ รีโนเวท/ต่อเติมครับ?\n2. มีที่ดินอยู่แล้วที่อำเภอ/จังหวัดไหนครับ?\n3. ตั้งงบประมาณไว้คร่าวๆ เท่าไหร่ และต้องการให้ทีมช่วยเดินเรื่องยื่นกู้สินเชื่อธนาคารด้วยไหมครับ?\nตอบสั้นๆ ได้เลยครับ ทีมงานช่วยเช็กเบื้องต้นให้ฟรีครับ 😊`
        },
        {
          tag: "ตอบข้อโต้แย้ง: เงินเดือนไม่เยอะ กู้ผ่านไหม?",
          trigger: "ลูกค้ากังวลเรื่องยื่นกู้ธนาคาร",
          text: `ไม่ต้องกังวลเลยครับ 🏦 ทีมงาน ${name} มีเจ้าหน้าที่ช่วยเช็กเอกสารและประเมินวงเงินกู้เบื้องต้นให้ฟรีเลยครับ ทั้งพนักงานประจำ อาชีพอิสระ หรือกู้ร่วม\nเช่น บ้านงบไม่เกิน 1 ล้านบาท ผ่อนเริ่มต้นแค่ประมาณเดือนละ 5,000–6,500 บาทเท่านั้นครับ แจ้งฐานรายได้คร่าวๆ กับภาระผ่อนเดิมมาได้เลย เดี๋ยวเช็กให้ฟรีครับ!`
        },
        {
          tag: "ตอบข้อโต้แย้ง: กลัวงบบานปลาย / ทิ้งงาน",
          trigger: "ลูกค้ากลัวปัญหาผู้รับเหมา",
          text: `เข้าใจเลยครับเพราะสร้างบ้านคือเงินก้อนใหญ่ 🙏 ที่ ${name} เราทำสัญญาแบบแบ่งงวดงานตามจริง 100% (งานเสร็จตรวจผ่านค่อยจ่ายงวดนั้น) มี BOQ รายการวัสดุมาตรฐาน มอก. ชัดเจนตั้งแต่ก่อนเซ็นสัญญา และมีวิศวกรคุมงานครับ\nโปรเดือนนี้ฟรีค่าออกแบบ + ฟรีขออนุญาตก่อสร้างด้วยครับ`
        },
        {
          tag: "สคริปต์ปิดนัดคุยหน้างาน / ส่งแปลน",
          trigger: "ลูกค้าเริ่มสนใจจริงจัง",
          text: `ถ้าลูกค้าสะดวก สามารถส่งโฉนด/พิกัดที่ดิน หรือเบอร์ติดต่อมาได้เลยครับ เดี๋ยวทีมวิศวกรโทรให้คำปรึกษาฟรี 10 นาที หรือนัดดูหน้างานจริงฟรีได้เลยครับ 📞 (หรือโทรตรงหาคุณออม: ${phone})`
        },
        {
          tag: "ทักตามลูกค้า (Follow-Up วันที่ 1 / 3 / 7)",
          trigger: "ลูกค้าอ่านแล้วเงียบ",
          text: `สวัสดีครับ แวะมาอัปเดตจาก ${name} ครับ 🏡 ตอนนี้เรามีแบบบ้านใหม่ 2 นอน 2 น้ำ งบไม่เกิน 1 ล้าน พร้อมบริการยื่นกู้สินเชื่อครบวงจรมาฝากครับ\nถ้าลูกค้าพร้อมเมื่อไหร่ หรืออยากให้ช่วยคำนวณวงเงินกู้ไว้ก่อน ทักแชทได้ตลอดเลยนะครับ ยินดีให้คำปรึกษาฟรีครับ 😊`
        }
      ]
    };
  }

  if (niche === "pet") {
    return {
      niche,
      title: `คลังสคริปต์ปิดการขายสายทาสหมา — ${name}`,
      scripts: [
        {
          tag: "ทักเปิดแชท (ละมุน เป็นกันเอง)",
          trigger: "ลูกค้าทัก 'สนใจเตียงน้องหมา / ราคา'",
          text: `สวัสดีค่า ยินดีต้อนรับสู่ ${name} นะคะ 🐶💕\nน้องหมาที่บ้านพันธุ์อะไร และน้ำหนักประมาณกี่กิโลคะ? เดี๋ยวแอดมินช่วยเลือกขนาดเตียง + ชุดเบาะนุ่มและหมอนเข้าชุดที่พอดีตัวน้องที่สุดให้เลยค่า 🛏️✨`
        },
        {
          tag: "ตอบข้อโต้แย้ง: เบาะนุ่มจริงไหม / ซักได้ไหม?",
          trigger: "ลูกค้ากังวลเรื่องความทนทานและทำความสะอาด",
          text: `นุ่มฟูและรองรับตัวน้องได้ดีมากเลยค่ะ 🐾 เบาะของเราคัดเกรดแน่นนุ่มไม่ยุบแบนง่ายเหมือนเบาะทั่วไป ช่วยถนอมข้อต่อเวลาเจ้าตัวเล็กนอนยาวๆ ทั้งคืนเลยค่ะ\nแถมดีไซน์มินิมอลวางตรงไหนของบ้านก็สวย มาพร้อมชุดเบาะและหมอนเข้าชุด ดูแลทำความสะอาดง่าย ปลอดภัยกับน้องหมา 100% ค่ะ 💕`
        },
        {
          tag: "ตอบข้อโต้แย้ง: แพงกว่าเบาะในแอปส้มไหม?",
          trigger: "ลูกค้าเทียบราคากับเบาะถูก",
          text: `รุ่นนี้ได้ครบทั้งโครงเตียงดีไซน์มินิมอล + ชุดเบาะหนานุ่ม + หมอนเข้าชุดเลยค่ะ 🏡🤎\nเทียบกับเบาะบางๆ ที่นอนไม่กี่สัปดาห์ก็แฟบแบนแล้วต้องซื้อใหม่บ่อยๆ ตัวนี้คุ้มกว่าและน้องนอนหลับสบายกว่ามาก แถมถ่ายรูปคู่น้องหมาขึ้นกล้องสุดๆ เลยค่ะ ตอนนี้มีโปรเปิดตัวเพจพิเศษด้วยนะคะ!`
        },
        {
          tag: "สคริปต์ปิดการขาย (โอนจอง / เลือกสี)",
          trigger: "ลูกค้าเลือกไซส์ได้แล้ว",
          text: `ไซส์นี้เหมาะกับน้องมากเลยค่ะ นอนยืดตัวได้สบายแน่นอน 🐶✨\nลูกค้าชอบโทนสีไหนดีคะ? แจ้งชื่อ-ที่อยู่-เบอร์โทรจัดส่งไว้ได้เลย เดี๋ยวแอดมินสรุปยอดราคาโปรเปิดตัวเพจ + แพ็กส่งอย่างดีให้น้องหมาได้นอนฟินๆ เร็วที่สุดเลยค่า 🎁`
        },
        {
          tag: "ทักตามลูกค้า (Follow-Up วันที่ 1 / 3 / 7)",
          trigger: "ลูกค้าอ่านแล้วเงียบ",
          text: `สวัสดีค่า แวะมาทักทายจาก ${name} นะคะ 🐾💕 ไม่ทราบว่าคุณพ่อคุณแม่เลือกโทนสีเตียงให้น้องหมาได้หรือยังคะ?\nช่วงนี้ยังมีโปรเปิดตัวเพจพร้อมชุดเบาะ+หมอนเข้าชุดอยู่นะคะ อยากดูรูปเพิ่มเติมหรือให้ช่วยเทียบไซส์ทักมาได้เลยค่า 🐶🛏️`
        }
      ]
    };
  }

  return {
    niche,
    title: `คลังสคริปต์ปิดการขาย — ${name}`,
    scripts: [
      {
        tag: "ทักเปิดแชท",
        trigger: "ลูกค้าทักสนใจ",
        text: `สวัสดีครับ ยินดีให้บริการจาก ${name} ครับ แจ้งความต้องการหรือสินค้าที่สนใจได้เลย ทีมงานพร้อมดูแลและประเมินราคาให้ฟรีครับ 😊`
      },
      {
        tag: "ทักตามลูกค้า (Follow-Up)",
        trigger: "ลูกค้าอ่านแล้วเงียบ",
        text: `สวัสดีครับ แวะมาสอบถามเพิ่มเติมจาก ${name} ครับ หากต้องการข้อมูลเพิ่มเติมหรือรับโปรโมชันพิเศษเดือนนี้ ทักแชทได้ตลอดเลยครับ ✨`
      }
    ]
  };
}

// =========================================================================
// 2. สูตรยิงแอดงบประหยัด 100-300 บ./วัน (Meta Ads Launch Blueprint)
// =========================================================================
function getMetaAdsBlueprint(brandProfile = {}) {
  const niche = detectBusinessNiche(brandProfile);
  const name = brandProfile.brandName || "เพจของคุณ";

  if (niche === "builtin") {
    return {
      niche,
      dailyBudget: "200 – 300 บาท/วัน (เริ่มทดสอบ 3 วันแรกที่ 200 บ./วัน)",
      objective: "Engagement → Messaging Apps (คลิกส่งข้อความเข้า Inbox เพจ / LINE)",
      location: "เชียงใหม่ + ลำพูน (รัศมี 40 กม. จากตัวเมืองเชียงใหม่)",
      ageGender: "อายุ 28 – 55 ปี • ทุกเพศ",
      interests: [
        "Interior design (การออกแบบตกแต่งภายใน)",
        "Home improvement (การปรับปรุงบ้าน)",
        "Furniture / Built-in furniture",
        "Real estate / บ้านและสวน / คอนโดมิเนียม",
        "IKEA / SB Design Square / Index Living Mall"
      ],
      abTests: [
        {
          version: "Ad A (สายโชว์ Before-After)",
          hook: "เปลี่ยนผนังโล่งๆ ในบ้านเชียงใหม่ ให้สวยหรูเหมือนโรงแรม 5 ดาว!",
          visual: "ภาพคู่ซ้าย-ขวา (ห้องเปล่า vs หลังติดตั้งผนังทีวีหินอ่อนซ่อนไฟ LED)",
          cta: "ส่งรูปห้องรับราคาประเมินฟรี"
        },
        {
          version: "Ad B (สายแก้กลัวงบบานปลาย)",
          hook: "ทำบิ้วอินทั้งที ต้องเห็นภาพ 3D ก่อนทำจริง! งบไม่บานปลาย มีสัญญาชัดเจน",
          visual: "ภาพ 3D เทียบกับงานติดตั้งจริง 100% ตรงปก",
          cta: "ทักแชทนัดวัดหน้างานฟรี"
        },
        {
          version: "Ad C (สายโปรโมชันเร่งทัก)",
          hook: "โปรเจ้าของบ้านเชียงใหม่เดือนนี้! จองคิวทำบิ้วอิน ฟรีวัดพื้นที่ + ฟรีแบบ 3D",
          visual: "อัลบั้ม 4 รูป (ผนังทีวี + ครัวชนฝ้า + Walk-in Closet + หัวเตียง)",
          cta: "กดส่งข้อความรับสิทธิ์"
        }
      ],
      decisionRules: [
        "✅ ต้นทุนต่อแชทต่ำกว่า 60 – 120 บาท = แอดชนะ! ค่อยๆ เพิ่มงบทีละ 20–30%",
        "⚠️ ต้นทุนต่อแชทเกิน 180 บาทหลังรันครบ 48 ชม. = ปิด Ad ตัวนั้น แล้วสลับไปใช้ภาพ/Hook ใหม่",
        "🔥 อย่าลืมแปะลิงก์ 'คำนวณราคาบิ้วอินฟรี 30 วิ' ไว้ในข้อความต้อนรับแชท เพื่อเก็บเบอร์ลูกค้าอัตโนมัติ!"
      ]
    };
  }

  if (niche === "construction") {
    return {
      niche,
      dailyBudget: "200 – 300 บาท/วัน (แบ่ง 2 ชุดโฆษณา: สร้างบ้านงบ 1 ล้าน + รีโนเวท)",
      objective: "Engagement → Messaging Apps (คลิกทักแชทเช็กวงเงินสินเชื่อ / ขอแบบบ้าน)",
      location: "เชียงใหม่, ลำพูน, ลำปาง (ภาคเหนือ)",
      ageGender: "อายุ 28 – 58 ปี • ทุกเพศ",
      interests: [
        "Home construction / บ้านและสวน / แบบบ้านสวย",
        "Mortgage loans (สินเชื่อบ้าน / ธนาคารอาคารสงเคราะห์)",
        "Real estate / Property / ที่ดิน",
        "House renovation (รีโนเวทบ้าน / ต่อเติมบ้าน)"
      ],
      abTests: [
        {
          version: "Ad A (ไม้ตาย งบไม่เกิน 1 ล้าน + สินเชื่อ)",
          hook: "มีที่ดินแล้ว อยากสร้างบ้านงบไม่เกิน 1 ล้าน? เราดูแลเดินเรื่องสินเชื่อให้ครบจบ!",
          visual: "ภาพบ้านชั้นเดียวโมเดิร์นสีขาว 2 นอน 2 น้ำ + ป้าย 'งบไม่เกิน 1 ล้าน • ช่วยยื่นกู้ฟรี'",
          cta: "ทักแชทเช็กวงเงินกู้ฟรี"
        },
        {
          version: "Ad B (สายรีโนเวทบ้านเก่า)",
          hook: "บ้านเก่าทรุดโทรม อย่าเพิ่งทุบ! รีโนเวทใหม่สไตล์โมเดิร์น ประหยัดกว่าสร้างใหม่ครึ่งหนึ่ง",
          visual: "ภาพ Before-After รีโนเวทบ้าน + งานหน้างานจริงทีม KPN",
          cta: "ส่งรูปบ้านประเมินงบฟรี"
        },
        {
          version: "Ad C (สายสร้างความเชื่อมั่น ไม่ทิ้งงาน)",
          hook: "สร้างบ้านกับ KPN Construction ฟรีออกแบบ + ฟรีขออนุญาต + แบ่งจ่ายตามงวดงานจริง 100%",
          visual: "ภาพทีมช่าง/ไซต์งานจริง + บ้านส่งมอบลูกค้าจริง",
          cta: "ปรึกษาวิศวกรฟรีวันนี้"
        }
      ],
      decisionRules: [
        "✅ ต้นทุนต่อแชทต่ำกว่า 50 – 100 บาท = แอดทำเงิน! เปิดรันต่อเนื่องและอัดงบวันศุกร์–อาทิตย์",
        "⚠️ ต้นทุนต่อแชทเกิน 150 บาทหลังรัน 2 วัน = เปลี่ยนภาพหน้าปกเป็นภาพบ้านจริงที่มีราคาชัดเจนบนรูป",
        "🔥 ใช้ลิงก์ 'เช็กวงเงินกู้สร้างบ้านฟรี 30 วิ' ดักเบอร์ลูกค้าที่อยากสร้างบ้านแต่ยังไม่กล้าทัก!"
      ]
    };
  }

  if (niche === "pet") {
    return {
      niche,
      dailyBudget: "100 – 200 บาท/วัน (เน้นปั้นยอดขาย + เพิ่มผู้ติดตามเพจใหม่)",
      objective: "Engagement → Messaging Apps (คลิกทักแชทสั่งซื้อ) หรือ Sales (ข้อความ)",
      location: "ประเทศไทย (เน้นกรุงเทพฯ ปริมณฑล เชียงใหม่ เมืองใหญ่ที่เลี้ยงหมาในบ้าน/คอนโด)",
      ageGender: "อายุ 22 – 50 ปี • เน้นผู้หญิง 70% / ทุกเพศ",
      interests: [
        "Dog lovers / สุนัข / พุดเดิ้ล / ปอมเมอเรเนียน / ชิวาวา / คอร์กี้ / เฟรนช์บูลด็อก",
        "Petco / Pet supplies / อาหารสุนัข / โรงพยาบาลสัตว์",
        "Online shopping / Shopee / Lazada / แต่งบ้านมินิมอล"
      ],
      abTests: [
        {
          version: "Ad A (สายน่ารักละมุน หยุดนิ้วทาสหมา)",
          hook: "เพราะเจ้าตัวเล็กก็อยากมีเตียงนุ่มๆ เป็นของตัวเอง 🐶💕 เตียงน้องหมาพร้อมชุดเบาะ+หมอนเข้าชุด!",
          visual: "ภาพน้องหมานอนหลับปุ๋ยบนเตียงมินิมอลแสงอุ่นๆ ถ่ายใกล้ๆ ให้เห็นความนุ่ม",
          cta: "ทักแชทเลือกสี & ไซส์ให้น้อง"
        },
        {
          version: "Ad B (สายห่วงสุขภาพข้อต่อน้องหมา)",
          hook: "อย่าปล่อยให้น้องหมานอนพื้นแข็งทุกวัน! เลือกเตียงเบาะนุ่มรองรับสรีระให้เจ้าตัวเล็กหลับสนิทขึ้น",
          visual: "ภาพซูมความหนาของเบาะ + หมอนหนุนเข้าชุด",
          cta: "เช็กไซส์ที่เหมาะกับน้องหมา"
        },
        {
          version: "Ad C (สายโปรเปิดตัวเพจ)",
          hook: "โปรเปิดตัว บ้านรักน้องหมา! สั่งเตียงน้องหมาวันนี้ ได้ครบชุดเบาะนุ่ม + หมอนเข้าชุดสุดคิ้วท์",
          visual: "ภาพสินค้าเต็มชุดพร้อมป้ายราคาโปรเปิดตัวชัดเจน",
          cta: "ทักแชทรับราคาโปรเปิดตัว"
        }
      ],
      decisionRules: [
        "✅ ต้นทุนต่อแชทต่ำกว่า 20 – 45 บาท = แอดปังมาก! อัดงบได้เลย",
        "⚠️ ต้นทุนต่อแชทเกิน 70 บาท = เปลี่ยนรูปปกเป็นรูปน้องหมาพันธุ์ยอดฮิต (ปอม/พุดเดิ้ล/คอร์กี้) นอนบนเตียงจริง!",
        "🔥 แปะลิงก์ 'ช่วยเลือกไซส์เตียงน้องหมาใน 10 วิ' ท้ายโพสต์เพื่อให้ทาสหมากดเล่นแล้วทักสั่งทันที!"
      ]
    };
  }

  return {
    niche,
    dailyBudget: "150 – 300 บาท/วัน",
    objective: "Messaging Apps (คลิกทักแชท Inbox)",
    location: "พื้นที่เป้าหมายของธุรกิจ",
    ageGender: "อายุ 25 – 55 ปี",
    interests: ["Online Shopping", "Engaged Shoppers"],
    abTests: [
      { version: "Ad A", hook: `จุดเด่นหลักของ ${name}`, visual: "ภาพสินค้าจริงคมชัด", cta: "ทักแชทสอบถาม" }
    ],
    decisionRules: ["วัดต้นทุนต่อแชททุก 48 ชม. ตัวไหนแพงปิด ตัวไหนถูกเพิ่มงบ 20%"]
  };
}

// =========================================================================
// 3. หน้า Landing Page คำนวณราคา / เช็กสินเชื่อ / เลือกไซส์เตียง (/quote/:slug)
// =========================================================================
function renderLeadMagnetPageHtml({ slug, brandProfile }) {
  const effectiveNiche =
    slug === "pet" || slug === "builtin" || slug === "construction"
      ? slug
      : detectBusinessNiche(brandProfile);

  const brandName = brandProfile?.brandName || (
    effectiveNiche === "pet"
      ? "บ้านรักน้องหมา"
      : effectiveNiche === "construction"
      ? "KPN Construction รับสร้างบ้าน & รีโนเวท"
      : "KPN บิ้วอิน เชียงใหม่"
  );
  const brandId = brandProfile?.id || "";
  const phone = brandProfile?.contactPhone || (effectiveNiche === "pet" ? "" : "061-579-5630");
  const fbUrl = brandProfile?.fbUrl || "https://www.facebook.com/";
  const lineUrl = brandProfile?.lineUrl || "https://manager.line.biz/account/@742srmne";

  let themeColor = "#10b981";
  let badge = "🏠 ประเมินราคาฟรีใน 30 วินาที";
  let headline = "คำนวณงบทำบิ้วอินเบื้องต้นฟรี!";
  let subtitle = "เลือกจุดที่ต้องการตกแต่งและขนาดพื้นที่ ระบบประเมินราคาให้ดูทันที ไม่มีค่าใช้จ่าย";
  let calcHtml = "";
  let calcJs = "";

  if (effectiveNiche === "builtin") {
    themeColor = "#f59e0b";
    badge = "🏠 KPN บิ้วอิน เชียงใหม่ • วัดหน้างานฟรี + ฟรีแบบ 3D";
    headline = "คำนวณงบบิ้วอินเบื้องต้นฟรี ใน 30 วินาที";
    subtitle = "เลือกจุดที่ต้องการทำบิ้วอินและขนาดความกว้าง ระบบประเมินงบคร่าวๆ ให้ดูทันที";
    calcHtml = `
      <div class="field">
        <label>1. เลือกจุดที่ต้องการทำบิ้วอิน</label>
        <select id="calcType" onchange="recalc()">
          <option value="tv">📺 ผนังทีวีระแนงไม้หินอ่อน ซ่อนไฟ LED (เริ่ม 15,000 บ./เมตร)</option>
          <option value="closet">🚪 ตู้เสื้อผ้าสูงชนฝ้า / Walk-in Closet (เริ่ม 18,000 บ./เมตร)</option>
          <option value="kitchen">🍳 ชุดเคาน์เตอร์ครัวบิ้วอินชนฝ้า ท็อปหินควอตซ์ (เริ่ม 20,000 บ./เมตร)</option>
          <option value="headboard">🛏️ ผนังหัวเตียงซ่อนไฟ + โต๊ะข้างเตียง (เริ่ม 14,000 บ./เมตร)</option>
          <option value="full">🏡 เหมาตกแต่งทั้งบ้าน / คอนโด (ราคาพิเศษ)</option>
        </select>
      </div>
      <div class="field">
        <label>2. ความกว้างพื้นที่โดยประมาณ: <strong id="widthLabel" style="color:#fbbf24;">3 เมตร</strong></label>
        <input type="range" id="calcWidth" min="2" max="15" value="3" oninput="recalc()" style="width:100%; accent-color:#f59e0b;" />
      </div>
      <div class="field">
        <label>3. เกรดวัสดุที่ต้องการ</label>
        <select id="calcGrade" onchange="recalc()">
          <option value="1">✨ มาตรฐาน HMR กันชื้น + ปิดผิวเมลามีน/ลามิเนต</option>
          <option value="1.25">👑 พรีเมียม Luxury (กระจกชาทอง + หินอ่อน/ควอตซ์ + ไฟ LED เต็มระบบ)</option>
        </select>
      </div>`;
    calcJs = `
      function recalc() {
        const rates = { tv: 15000, closet: 18000, kitchen: 20000, headboard: 14000, full: 35000 };
        const names = { tv: "ผนังทีวีบิ้วอิน", closet: "Walk-in Closet", kitchen: "ครัวบิ้วอินชนฝ้า", headboard: "ผนังหัวเตียงซ่อนไฟ", full: "เหมาบิ้วอินทั้งหลัง" };
        const t = document.getElementById("calcType").value;
        const w = Number(document.getElementById("calcWidth").value);
        const g = Number(document.getElementById("calcGrade").value);
        document.getElementById("widthLabel").textContent = w + " เมตร";
        const minEst = Math.round(rates[t] * w * g * 0.9 / 1000) * 1000;
        const maxEst = Math.round(rates[t] * w * g * 1.15 / 1000) * 1000;
        const resultText = minEst.toLocaleString() + " – " + maxEst.toLocaleString() + " บาท";
        document.getElementById("estimateValue").textContent = resultText;
        document.getElementById("estimateNote").textContent = "รวมบริการวัดพื้นที่หน้างานฟรีในเชียงใหม่-ลำพูน + ออกแบบ 3D ให้เห็นภาพก่อนทำจริง";
        window.__calcSummary = names[t] + " ขนาดประมาณ " + w + " เมตร (งบประมาณ " + resultText + ")";
      }`;
  } else if (effectiveNiche === "construction") {
    themeColor = "#0ea5e9";
    badge = "🏗️ KPN Construction • ออกแบบฟรี + เดินเรื่องสินเชื่อครบวงจร";
    headline = "เช็กวงเงินกู้สร้างบ้าน & คำนวณค่างวดฟรี!";
    subtitle = "กรอกรายได้และงบที่ต้องการ ระบบคำนวณวงเงินกู้สร้างบ้านเบื้องต้นให้รู้ผลทันที";
    calcHtml = `
      <div class="field">
        <label>1. รูปแบบงานที่สนใจ</label>
        <select id="calcType" onchange="recalc()">
          <option value="house1m">🏡 สร้างบ้านชั้นเดียว งบไม่เกิน 1 ล้านบาท (2 นอน 2 น้ำ)</option>
          <option value="house2m">🏠 สร้างบ้าน 1.2 – 2.5 ล้านบาท (3 นอน 2 น้ำ)</option>
          <option value="renovate">🔨 รีโนเวท / ต่อเติมบ้านเดิมทั้งหลัง</option>
        </select>
      </div>
      <div class="field">
        <label>2. รายได้รวมต่อเดือน (รวมผู้กู้ร่วมถ้ามี): <strong id="incomeLabel" style="color:#38bdf8;">25,000 บาท</strong></label>
        <input type="range" id="calcIncome" min="15000" max="120000" step="5000" value="25000" oninput="recalc()" style="width:100%; accent-color:#0ea5e9;" />
      </div>
      <div class="field">
        <label>3. มีที่ดินพร้อมสร้างหรือยัง?</label>
        <select id="calcLand" onchange="recalc()">
          <option value="มีที่ดินแล้ว">✅ มีที่ดินแล้ว (พร้อมสร้างในเชียงใหม่ / ลำพูน / ภาคเหนือ)</option>
          <option value="กำลังหาที่ดิน">🔍 กำลังดูที่ดิน / รีโนเวทบ้านเดิม</option>
        </select>
      </div>`;
    calcJs = `
      function recalc() {
        const typeNames = { house1m: "สร้างบ้านงบไม่เกิน 1 ล้าน", house2m: "สร้างบ้าน 1.2-2.5 ล้าน", renovate: "รีโนเวท/ต่อเติมบ้าน" };
        const t = document.getElementById("calcType").value;
        const inc = Number(document.getElementById("calcIncome").value);
        const land = document.getElementById("calcLand").value;
        document.getElementById("incomeLabel").textContent = inc.toLocaleString() + " บาท/เดือน";
        const maxLoan = Math.round((inc * 55) / 10000) * 10000;
        const monthlyPay = Math.round((Math.min(maxLoan, t === "house1m" ? 1000000 : maxLoan) / 1000000) * 5800);
        const resultText = "กู้ได้สูงสุด ~" + (maxLoan / 1000000).toFixed(2) + " ล้านบาท";
        document.getElementById("estimateValue").textContent = resultText;
        document.getElementById("estimateNote").textContent = "ผ่อนเริ่มต้นประมาณ " + monthlyPay.toLocaleString() + " บ./เดือน • ทีมงาน KPN ช่วยยื่นกู้สินเชื่อ + ออกแบบ + ขออนุญาตให้ฟรี!";
        window.__calcSummary = typeNames[t] + " | รายได้ " + inc.toLocaleString() + " บ./ด. | " + land + " (" + resultText + ")";
      }`;
  } else {
    themeColor = "#f97316";
    badge = "🐶 บ้านรักน้องหมา • เตียงน้องหมาพร้อมชุดเบาะนุ่ม + หมอนเข้าชุด";
    headline = "ช่วยเลือกไซส์เตียงน้องหมาที่พอดีตัวเจ้าตัวเล็ก 🐾";
    subtitle = "บอกน้ำหนักและท่านอนของน้องหมา ระบบแนะนำขนาดเตียงที่นอนสบายที่สุดให้ทันที";
    calcHtml = `
      <div class="field">
        <label>1. น้ำหนักของน้องหมา</label>
        <select id="calcWeight" onchange="recalc()">
          <option value="S">🐕 น้องหมาไซส์เล็กมาก (ไม่เกิน 4 กก. — ชิวาวา, ปอม, ยอร์กเชียร์)</option>
          <option value="M">🐶 น้องหมาไซส์เล็ก-กลาง (4 – 10 กก. — พุดเดิ้ล, ชิสุ, มอลทีส)</option>
          <option value="L">🐾 น้องหมาไซส์กลาง (10 – 18 กก. — คอร์กี้, เฟรนช์บูลด็อก, บีเกิ้ล)</option>
          <option value="XL">🦮 น้องหมาไซส์ใหญ่ (18 กก. ขึ้นไป — โกลเด้น, ไซบีเรียน, ลาบราดอร์)</option>
        </select>
      </div>
      <div class="field">
        <label>2. ท่านอนประจำของน้องหมา</label>
        <select id="calcPose" onchange="recalc()">
          <option value="นอนขดตัว">🌙 ชอบนอนขดตัวซุกหมอน</option>
          <option value="นอนเหยียดยาว">☀️ ชอบนอนแผ่เหยียดตัวยาวๆ</option>
        </select>
      </div>
      <div class="field">
        <label>3. โทนสีที่ชอบแต่งบ้าน</label>
        <select id="calcColor" onchange="recalc()">
          <option value="ครีมมินิมอลละมุน">🤍 โทนครีม-เบจ มินิมอลละมุน</option>
          <option value="น้ำตาลอบอุ่น">🤎 โทนน้ำตาลคาราเมล อบอุ่น</option>
          <option value="เทาโมเดิร์น">🩶 โทนเทาอ่อน สะอาดตา</option>
        </select>
      </div>`;
    calcJs = `
      function recalc() {
        const w = document.getElementById("calcWeight").value;
        const pose = document.getElementById("calcPose").value;
        const color = document.getElementById("calcColor").value;
        const rec = {
          S: "แนะนำไซส์ S (ชุดเบาะนุ่ม + หมอนเข้าชุด)",
          M: "แนะนำไซส์ M (นอนยืดสบาย พร้อมชุดหมอน)",
          L: "แนะนำไซส์ L (เบาะหนาพิเศษรองรับข้อต่อ)",
          XL: "แนะนำไซส์ XL จัมโบ้ (โครงแข็งแรงพิเศษ)"
        };
        const sizeFinal = (pose === "นอนเหยียดยาว" && w === "S") ? "แนะนำไซส์ M (เผื่อน้องนอนเหยียดสบาย)" : rec[w];
        document.getElementById("estimateValue").textContent = sizeFinal;
        document.getElementById("estimateNote").textContent = "โทนสี: " + color + " • รับสิทธิ์ราคาโปรเปิดตัวเพจ + แถมหมอนหนุนเข้าชุดฟรี!";
        window.__calcSummary = sizeFinal + " | ท่านอน: " + pose + " | สี: " + color;
      }`;
  }

  return `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${headline} — ${brandName}</title>
  <link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; }
    body { margin:0; min-height:100vh; font-family:'Prompt',sans-serif; background:radial-gradient(circle at top, #1e293b, #090d16 70%); color:#f8fafc; display:flex; align-items:center; justify-content:center; padding:18px; }
    .card { width:100%; max-width:520px; background:rgba(15,23,42,0.92); border:1px solid rgba(255,255,255,0.12); border-radius:20px; padding:26px 24px; box-shadow:0 24px 60px rgba(0,0,0,0.55); }
    .badge { display:inline-block; background:${themeColor}22; color:${themeColor}; border:1px solid ${themeColor}55; padding:4px 12px; border-radius:99px; font-size:12px; font-weight:600; margin-bottom:10px; }
    h1 { margin:0 0 6px; font-size:21px; line-height:1.35; }
    .sub { margin:0 0 18px; font-size:13px; color:#94a3b8; line-height:1.5; }
    .field { margin-bottom:14px; }
    label { display:block; font-size:13px; color:#cbd5e1; margin-bottom:6px; font-weight:500; }
    select, input[type="text"], input[type="tel"], textarea { width:100%; background:#0f172a; border:1px solid rgba(255,255,255,0.16); color:#f8fafc; border-radius:10px; padding:11px 12px; font-size:14px; font-family:inherit; outline:none; }
    select:focus, input:focus, textarea:focus { border-color:${themeColor}; }
    .result-box { background:linear-gradient(135deg, ${themeColor}22, rgba(30,41,59,0.85)); border:1px solid ${themeColor}66; border-radius:14px; padding:16px; text-align:center; margin:16px 0; }
    .result-label { font-size:12px; color:#cbd5e1; }
    .result-val { font-size:22px; font-weight:700; color:${themeColor}; margin:4px 0; }
    .result-note { font-size:12px; color:#cbd5e1; line-height:1.45; }
    .btn { width:100%; padding:13px; border:none; border-radius:12px; background:linear-gradient(135deg, ${themeColor}, #059669); color:#fff; font-size:15px; font-weight:700; font-family:inherit; cursor:pointer; box-shadow:0 8px 20px ${themeColor}44; }
    .btn:disabled { opacity:0.6; cursor:not-allowed; }
    .success-box { display:none; text-align:center; padding:18px 8px; }
    .footer-links { margin-top:14px; text-align:center; font-size:12px; color:#94a3b8; display:flex; justify-content:center; gap:14px; flex-wrap:wrap; }
    .footer-links a { color:#38bdf8; text-decoration:none; }
  </style>
</head>
<body>
  <div class="card">
    <div id="formWrap">
      <div class="badge">${badge}</div>
      <h1>${headline}</h1>
      <p class="sub">${subtitle}</p>
      ${calcHtml}
      <div class="result-box">
        <div class="result-label">ผลการประเมินเบื้องต้น</div>
        <div class="result-val" id="estimateValue">-</div>
        <div class="result-note" id="estimateNote"></div>
      </div>
      <form id="leadForm" onsubmit="submitLead(event)">
        <div class="field">
          <label>ชื่อของคุณ *</label>
          <input type="text" id="leadName" required placeholder="เช่น คุณเอ / คุณบี" />
        </div>
        <div class="field">
          <label>เบอร์โทร หรือ LINE ID สำหรับรับสิทธิ์ประเมินฟรี *</label>
          <input type="tel" id="leadPhone" required placeholder="เช่น 08x-xxx-xxxx หรือ LINE ID" />
        </div>
        <div class="field">
          <label>รายละเอียดเพิ่มเติม (ไม่บังคับ)</label>
          <textarea id="leadNote" rows="2" placeholder="เช่น พื้นที่อำเภอ / งบที่ตั้งไว้ / พันธุ์น้องหมา"></textarea>
        </div>
        <button type="submit" id="submitBtn" class="btn">🎁 รับใบประเมินราคา & สิทธิ์โปรโมชันฟรีทันที!</button>
      </form>
    </div>

    <div id="successBox" class="success-box">
      <div style="font-size:52px; margin-bottom:8px;">🎉</div>
      <h2 style="margin:0 0 8px; color:#34d399;">ได้รับข้อมูลเรียบร้อยแล้ว!</h2>
      <p style="font-size:14px; color:#cbd5e1; line-height:1.6;">ทีมงาน <strong>${brandName}</strong> ได้รับรายละเอียดการประเมินของคุณแล้ว และจะติดต่อกลับพร้อมข้อเสนอพิเศษโดยเร็วที่สุดครับ</p>
      <div style="margin-top:16px; display:flex; flex-direction:column; gap:10px;">
        <a href="${fbUrl}" target="_blank" class="btn" style="text-decoration:none; display:block;">📘 ทักแชทเพจ Facebook ทันที</a>
        ${phone ? `<a href="tel:${phone.replace(/[^0-9+]/g, "")}" style="color:#fbbf24; text-decoration:none; font-size:14px; font-weight:600;">📞 โทรด่วน: ${phone}</a>` : ""}
      </div>
    </div>

    <div class="footer-links">
      <a href="${fbUrl}" target="_blank">📘 เพจ Facebook</a>
      ${lineUrl ? `<a href="${lineUrl}" target="_blank">💬 แอด LINE OA</a>` : ""}
      ${phone ? `<span>📞 ${phone}</span>` : ""}
    </div>
  </div>

  <script>
    ${calcJs}
    recalc();

    async function submitLead(e) {
      e.preventDefault();
      const btn = document.getElementById("submitBtn");
      btn.disabled = true;
      btn.textContent = "⏳ กำลังส่งข้อมูลให้ทีมงาน...";
      try {
        const res = await fetch("/api/leads/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            brandId: ${JSON.stringify(brandId)},
            brandName: ${JSON.stringify(brandName)},
            niche: ${JSON.stringify(effectiveNiche)},
            name: document.getElementById("leadName").value.trim(),
            contact: document.getElementById("leadPhone").value.trim(),
            estimateSummary: window.__calcSummary || "",
            note: document.getElementById("leadNote").value.trim(),
            source: "quote_calculator"
          })
        });
        if (!res.ok) throw new Error("ส่งข้อมูลไม่สำเร็จ");
        document.getElementById("formWrap").style.display = "none";
        document.getElementById("successBox").style.display = "block";
      } catch (err) {
        alert("เกิดข้อผิดพลาด กรุณาลองอีกครั้งครับ");
        btn.disabled = false;
        btn.textContent = "🎁 รับใบประเมินราคา & สิทธิ์โปรโมชันฟรีทันที!";
      }
    }
  </script>
</body>
</html>`;
}

// =========================================================================
// 4. ระบบสแกนคอมเมนต์ Facebook เพื่อดักลูกค้าทัก "สนใจ / ราคา" + ตอบคอมเมนต์ + ทัก Inbox (Private DM) อัตโนมัติ!
// =========================================================================
const BUYING_INTENT_KEYWORDS = ["สนใจ", "ราคา", "เท่าไหร่", "สอบถาม", "ขอรายละเอียด", "ทัก", "ขนาด", "ไซส์", "กู้", "สินเชื่อ", "ประเมิน", "พิกัด", "สั่ง", "จอง", "กี่บาท", "ขอแบบ", "inbox", "dm"];

function buildCommentCloserMessages(brandProfile = {}, customerName = "") {
  const niche = detectBusinessNiche(brandProfile);
  const name = brandProfile.brandName || "เพจของเรา";
  const phone = brandProfile.contactPhone || brandProfile.brandKit?.footerPhone || "061-579-5630";
  const quoteUrl = getLeadMagnetUrl(brandProfile);
  const greet = customerName ? `คุณ${customerName.replace(/^คุณ/, "")}` : "คุณลูกค้า";

  if (niche === "builtin") {
    return {
      publicReply: `ขอบคุณที่สนใจงานบิ้วอินจาก ${name} นะครับ ${greet} 😊 แอดมินส่งรายละเอียด + ลิงก์ประเมินราคาฟรีให้ทางแชท (Inbox) เรียบร้อยแล้วครับ เช็กข้อความได้เลย ✨`,
      privateDm: `สวัสดีครับ ${greet} จากเพจ ${name} 🏠✨\nขอบคุณที่สนใจงานบิ้วอินกับทางเรานะครับ!\n\n🎁 สิทธิพิเศษเดือนนี้: ฟรีวัดพื้นที่หน้างาน + ฟรีออกแบบ 3D ให้เห็นห้องจริงก่อนทำ!\n🧮 ลองกดคำนวณงบบิ้วอินคร่าวๆ ใน 30 วิ ได้ที่นี่ครับ:\n${quoteUrl}\n\nหรือส่งรูปห้อง/จุดที่อยากทำมาในแชทนี้ได้เลย ทีมช่างช่วยประเมินราคาให้ฟรีครับ (โทรด่วน: ${phone})`
    };
  }
  if (niche === "construction") {
    return {
      publicReply: `ขอบคุณที่สนใจสร้างบ้าน/รีโนเวทกับ ${name} นะครับ ${greet} 🏗️ แอดมินส่งรายละเอียดแบบบ้านและสิทธิ์ช่วยยื่นสินเชื่อฟรีให้ทาง Inbox แล้วนะครับ เช็กแชทได้เลยครับ 😊`,
      privateDm: `สวัสดีครับ ${greet} จากเพจ ${name} 🏗️✨\nขอบคุณที่สอบถามเข้ามานะครับ!\n\n🏡 เรามีแบบบ้านงบไม่เกิน 1 ล้าน พร้อมบริการช่วยเดินเรื่องยื่นกู้ธนาคาร + ฟรีออกแบบ + ฟรีขออนุญาตครบวงจรครับ\n🏦 กดเช็กวงเงินกู้ & ประเมินงบสร้างบ้านฟรีใน 30 วิ:\n${quoteUrl}\n\nแจ้งอำเภอที่ดินหรือส่งเบอร์โทรไว้ในแชทนี้ได้เลย เดี๋ยวทีมวิศวกรช่วยดูแลให้ฟรีครับ (โทร: ${phone})`
    };
  }
  if (niche === "pet") {
    return {
      publicReply: `ขอบคุณที่สนใจเตียงน้องหมาจาก ${name} นะคะ ${greet} 🐶💕 แอดมินส่งรายละเอียดโปรเปิดตัว + ไซส์แนะนำให้ทางแชท (Inbox) แล้วค่า เช็กข้อความได้เลยนะคะ ✨`,
      privateDm: `สวัสดีค่า ${greet} จากเพจ ${name} 🐶🛏️💕\nขอบคุณที่เอ็นดูเตียงน้องหมาพร้อมชุดเบาะนุ่ม+หมอนเข้าชุดของทางร้านนะคะ!\n\n🐾 กดเลือกไซส์เตียงที่พอดีกับพันธุ์น้องหมาใน 10 วิ + รับราคาโปรเปิดตัว:\n${quoteUrl}\n\nหรือพิมพ์บอกพันธุ์และน้ำหนักน้องหมาในแชทนี้ได้เลย แอดมินช่วยเลือกไซส์และสีที่น่ารักที่สุดให้ค่า 😊`
    };
  }
  return {
    publicReply: `ขอบคุณที่สนใจนะครับ ${greet} 😊 แอดมินส่งรายละเอียดและโปรโมชันพิเศษให้ทางแชท (Inbox) เรียบร้อยแล้วครับ ✨`,
    privateDm: `สวัสดีครับ ${greet} จาก ${name} ✨\nขอบคุณที่สนใจสอบถามนะครับ กดดูรายละเอียดและประเมินราคาฟรีได้ที่นี่:\n${quoteUrl}\nหรือพิมพ์สอบถามในแชทนี้ได้เลยครับ ยินดีดูแลเต็มที่!`
  };
}

async function scanFacebookPageCommentsForLeads({ brandProfile, existingCommentIds = [], autoReply = false, autoPrivateDm = true }) {
  const pageId = (brandProfile?.fbPageId || "").trim();
  const token = (brandProfile?.fbPageAccessToken || "").trim();
  if (!pageId || !token) {
    return {
      ok: false,
      error: "เพจนี้ยังไม่ได้เชื่อม Facebook Page Access Token สด (ใส่ FB_MASTER_TOKEN หรือต่อ Token ที่แท็บผูกเพจก่อนครับ)",
      foundLeads: []
    };
  }

  const postsRes = await fetch(
    `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/published_posts?fields=id,message,created_time,comments.limit(20){id,from,message,created_time}&limit=5&access_token=${encodeURIComponent(token)}`
  );
  const postsData = await postsRes.json();
  if (postsData.error) {
    return { ok: false, error: postsData.error.message, foundLeads: [] };
  }

  const foundLeads = [];
  const closerKit = getSalesCloserKit(brandProfile);

  for (const post of postsData.data || []) {
    const comments = post.comments?.data || [];
    for (const cm of comments) {
      if (!cm.id || existingCommentIds.includes(cm.id)) continue;
      const text = String(cm.message || "").trim();
      if (!text) continue;
      // ข้ามคอมเมนต์ที่เพจเราเองเป็นคนโพสต์ (เช่น คอมเมนต์แรกปักลิงก์)
      if (cm.from?.id && String(cm.from.id) === String(pageId)) continue;
      const isHot = BUYING_INTENT_KEYWORDS.some((kw) => text.toLowerCase().includes(kw));
      if (!isHot) continue;

      const customerName = cm.from?.name || "";
      const { publicReply, privateDm } = buildCommentCloserMessages(brandProfile, customerName);

      let replied = false;
      let dmSent = false;
      let dmError = "";

      if (autoReply) {
        // 1. ตอบกลับคอมเมนต์ใต้โพสต์ทันที (ช่วยดัน Engagement โพสต์ด้วย!)
        try {
          const repRes = await fetch(
            `https://graph.facebook.com/v19.0/${encodeURIComponent(cm.id)}/comments`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ message: publicReply, access_token: token })
            }
          );
          if (repRes.ok) replied = true;
        } catch (e) {}

        // 2. ยิง Private Reply ทักเข้าแชท Inbox (Messenger DM) ของลูกค้าโดยตรงทันที!
        if (autoPrivateDm) {
          try {
            const dmRes = await fetch(
              `https://graph.facebook.com/v19.0/${encodeURIComponent(cm.id)}/private_replies`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: privateDm, access_token: token })
              }
            );
            const dmData = await dmRes.json();
            if (dmRes.ok && dmData.id) {
              dmSent = true;
            } else {
              dmError = dmData?.error?.message || "";
            }
          } catch (e) {
            dmError = e.message;
          }
        }
      }

      let noteText = "🔥 คอมเมนต์สนใจสินค้า (รอทัก Inbox ปิดการขาย)";
      if (replied && dmSent) {
        noteText = "⚡ ตอบคอมเมนต์ + ทัก Inbox (Private DM พร้อมลิงก์ประเมินราคา) อัตโนมัติแล้ว!";
      } else if (replied) {
        noteText = "✅ ตอบคอมเมนต์อัตโนมัติแล้ว" + (dmError ? ` (ทัก DM ต้องเพิ่มสิทธิ์ pages_messaging)` : "");
      } else if (dmSent) {
        noteText = "💬 ส่งข้อความทัก Inbox (Private DM) ให้ลูกค้าอัตโนมัติแล้ว!";
      }

      foundLeads.push({
        commentId: cm.id,
        postId: post.id,
        name: customerName || "ลูกค้าจากคอมเมนต์ Facebook",
        contact: `FB Comment (${customerName || cm.id})`,
        estimateSummary: `คอมเมนต์ใต้โพสต์: "${text.slice(0, 140)}"`,
        note: noteText,
        replied,
        dmSent,
        suggestedScript: closerKit.scripts[0]?.text || ""
      });
    }
  }

  return { ok: true, foundLeads, scannedPosts: (postsData.data || []).length };
}

// =========================================================================
// 5. สร้างรายงานเตือนติดตามลูกค้า CRM Follow-Up (วันที่ 1 / 3 / 7)
// =========================================================================
function buildCrmFollowUpLineReport(leads = [], brandProfiles = []) {
  const activeLeads = (leads || []).filter((l) => l.status !== "won" && l.status !== "lost");
  const wonCount = (leads || []).filter((l) => l.status === "won").length;

  const dueLeads = activeLeads.map((l) => {
    const days = Math.max(0, Math.floor((Date.now() - new Date(l.createdAt).getTime()) / (1000 * 60 * 60 * 24)));
    let stage = "ทักซ้ำด่วน (วันแรก)";
    if (days >= 7) stage = "🔥 ตามปิดรอบวันที่ 7 (ส่งโปรพิเศษ)";
    else if (days >= 3) stage = "⏰ ตามงานรอบวันที่ 3 (ถามความคืบหน้า)";
    else if (days >= 1) stage = "📩 ตามงานรอบวันที่ 1 (ส่งข้อมูลเสริม)";
    return { ...l, daysAgo: days, followStage: stage };
  });

  if (dueLeads.length === 0) {
    return [
      `📋 [รายงาน CRM ติดตามลูกค้าประจำวัน]`,
      `━━━━━━━━━━━━━━━━━━`,
      `✅ ปิดการขายสำเร็จสะสม: ${wonCount} ราย`,
      `📭 ยังไม่มีรายชื่อลูกค้ารอติดตามในคิวตอนนี้`,
      `💡 แปะลิงก์คำนวณราคา/เช็กสินเชื่อใต้โพสต์ทุกวันเพื่อดักเบอร์ลูกค้าเข้า CRM อัตโนมัติครับ!`
    ].join("\n");
  }

  const lines = [
    `🔔 [แจ้งเตือน CRM: ลูกค้ารอติดตามปิดการขาย (${dueLeads.length} ราย)]`,
    `━━━━━━━━━━━━━━━━━━`,
    `🏆 ปิดการขายสำเร็จแล้ว: ${wonCount} ราย | ⏳ รอติดตาม: ${dueLeads.length} ราย`,
    ``
  ];

  dueLeads.slice(0, 8).forEach((l, i) => {
    const brand = (brandProfiles || []).find((b) => b.id === l.brandId);
    lines.push(`${i + 1}. 👤 ${l.name} (${l.contact})`);
    lines.push(`   📁 เพจ: ${l.brandName || brand?.brandName || "-"}`);
    lines.push(`   📝 สนใจ: ${l.estimateSummary || l.note || "-"}`);
    lines.push(`   👉 ${l.followStage}`);
    lines.push(``);
  });

  lines.push(`━━━━━━━━━━━━━━━━━━`);
  lines.push(`📲 เปิดแท็บ "💎 หาลูกค้า & CRM" บนเว็บเพื่อกดคัดลอกสคริปต์ปิดการขายและอัปเดตสถานะได้เลยครับ!`);
  return lines.join("\n");
}

module.exports = {
  getLeadMagnetSlugForBrand,
  getLeadMagnetUrl,
  getSalesCloserKit,
  getMetaAdsBlueprint,
  renderLeadMagnetPageHtml,
  scanFacebookPageCommentsForLeads,
  buildCrmFollowUpLineReport
};
