/* =========================================================
   BROAST AL FUROOJ - CENTRAL CONFIGURATION (English + Arabic)
   ---------------------------------------------------------
   Edit only this file to change the website content.

   BILINGUAL TEXT: any text field can be
     - a plain string (same in both languages), or
     - { en: "English text", ar: "النص العربي" }
   Interface labels (buttons, headings...) live in i18n/en.js and i18n/ar.js.

   ⚠ Blocks marked "// PLACEHOLDER" are sample content for layout and
   review only. Per the project SOP (7.2 / 7.5) replace them with
   client-confirmed information before going live.
   Arabic lines marked "// REVIEW" need a native-speaker check.

   IMAGES: a path inside the site ("images/broast.webp") or a full URL.
   Empty image fields show a styled placeholder.
   ========================================================= */

const restaurantConfig = {
  brandName: { en: "Broast Al Furooj", ar: "بروست الفروج" },
  tagline: { en: "Fresh, Golden & Crispy Broast in Madinah", ar: "بروست طازج، ذهبي ومقرمش في المدينة المنورة" },
  description: {
    en: "Broast Al Furooj serves freshly prepared, golden and crispy broasted chicken in Madinah. Explore our menu, signature dishes, offers and branch locations, and order through WhatsApp.",
    ar: "يقدّم بروست الفروج دجاج بروست طازجًا، ذهبيًا ومقرمشًا في المدينة المنورة. تصفّح المنيو وأطباقنا المميزة وعروضنا ومواقع فروعنا، واطلب عبر واتساب."
  },
  logo: "", // e.g. "images/logo.png" - leave empty to show the initials logo
  city: { en: "Madinah", ar: "المدينة المنورة" },
  country: "SA",
  currency: "SAR",
  timeZone: "Asia/Riyadh", // used for the "Open now" badge

  // PLACEHOLDER - replace with the client's confirmed numbers.
  contact: {
    phone: "+91 94467 78229",
    whatsapp: "919446778229", // India (+91 94467 78229). Country code + number, digits only. Drives EVERY WhatsApp button.
    email: ""                 // optional
  },

  // Leave url empty to hide a link.
  social: [
    { platform: "Instagram", url: "" },
    { platform: "Snapchat", url: "" },
    { platform: "TikTok", url: "" },
    { platform: "X", url: "" },
    { platform: "Facebook", url: "" }
  ],

  // Offer bar at the top of the page. Leave text empty to hide it.
  announcement: { // PLACEHOLDER
    text: { en: "🔥 Family Feast: 8 pieces + fries + drinks — ask about today's offer", ar: "🔥 وليمة العائلة: 8 قطع + بطاطس + مشروبات — اسأل عن عرض اليوم" },
    linkLabel: { en: "See offers", ar: "شاهد العروض" },
    link: "#offers"
  },

  hero: {
    eyebrow: { en: "Madinah's crispy favourite", ar: "المقرمش المفضّل في المدينة" }, // PLACEHOLDER wording // REVIEW
    // The last sentence is shown in the accent colour.
    headline: { en: "Golden. Crispy. Freshly Broasted.", ar: "ذهبي. مقرمش. بروست طازج." },
    description: {
      en: "Tender chicken, marinated and pressure-fried to order — crunchy outside, juicy inside, served hot with our house garlic sauce.",
      ar: "دجاج طري متبّل بعناية ومقلي بالضغط عند الطلب — مقرمش من الخارج وطري من الداخل، يُقدَّم ساخنًا مع صوص الثوم الخاص بنا."
    },
    image: "images/hero.webp", // landscape, ~1600px wide
    video: "",                 // optional short muted loop, e.g. "videos/hero.mp4" (image is the poster)
    highlights: [
      { en: "Fresh daily", ar: "طازج يوميًا" },
      { en: "100% Halal", ar: "حلال 100٪" },
      { en: "Hot & made to order", ar: "ساخن ويُحضَّر عند الطلب" }
    ],
    // Small floating glass cards on the hero
    cards: [
      { icon: "🔥", title: { en: "Hot & Fresh", ar: "ساخن وطازج" }, text: { en: "Fried to order in minutes", ar: "يُقلى عند طلبك خلال دقائق" } },
      { icon: "🧄", title: { en: "House Garlic Sauce", ar: "صوص الثوم الخاص" }, text: { en: "With every broast meal", ar: "مع كل وجبة بروست" } }
    ]
  },

  // Feature strip below the hero.
  features: [
    { icon: "🐔", title: { en: "Fresh Chicken", ar: "دجاج طازج" }, text: { en: "Prepared fresh every day, never sitting under a lamp.", ar: "يُحضَّر طازجًا كل يوم، ولا يبقى تحت مصابيح التسخين." } },
    { icon: "✅", title: { en: "100% Halal", ar: "حلال 100٪" }, text: { en: "Halal chicken from trusted local suppliers.", ar: "دجاج حلال من موردين محليين موثوقين." } },
    { icon: "⏱️", title: { en: "Made to Order", ar: "يُحضَّر عند طلبك" }, text: { en: "Fried when you order, so it reaches you hot and crispy.", ar: "نقليه لحظة طلبك ليصلك ساخنًا ومقرمشًا." } },
    { icon: "🧄", title: { en: "House Garlic Sauce", ar: "صوص الثوم الخاص" }, text: { en: "Our creamy garlic sauce comes with every broast meal.", ar: "صوص الثوم الكريمي يرافق كل وجبة بروست." } }
  ],

  signatureDishes: [ // PLACEHOLDER dishes & prices
    { name: { en: "Classic Broast Meal", ar: "وجبة البروست الكلاسيك" }, description: { en: "4 pieces of golden broasted chicken with fries, bun and garlic sauce.", ar: "4 قطع من البروست الذهبي مع بطاطس وخبز وصوص ثوم." }, price: 20, image: "images/signature-1.webp", badge: { en: "Best Seller", ar: "الأكثر مبيعًا" } },
    { name: { en: "Spicy Broast Meal", ar: "وجبة البروست الحار" }, description: { en: "Our classic broast with a fiery house spice blend in every crunchy bite.", ar: "البروست الكلاسيكي بخلطة بهاراتنا الحارة في كل قضمة مقرمشة." }, price: 20, image: "images/signature-2.webp", badge: { en: "Spicy", ar: "حار" } },
    { name: { en: "Crispy Shrimp Basket", ar: "سلة الروبيان المقرمش" }, description: { en: "Butterflied shrimp in a light golden crumb, served with cocktail sauce.", ar: "روبيان بطبقة ذهبية خفيفة ومقرمشة، يُقدَّم مع صوص الكوكتيل." }, price: 26, image: "images/signature-3.webp" },
    { name: { en: "Furooj Zinger Burger", ar: "برجر زنجر الفروج" }, description: { en: "Crunchy spicy fillet, lettuce and creamy sauce in a soft toasted bun.", ar: "فيليه حار مقرمش مع خس وصوص كريمي في خبز طري محمّص." }, price: 10, image: "images/signature-4.webp", badge: { en: "New", ar: "جديد" } }
  ],

  // Section backgrounds (blurred behind the glass cards)
  backgrounds: {
    offers: "images/hero.webp",
    testimonials: "images/gallery-2.webp"
  },

  // Optional: slug (own page), startDate / endDate "YYYY-MM-DD" (hidden outside these dates), available: false, orderLink, imageAlt, seo
  offers: [ // PLACEHOLDER offers
    { slug: "family-feast", title: { en: "Family Feast", ar: "وليمة العائلة" }, description: { en: "8 pieces broast, 2 large fries, 4 buns, garlic sauce and a family drink.", ar: "8 قطع بروست، 2 بطاطس كبير، 4 خبز، صوص ثوم ومشروب عائلي." }, price: 45, oldPrice: 52, note: { en: "All branches", ar: "جميع الفروع" }, image: "images/offer-1.webp" },
    { slug: "lunch-combo", title: { en: "Lunch Combo", ar: "كومبو الغداء" }, description: { en: "2 pieces broast, regular fries and a soft drink.", ar: "قطعتا بروست، بطاطس عادي ومشروب غازي." }, price: 13, note: { en: "12 PM – 4 PM daily", ar: "يوميًا من 12 ظهرًا حتى 4 عصرًا" }, image: "images/offer-2.webp" }
  ],

  // Digital menu. Categories become tabs. Item fields:
  // name, description, price (or sizes: [{ label, price }]), image, tags: ["spicy","new","popular"]
  // Optional: slug (own page), imageAlt, seo, orderLink (approved delivery-app link, replaces WhatsApp),
  //   available: false (hides it), branches: ["branch-slug"] (only sold there), ingredients / allergens (verified text only)
  menu: [ // PLACEHOLDER menu & prices - replace with the client's confirmed list
    {
      slug: "broast-chicken",
      category: { en: "Broast Chicken", ar: "البروست" },
      items: [
        { slug: "2-piece-broast", name: { en: "2 Piece Broast", ar: "بروست قطعتين" }, description: { en: "Two pieces with fries, bun and garlic sauce.", ar: "قطعتان مع بطاطس وخبز وصوص ثوم." }, price: 11, image: "images/menu/broast.webp", tags: ["popular"] },
        { slug: "4-piece-broast", name: { en: "4 Piece Broast", ar: "بروست 4 قطع" }, description: { en: "Four pieces with fries, bun and garlic sauce.", ar: "أربع قطع مع بطاطس وخبز وصوص ثوم." }, price: 20, image: "images/menu/broast-box.webp" },
        { slug: "8-piece-family-broast", name: { en: "8 Piece Family Broast", ar: "بروست عائلي 8 قطع" }, description: { en: "Eight pieces, two large fries, four buns and garlic sauce.", ar: "ثماني قطع مع 2 بطاطس كبير و4 خبز وصوص ثوم." }, price: 38, image: "images/menu/family.webp" },
        { slug: "4-piece-spicy-broast", name: { en: "4 Piece Spicy Broast", ar: "بروست حار 4 قطع" }, description: { en: "Our spicy blend, served with fries, bun and garlic sauce.", ar: "بخلطتنا الحارة، مع بطاطس وخبز وصوص ثوم." }, price: 20, image: "images/menu/spicy.webp", tags: ["spicy"] }
      ]
    },
    {
      slug: "strips-nuggets",
      category: { en: "Strips & Nuggets", ar: "ستربس وناجتس" },
      items: [
        { slug: "crispy-strips", name: { en: "5 Piece Crispy Strips", ar: "ستربس مقرمش 5 قطع" }, description: { en: "Boneless chicken strips with fries and dipping sauce.", ar: "قطع دجاج بدون عظم مع بطاطس وصوص للتغميس." }, price: 18, image: "images/menu/nuggets.webp" },
        { name: { en: "5 Piece Spicy Strips", ar: "ستربس حار 5 قطع" }, description: { en: "Hot and crunchy boneless strips with fries.", ar: "ستربس دجاج حار ومقرمش مع بطاطس." }, price: 18, image: "images/menu/spicy.webp", tags: ["spicy"] },
        { slug: "chicken-nuggets", name: { en: "8 Piece Nuggets", ar: "ناجتس 8 قطع" }, description: { en: "Golden bite-sized nuggets with your choice of sauce.", ar: "قطع ناجتس ذهبية مع الصوص اللي تختاره." }, price: 15, image: "images/menu/nuggets.webp" }, // REVIEW: "اللي" is colloquial
        { name: { en: "8 Piece Cheese Nuggets", ar: "ناجتس بالجبن 8 قطع" }, description: { en: "Nuggets filled with melted cheese.", ar: "ناجتس محشو بالجبن الذائب." }, price: 17, image: "images/menu/nuggets.webp", tags: ["new"] }
      ]
    },
    {
      slug: "seafood",
      category: { en: "Seafood", ar: "المأكولات البحرية" },
      items: [
        { slug: "crispy-shrimp", name: { en: "Crispy Shrimp (12 pcs)", ar: "روبيان مقرمش (12 قطعة)" }, description: { en: "Golden shrimp with fries and cocktail sauce.", ar: "روبيان ذهبي مع بطاطس وصوص كوكتيل." }, price: 26, image: "images/menu/shrimp.webp" },
        { slug: "fish-fillet", name: { en: "Fish Fillet (6 pcs)", ar: "فيليه سمك (6 قطع)" }, description: { en: "Flaky white fish in a crisp coating, with fries.", ar: "سمك أبيض طري بطبقة مقرمشة، مع بطاطس." }, price: 20, image: "images/menu/fish.webp" }
      ]
    },
    {
      slug: "burgers-sandwiches",
      category: { en: "Burgers & Sandwiches", ar: "البرجر والساندويتشات" },
      items: [
        { slug: "zinger-burger", name: { en: "Zinger Burger", ar: "برجر زنجر" }, description: { en: "Spicy crunchy fillet, lettuce and mayo.", ar: "فيليه حار مقرمش مع خس ومايونيز." }, price: 10, image: "images/menu/zinger.webp", tags: ["spicy", "popular"] },
        { slug: "chicken-burger", name: { en: "Chicken Burger", ar: "برجر دجاج" }, description: { en: "Classic crispy chicken burger.", ar: "برجر الدجاج المقرمش الكلاسيكي." }, price: 8, image: "images/menu/burger.webp" },
        { slug: "double-cheese-zinger", name: { en: "Double Cheese Zinger", ar: "دبل زنجر بالجبن" }, description: { en: "Two spicy fillets with cheddar.", ar: "قطعتا فيليه حار مع جبن شيدر." }, price: 16, image: "images/menu/double-burger.webp", tags: ["spicy"] },
        { slug: "chicken-tortilla-wrap", name: { en: "Chicken Tortilla Wrap", ar: "تورتيلا دجاج" }, description: { en: "Crispy strips, garlic sauce and pickles in a toasted wrap.", ar: "ستربس مقرمش وصوص ثوم ومخلل في خبز تورتيلا محمّص." }, price: 12, image: "images/menu/wrap.webp" }
      ]
    },
    {
      slug: "sides-sauces",
      category: { en: "Sides & Sauces", ar: "المقبلات والصوصات" },
      items: [
        { name: { en: "French Fries", ar: "بطاطس مقلية" }, description: { en: "Crispy golden fries.", ar: "بطاطس ذهبية مقرمشة." }, sizes: [{ label: { en: "Regular", ar: "عادي" }, price: 5 }, { label: { en: "Large", ar: "كبير" }, price: 9 }], image: "images/menu/fries.webp" },
        { name: { en: "Cheese Sticks (6 pcs)", ar: "أصابع الموزاريلا (6 قطع)" }, description: { en: "Mozzarella sticks with a crunchy coating.", ar: "أصابع جبن موزاريلا بطبقة مقرمشة." }, price: 14, image: "images/menu/spicy.webp" },
        { name: { en: "Coleslaw", ar: "كول سلو" }, description: { en: "Fresh, creamy coleslaw.", ar: "سلطة كول سلو كريمية طازجة." }, price: 4, image: "images/menu/coleslaw.webp" },
        { name: { en: "Garlic Sauce", ar: "صوص الثوم" }, description: { en: "Our creamy house garlic sauce.", ar: "صوص الثوم الكريمي الخاص بنا." }, price: 1, image: "images/menu/garlic-sauce.webp" },
        { name: { en: "Spicy Sauce", ar: "صوص حار" }, description: { en: "Hot chilli dipping sauce.", ar: "صوص فلفل حار للتغميس." }, price: 1, image: "images/menu/spicy-sauce.webp" }
      ]
    },
    {
      slug: "drinks",
      category: { en: "Drinks", ar: "المشروبات" },
      items: [
        { name: { en: "Soft Drink", ar: "مشروب غازي" }, description: { en: "Pepsi, 7UP, Mirinda or Mountain Dew.", ar: "بيبسي، سفن أب، ميرندا أو ماونتن ديو." }, sizes: [{ label: { en: "Small", ar: "صغير" }, price: 2.5 }, { label: { en: "Regular", ar: "عادي" }, price: 4 }], image: "images/menu/drink.webp" },
        { name: { en: "Family Size Drink", ar: "مشروب عائلي" }, description: { en: "1.25 L bottle.", ar: "عبوة 1.25 لتر." }, price: 9, image: "images/menu/drink.webp" },
        { name: { en: "Water", ar: "مياه" }, description: { en: "Bottled water.", ar: "مياه معبأة." }, price: 1, image: "images/menu/drink.webp" }
      ]
    }
  ],
  menuNote: {
    en: "Prices are in Saudi Riyals (SAR) and include VAT. Prices and availability may vary by branch.",
    ar: "الأسعار بالريال السعودي وتشمل ضريبة القيمة المضافة. قد تختلف الأسعار والأصناف المتوفرة من فرع لآخر."
  },

  // Animated counters. value: a number, or "branches" to count config.branches.
  stats: [ // PLACEHOLDER numbers - confirm with client
    { value: "branches", label: { en: "Branches", ar: "فروع" } },
    { value: 50000, suffix: "+", label: { en: "Happy customers", ar: "عميل سعيد" } },
    { value: 10, suffix: "+", label: { en: "Years of flavour", ar: "سنوات من النكهة" } }, // REVIEW
    { value: 100, suffix: "%", label: { en: "Halal chicken", ar: "دجاج حلال" } }
  ],

  about: {
    title: { en: "Broast made the way it should be", ar: "بروست كما يجب أن يكون" },
    subtitle: { en: "Our story", ar: "قصتنا" },
    paragraphs: [ // PLACEHOLDER - replace with the client's restaurant introduction.
      {
        en: "Broast Al Furooj was started with a simple idea: serve Madinah honest, freshly broasted chicken that is crispy every single time.",
        ar: "بدأ بروست الفروج بفكرة بسيطة: أن نقدّم لأهل المدينة المنورة بروستًا طازجًا وصادقًا، مقرمشًا في كل مرة."
      },
      {
        en: "Every piece is marinated in our house spice blend, hand-breaded and pressure-fried to order. The result is a crunchy golden coating that locks in juicy, tender chicken.",
        ar: "نتبّل كل قطعة بخلطة بهاراتنا الخاصة، ونغلّفها يدويًا، ثم نقليها بالضغط عند الطلب؛ والنتيجة طبقة ذهبية مقرمشة تحفظ طراوة الدجاج وعصارته."
      }
    ],
    image: "images/about.webp",
    pillars: [
      { title: { en: "Quality ingredients", ar: "مكونات عالية الجودة" }, text: { en: "Fresh halal chicken, clean oil and our own seasoning.", ar: "دجاج حلال طازج، وزيت نظيف، وتتبيلتنا الخاصة." } },
      { title: { en: "Careful preparation", ar: "تحضير بعناية" }, text: { en: "Marinated for hours, breaded by hand, fried to order.", ar: "تتبيل لساعات، وتغليف يدوي، وقلي عند الطلب." } },
      { title: { en: "Clean kitchens", ar: "مطابخ نظيفة" }, text: { en: "Strict hygiene and food-safety routines in every branch.", ar: "معايير صارمة للنظافة وسلامة الغذاء في كل فرع." } }
    ]
  },

  // Food & ambience photos. image = path or URL, caption optional.
  // PLACEHOLDER photos (Unsplash stock) - replace with client photos, see images/CREDITS.md
  gallery: [
    { image: "images/gallery-1.webp", caption: { en: "Golden broast, fresh from the fryer", ar: "بروست ذهبي طازج من القلّاية" } },
    { image: "images/gallery-2.webp", caption: { en: "Crispy shrimp & fries", ar: "روبيان مقرمش وبطاطس" } },
    { image: "images/gallery-3.webp", caption: { en: "Burgers made to order", ar: "برجر يُحضَّر عند الطلب" } },
    { image: "images/gallery-4.webp", caption: { en: "Inside our restaurant", ar: "داخل مطعمنا" } },
    { image: "images/gallery-5.webp", caption: { en: "Chicken tortilla wrap", ar: "تورتيلا دجاج" } },
    { image: "images/gallery-6.webp", caption: { en: "Order counter", ar: "كاونتر الطلبات" } }
  ],

  // Guest reviews - use ONLY genuine reviews shared with permission. Section hides when empty.
  testimonials: [ // PLACEHOLDER reviews - replace with real ones (e.g. from Google reviews, with permission)
    { name: { en: "Ahmed S.", ar: "أحمد س." }, rating: 5, text: { en: "The crispiest broast I've had in Madinah. The garlic sauce is addictive!", ar: "أقرمش بروست جربته في المدينة، وصوص الثوم ما يُقاوَم!" } }, // REVIEW
    { name: { en: "Fatimah A.", ar: "فاطمة ع." }, rating: 5, text: { en: "Fast service, hot food and great family meal deals.", ar: "خدمة سريعة وأكل ساخن، وعروض الوجبات العائلية ممتازة." } },
    { name: { en: "Omar K.", ar: "عمر ك." }, rating: 5, text: { en: "The spicy zinger burger is my go-to every week.", ar: "برجر الزنجر الحار طلبي الثابت كل أسبوع." } },
    { name: { en: "Noura M.", ar: "نورة م." }, rating: 4, text: { en: "Always fresh and crunchy. The shrimp basket is a must-try.", ar: "دائمًا طازج ومقرمش، وسلة الروبيان لازم تجربها." } } // REVIEW
  ],

  // Catering & Events - per SOP, set enabled: true ONLY after written client confirmation.
  catering: {
    enabled: true, // PLACEHOLDER - confirm with client
    title: { en: "Catering & Events", ar: "المناسبات والولائم" },
    text: {
      en: "Feeding a family gathering, office lunch or special occasion? We prepare large broast platters and party trays for groups of every size.",
      ar: "عندك تجمع عائلي أو غداء للمكتب أو مناسبة خاصة؟ نجهّز صواني بروست كبيرة وتشكيلات للحفلات تناسب كل الأعداد."
    },
    points: [
      { en: "Family gatherings & celebrations", ar: "التجمعات العائلية والاحتفالات" },
      { en: "Office & corporate lunches", ar: "غداء المكاتب والشركات" },
      { en: "Large platters & party trays", ar: "صوانٍ كبيرة وتشكيلات للحفلات" }
    ],
    image: "images/catering.webp",
    ctaLabel: { en: "Ask about catering", ar: "اسأل عن طلبات المناسبات" }
  },

  // Branches - one entry per branch.
  // mapEmbed: Google Maps > Share > Embed a map > copy src, or "https://www.google.com/maps?q=LAT,LNG&output=embed"
  // hours: what visitors see. schemaHours: machine format used for search engines AND the "Open now" badge,
  //        e.g. "Sa-Th 11:00-02:00" (closing after midnight is fine).
  branches: [ // PLACEHOLDER branch
    {
      slug: "main-branch",
      name: { en: "Main Branch", ar: "الفرع الرئيسي" },
      address: { en: "King Abdullah Road, Madinah, Saudi Arabia", ar: "طريق الملك عبدالله، المدينة المنورة، المملكة العربية السعودية" },
      postalCode: "",
      phone: "+91 94467 78229",
      whatsapp: "", // optional per-branch number; falls back to contact.whatsapp
      mapLink: "https://maps.google.com/?q=Madinah+Saudi+Arabia",
      mapEmbed: "https://www.google.com/maps?q=Madinah,Saudi+Arabia&output=embed",
      geo: { lat: "", lng: "" },
      hours: [
        { day: { en: "Saturday – Thursday", ar: "السبت – الخميس" }, time: { en: "11:00 AM – 2:00 AM", ar: "11:00 ص – 2:00 ص" } },
        { day: { en: "Friday", ar: "الجمعة" }, time: { en: "1:30 PM – 2:00 AM", ar: "1:30 م – 2:00 ص" } }
      ],
      googleBusinessProfile: "", // Google Business Profile link for this branch
      images: [],                // branch photos, e.g. ["images/branch-main.webp"]
      facilities: [],            // confirmed only, e.g. [{ en: "Family section", ar: "قسم العائلات" }]
      specialHours: [],          // holidays: { date: "2027-03-20", open: "13:00", close: "02:00", note: { en: "Eid", ar: "العيد" } } (no open/close = closed)
      schemaHours: ["Sa-Th 11:00-02:00", "Fr 13:30-02:00"]
    }
  ],

  // Enquiry form (sent through WhatsApp). id "catering" is hidden when catering is disabled.
  enquiry: {
    title: { en: "Send us an enquiry", ar: "أرسل لنا استفسارك" },
    intro: {
      en: "Questions, orders, catering or feedback — send us a message and our team will reply on WhatsApp.",
      ar: "سؤال أو طلب أو مناسبة أو ملاحظة؟ راسلنا وسيرد عليك فريقنا عبر واتساب."
    },
    types: [
      { id: "general", en: "General enquiry", ar: "استفسار عام" },
      { id: "order", en: "Order", ar: "طلب" },
      { id: "catering", en: "Catering & events", ar: "المناسبات والولائم" },
      { id: "feedback", en: "Feedback", ar: "ملاحظات واقتراحات" },
      { id: "other", en: "Other", ar: "أخرى" }
    ]
  },

  // Floating WhatsApp button and pre-filled messages ({item} = dish name)
  whatsappButton: true,
  whatsappGreeting: { en: "Hello Broast Al Furooj, I have a question.", ar: "مرحبًا بروست الفروج، لدي استفسار." },
  whatsappOrderMessage: { en: "Hello Broast Al Furooj, I would like to order: {item}", ar: "مرحبًا بروست الفروج، أرغب في طلب: {item}" },

  // Tracking. Leave an ID empty to keep that tool off. Nothing loads until the visitor accepts (consentRequired).
  // Use EITHER Google Tag Manager with GA4 set up inside it, OR googleAnalyticsId here - both would count twice.
  // Events sent: menu_view, order_click, whatsapp_click, phone_click, directions_click, generate_lead (with branch + language).
  analytics: {
    consentRequired: true,
    googleTagManagerId: "", // "GTM-XXXXXXX"
    googleAnalyticsId: "",  // "G-XXXXXXXXXX"
    // Ad pixels: add only when approved
    googleAdsId: "",        // "AW-XXXXXXXXX"
    metaPixelId: "",
    snapchatPixelId: "",
    tiktokPixelId: ""
  },

  // =========================================================
  // SEO - everything below is used by "npm run build"
  // =========================================================
  seo: {
    siteUrl: "",             // live address, e.g. "https://www.broastalfurooj.com" (https, no slash at the end)
    allowIndexing: false,    // STAGING SWITCH: false = every page is noindex. Set true only on launch day.
    defaultLanguage: "en",   // "en" or "ar": used for hreflang x-default and visitors without a preference
    hosting: "github",       // how redirects are written: "github" | "netlify" | "cloudflare" | "apache" (cPanel)
    shareImage: "",          // default social image, 1200 x 630 (empty = images/og.jpg)
    priceRange: "SAR 1 - 50",
    cuisine: ["Broasted Chicken", "Fried Chicken", "Fast Food", "Seafood"],
    googleSiteVerification: "", // Search Console > HTML tag > the content="..." value
    robotsTxt: [             // the Sitemap line is added automatically once allowIndexing is true
      "User-agent: *",
      "Allow: /"
    ],
    // When you change a slug, add the old address here. type: 301 (permanent) or 302 (temporary).
    // Example: { from: "/en/old-menu/", to: "/en/menu/", type: 301 }
    redirects: []
  },

  /* ---------------------------------------------------------
     SEO PANEL - the same optional "seo: { ... }" block works on every page
     below AND on any menu category, menu item, offer, branch, landing page
     or blog post. Leave a field out to use the automatic value.

       seo: {
         title: { en: "", ar: "" },            // browser/Google title, up to ~60 characters
         description: { en: "", ar: "" },      // up to ~160 characters
         h1: { en: "", ar: "" },               // main heading, if different from the name
         focusKeyword: "", secondaryKeywords: [], // planning notes only, never published
         canonical: "",                        // full URL, only to override the automatic one
         robots: "",                           // e.g. "noindex, follow" (default "index, follow")
         sitemap: true,                        // false = leave out of sitemap.xml
         shareTitle: { en: "", ar: "" }, shareDescription: { en: "", ar: "" }, shareImage: "",
         schema: true,                         // false = no automatic structured data
         schemaTypes: [],                      // keep only these automatic types, e.g. ["Restaurant"]
         customSchema: null                    // your own JSON-LD object (checked by the build)
       }

     Give a menu category, item, offer or branch a "slug" and it gets its own page.
     Slugs: lowercase words joined with "-". Same for both languages, or { en: "...", ar: "..." }.
     Image alt text: add imageAlt: { en: "...", ar: "..." } next to any image ("" = decorative).
     --------------------------------------------------------- */
  // Arabic text in this section: REVIEW by a native speaker
  pages: {
    home: { // the H1 of the home page is hero.headline
      label: { en: "Home", ar: "الرئيسية" },
      seo: {
        title: { en: "Broast Al Furooj | Crispy Broasted Chicken in Madinah", ar: "بروست الفروج | بروست مقرمش في المدينة المنورة" },
        description: { en: "Freshly prepared, golden and crispy broasted chicken in Madinah. See the menu, offers and branch details, and order through WhatsApp.", ar: "بروست طازج، ذهبي ومقرمش في المدينة المنورة. تصفّح المنيو والعروض وبيانات الفرع، واطلب عبر واتساب." },
        focusKeyword: "broast in Madinah",
        secondaryKeywords: ["broasted chicken", "fried chicken Madinah"]
      }
    },
    menu: {
      slug: "menu",
      label: { en: "Menu", ar: "المنيو" },
      intro: { en: "Broasted chicken, strips, seafood, burgers, sides and drinks, with prices in SAR.", ar: "بروست وستربس ومأكولات بحرية وبرجر ومقبلات ومشروبات، والأسعار بالريال السعودي." },
      seo: {
        h1: { en: "Broast Al Furooj menu", ar: "منيو بروست الفروج" },
        title: { en: "Menu & Prices | Broast Al Furooj Madinah", ar: "المنيو والأسعار | بروست الفروج المدينة المنورة" },
        description: { en: "See the full Broast Al Furooj menu with prices: broasted chicken, strips, nuggets, shrimp, burgers, sides and drinks in Madinah.", ar: "منيو بروست الفروج كاملًا مع الأسعار: بروست، ستربس، ناجتس، روبيان، برجر، مقبلات ومشروبات في المدينة المنورة." },
        focusKeyword: "broast menu Madinah"
      }
    },
    offers: {
      slug: "offers",
      label: { en: "Offers", ar: "العروض" },
      intro: { en: "Current combos and family deals.", ar: "عروض الكومبو والوجبات العائلية الحالية." },
      seo: {
        h1: { en: "Offers and family meals", ar: "العروض والوجبات العائلية" },
        title: { en: "Offers & Family Meals | Broast Al Furooj Madinah", ar: "العروض والوجبات العائلية | بروست الفروج" },
        description: { en: "Current Broast Al Furooj combos and family broast deals in Madinah, with prices and WhatsApp ordering.", ar: "عروض بروست الفروج الحالية ووجبات البروست العائلية في المدينة المنورة، مع الأسعار والطلب عبر واتساب." },
        focusKeyword: "family broast offer Madinah"
      }
    },
    about: {
      slug: "about",
      label: { en: "About", ar: "من نحن" },
      intro: { en: "Who we are and how we prepare our broast.", ar: "من نحن وكيف نحضّر البروست." },
      seo: {
        h1: { en: "About Broast Al Furooj", ar: "عن بروست الفروج" },
        description: { en: "The story behind Broast Al Furooj in Madinah, and how our broasted chicken is marinated, breaded and cooked to order.", ar: "قصة بروست الفروج في المدينة المنورة، وكيف نتبّل البروست ونغلّفه ونطهوه عند الطلب." }
      }
    },
    catering: { // built only when catering.enabled is true
      slug: "catering",
      label: { en: "Catering", ar: "المناسبات" },
      intro: { en: "Broast platters and party trays for groups.", ar: "صواني بروست وتشكيلات للمجموعات." },
      seo: {
        h1: { en: "Broast catering in Madinah", ar: "بروست للمناسبات في المدينة المنورة" },
        description: { en: "Broast platters and party trays for family gatherings, offices and events in Madinah. Send your enquiry on WhatsApp.", ar: "صواني بروست وتشكيلات للتجمعات العائلية والمكاتب والمناسبات في المدينة المنورة. أرسل استفسارك عبر واتساب." }
      }
    },
    branches: {
      slug: "branches",
      label: { en: "Branches", ar: "فروعنا" },
      intro: { en: "Address, opening hours, phone and directions.", ar: "العنوان وأوقات العمل والهاتف والاتجاهات." },
      seo: {
        h1: { en: "Broast Al Furooj branches", ar: "فروع بروست الفروج" },
        title: { en: "Branches & Opening Hours | Broast Al Furooj Madinah", ar: "الفروع وأوقات العمل | بروست الفروج المدينة المنورة" },
        description: { en: "Find Broast Al Furooj in Madinah: address, opening hours, phone, WhatsApp and directions.", ar: "مواقع بروست الفروج في المدينة المنورة: العنوان وأوقات العمل والهاتف وواتساب والاتجاهات." },
        focusKeyword: "broast near me Madinah"
      }
    },
    blog: { // built only when at least one post is published
      slug: "blog",
      label: { en: "Blog", ar: "المدونة" },
      intro: { en: "Food guides and news from our kitchen.", ar: "مقالات عن الطعام وأخبار من مطبخنا." },
      seo: { description: { en: "Food guides, tips and news from Broast Al Furooj in Madinah.", ar: "مقالات ونصائح وأخبار من بروست الفروج في المدينة المنورة." } }
    },
    contact: {
      slug: "contact",
      label: { en: "Contact", ar: "تواصل معنا" },
      intro: { en: "Call us, chat on WhatsApp or send an enquiry.", ar: "اتصل بنا أو راسلنا عبر واتساب أو أرسل استفسارك." },
      seo: {
        h1: { en: "Contact Broast Al Furooj", ar: "تواصل مع بروست الفروج" },
        description: { en: "Contact Broast Al Furooj in Madinah by phone or WhatsApp, or send an enquiry about orders, catering or feedback.", ar: "تواصل مع بروست الفروج في المدينة المنورة عبر الهاتف أو واتساب، أو أرسل استفسارك عن الطلبات والمناسبات." }
      }
    },
    faq: {
      slug: "faq",
      label: { en: "FAQ", ar: "الأسئلة الشائعة" },
      intro: { en: "Quick answers about ordering, the menu and our branches.", ar: "إجابات سريعة عن الطلب والمنيو والفروع." },
      seo: {
        h1: { en: "Frequently asked questions", ar: "الأسئلة الشائعة" },
        description: { en: "Answers to common questions about Broast Al Furooj: how to order, opening hours, branches, menu prices and catering.", ar: "إجابات الأسئلة الشائعة عن بروست الفروج: طريقة الطلب وأوقات العمل والفروع والأسعار والمناسبات." }
      },
      items: [ // PLACEHOLDER - client to confirm the answers
        { q: { en: "How do I order?", ar: "كيف أطلب؟" }, a: { en: "Open the [menu](page:menu), choose an item and press Order. WhatsApp opens with your message ready to send.", ar: "افتح [المنيو](page:menu) واختر الصنف ثم اضغط «اطلب»، وسيُفتح واتساب ورسالتك جاهزة للإرسال." } },
        { q: { en: "Where can I find you, and when are you open?", ar: "أين موقعكم وما أوقات العمل؟" }, a: { en: "The [branches page](page:branches) lists the address, opening hours, phone number and directions.", ar: "تجد العنوان وأوقات العمل ورقم الهاتف والاتجاهات في [صفحة الفروع](page:branches)." } },
        { q: { en: "Do the prices include VAT?", ar: "هل الأسعار شاملة ضريبة القيمة المضافة؟" }, a: { en: "Yes. Menu prices are in Saudi Riyals and include VAT. Prices and availability may vary by branch.", ar: "نعم، الأسعار بالريال السعودي وتشمل ضريبة القيمة المضافة، وقد تختلف الأسعار والأصناف من فرع لآخر." } },
        { q: { en: "Do you cater for events?", ar: "هل توفرون طلبات للمناسبات؟" }, a: { en: "Yes. Send the details through our [contact page](page:contact) and our team will reply on WhatsApp.", ar: "نعم، أرسل التفاصيل عبر [صفحة التواصل](page:contact) وسيرد عليك فريقنا عبر واتساب." } }
      ]
    },
    privacy: {
      slug: "privacy-policy",
      label: { en: "Privacy Policy", ar: "سياسة الخصوصية" },
      updated: "2026-12-30",
      seo: { description: { en: "How the Broast Al Furooj website handles your information, WhatsApp enquiries, cookies and analytics.", ar: "كيف يتعامل موقع بروست الفروج مع بياناتك واستفسارات واتساب وملفات تعريف الارتباط والتحليلات." } },
      blocks: [ // PLACEHOLDER - draft for the client to approve
        { type: "heading", text: { en: "Enquiries and orders", ar: "الاستفسارات والطلبات" } },
        { type: "text", text: { en: "The enquiry form and order buttons open WhatsApp with a message ready to send. This website does not store what you type. Once you press Send, we receive your message on WhatsApp and use it only to reply to you, and WhatsApp's own privacy policy applies.", ar: "يفتح نموذج الاستفسار وأزرار الطلب تطبيق واتساب برسالة جاهزة. لا يخزّن هذا الموقع ما تكتبه. وعند الضغط على إرسال تصلنا رسالتك عبر واتساب ونستخدمها للرد عليك فقط، وتنطبق حينها سياسة خصوصية واتساب." } },
        { type: "heading", text: { en: "Cookies and analytics", ar: "ملفات تعريف الارتباط والتحليلات" } },
        { type: "text", text: { en: "Your browser remembers your language and cookie choices. If analytics or advertising tools are in use, they load only after you accept them in the cookie notice.", ar: "يحفظ متصفحك اختيارك للغة ولملفات تعريف الارتباط. وإذا استُخدمت أدوات تحليل أو إعلانات فإنها لا تعمل إلا بعد موافقتك في إشعار ملفات تعريف الارتباط." } },
        { type: "heading", text: { en: "Maps, fonts and location", ar: "الخرائط والخطوط والموقع" } },
        { type: "text", text: { en: "Pages load fonts from Google, and branch pages show a Google map, so Google receives your IP address. If you choose \"Use my location\", your position is used in your browser to sort the branches and is not sent to us.", ar: "تُحمَّل الخطوط من Google وتعرض صفحات الفروع خريطة Google، ولذلك يصل عنوان IP الخاص بك إلى Google. وإذا اخترت «استخدم موقعي» فيُستخدم موقعك داخل متصفحك لترتيب الفروع ولا يُرسل إلينا." } },
        { type: "heading", text: { en: "Questions", ar: "أسئلة" } },
        { type: "text", text: { en: "For any privacy question, use the [contact page](page:contact).", ar: "لأي سؤال عن الخصوصية، استخدم [صفحة التواصل](page:contact)." } }
      ]
    }
  },

  /* ---------------------------------------------------------
     LANDING PAGES & BLOG POSTS - copy an entry to add a new one.
     published: false = draft (not built).
     languages: ["en"] = only that language (default: both).

     blocks (in any order):
       { type: "heading", level: 2, text }        { type: "text", text }
       { type: "list", ordered: false, items: [] }{ type: "image", image, imageAlt, caption }
       { type: "columns", columns: [text, text] } { type: "table", head: [], rows: [[]] }
       { type: "video", url (YouTube link or videos/file.mp4), title }
       { type: "menu", items: ["item-slug"] }     { type: "branches" }
       { type: "faq", items: [{ q, a }] }         { type: "cta", label, link }
     In text: **bold**, *italic*, [link](page:menu), [link](page:menu/zinger-burger),
     [link](https://...) or [link](https://... nofollow). Links to other sites open in a new tab.
     --------------------------------------------------------- */
  landingPages: [ // PLACEHOLDER wording
    {
      slug: "broasted-chicken-madinah",
      published: true,
      label: { en: "Broasted Chicken in Madinah", ar: "بروست في المدينة المنورة" },
      intro: { en: "Explore our signature broasted chicken, family meals and combos.", ar: "تعرّف على البروست المميز والوجبات العائلية وعروض الكومبو." },
      image: "images/signature-1.webp",
      imageAlt: { en: "Broasted chicken meal", ar: "وجبة بروست" },
      seo: {
        title: { en: "Broasted Chicken in Madinah | Broast Al Furooj", ar: "بروست في المدينة المنورة | بروست الفروج" },
        description: { en: "Explore crispy broasted chicken, family meals and combos in Madinah.", ar: "اكتشف البروست المقرمش والوجبات العائلية وعروض الكومبو في المدينة المنورة." },
        focusKeyword: "Broasted chicken in Madinah",
        secondaryKeywords: ["Fried chicken", "broast"]
      },
      blocks: [
        { type: "heading", text: { en: "Choose your broast", ar: "اختر البروست" } },
        { type: "text", text: { en: "Pick a meal for one or a box for the family. You will find everything else on the [full menu](page:menu) and the latest combos under [offers](page:offers).", ar: "اختر وجبة لشخص واحد أو بوكس للعائلة. وتجد باقي الأصناف في [المنيو الكامل](page:menu) وأحدث الكومبو في [العروض](page:offers)." } },
        { type: "menu", items: ["2-piece-broast", "4-piece-broast", "8-piece-family-broast", "4-piece-spicy-broast"] },
        { type: "heading", text: { en: "Visit us", ar: "زورونا" } },
        { type: "branches" },
        { type: "cta", label: { en: "See the full menu", ar: "شاهد المنيو الكامل" }, link: "page:menu" }
      ]
    }
  ],

  blog: {
    posts: [
      { // EXAMPLE DRAFT - copy this, change the text and set published: true
        slug: "example-post",
        published: false,
        date: "2026-12-30",     // YYYY-MM-DD
        updated: "",            // optional
        author: "Broast Al Furooj",
        category: { en: "Food guides", ar: "مقالات الطعام" },
        tags: ["broast"],       // planning notes only
        label: { en: "Example post title", ar: "عنوان مقال تجريبي" },
        intro: { en: "One or two sentences that summarise the post.", ar: "جملة أو جملتان تلخصان المقال." },
        image: "images/gallery-1.webp",
        imageAlt: { en: "Describe the photo", ar: "وصف الصورة" },
        seo: { focusKeyword: "" },
        blocks: [
          { type: "heading", text: { en: "First heading", ar: "العنوان الأول" } },
          { type: "text", text: { en: "Paragraph with a [link to the menu](page:menu).", ar: "فقرة تحتوي على [رابط المنيو](page:menu)." } }
        ]
      }
    ]
  }
};
