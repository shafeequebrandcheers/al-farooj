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

  offers: [ // PLACEHOLDER offers
    { title: { en: "Family Feast", ar: "وليمة العائلة" }, description: { en: "8 pieces broast, 2 large fries, 4 buns, garlic sauce and a family drink.", ar: "8 قطع بروست، 2 بطاطس كبير، 4 خبز، صوص ثوم ومشروب عائلي." }, price: 45, oldPrice: 52, note: { en: "All branches", ar: "جميع الفروع" }, image: "images/offer-1.webp" },
    { title: { en: "Lunch Combo", ar: "كومبو الغداء" }, description: { en: "2 pieces broast, regular fries and a soft drink.", ar: "قطعتا بروست، بطاطس عادي ومشروب غازي." }, price: 13, note: { en: "12 PM – 4 PM daily", ar: "يوميًا من 12 ظهرًا حتى 4 عصرًا" }, image: "images/offer-2.webp" }
  ],

  // Digital menu. Categories become tabs. Item fields:
  // name, description, price (or sizes: [{ label, price }]), image, tags: ["spicy","new","popular"]
  menu: [ // PLACEHOLDER menu & prices - replace with the client's confirmed list
    {
      category: { en: "Broast Chicken", ar: "البروست" },
      items: [
        { name: { en: "2 Piece Broast", ar: "بروست قطعتين" }, description: { en: "Two pieces with fries, bun and garlic sauce.", ar: "قطعتان مع بطاطس وخبز وصوص ثوم." }, price: 11, image: "images/menu/broast.webp", tags: ["popular"] },
        { name: { en: "4 Piece Broast", ar: "بروست 4 قطع" }, description: { en: "Four pieces with fries, bun and garlic sauce.", ar: "أربع قطع مع بطاطس وخبز وصوص ثوم." }, price: 20, image: "images/menu/broast-box.webp" },
        { name: { en: "8 Piece Family Broast", ar: "بروست عائلي 8 قطع" }, description: { en: "Eight pieces, two large fries, four buns and garlic sauce.", ar: "ثماني قطع مع 2 بطاطس كبير و4 خبز وصوص ثوم." }, price: 38, image: "images/menu/family.webp" },
        { name: { en: "4 Piece Spicy Broast", ar: "بروست حار 4 قطع" }, description: { en: "Our spicy blend, served with fries, bun and garlic sauce.", ar: "بخلطتنا الحارة، مع بطاطس وخبز وصوص ثوم." }, price: 20, image: "images/menu/spicy.webp", tags: ["spicy"] }
      ]
    },
    {
      category: { en: "Strips & Nuggets", ar: "ستربس وناجتس" },
      items: [
        { name: { en: "5 Piece Crispy Strips", ar: "ستربس مقرمش 5 قطع" }, description: { en: "Boneless chicken strips with fries and dipping sauce.", ar: "قطع دجاج بدون عظم مع بطاطس وصوص للتغميس." }, price: 18, image: "images/menu/nuggets.webp" },
        { name: { en: "5 Piece Spicy Strips", ar: "ستربس حار 5 قطع" }, description: { en: "Hot and crunchy boneless strips with fries.", ar: "ستربس دجاج حار ومقرمش مع بطاطس." }, price: 18, image: "images/menu/spicy.webp", tags: ["spicy"] },
        { name: { en: "8 Piece Nuggets", ar: "ناجتس 8 قطع" }, description: { en: "Golden bite-sized nuggets with your choice of sauce.", ar: "قطع ناجتس ذهبية مع الصوص اللي تختاره." }, price: 15, image: "images/menu/nuggets.webp" }, // REVIEW: "اللي" is colloquial
        { name: { en: "8 Piece Cheese Nuggets", ar: "ناجتس بالجبن 8 قطع" }, description: { en: "Nuggets filled with melted cheese.", ar: "ناجتس محشو بالجبن الذائب." }, price: 17, image: "images/menu/nuggets.webp", tags: ["new"] }
      ]
    },
    {
      category: { en: "Seafood", ar: "المأكولات البحرية" },
      items: [
        { name: { en: "Crispy Shrimp (12 pcs)", ar: "روبيان مقرمش (12 قطعة)" }, description: { en: "Golden shrimp with fries and cocktail sauce.", ar: "روبيان ذهبي مع بطاطس وصوص كوكتيل." }, price: 26, image: "images/menu/shrimp.webp" },
        { name: { en: "Fish Fillet (6 pcs)", ar: "فيليه سمك (6 قطع)" }, description: { en: "Flaky white fish in a crisp coating, with fries.", ar: "سمك أبيض طري بطبقة مقرمشة، مع بطاطس." }, price: 20, image: "images/menu/fish.webp" }
      ]
    },
    {
      category: { en: "Burgers & Sandwiches", ar: "البرجر والساندويتشات" },
      items: [
        { name: { en: "Zinger Burger", ar: "برجر زنجر" }, description: { en: "Spicy crunchy fillet, lettuce and mayo.", ar: "فيليه حار مقرمش مع خس ومايونيز." }, price: 10, image: "images/menu/zinger.webp", tags: ["spicy", "popular"] },
        { name: { en: "Chicken Burger", ar: "برجر دجاج" }, description: { en: "Classic crispy chicken burger.", ar: "برجر الدجاج المقرمش الكلاسيكي." }, price: 8, image: "images/menu/burger.webp" },
        { name: { en: "Double Cheese Zinger", ar: "دبل زنجر بالجبن" }, description: { en: "Two spicy fillets with cheddar.", ar: "قطعتا فيليه حار مع جبن شيدر." }, price: 16, image: "images/menu/double-burger.webp", tags: ["spicy"] },
        { name: { en: "Chicken Tortilla Wrap", ar: "تورتيلا دجاج" }, description: { en: "Crispy strips, garlic sauce and pickles in a toasted wrap.", ar: "ستربس مقرمش وصوص ثوم ومخلل في خبز تورتيلا محمّص." }, price: 12, image: "images/menu/wrap.webp" }
      ]
    },
    {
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

  // Visitor statistics (GA4). Leave empty for no tracking. Add a privacy notice when enabled.
  analytics: {
    googleAnalyticsId: "" // e.g. "G-XXXXXXXXXX"
  },

  // Search engines & link previews. Run "node build.js" before uploading.
  seo: {
    siteUrl: "",        // live address, e.g. "https://www.broastalfurooj.com"
    shareImage: "",     // full https:// image URL, ideally 1200 x 630 (default: images/og.jpg)
    priceRange: "SAR 1 - 50",
    cuisine: ["Broasted Chicken", "Fried Chicken", "Fast Food", "Seafood"],
    googleSiteVerification: ""
  }
};
