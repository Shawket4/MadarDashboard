/**
 * English copy. Arabic (ar.ts) must have the same shape: the type check enforces it.
 * Product claims follow the brochure v3 copy (checked against the code during the
 * brochure work) and LANDING_DECISIONS.md.
 */
import { REWARDS, REWARDS_PRICES, fmtEgp } from "../lib/rewards.ts";
import { PLAN_PRICES, fromPrice } from "../lib/pricing.ts";
import { whenFree } from "../lib/flags.ts";

const RW: string = REWARDS.name.en;
/** The paid plans' figures, from the one price list (lib/pricing.ts): never typed here. */
const FROM = fmtEgp(fromPrice());
const ESSENTIAL = fmtEgp(PLAN_PRICES.essential.monthly);
const ADVANCED = fmtEgp(PLAN_PRICES.advanced.monthly);
const RW_PRICE = `${fmtEgp(REWARDS_PRICES.three)} EGP for 3 months, ${fmtEgp(REWARDS_PRICES.six)} for 6 months or ${fmtEgp(REWARDS_PRICES.year)} for a year`;

export const en = {
  meta: {
    siteName: "Madar",
    locale: "en_US",
    home: {
      title: "Madar POS: café point of sale for Egypt, cost per cup",
      description:
        "Madar POS is the café point of sale for Egypt: recipe cost per cup, an inventory ledger, a till that counts blind and wallet loyalty. First month free.",
    },
    features: {
      title: "Madar POS features: till, stock, recipes and loyalty",
      description:
        "Everything Madar POS does from opening to close: the till, stock and true cost, recipes, floor and kitchen, online ordering, loyalty and menu engineering.",
    },
    pricing: {
      title: "Madar POS pricing: two plans per branch, in EGP",
      description:
        `Two Madar POS plans per branch, with no per-seat fee: Essential Café at ${ESSENTIAL} EGP a month and Advanced Operation at ${ADVANCED}. Your first month is on us.`,
    },
    faq: {
      title: "Madar POS questions: hardware, offline, setup, billing",
      description:
        "Hardware, offline selling, the free month, billing, Arabic, branches and support: straight answers about running your café on Madar POS.",
    },
    about: {
      title: "About Madar POS: built in Cairo with the cafés on it",
      description:
        "Madar POS is built in Cairo with the cafés that run on it: a direct line to the team, logic shaped to your operation, and setup done with you.",
    },
    contact: {
      title: "Contact Madar POS: WhatsApp, phone and email, Cairo",
      description:
        "Talk to the Madar POS team in Cairo on WhatsApp or by phone at +20 121 111 6899, or email shawket.4@icloud.com. We reply the same day.",
    },
    free: {
      title: "Madar Free: a free café POS for Egypt, one till, for good",
      description:
        "Madar Free: a point of sale, sales reports and the floor (tables, floor plan, open tickets) on one till, for 0 EGP a month, for good. No card, no contract.",
    },
    developers: {
      title: "Madar POS developers: public API, OpenAPI and MCP server",
      description:
        "Read a café's brand, branches, menu with EGP prices, free table times and order status from the Madar POS public API or its MCP server. No key needed.",
    },
    notFound: {
      title: "Page not found · Madar POS",
      description:
        "This page isn't here.",
    },
  },

  nav: {
    features: "Features",
    featureAreas: "Feature areas",
    pricing: "Pricing",
    free: "Free plan",
    downloads: "Downloads",
    faq: "Questions",
    about: "About",
    contact: "Contact",
    login: "Log in",
    talk: "Talk to us",
    menu: "Menu",
    close: "Close",
    langSwitch: "العربية",
    langSwitchAria: "اقرأ الصفحة دي بالعربي",
    skip: "Skip to content",
    home: "Madar, home",
    homeLabel: "Home",
    primary: "Main",
  },

  contact: {
    title: "Let's talk about your café.",
    subtitle: "Write to us and we reply the same day. An install slot is usually free within the week.",
    whatsapp: "Talk to us on WhatsApp",
    whatsappHint: "The fastest way to reach us",
    call: "Call us",
    email: "Email us",
    follow: "Follow Madar",
    close: "Close",
  },

  contactPage: {
    kicker: "Contact",
    channels: "Ways to reach us",
    whatsapp: "WhatsApp",
    phone: "Phone",
    email: "Email",
    instagram: "Instagram",
    facebook: "Facebook",
    city: "City",
    cityValue: "Cairo, Egypt",
    nextTitle: "What happens when you write",
    next: [
      "Tell us about your café: how many branches and tills, and what you use today.",
      "We reply the same day, on WhatsApp or by phone.",
      "We agree a day to install Madar in your branch, usually within the week, and your first month is free.",
      "Sales, setup and support all reach the same team in Cairo, with no ticket queue.",
    ],
  },

  /** The root page (/): both languages on one page, each block in its own language. */
  root: {
    title: "The café point of sale built in Cairo",
    lead: "Madar POS is a point of sale for cafés and restaurants in Egypt, built in Cairo. One system runs the till on an iPad or Android tablet, the kitchen's screens and the back office on one ledger, so you know what every cup costs you.",
    featuresTitle: "What it runs",
    features: [
      "The till: fast counter selling, split payments and tips, and a blind close of the cash drawer.",
      "The kitchen: every order reaches the station that makes it, on its own screen.",
      "Recipe costing: the cost and margin of every item, per size, down to the gram.",
      "Stock: one ingredient catalogue, purchase orders, waste, transfers and stocktakes.",
      "Loyalty: points or stamps on a card in Apple Wallet and Google Wallet, also on its own as " + RW + ", with no till.",
      "Online ordering: your own ordering page for pickup and delivery, with live tracking.",
      "Reservations: table bookings by phone or online that hold their tables.",
    ],
    languages: "Arabic and English throughout, receipts included, and the till keeps selling online or offline.",
    pricingTitle: "Pricing",
    pricing: `From ${FROM} EGP per branch per month, with no per-seat fee. Your first month is on us.`,
    linksTitle: "Read more",
    cta: "Continue in English",
  },

  freeMonth: {
    badge: "First month free",
    line: "Your first month is on us: setup, menu build and staff training. No card, no lock-in.",
  },

  hero: {
    kicker: "The fixed point your operations orbit",
    title: "Know what every cup costs you.",
    sub: `Madar POS is a café point of sale for Egypt that runs the till, kitchen, recipes, stock and loyalty on one ledger, in Arabic and English, online or offline, from ${FROM} EGP per branch per month.`,
    body: "The café POS for owners who care about their numbers.",
    ctaPrimary: "Talk to us on WhatsApp",
    ctaSecondary: "See a café's day",
    freeLink: "Just need a till? Start on Madar Free",
    chipItem: "Cappuccino · regular",
    chipCost: "Cost",
    chipMargin: "Margin",
    altRecipe:
      "Madar's menu studio: a cappuccino's recipe for each size, with its cost and margin worked out",
    altPos: "Madar's iPad till in Fast mode: an order of four lines beside the hot coffee menu",
  },

  /** The hero's "Trusted by" strip (home/TrustedBy.astro; the shops: src/data/trusted.json). */
  trusted: {
    label: "Trusted by",
    list: "Cafés that run on Madar POS",
    visit: "{name} on Madar",
  },

  pillars: {
    label: "Four commitments the category treats as optional",
    items: [
      {
        title: "Keeps selling when the internet doesn't.",
        body: "Every order, void and cash movement is written on the device first, then syncs exactly once.",
      },
      {
        title: "An accountant's ledger.",
        body: "Stock, cash and cost tie back to the same numbers. Every count reconciles, or it's flagged.",
      },
      {
        title: "A menu engineer, built in.",
        body: "Popularity and true margin side by side, with the price that restores the margin.",
      },
      {
        title: "A direct line to the team.",
        body: "Support from the people who build it, and logic shaped to how your café works.",
      },
    ],
  },

  family: {
    kicker: "One system",
    title: "Everything your café runs on.",
    body: "The till, the kitchen's screens, your own ordering page, rewards for regulars and Dawam for the team: one system on one ledger, in Arabic and English.",
    /** Listed in the order the 3D plays them (the order itself is shared/showcase/keys.ts). */
    items: {
      till: { name: "Till", title: "The till", line: "Every pay-in and pay-out, with its reason and its person." },
      dawam: { name: "Dawam", title: "Dawam", line: "Staff clock in on their phones; the hours become payslips." },
      ordering: { name: "Ordering", title: "Your own ordering page", line: "Guests order from your menu, in Arabic or English." },
      receipt: { name: "Ledger", title: "One ledger", line: "Counter sales and deliveries close into the same books." },
      kitchen: { name: "Kitchen", title: "The kitchen screen", line: "Each station gets its own screen, live." },
      rewards: { name: "Rewards", title: "Rewards", line: "Points or stamps in Apple Wallet and Google Wallet, at the till or on its own." },
    },
  },

  apps: {
    kicker: "The apps",
    title: "The till is on the App Store.",
    body: "Install Madar Cashier on the iPad at your counter. The kitchen screen, the dashboard and Dawam are coming to the App Store and Google Play.",
    appStoreAlt: "Download {app} on the App Store",
    downloadsLink: "Android, Mac and Windows downloads",
    googlePlayAlt: "Get {app} on Google Play",
    soon: "Coming soon to the App Store and Google Play",
    browser: "Open it in a browser",
    items: {
      cashier: { name: "Madar Cashier", line: "The till, on iPad and iPhone." },
      kitchen: { name: "Madar Kitchen", line: "A live screen for each station." },
      dashboard: { name: "Madar Dashboard", line: "Your numbers, menu and settings." },
      dawam: { name: "Dawam", line: "Staff clock in; the hours become payslips." },
    },
    /** Rewards by Madar: a web app, not a store app (home/Apps.astro; its name: lib/rewards.ts). */
    rewards: {
      line: "A stamp card in your customers' wallets, with or without the till.",
      where: "Runs in the browser on any phone or tablet",
      open: "Open it",
      more: "How it works",
    },
  },

  day: {
    kicker: "A café's day",
    title: "From the first shot to the closing count.",
    body: "Follow a café's day through Madar: what happens at opening, through the rush, and after the doors close.",
    progress: "The day so far",
    stages: {
      opening: { time: "07:00", name: "Opening", line: "Count the float, receive the milk, know today's costs." },
      rush: { time: "13:00", name: "The rush", line: "The counter, the tables and the phones, all at once." },
      close: { time: "23:30", name: "After close", line: "The numbers, while the chairs go up." },
    },
  },

  rushTags: [
    "Pickup · Flat white",
    "Table 5 · 3× Espresso",
    "Delivery · Zamalek",
    "In-mall · Iced latte",
    "Umbrella · 2× Lemonade",
    "QR · Table 11",
    "Counter · Cappuccino",
    "Pickup · Spanish latte",
    "Table 2 · Croissant",
    "Delivery · Maadi",
  ],

  areas: {
    till: {
      kicker: "Till & control",
      title: "A till that counts blind.",
      body: "The till is a strict ledger. Every pay-in and pay-out is recorded with its reason and its person, so the expected drawer is a calculated number, not a guess. Tellers count first; the expected figures stay hidden until the till is closed.",
      points: [
        "Split one order across cash, card, wallets and your own methods, with the change worked out for you.",
        "Tips go on their own method, so a card tip never touches the cash drawer.",
        "Limits, not trust: above a teller's limit, a manager's PIN approves that one discount, void, refund or cash spot.",
      ],
      more: [
        "A till opens against the previous close, and any difference needs a reason.",
        "Done offline without permission? The sale stands and is flagged for a manager to clear.",
        "Full till histories, each one flagged balanced, short or over.",
      ],
      alts: {
        closeTill: "Closing the till on the iPad: the teller counts each note before the expected figures appear",
        charge: "The charge sheet: cash, card, wallet and partner methods, with split, discount and tip in one pane",
        managerPin: "A manager's PIN approving one cash spot on the teller's own screen",
        tillReport: "The till report after closing: expected and counted cash, and the difference",
      },
    },
    inventory: {
      kicker: "Inventory & true cost",
      title: "True cost, down to the gram.",
      body: "One ingredient catalogue for every branch. Reorder suggests what to buy from each supplier, receiving updates stock and cost together, and every recipe shows its cost and margin per size.",
      points: [
        "Weighted-average cost: each delivery re-weights what an ingredient really costs, and recipe costs follow.",
        "Sales, waste, transfers, purchases and counts each leave a signed entry. Nothing is overwritten.",
        "Stocktakes on their own schedule, with the variance worked out against the ledger.",
      ],
      more: [
        "Purchase orders from draft to received, with partial receipts and pack-size conversions.",
        "Every order line freezes its cost at the moment of sale: read history as it happened, or at today's costs.",
        "Log waste by reason, at the till or in the dashboard, and move stock between branches with both sides written at once.",
      ],
      alts: {
        ingredients: "Ingredients at the New Cairo branch: standard cost, supplier, stock on hand and reorder point",
        reorder: "Reorder suggestions, grouped by supplier",
        purchasing: "Purchase orders: open, ordered and received",
        waste: "The waste log at New Cairo, each entry with its reason",
      },
    },
    counter: {
      kicker: "Counter & barista",
      title: "Recipes that run the counter.",
      body: "Madar recipes don't just total a cost; they drive the workflow and the stock. Every sale deducts the exact ingredients it used, so training time drops and the signature drink tastes the same whoever is on shift.",
      points: [
        "Every choice priced at the till: the size, a milk swap, an extra shot.",
        "Swap whole milk for oat and the recipe replaces the ingredient instead of counting it twice.",
        "Prep steps for each drink, with an animation for every step, in Arabic and English.",
      ],
      more: [
        "Per-size recipes, shared recipe bases, and packaging rules that add the right cup, lid and straw.",
        "A Fast mode built for the queue, on an iPad or an Android tablet.",
        "Arabic and English receipts on Star and Epson printers, cash drawer included.",
      ],
      alts: {
        item: "The item sheet on the till: size, milk swap and extras, each with its price",
      },
      barista: {
        label: "A cappuccino, step by step",
        hint: "Pick a step to watch it",
      },
    },
    floor: {
      kicker: "Floor, kitchen & QR",
      title: "Every table and every station, live.",
      body: "Draw the floor once. Every till and every waiter's handheld shows it live: who's seated, who has waited long, which table needs clearing. In the kitchen, each station gets its own screen.",
      points: [
        "Every order lands on the station that makes it, with the minutes ticking.",
        "Guests order from the code on their table, and the round goes straight to the kitchen.",
        "Bookings by phone or online hold their tables, with WhatsApp messages for the guest.",
      ],
      more: [
        "Fire a round, move the party, charge the bill and mark the table cleared.",
        "Bump a line as it's done, or the whole ticket.",
        "On the shop's Wi-Fi, tills, handhelds and kitchen screens reach each other directly.",
      ],
      alts: {
        table: "A table on the till: its rounds, the bill, and moving the party",
        kds: "The kitchen display for the bar, each line tagged with its station",
        orderTable: "Ordering from a table's QR code: the basket before it's sent as a round",
        dashFloor: "The live floor plan in the dashboard, by section",
        dashQr: "QR codes for a branch: a spot in the mall and a code per table",
      },
    },
    ordering: {
      kicker: "Ordering & delivery",
      title: "From the first tap to the doorstep.",
      body: "Your own ordering page, in Arabic or English, with nothing to download. Guests order from your menu, the till works one queue, and every delivery closes into the same ledger as a counter sale.",
      points: [
        "Pickup, delivery, in-mall or to a beach umbrella, each switched on per branch with its own hours and fee.",
        "Delivery priced by real road distance, quoted live at checkout.",
        "Orders flow from received to delivered, and the guest follows every step.",
      ],
      more: [
        "Each channel can carry its own prices and availability.",
        "An optional WhatsApp code confirms the guest's number, and saved addresses come back next time.",
        "A links page for your Instagram bio: order, menu, rewards card and bookings in one place.",
      ],
      alts: {
        menu: "Your ordering page on a phone: the menu",
        channel: "Choosing how to receive it: pickup, delivery, in-mall or umbrella",
        track: "Live order tracking: on the way",
        customize: "The item sheet with a size, milk, extras and two shots picked",
        checkout: "Checkout for a delivery",
      },
    },
    loyalty: {
      kicker: "Loyalty",
      title: "In their wallet, not in a drawer.",
      body: "A rewards programme that belongs to your café, not to a marketplace. Points per pound or a stamp per order, carried in Apple Wallet and Google Wallet and updated the moment the balance changes.",
      points: [
        "Joining takes a name and a number, from a QR at the counter, a receipt or a link in your bio.",
        "The pass can surface on a guest's lock screen near one of your branches.",
        "Birthday and win-back messages reach the wallet card first, with WhatsApp only as a fallback.",
      ],
      more: [
        "Choose rewards from your menu, or open the whole menu at one price: collect five, get anything.",
        "Redemption happens at the till, priced by the server.",
        `No Madar till? ${RW} runs the stamp card on its own, from a web app at the counter.`,
        "Every member gets their own page: balance, progress, rewards and past orders.",
      ],
      alts: {
        pass: "The rewards card on the Add to Apple Wallet sheet",
        join: "Joining the rewards programme on a phone: a name and a number",
        card: "A member's own rewards page",
        wallet: "The rewards card in the Wallet app",
      },
    },
    menu: {
      kicker: "Menu profitability",
      title: "Your digital menu engineer.",
      body: "Madar watches popularity and true margin together. Every item lands as a Star, Workhorse, Challenge or Dog, and anything selling below cost or below your branch's target is flagged with a reason.",
      points: [
        "Suggested prices bring an item back to its target.",
        "Fix, dismiss or snooze a flag; the decision log measures whether the call paid off.",
        "Combos and deals built in, with each part costed and counted on its own.",
      ],
      more: [
        "Signals for a cost spike, a top seller under target, or no sales at all.",
        "Read-only: it never edits your menu behind your back.",
        "Margin targets set per branch.",
      ],
      alts: {
        quadrant: "Menu profitability at New Cairo: popularity against margin, with the branch target",
        repricing: "Repricing suggestions that bring items back to target",
        decisions: "The decision log: what changed, and whether it paid off",
      },
    },
    basira: {
      kicker: "Basira · ask your numbers",
      title: "Ask your numbers in plain language.",
      body: "Basira sits on the same ledger every other screen reads. It matches your question to a verified report, so the answer is your real number, never a guess, and it names the report behind it.",
      points: [
        "Read-only by design: it reports and recommends, and never edits your menu, prices or stock.",
        "Answers follow the asker's role and branch.",
        "Open the report behind any answer and export it in a tap.",
      ],
      more: [
        "Answers are computed from your orders, shifts, stock movements and costs.",
        "The same numbers your Excel exports carry.",
        "Charts and tables from the same verified reports.",
      ],
      demo: {
        question: "Which drinks lost margin this week?",
        answer: "Three drinks slipped under your 60% target at New Cairo.",
        report: "Report · Menu profitability · New Cairo",
        open: "Open the report",
        bars: ["Iced latte", "Mocha", "Spanish latte", "Flat white"],
        legendNow: "This week",
        legendTarget: "Target",
      },
    },
    hq: {
      kicker: "HQ & groups",
      title: "Headquarters in your browser.",
      body: "Today's revenue by branch, this week's margin by item, this month's tills by teller: everything filterable, exportable and live, on the web, the desktop app or a tablet.",
      points: [
        "One menu for the group: set a price or hide an item per branch, size and channel.",
        "Five roles (owner, branch manager, cashier, waiter, kitchen) plus your own, with any single permission per person.",
        "Excel exports with the totals row already in, scoped to whatever you've filtered.",
      ],
      more: [
        "Legal reports put VAT next to refunds, voids, discounts and overrides: who did what, and who approved it.",
        "Owners sign in with a password; staff use a 6-digit PIN on the till.",
        "A branch manager sees their branch, an owner sees the group, and organisations never mix.",
      ],
      alts: {
        overview: "The dashboard across all branches: revenue, orders, payment mix and branch performance",
        menuPricing: "Pricing and availability per branch and channel",
        access: "A cashier's access: role, branches, and each permission allowed or denied",
        export: "Export presets for the accountant and the till",
        ops: "Operations report: KPIs, payment mix and categories",
        orders: "The orders page: filters, KPIs and the order ledger",
        legal: "The legal report: VAT and the audit trail",
      },
    },
    dawam: {
      kicker: "Dawam",
      title: "Attendance that feeds payroll.",
      body: "Staff clock in on their own phones inside the branch zone, and the hours land on a timesheet that becomes the payslip.",
      points: [
        "Late arrivals, overtime and missing clock-outs flagged inline.",
        "Leave, overtime and corrections approved from one queue.",
        "A payroll run that can't be confirmed until every exception is cleared.",
      ],
    },
    setup: {
      kicker: "Setup & branding",
      title: "Tenders, channels and your own name.",
      body: "Payment methods, channels and partners you control, and with Advanced Operation, your café's own logo and colours on every page a guest sees.",
      points: [
        "Add a partner tender, an aggregator or a mall wallet, and set whether it counts as cash; reports follow.",
        "Retire a method without deleting it, and history still reconciles.",
        "Partners can get a read-only order feed for one branch.",
      ],
      alts: {
        payments: "Payment methods: cash or non-cash, active or inactive",
      },
    },
  },

  tiles: {
    title: "Also in the box",
    more: "See it in Features",
  },

  /**
   * "Coming from Foodics?" (the home page, after the tiles; the Free page's menu step links
   * here). Only what the import does (Madar/MENU_IMPORT_PLAN.md): it runs in the dashboard's
   * setup, the files are read in the browser and only the menu is sent, the preview (with
   * what was skipped) comes before anything is saved, and Arabic names come from Foodics'
   * own Arabic names when they are there. The Foodics labels are its console's English ones.
   */
  foodics: {
    kicker: "Coming from Foodics?",
    title: "Bring your menu with you.",
    lead: "Madar reads the menu you export from Foodics: its categories, items, sizes and choices. You see all of it before anything is saved.",
    /** The HowTo's name (structured data, src/lib/schema.ts). */
    howTo: "Move your menu from Foodics to Madar",
    steps: [
      { t: "Sign up free", b: "Your mobile number and a code on WhatsApp. No card." },
      {
        t: "Export your menu from Foodics",
        b: "Sign in to the Foodics console as a user who can read and manage the menu, such as the owner. Under Menu, open Categories, Products, Modifiers and Modifier Options, choose Import/Export, then Export on each; on Products, export the product modifiers too (which item takes which choices). Download the CSV files.",
      },
      { t: "Drop the files into Madar", b: "On the menu step of your Madar setup. The files stay on your device: Madar reads them in your browser and sends only the menu." },
      { t: "Check the preview", b: "Every category, item, size and choice, and anything Madar had to skip, before anything is saved. Arabic names come from the Arabic names in Foodics, where you added them." },
      { t: "Sell", b: "Save, and the menu is on your till." },
    ],
    cta: "Create your free account",
    /** Naming Foodics only to say what Madar reads; no logo, no claim of a tie. */
    note: "Foodics is a trademark of its owner. Madar is not affiliated with or endorsed by Foodics.",
    /** The scene's controls (scripts/foodics.ts): pick a step to play and hold it; pause or play the loop. */
    stepper: "Walkthrough steps",
    pause: "Pause the walkthrough",
    play: "Play the walkthrough",
    /** The scene's own words (decorative): the dashboard and the till as they read. */
    stage: {
      code: "Check your WhatsApp",
      menu: "Your menu",
      from: "From Foodics",
      drop: "Drop your Foodics files here",
      /** Foodics' own names for its menu pages, in English in both languages. */
      files: ["Categories", "Products", "Modifiers", "Modifier options"],
      local: "Read on this device",
      /** The files' kind, not their number: how many a Foodics export makes is not ours to say. */
      count: "CSV",
      hot: "Hot coffee",
      cappuccino: "Cappuccino",
      regular: "Regular",
      large: "Large",
      milk: "Milk: whole, oat",
      flatWhite: "Flat white",
      bakery: "Bakery",
      croissant: "Croissant",
      skipped: "1 row skipped: no name",
      unsaved: "Nothing is saved yet",
      save: "Save menu",
      saved: "Saved",
      /** The WhatsApp message with the sign-up code. */
      message: "Madar code: 482017",
      order: "Order",
      charge: "Charge",
      pickup: "Pickup",
      dineIn: "Dine in",
      branch: "Zamalek",
      sync: "Up to date",
      currency: "EGP",
    },
  },

  closing: {
    kicker: "Run your first month on us",
    title: "Every cup costed. Every shift counted.",
    body: "We install Madar in your branch, move your menu and recipes, and train the team on the till. You run a full month on real sales and real stock. If the numbers don't hold up, you owe us nothing.",
    cta: "Talk to us on WhatsApp",
    call: "Call",
    email: "Email",
    note: "No card · no lock-in",
  },

  footer: {
    tagline: "The fixed point your operations orbit",
    product: "Product",
    contact: "Contact",
    legal: "Legal",
    terms: "Terms",
    privacy: "Privacy",
    owner: "Madar",
    rights: "Built in Cairo.",
    dashboard: "Merchant login",
    signup: "Sign up free",
    developers: "Developers · API",
  },

  features: {
    kicker: "Features",
    title: "Everything Madar does, from opening to close.",
    intro: "The till, the kitchen, the dashboard, ordering and loyalty: one system on one ledger, in Arabic and English.",
    wrongKicker: "The state of the art",
    wrongTitle: "What today's POS gets wrong.",
    wrong: [
      {
        title: "Treating offline as a failure.",
        body: "Most systems treat a dropped connection as a total failure. The shop in Maadi shouldn't stop making money because the cell tower went down.",
      },
      {
        title: "Poor local support by default.",
        body: "Arabic receipts, right-to-left screens and Star and Epson printing, cash drawer included, shouldn't be optional toggles. They need to be native.",
      },
      {
        title: "Hiding your own numbers.",
        body: "Yesterday's revenue by branch, your true ingredient cost, this month's shrinkage: most systems make you file a ticket or wait for a morning email.",
      },
      {
        title: "Selling without a ledger.",
        body: "A POS that rings sales without making stock and cash reconcile is an iPad calculator, not an operating system for a real business.",
      },
    ],
    ledger: {
      kicker: "Under everything",
      title: "One ledger.",
      body: "The till, online orders, stock and loyalty all write to the same ledger, and every dashboard, export and Basira answer reads from it. That's why the numbers agree.",
      labels: {
        till: "Till",
        ordering: "Online orders",
        inventory: "Stock",
        loyalty: "Loyalty",
        ledger: "One ledger",
        dashboard: "Dashboard",
        exports: "Excel exports",
        basira: "Basira",
      },
    },
    indexLabel: "Jump to",
    groups: {
      opening: "Opening",
      rush: "The rush",
      close: "After close",
      also: "Also in the box",
    },
    roadmap: {
      kicker: "The future",
      title: "On the roadmap.",
      body: "Madar ships every week. Here's what has landed and what's in development now. What's in development isn't live yet; ask us where each one stands.",
      states: { shipped: "Shipped", dev: "In development" },
      items: [
        {
          state: "shipped",
          title: "Combos & deals",
          body: "Meal deals with choices, fixed bundles, “make it a meal” and cart-wide deals, on the till, the QR menu and online ordering.",
        },
        {
          state: "shipped",
          title: "Table bookings",
          body: "Bookings by phone or online that hold their tables, with WhatsApp messages and a link for the guest to manage theirs.",
        },
        {
          state: "dev",
          title: "Egyptian eInvoicing",
          body: "Direct integration with the Egyptian Tax Authority portal for invoice compliance, with no manual data entry.",
        },
        {
          state: "dev",
          title: "Paymob card terminals",
          body: "Card payments on Paymob terminals, sent from the till, once Paymob opens the integration.",
        },
        {
          state: "dev",
          title: "Talabat orders",
          body: "Talabat orders landing straight in the till's queue: no tablet on the side, no retyping.",
        },
      ],
    },
  },

  pricing: {
    kicker: "Pricing",
    title: "Two plans, one price list.",
    sub: "Per branch, in Egyptian pounds. Every plan carries the full offline-first till, the ledger behind it and unlimited users. Commit for longer and the rate drops.",
    termLabel: "Billing term",
    terms: { monthly: "Monthly", three: "3 months", six: "6 months", year: "1 year" },
    termTotal: { monthly: "per month", three: "for 3 months", six: "for 6 months", year: "for 1 year" },
    perMonthEquiv: "a month",
    save: "Save",
    currency: "EGP",
    pick: "Pick a plan and a billing term",
    yours: "Your package",
    perBranch: "per branch",
    ask: "Ask for it on WhatsApp",
    included: "What each plan includes.",
    /** The plan table (kit/PlanTable): Advanced Operation is Essential Café and more. */
    compare: { kicker: "Side by side", inFirst: "In both plans", adds: "What Advanced Operation adds", tag: "Advanced" },
    /** The WhatsApp message a package opens with ({plan}, and its term from termTotal). */
    wa: "Hi Madar, I run a café and I'd like {plan}, {term}.",
    plans: [
      {
        key: "essential",
        tag: "",
        name: "Essential Café",
        blurb: "The full till and the ledger behind it.",
        features: [
          "Offline-first iPad till with Star and Epson printing",
          "Recipe-linked inventory ledger",
          "Stocktakes, waste and branch transfers",
          "Till and cash reconciliation",
          "Branded, accountant-ready Excel exports",
          "Wallet loyalty: points or stamps in Apple Wallet and Google Wallet",
        ],
        featured: false,
      },
      {
        key: "advanced",
        tag: "Most operators",
        name: "Advanced Operation",
        blurb: "For operations that run deeper.",
        /** What it adds to Essential Café's list (the page draws both as one table). */
        features: [
          "Menu engineering, advisor and weighted-average costing",
          "Online ordering and delivery zones",
          "Your own branding on every customer-facing page",
        ],
        featured: true,
      },
    ],
    notes: [
      { title: "Per branch", body: "Each branch carries its own subscription; the group reporting above them costs nothing extra." },
      { title: "No per-seat fee", body: "Tellers, managers and accountants are unlimited. Hire without checking the price list first." },
      { title: "Settled in person", body: "No card online. We agree the plan with you and settle it in person." },
    ],
    freePlan: {
      kicker: "Madar Free",
      title: "Just need a till?",
      body: "One branch, one till, the full counter with its floor plan and sales reports, for 0 EGP a month, for good. Sign up yourself in about two minutes.",
      price: "0 EGP",
      per: "a month",
      cta: "Create your free account",
      more: "What's in Free",
    },
    /** Rewards by Madar, the loyalty add-on (prices: lib/rewards.ts, REWARDS_PRICES). */
    rewards: {
      kicker: RW,
      title: "Just need a loyalty card?",
      // Its second wording is for when the Free plan is hidden (lib/flags.ts): nothing names it then.
      body: whenFree(
        `${RW} is the wallet stamp card on its own, as an add-on to Madar Free: no Madar till needed. Per shop, with no per-seat fee. On the plans above, loyalty is included.`,
        `${RW} is the wallet stamp card on its own: no Madar till needed. Per shop, with no per-seat fee. On the plans above, loyalty is included.`,
      ),
      perShop: "per shop",
      cta: "Contact us on WhatsApp to start",
      more: `About ${RW}`,
      wa: `Hi Madar, I'd like to start ${RW} for my shop.`,
      term: "Term",
      price: "Price",
    },
    free: {
      kicker: "First month on us",
      title: "Run your first month on us.",
      body: "We install Madar in your branch, move your menu and recipes, and train the team on the till. Real sales, real stock, real till closes. If the numbers don't hold up, you owe us nothing.",
      needTitle: "What we need from you",
      need: [
        "Your current menu and prices",
        "An iPad or Android tablet per till",
        "A thermal printer (Star or Epson) per station",
        "One afternoon with your shift leads",
      ],
      tillApp: "The till runs on Madar Cashier, on the App Store.",
      cta: "Book the free month on WhatsApp",
      note: "No card · no lock-in",
    },
  },

  freePage: {
    kicker: "Madar Free",
    title: "Your café's till. Free, for good.",
    sub: "A real point of sale with its reports and floor plan, on one till in one branch. Not a trial: no card, no contract, no clock running out.",
    cta: "Create your free account",
    secondary: "What's in Free",
    note: "About two minutes · an Egyptian mobile number for the WhatsApp code",
    altPos: "Madar Cashier on an iPad: an order of four items, with Pickup and Dine in, ready to charge.",
    crew: {
      label: "MADAR CREW",
      salary: "Salary: 0 EGP",
      nuqta: { name: "Nuqta", role: "The cashier" },
      shariha: { name: "Shariha", role: "The reports" },
    },
    zr: {
      kicker: "Till close",
      title: "Close the till in a minute.",
      body: "Count the drawer blind; the till does the sums and prints the Z-report as you close.",
      title2: "Z-REPORT",
      shift: "Shift",
      cashier: "Cashier",
      cashierName: "Mariam",
      payments: "Payments",
      expected: "Expected cash",
      counted: "Counted cash",
      difference: "Difference",
      stamp: "Balanced",
    },

    included: {
      kicker: "What's in Free",
      title: "Two new hires. Salary: 0 EGP.",
      lead: "Nuqta runs the till, Shariha keeps the numbers. Every shift, no sick days.",
      items: [
        { t: "A till that never stops", b: "On an iPad or Android tablet. It keeps selling offline and syncs when the internet is back." },
        { t: "Cash, card, split and tips", b: "Any mix of payments on one order, with discounts and service charge. Pickup or Dine in, with tables and open tickets on your floor plan." },
        { t: "Receipts and kitchen tickets", b: "On Star and Epson thermal printers, in Arabic or English." },
        { t: "Till close and cash count", b: "Count the cash blind and print the till report." },
        { t: "Sales reports and Excel", b: "What sold, when and by whom, in any browser. Export it to Excel." },
        { t: "Your whole team", b: "Unlimited staff, each with their own PIN and permissions." },
      ],
      limitsTitle: "The limits, plainly",
      limits: `One branch with one till. Stock and recipe costing, kitchen screens, waiter handhelds and online ordering are on the paid plans. Loyalty is too, or add it to Free with ${RW}.`,
    },

    compare: {
      kicker: "Free and paid",
      title: "See exactly where Free ends.",
      sub: "No feature on Free is cut down or watermarked. When you need more than one till can do, a paid plan adds it to the same account.",
      free: "Free",
      freePrice: "0 EGP",
      freeSize: "1 branch · 1 till",
      paid: "Paid plans",
      paidPrice: `from ${FROM} EGP per branch a month`,
      paidSize: "As many as you run",
      inFree: "In Free",
      adds: "What paid adds",
      paidTag: "Paid",
      // Free is a subset of paid (madar-shared authz/spec/plans.toml): every line here is in
      // both; paidOnly is what a paid plan adds.
      groups: [
        { title: "Selling", rows: ["Offline-first till, receipts and kitchen printing", "Cash, card, split payments, tips and discounts", "Pickup and Dine in on every order"] },
        { title: "Reports", rows: ["Till close, blind cash count and till report", "Sales reports and Excel exports"] },
        { title: "Floor", rows: ["Floor plan and tables", "Open tickets on each table"] },
        { title: "Team", rows: ["Unlimited staff accounts", "Roles, permissions and a PIN each"] },
      ],
      paidOnly: [
        "Recipe costing and the inventory ledger",
        "Stocktakes, waste, purchasing and transfers",
        "Kitchen screens and waiter handhelds",
        "Online ordering and delivery",
        `Wallet loyalty (on Free, the ${RW} add-on)`,
        "Table bookings",
        "Your brand and your own web address",
        "Staff schedules and payroll (Dawam)",
        "Basira: ask your numbers in plain words",
      ],
      more: "See the paid plans",
    },

    steps: {
      kicker: "Getting started",
      title: "Selling in four steps.",
      items: [
        { t: "Create your account", b: "Your mobile number, the WhatsApp code, your shop's name. About two minutes." },
        { t: "Get Madar Cashier", b: "On an iPad from the App Store, or on an Android tablet." },
        { t: "Add your menu", b: "Categories, items, sizes and add-ons, from any browser." },
        { t: "Sign in and sell", b: "Connect your printer if you have one, and take the first order." },
      ],
      apk: "Download for Android",
      apkNote: "Signed APK · Google Play listing coming soon",
      need: "You need: an iPad or Android tablet, and a Star or Epson thermal printer if you print receipts.",
      /** Under "Add your menu": the Foodics import, short; the home page has the steps. */
      foodics: {
        title: "Coming from Foodics?",
        body: "Export your menu from the Foodics console and drop the CSV files into Madar. You check the preview before anything is saved.",
        link: "See the five steps",
      },
    },

    faq: {
      kicker: "Questions about Free",
      items: [
        {
          q: "Is it really free, for good?",
          a: "Yes. Free isn't a trial and it doesn't expire. You don't enter a card to sign up, and there's nothing to cancel.",
        },
        {
          q: "What's the catch?",
          a: "Free runs one branch with one till, and leaves out the features bigger operations pay for: stock and recipe costing, more tills, kitchen screens, online ordering and loyalty. If one till is all you need, you can stay on Free as long as you like.",
        },
        {
          q: "Can I add a loyalty card to Free?",
          a: `Yes, with ${RW}, an add-on to Free: ${RW_PRICE}, per shop. Customers carry a stamp card in Apple Wallet or Google Wallet, and your cashier adds stamps from a web app. Contact us on WhatsApp to start.`,
        },
        {
          q: "Can I add a second till or a second branch?",
          a: "Not on Free. A second till or branch needs a paid plan, and so does keeping several tills in sync live.",
        },
        {
          q: "How do I upgrade?",
          a: "Message us on WhatsApp and we move your account to the plan you choose. It's the same account: your menu, staff, sales and reports stay as they are.",
        },
        {
          q: "Who owns my data?",
          a: "You do. Your sales reports export to Excel, and they stay yours whether you stay on Free, upgrade or leave.",
        },
        {
          q: "Does it work for a restaurant?",
          a: "Yes. When you sign up you choose café or restaurant, and the till sells for either. Tables and open tickets are included on the till. Kitchen screens and waiter handhelds are on the paid plans.",
        },
      ],
    },

    doors: {
      kicker: "Two ways in",
      title: "Do it yourself, or have us do it with you.",
      self: {
        tag: "Madar Free",
        title: "Set it up yourself",
        body: "Sign up, add your menu and sell today, on one till, for free.",
        cta: "Create your free account",
        note: "No card · no contract",
      },
      assisted: {
        tag: "Paid plans · first month on us",
        title: "We set it up with you",
        body: "We install Madar in your branch, move your menu and recipes, and train your team. Your first month is on us.",
        cta: "Book the first month on WhatsApp",
        note: "No card · no lock-in",
      },
    },
    stickyCta: "Create your free account",
    band: "Start selling today.",
  },

  faq: {
    kicker: "Questions",
    title: "Straight answers.",
    sub: "Answers on Madar POS pricing, hardware, setup, offline use and integrations. Something else on your mind? Ask us on WhatsApp; we reply the same day.",
    items: [
      {
        q: "What do we need to run Madar?",
        a: "An iPad or Android tablet for each till, a thermal printer (Star or Epson) for each station, and your current menu with its prices. The dashboard runs in a browser, the desktop app or on a tablet.",
      },
      {
        q: "What happens when the internet drops?",
        a: "The till keeps selling. Every order, void, cash movement and till event is saved on the device first and syncs exactly once when the connection returns: no double charges, no lost sales. On the shop's Wi-Fi, tills, handhelds and kitchen screens keep talking to each other.",
      },
      {
        q: "How does the first month on us work?",
        a: "We install Madar in your branch, move your menu and recipes, and train the team on the till. You run a full month on a paid plan, on real sales, real stock and real till closes. If the numbers don't hold up, you owe us nothing.",
      },
      // Asked only while the Free plan is on the site (lib/flags.ts).
      ...whenFree(
        [
          {
            q: "Is there a free plan?",
            a: "Yes. Madar Free runs one till in one branch, with its floor plan, tables, open tickets and sales reports, for 0 EGP a month, for good. You sign up yourself, with no card. The paid plans add stock and recipe costing, kitchen screens, more tills and branches, online ordering and loyalty.",
          },
        ],
        [],
      ),
      {
        q: `Can I run loyalty without Madar POS?`,
        a: `Yes. ${RW} is a stamp card in your customers' Apple Wallet or Google Wallet, and your cashier adds stamps from a web app on any phone or tablet, whatever you take payments with. ${whenFree("It's an add-on to Madar Free:", "It costs")} ${RW_PRICE}, per shop. It doesn't connect to other point-of-sale systems.`,
      },
      {
        q: `Can I start with ${RW} and move to Madar POS later?`,
        a: "Yes. It's a change of plan on the same account, not a migration: your customers, their stamps, their wallet cards and their history stay as they are. On a paid plan, loyalty is included.",
      },
      {
        q: "What do my customers need for the loyalty card?",
        a: "A phone with Apple Wallet or Google Wallet, and a mobile number to join. There's no app to download.",
      },
      {
        q: "How is Madar billed?",
        a: "Per branch, monthly or for 3, 6 or 12 months, with no per-seat fee. We settle it with you in person: no card online, no lock-in.",
      },
      {
        q: "Can we move from our current POS?",
        a: "Yes. During setup we configure your menu, recipes, ingredients, branches, users and printers with you, so you don't start from a blank account.",
      },
      {
        q: "Is our data ours?",
        a: "Yes. Every report exports to Excel in a tap, and if you leave, your data goes with you in Excel workbooks.",
      },
      {
        q: "Does it work in Arabic?",
        a: "Arabic and English throughout: right-to-left screens, Arabic receipts, and guest pages and wallet passes in either language.",
      },
      {
        q: "We have several branches. Does it fit?",
        a: "Yes. One menu for the group, with prices and items set per branch, size and channel. Read one branch or roll up the whole group, and give each person access to the branches they work in.",
      },
      {
        q: "Do you integrate with Talabat, eInvoicing or card terminals?",
        a: "Not yet. Egyptian eInvoicing, Paymob card terminals and Talabat orders are all in development. Today you can add Talabat, or any partner, as its own payment method, so the drawer and the reports stay right.",
      },
      {
        q: "What support do we get?",
        a: "A direct line to the team that builds Madar, on WhatsApp. If your café needs logic shaped to how it works, we build it on request.",
      },
    ],
  },

  about: {
    kicker: "About & support",
    title: "Built in Cairo, with the cafés that run on it.",
    lead: "Madar POS is built in Cairo by Shawket Ibrahim and developed with the cafés that run on it every day. Madar isn't software looking for a customer; it's an operational partnership. We set it up in your branches, shape the logic to how you work, and grow it with you. Madar POS runs the counter, Dawam the team, and " + RW + " the loyalty card, with the till or on its own.",
    sections: [
      {
        title: "A direct line, not a ticket queue.",
        body: "You talk to the team that builds Madar, on WhatsApp. We reply the same day, and an install slot is usually free within the week.",
      },
      {
        title: "Logic shaped to your operation.",
        body: "Need a rule that fits how your café works? It gets built on request, exactly as you need it, instead of waiting months for a generic feature that almost fits.",
      },
      {
        title: "Set up with you, not handed over.",
        body: "Menu, recipes, ingredients, branches, users and printers are configured with you, and your team is trained on the till before you go live.",
      },
      {
        title: "Built to be checked.",
        body: "Records carry their history: who created them, who changed them, when, and from what to what. Nothing is silently deleted, only voided and logged.",
      },
    ],
    partnerKicker: "Partnership",
    partnerTitle: "Looking forward to building together.",
    partnerBody: "Standard installs ship with everything on this site, and we build new screens, fields and integrations on request.",
  },

  notFound: {
    title: "This page wandered off.",
    body: "The page you're looking for isn't here. Head back home, or talk to us.",
    home: "Back to the home page",
  },

  common: {
    newTab: "(opens in a new tab)",
    /** A link to an area's section on the Features page; {area} is the area's name. */
    inFeatures: "{area} in Features",
    /** A strip of screens (media/Gallery.astro): its name for screen readers, and its buttons. */
    screens: "Screens: {area}",
    prev: "Previous screen",
    next: "Next screen",
  },
};

export type Copy = typeof en;
