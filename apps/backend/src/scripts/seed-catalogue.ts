/**
 * RiderZone sample catalogue.
 *
 *   npm run backend:seed          (from the repo root)
 *   npx medusa exec ./src/scripts/seed-catalogue.ts   (from apps/backend)
 *
 * Creates, through Medusa workflows (so inventory, links and events stay consistent):
 *  - categories: T-Shirts, Shirts, Pants, Shorts
 *  - global options: Size (XS-XXL) and Colour
 *  - 21 products, one variant per Size x Colour, each with its own SKU, price and stock
 *  - fabric / care / specification / swatch details in product metadata
 *  - tags (bestseller, new, trending) and collections
 *  - a sale price list (strike-through prices on the storefront)
 *  - colour-specific images assigned to the matching variants
 *
 * Safe to re-run: existing categories, options, tags and collections are reused,
 * and products whose handle already exists are skipped.
 *
 * Sample photography is from Unsplash (free for commercial use). Replace it with
 * RiderZone's own photography in Admin -> Products -> Media before launch.
 */
import type { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  batchVariantImagesWorkflow,
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createPriceListsWorkflow,
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductTagsWorkflow,
  createProductsWorkflow,
} from "@medusajs/medusa/core-flows"

const CURRENCY = "inr"
const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const

// 4:5 crops match the storefront card and gallery ratio.
const img = (id: string, crop = "entropy") =>
  `https://images.unsplash.com/photo-${id}?w=1600&h=2000&q=80&fm=jpg&fit=crop&crop=${crop}`

type ColourSpec = { name: string; hex: string; images?: string[] }

type ProductSpec = {
  handle: string
  title: string
  subtitle: string
  category: "t-shirts" | "shirts" | "pants" | "shorts"
  collection?: string
  tags: string[]
  description: string
  priceInr: number
  /** Extra amount for XXL (larger sizes use more fabric). */
  xxlSurcharge?: number
  /** Sale price (INR, major units), applied through the "Season Sale" price list. */
  salePriceInr?: number
  colours: ColourSpec[]
  /** General images shown for every colour. */
  images: string[]
  fabric: string
  care: string[]
  specs: Record<string, string>
  sizeGuide: "tops" | "bottoms"
  weight: number
}

const CATEGORIES = [
  {
    handle: "t-shirts",
    name: "T-Shirts",
    description: "Supima and Pima cotton tees cut for a clean, modern drape.",
  },
  {
    handle: "shirts",
    name: "Shirts",
    description: "Oxford, poplin, chambray and flannel shirting, finished by hand.",
  },
  {
    handle: "pants",
    name: "Pants",
    description: "Tailored chinos, selvedge denim and relaxed trousers.",
  },
  {
    handle: "shorts",
    name: "Shorts",
    description: "Linen and washed-denim shorts for warm-weather dressing.",
  },
]

// metadata.description is shown on the storefront; edit it in Admin -> Collections.
const COLLECTIONS = [
  {
    handle: "the-essentials",
    title: "The Essentials",
    metadata: {
      description:
        "The tees and chinos the rest of a wardrobe is built on, in our densest cottons.",
    },
  },
  {
    handle: "resort-edit",
    title: "The Resort Edit",
    metadata: {
      description:
        "Linen and chambray for heat, sea air and long lunches. Light enough to forget you are wearing them.",
    },
  },
  {
    handle: "tailoring-edit",
    title: "The Tailoring Edit",
    metadata: {
      description:
        "Oxford and poplin shirting cut close enough for a jacket, easy enough without one.",
    },
  },
]

const TAGS = ["bestseller", "new", "trending"]

const TOPS_CARE = [
  "Machine wash cold, inside out",
  "Do not bleach",
  "Dry flat in shade",
  "Warm iron on reverse",
]
const BOTTOMS_CARE = [
  "Machine wash cold with similar colours",
  "Do not bleach",
  "Line dry in shade",
  "Warm iron",
]

const PRODUCTS: ProductSpec[] = [
  // ---------------- T-SHIRTS ----------------
  {
    handle: "essential-supima-crew-tee",
    title: "Essential Supima Crew Tee",
    subtitle: "180 GSM Supima cotton",
    category: "t-shirts",
    collection: "the-essentials",
    tags: ["bestseller", "trending"],
    description:
      "The foundation of a considered wardrobe. Knitted from long-staple Supima cotton for a dense, silky hand that softens with every wash, finished with a taped neckline that holds its shape.",
    priceInr: 2490,
    xxlSurcharge: 200,
    colours: [
      {
        name: "White",
        hex: "#F5F3EE",
        images: [img("1521572163474-6864f9cf17ab"), img("1586790170083-2f9ceadc732d")],
      },
      { name: "Black", hex: "#111111" },
      { name: "Navy", hex: "#1F2A44" },
    ],
    images: [img("1562157873-818bc0726f68")],
    fabric: "100% Supima cotton single jersey, 180 GSM, bio-washed",
    care: TOPS_CARE,
    specs: {
      Fit: "Regular",
      Neckline: "Crew, taped",
      Sleeve: "Short",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 220,
  },
  {
    handle: "heavyweight-boxy-tee",
    title: "Heavyweight Boxy Tee",
    subtitle: "240 GSM structured jersey",
    category: "t-shirts",
    collection: "the-essentials",
    tags: ["new", "trending"],
    description:
      "A substantial tee with a dropped shoulder and cropped, boxy body. The tightly knitted 240 GSM jersey gives it a sculpted silhouette that sits away from the body.",
    priceInr: 2990,
    xxlSurcharge: 200,
    colours: [
      { name: "White", hex: "#F5F3EE", images: [img("1622445275463-afa2ab738c34")] },
      { name: "Black", hex: "#111111" },
    ],
    images: [img("1581655353564-df123a1eb820")],
    fabric: "100% combed cotton, 240 GSM, garment-dyed",
    care: TOPS_CARE,
    specs: {
      Fit: "Boxy, dropped shoulder",
      Neckline: "Ribbed crew",
      Sleeve: "Short, elbow length",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 280,
  },
  {
    handle: "pima-colour-tee",
    title: "Pima Colour Tee",
    subtitle: "Pima cotton in seasonal colours",
    category: "t-shirts",
    tags: ["bestseller"],
    description:
      "Our lightest tee in a curated palette of seasonal colours. Peruvian Pima cotton gives a cool, smooth finish ideal for warm days.",
    priceInr: 2290,
    salePriceInr: 1790,
    colours: [
      { name: "Burgundy", hex: "#6B1E2E" },
      { name: "Mustard", hex: "#D4A62A" },
      { name: "Navy", hex: "#1F2A44" },
    ],
    images: [img("1562157873-818bc0726f68")],
    fabric: "100% Peruvian Pima cotton, 160 GSM",
    care: TOPS_CARE,
    specs: {
      Fit: "Slim",
      Neckline: "Crew",
      Sleeve: "Short",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 190,
  },

  // ---------------- SHIRTS ----------------
  {
    handle: "oxford-button-down-shirt",
    title: "Oxford Button-Down Shirt",
    subtitle: "Two-ply Oxford cloth",
    category: "shirts",
    collection: "tailoring-edit",
    tags: ["bestseller"],
    description:
      "A wardrobe cornerstone in two-ply Oxford cloth. A soft-roll button-down collar, mother-of-pearl buttons and single-needle stitching throughout.",
    priceInr: 4990,
    xxlSurcharge: 300,
    colours: [
      {
        name: "White",
        hex: "#F5F3EE",
        images: [img("1603252109303-2751441dd157"), img("1598033129183-c4f50c736f10", "top")],
      },
      { name: "Sky Blue", hex: "#A9C4E2", images: [img("1620012253295-c15cc3e65df4", "top")] },
    ],
    images: [],
    fabric: "100% cotton two-ply Oxford, 120 GSM",
    care: ["Machine wash at 30C", "Do not bleach", "Hang dry", "Iron while damp"],
    specs: {
      Fit: "Tailored",
      Collar: "Button-down",
      Buttons: "Mother-of-pearl",
      Cuff: "Single-button barrel",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 320,
  },
  {
    handle: "poplin-dress-shirt",
    title: "Poplin Dress Shirt",
    subtitle: "Fine Egyptian cotton poplin",
    category: "shirts",
    collection: "tailoring-edit",
    tags: ["new"],
    description:
      "Crisp, lustrous Egyptian cotton poplin with a cutaway collar and a clean placket. Made for the office, refined enough for the evening.",
    priceInr: 5990,
    xxlSurcharge: 300,
    colours: [
      { name: "White", hex: "#F5F3EE" },
      { name: "Slate Grey", hex: "#5B6470" },
      { name: "Burgundy", hex: "#6B1E2E" },
    ],
    images: [img("1602810318383-e386cc2a3ccf"), img("1603252109303-2751441dd157")],
    fabric: "100% Egyptian Giza cotton poplin, 100s two-ply",
    care: ["Machine wash at 30C", "Do not bleach", "Hang dry", "Iron while damp"],
    specs: {
      Fit: "Slim",
      Collar: "Cutaway",
      Placket: "Concealed",
      Cuff: "Convertible",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 300,
  },
  {
    handle: "chambray-dot-shirt",
    title: "Chambray Dot Shirt",
    subtitle: "Micro-print chambray",
    category: "shirts",
    collection: "resort-edit",
    tags: ["trending"],
    description:
      "Lightweight indigo chambray with a tonal micro-dot print. Relaxed through the body with a spread collar, an easy companion for long weekends.",
    priceInr: 4490,
    colours: [{ name: "Indigo", hex: "#3E5A7E" }],
    images: [img("1596755094514-f87e34085b2c")],
    fabric: "100% cotton chambray, 110 GSM, enzyme-washed",
    care: ["Machine wash cold", "Wash dark colours separately", "Line dry", "Warm iron"],
    specs: {
      Fit: "Relaxed",
      Collar: "Spread",
      Sleeve: "Long, rollable",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 280,
  },
  {
    handle: "brushed-flannel-check-shirt",
    title: "Brushed Flannel Check Shirt",
    subtitle: "Double-brushed cotton flannel",
    category: "shirts",
    tags: ["trending"],
    description:
      "Double-brushed for a peached, cloud-soft handle. A heritage check in muted tones, cut to layer over a tee or under a coat.",
    priceInr: 5490,
    salePriceInr: 4190,
    colours: [{ name: "Olive Check", hex: "#5C5A3A" }],
    images: [img("1607345366928-199ea26cfe3e")],
    fabric: "100% cotton flannel, 190 GSM, double-brushed",
    care: ["Machine wash cold", "Do not tumble dry", "Line dry", "Warm iron"],
    specs: {
      Fit: "Regular",
      Collar: "Point",
      Pockets: "Twin flap chest pockets",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 380,
  },

  // ---------------- PANTS ----------------
  {
    handle: "tailored-stretch-chino",
    title: "Tailored Stretch Chino",
    subtitle: "Garment-dyed cotton twill",
    category: "pants",
    collection: "the-essentials",
    tags: ["bestseller"],
    description:
      "A tapered chino in garment-dyed cotton twill with a touch of stretch for movement. Clean front, hidden coin pocket and a tailored taper to the ankle.",
    priceInr: 5490,
    xxlSurcharge: 300,
    colours: [
      { name: "Khaki", hex: "#B59E7A", images: [img("1473966968600-fa801b869a1a", "bottom")] },
      { name: "Navy", hex: "#1F2A44" },
    ],
    images: [img("1593030761757-71fae45fa0e7")],
    fabric: "98% cotton, 2% elastane twill, 280 GSM",
    care: BOTTOMS_CARE,
    specs: {
      Fit: "Slim tapered",
      Rise: "Mid",
      Closure: "Zip fly, horn button",
      Inseam: "30 in (size M)",
      Origin: "Made in India",
    },
    sizeGuide: "bottoms",
    weight: 520,
  },
  {
    handle: "selvedge-straight-jean",
    title: "Selvedge Straight Jean",
    subtitle: "13.5 oz Japanese selvedge denim",
    category: "pants",
    tags: ["trending", "bestseller"],
    description:
      "Woven on vintage shuttle looms in Japan, this rigid 13.5 oz selvedge denim breaks in to your shape. A classic straight leg with a clean selvedge outseam.",
    priceInr: 7990,
    xxlSurcharge: 400,
    colours: [
      { name: "Raw Indigo", hex: "#1E2B45", images: [img("1624378439575-d8705ad7ae80")] },
      { name: "Mid Wash", hex: "#6F8FB5", images: [img("1555689502-c4b22d76c56f", "bottom")] },
    ],
    images: [img("1604176354204-9268737828e4")],
    fabric: "100% cotton Japanese selvedge denim, 13.5 oz",
    care: [
      "Wash sparingly, inside out, cold",
      "Do not bleach",
      "Line dry",
      "Colour may transfer when new",
    ],
    specs: {
      Fit: "Straight",
      Rise: "Mid",
      Closure: "Button fly",
      Inseam: "32 in (size M)",
      Origin: "Fabric from Japan, made in India",
    },
    sizeGuide: "bottoms",
    weight: 750,
  },
  {
    handle: "relaxed-drawstring-trouser",
    title: "Relaxed Drawstring Trouser",
    subtitle: "Cotton-linen blend",
    category: "pants",
    collection: "resort-edit",
    tags: ["new"],
    description:
      "An elevated take on the easy trouser: a breathable cotton-linen blend with a flat-front drawstring waist, side seam pockets and a soft, relaxed leg.",
    priceInr: 4990,
    colours: [{ name: "Teal", hex: "#4F7F85" }],
    images: [img("1506629082955-511b1aa562c8")],
    fabric: "55% linen, 45% cotton, 210 GSM",
    care: BOTTOMS_CARE,
    specs: {
      Fit: "Relaxed",
      Rise: "Mid",
      Waist: "Elasticated with drawcord",
      Origin: "Made in India",
    },
    sizeGuide: "bottoms",
    weight: 420,
  },

  // ---------------- SHORTS ----------------
  {
    handle: "linen-resort-short",
    title: "Linen Resort Short",
    subtitle: "Pure European linen",
    category: "shorts",
    collection: "resort-edit",
    tags: ["new", "trending"],
    description:
      "Cut from pure European flax linen with a 7-inch inseam and adjustable side tabs. Light, breathable and made for sunlit days by the sea.",
    priceInr: 3490,
    colours: [
      { name: "Brick Red", hex: "#A23B2C", images: [img("1617952236317-0bd127407984", "bottom")] },
      { name: "Sand", hex: "#D8C8A8" },
    ],
    images: [],
    fabric: "100% European flax linen, 165 GSM",
    care: ["Machine wash cold, gentle", "Do not tumble dry", "Line dry", "Iron while damp"],
    specs: {
      Fit: "Regular",
      Inseam: "7 in",
      Waist: "Side adjusters",
      Origin: "Made in India",
    },
    sizeGuide: "bottoms",
    weight: 250,
  },
  {
    handle: "washed-denim-short",
    title: "Washed Denim Short",
    subtitle: "Vintage-wash cotton denim",
    category: "shorts",
    tags: ["bestseller"],
    description:
      "A sun-faded denim short with a rolled hem and softly worn-in finish. Five pockets, a relaxed leg and denim that feels lived-in from day one.",
    priceInr: 3290,
    salePriceInr: 2490,
    colours: [{ name: "Light Wash", hex: "#A9C1D9" }],
    images: [img("1591195853828-11db59a44f6b")],
    fabric: "100% cotton denim, 10 oz, stone-washed",
    care: BOTTOMS_CARE,
    specs: {
      Fit: "Relaxed",
      Inseam: "6 in, rolled",
      Closure: "Zip fly",
      Origin: "Made in India",
    },
    sizeGuide: "bottoms",
    weight: 330,
  },
  {
    handle: "striped-linen-drawstring-short",
    title: "Striped Linen Drawstring Short",
    subtitle: "Yarn-dyed linen stripe",
    category: "shorts",
    collection: "resort-edit",
    tags: ["new"],
    description:
      "A yarn-dyed pinstripe linen short with an easy drawstring waist and a 6-inch inseam. Pairs with a crisp tee or an open shirt.",
    priceInr: 3690,
    colours: [{ name: "Grey Stripe", hex: "#9EA3A8" }],
    // Wide crop of the lower half: the source photo also shows a printed tee.
    images: [
      "https://images.unsplash.com/photo-1598522325074-042db73aa4e6?w=1600&h=1200&q=80&fm=jpg&fit=crop&crop=bottom",
    ],
    fabric: "100% linen, yarn-dyed stripe, 150 GSM",
    care: ["Machine wash cold, gentle", "Do not tumble dry", "Line dry", "Iron while damp"],
    specs: {
      Fit: "Relaxed",
      Inseam: "6 in",
      Waist: "Elasticated with drawcord",
      Origin: "Made in India",
    },
    sizeGuide: "bottoms",
    weight: 230,
  },

  // ---------------- Second drop ----------------
  {
    handle: "contrast-stitch-jersey-tee",
    title: "Contrast-Stitch Jersey Tee",
    subtitle: "Compact cotton jersey",
    category: "t-shirts",
    tags: ["new", "trending"],
    description:
      "A relaxed-fit tee in compact-spun cotton, finished with tonal flatlock seams that trace the shoulders and sleeves. Dense enough to hold its shape through a long day.",
    priceInr: 2790,
    xxlSurcharge: 200,
    colours: [
      { name: "Black", hex: "#111111", images: [img("1622519407650-3df9883f76a5", "top")] },
      { name: "White", hex: "#F5F3EE" },
    ],
    images: [],
    fabric: "100% compact-spun cotton jersey, 220 GSM",
    care: TOPS_CARE,
    specs: {
      Fit: "Relaxed",
      Neckline: "Ribbed crew",
      Seams: "Flatlock contrast stitch",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 240,
  },
  {
    handle: "end-on-end-shirt",
    title: "End-on-End Shirt",
    subtitle: "Two-tone cotton weave",
    category: "shirts",
    collection: "tailoring-edit",
    tags: ["bestseller"],
    description:
      "Woven with a white weft through a coloured warp, end-on-end cloth reads as a soft solid from a distance and a fine texture up close. Cut slim with a semi-spread collar.",
    priceInr: 4790,
    colours: [
      { name: "Sky Blue", hex: "#A9C4E2", images: [img("1588359348347-9bc6cbbb689e", "top")] },
      { name: "White", hex: "#F5F3EE" },
    ],
    images: [],
    fabric: "100% cotton end-on-end, 100s two-ply",
    care: TOPS_CARE,
    specs: {
      Fit: "Slim",
      Collar: "Semi-spread",
      Cuff: "Rounded barrel",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 290,
  },
  {
    handle: "fine-dobby-shirt",
    title: "Fine Dobby Shirt",
    subtitle: "Micro-pattern dobby cotton",
    category: "shirts",
    collection: "tailoring-edit",
    tags: ["new"],
    description:
      "A crisp dobby cotton with a woven micro-pattern you notice only when you're close. Mother-of-pearl buttons and a split yoke for an easier fit across the back.",
    priceInr: 5290,
    colours: [
      { name: "White", hex: "#F5F3EE" },
      { name: "Navy", hex: "#1F2A44" },
    ],
    images: [img("1602810316693-3667c854239a")],
    fabric: "100% cotton dobby, 80s two-ply",
    care: TOPS_CARE,
    specs: {
      Fit: "Regular",
      Collar: "Classic point",
      Buttons: "Mother-of-pearl",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 300,
  },
  {
    handle: "midnight-twill-overshirt",
    title: "Midnight Twill Overshirt",
    subtitle: "Brushed cotton twill",
    category: "shirts",
    tags: ["trending"],
    description:
      "A heavier shirt that works as a light layer: brushed cotton twill, two flap chest pockets and horn-effect buttons. Wear it open over a tee or buttoned on its own.",
    priceInr: 5990,
    xxlSurcharge: 300,
    colours: [
      { name: "Black", hex: "#111111", images: [img("1507680434567-5739c80be1ac", "top")] },
      { name: "Navy", hex: "#1F2A44" },
    ],
    images: [],
    fabric: "100% cotton twill, brushed, 260 GSM",
    care: TOPS_CARE,
    specs: {
      Fit: "Relaxed",
      Pockets: "Two flap chest pockets",
      Hem: "Straight",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 480,
  },
  {
    handle: "hand-dyed-camp-shirt",
    title: "Hand-Dyed Camp Shirt",
    subtitle: "Dip-dyed cotton voile",
    category: "shirts",
    collection: "resort-edit",
    tags: ["new", "trending"],
    description:
      "Each piece is dip-dyed by hand, so the fade from colour to white falls a little differently on every shirt. Open camp collar and a boxy, short-sleeved cut.",
    priceInr: 4290,
    colours: [
      { name: "Indigo", hex: "#3E5A7E" },
      { name: "Brick Red", hex: "#A23B2C" },
      { name: "Teal", hex: "#4F7F85" },
    ],
    images: [img("1626497764746-6dc36546b388")],
    fabric: "100% cotton voile, hand dip-dyed, 90 GSM",
    care: ["Hand wash cold, separately", "Do not bleach", "Dry in shade", "Cool iron"],
    specs: {
      Fit: "Boxy",
      Collar: "Open camp",
      Sleeve: "Short",
      Origin: "Made in India",
    },
    sizeGuide: "tops",
    weight: 200,
  },
  {
    handle: "wool-blend-tailored-trouser",
    title: "Wool-Blend Tailored Trouser",
    subtitle: "Tropical-weight wool blend",
    category: "pants",
    collection: "tailoring-edit",
    tags: ["bestseller"],
    description:
      "A flat-front trouser in a light tropical wool blend that breathes in warm weather. Slim through the leg with a clean break and an extended tab waistband.",
    priceInr: 7490,
    colours: [
      { name: "Navy", hex: "#1F2A44", images: [img("1617137968427-85924c800a22", "bottom")] },
      { name: "Slate Grey", hex: "#5B6470" },
    ],
    images: [],
    fabric: "55% wool, 45% polyester tropical weave, 230 GSM",
    care: ["Dry clean recommended", "Do not bleach", "Steam to refresh", "Cool iron with press cloth"],
    specs: {
      Fit: "Slim",
      Rise: "Mid",
      Front: "Flat",
      Origin: "Made in India",
    },
    sizeGuide: "bottoms",
    weight: 450,
  },
  {
    handle: "pleated-cotton-twill-trouser",
    title: "Pleated Cotton-Twill Trouser",
    subtitle: "Garment-washed twill",
    category: "pants",
    collection: "the-essentials",
    tags: ["new"],
    description:
      "A single forward pleat and a wider, tapered leg give this garment-washed twill an easy drape. Soft from the first wear, with a softly faded finish.",
    priceInr: 5290,
    colours: [
      { name: "Sand", hex: "#D8C8A8", images: [img("1552374196-1ab2a1c593e8", "bottom")] },
      { name: "Khaki", hex: "#B59E7A" },
    ],
    images: [],
    fabric: "100% cotton twill, garment-washed, 280 GSM",
    care: BOTTOMS_CARE,
    specs: {
      Fit: "Relaxed, tapered",
      Rise: "High",
      Front: "Single pleat",
      Origin: "Made in India",
    },
    sizeGuide: "bottoms",
    weight: 520,
  },
  {
    handle: "slim-stretch-denim-jean",
    title: "Slim Stretch Jean",
    subtitle: "Comfort-stretch denim",
    category: "pants",
    tags: ["bestseller", "trending"],
    description:
      "A slim jean with a little stretch for comfort, in a mid-blue wash with soft whiskering. Sits at the waist and narrows gently to the ankle.",
    priceInr: 6490,
    colours: [
      { name: "Mid Wash", hex: "#6F8FB5", images: [img("1617114919297-3c8ddb01f599", "bottom")] },
      { name: "Raw Indigo", hex: "#1E2B45" },
    ],
    images: [],
    fabric: "98% cotton, 2% elastane denim, 11.5 oz",
    care: BOTTOMS_CARE,
    specs: {
      Fit: "Slim",
      Rise: "Mid",
      Closure: "Zip fly",
      Origin: "Made in India",
    },
    sizeGuide: "bottoms",
    weight: 620,
  },
]

/** Deterministic stock per SKU so re-seeding gives the same numbers. A few variants are sold out on purpose. */
function stockFor(sku: string): number {
  let h = 0
  for (const ch of sku) {
    h = (h * 31 + ch.charCodeAt(0)) >>> 0
  }
  if (sku.endsWith("-XS") && h % 3 === 0) {
    return 0
  }
  return 4 + (h % 22)
}

function skuFor(handle: string, colour: string, size: string): string {
  const base = handle
    .split("-")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
  const col = colour.replace(/[^A-Za-z]/g, "").slice(0, 4).toUpperCase()
  return `RZ-${base}-${col}-${size}`
}

export default async function seedCatalogue({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  // --- Prerequisites created by the initial data seed ---
  const {
    data: [salesChannel],
  } = await query.graph({ entity: "sales_channel", fields: ["id"] })
  const {
    data: [stockLocation],
  } = await query.graph({ entity: "stock_location", fields: ["id"] })
  const {
    data: [shippingProfile],
  } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  if (!salesChannel || !stockLocation || !shippingProfile) {
    logger.error(
      "[Catalogue] Store foundation missing. Run `npm run db:migrate` first."
    )
    return
  }

  // --- Categories ---
  const { data: existingCategories } = await query.graph({
    entity: "product_category",
    fields: ["id", "handle"],
  })
  const missingCategories = CATEGORIES.filter(
    (c) => !existingCategories.some((e) => e.handle === c.handle)
  )
  if (missingCategories.length) {
    await createProductCategoriesWorkflow(container).run({
      input: {
        product_categories: missingCategories.map((c, rank) => ({
          ...c,
          is_active: true,
          is_internal: false,
          rank,
        })),
      },
    })
  }
  const { data: categories } = await query.graph({
    entity: "product_category",
    fields: ["id", "handle"],
  })
  const categoryId = (handle: string) =>
    categories.find((c) => c.handle === handle)!.id
  logger.info(`[Catalogue] Categories ready (${CATEGORIES.length}).`)

  // --- Collections ---
  const { data: existingCollections } = await query.graph({
    entity: "product_collection",
    fields: ["id", "handle"],
  })
  const missingCollections = COLLECTIONS.filter(
    (c) => !existingCollections.some((e) => e.handle === c.handle)
  )
  if (missingCollections.length) {
    await createCollectionsWorkflow(container).run({
      input: { collections: missingCollections },
    })
  }
  const { data: collections } = await query.graph({
    entity: "product_collection",
    fields: ["id", "handle"],
  })

  // --- Tags ---
  const { data: existingTags } = await query.graph({
    entity: "product_tag",
    fields: ["id", "value"],
  })
  const missingTags = TAGS.filter(
    (t) => !existingTags.some((e) => e.value === t)
  )
  if (missingTags.length) {
    await createProductTagsWorkflow(container).run({
      input: { product_tags: missingTags.map((value) => ({ value })) },
    })
  }
  const { data: tags } = await query.graph({
    entity: "product_tag",
    fields: ["id", "value"],
  })

  // --- Global options: Size and Colour ---
  const allColours = [
    ...new Set(PRODUCTS.flatMap((p) => p.colours.map((c) => c.name))),
  ]
  const { data: existingOptions } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.id", "values.value"],
    filters: { is_exclusive: false },
  })
  const optionsToCreate = [
    { title: "Size", values: [...SIZES] },
    { title: "Colour", values: allColours },
  ].filter((o) => !existingOptions.some((e) => e.title === o.title))
  if (optionsToCreate.length) {
    await createProductOptionsWorkflow(container).run({
      input: { product_options: optionsToCreate },
    })
  }
  const { data: options } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.id", "values.value"],
    filters: { is_exclusive: false },
  })
  const sizeOption = options.find((o) => o.title === "Size")!
  const colourOption = options.find((o) => o.title === "Colour")!
  const missingColourValues = allColours.filter(
    (c) => !colourOption.values.some((v) => v.value === c)
  )
  if (missingColourValues.length) {
    logger.error(
      `[Catalogue] Colour option is missing values: ${missingColourValues.join(", ")}. Add them in Admin -> Products -> Options, then re-run.`
    )
    return
  }
  const valueIds = (
    option: typeof sizeOption,
    wanted: readonly string[]
  ): string[] =>
    option.values.filter((v) => wanted.includes(v.value)).map((v) => v.id)

  // --- Products ---
  const { data: existingProducts } = await query.graph({
    entity: "product",
    fields: ["handle"],
    filters: { handle: PRODUCTS.map((p) => p.handle) },
  })
  const toCreate = PRODUCTS.filter(
    (p) => !existingProducts.some((e) => e.handle === p.handle)
  )
  if (!toCreate.length) {
    logger.info("[Catalogue] All sample products already exist. Nothing to do.")
    return
  }

  const { result: createdProducts } = await createProductsWorkflow(
    container
  ).run({
    input: {
      products: toCreate.map((p) => {
        const imageUrls = [
          ...p.colours.flatMap((c) => c.images ?? []),
          ...p.images,
        ]
        return {
          title: p.title,
          subtitle: p.subtitle,
          handle: p.handle,
          description: p.description,
          status: ProductStatus.PUBLISHED,
          weight: p.weight,
          material: p.fabric,
          origin_country: "in",
          shipping_profile_id: shippingProfile.id,
          category_ids: [categoryId(p.category)],
          collection_id: p.collection
            ? collections.find((c) => c.handle === p.collection)!.id
            : undefined,
          tag_ids: tags.filter((t) => p.tags.includes(t.value)).map((t) => t.id),
          thumbnail: imageUrls[0],
          images: [...new Set(imageUrls)].map((url) => ({ url })),
          metadata: {
            fabric: p.fabric,
            care: p.care.join("; "),
            specifications: Object.entries(p.specs)
              .map(([k, v]) => `${k}: ${v}`)
              .join("; "),
            swatches: p.colours.map((c) => `${c.name}:${c.hex}`).join("; "),
            size_guide: p.sizeGuide,
          },
          options: [
            { id: sizeOption.id, value_ids: valueIds(sizeOption, SIZES) },
            {
              id: colourOption.id,
              value_ids: valueIds(
                colourOption,
                p.colours.map((c) => c.name)
              ),
            },
          ],
          variants: p.colours.flatMap((colour) =>
            SIZES.map((size) => ({
              title: `${colour.name} / ${size}`,
              sku: skuFor(p.handle, colour.name, size),
              manage_inventory: true,
              allow_backorder: false,
              options: { Size: size, Colour: colour.name },
              prices: [
                {
                  currency_code: CURRENCY,
                  amount:
                    p.priceInr + (size === "XXL" ? (p.xxlSurcharge ?? 0) : 0),
                },
              ],
            }))
          ),
          sales_channels: [{ id: salesChannel.id }],
        }
      }),
    },
  })
  logger.info(`[Catalogue] Created ${createdProducts.length} products.`)

  // --- Inventory levels for the new variants ---
  const newSkus = toCreate.flatMap((p) =>
    p.colours.flatMap((c) => SIZES.map((s) => skuFor(p.handle, c.name, s)))
  )
  const { data: inventoryItems } = await query.graph({
    entity: "inventory_item",
    fields: ["id", "sku", "location_levels.id"],
    filters: { sku: newSkus },
  })
  const levels = inventoryItems
    .filter((item) => !item.location_levels?.length)
    .map((item) => ({
      inventory_item_id: item.id,
      location_id: stockLocation.id,
      stocked_quantity: stockFor(item.sku!),
    }))
  if (levels.length) {
    await createInventoryLevelsWorkflow(container).run({
      input: { inventory_levels: levels },
    })
  }
  const soldOut = levels.filter((l) => l.stocked_quantity === 0).length
  logger.info(
    `[Catalogue] Stocked ${levels.length} variants (${soldOut} intentionally sold out).`
  )

  // --- Colour-specific images -> variants ---
  const { data: products } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "handle",
      "images.id",
      "images.url",
      "variants.id",
      "variants.options.value",
      "variants.prices.amount",
    ],
    filters: { handle: toCreate.map((p) => p.handle) },
  })
  let assigned = 0
  for (const spec of toCreate) {
    const product = products.find((p) => p.handle === spec.handle)!
    for (const colour of spec.colours) {
      if (!colour.images?.length) {
        continue
      }
      const imageIds = product.images
        .filter((i) => colour.images!.includes(i.url))
        .map((i) => i.id)
      const variants = product.variants.filter((v) =>
        v.options.some((o) => o.value === colour.name)
      )
      for (const variant of variants) {
        await batchVariantImagesWorkflow(container).run({
          input: { variant_id: variant.id, add: imageIds },
        })
        assigned++
      }
    }
  }
  logger.info(`[Catalogue] Assigned colour images to ${assigned} variants.`)

  // --- Sale price list ---
  const salePrices = toCreate
    .filter((p) => p.salePriceInr)
    .flatMap((spec) => {
      const product = products.find((p) => p.handle === spec.handle)!
      return product.variants.map((v) => ({
        variant_id: v.id,
        currency_code: CURRENCY,
        amount: spec.salePriceInr!,
      }))
    })
  if (salePrices.length) {
    await createPriceListsWorkflow(container).run({
      input: {
        price_lists_data: [
          {
            title: "Season Sale",
            description: "Sample markdowns. Edit or end in Admin -> Price Lists.",
            status: "active",
            prices: salePrices,
          },
        ],
      },
    })
    logger.info(
      `[Catalogue] Season Sale active on ${salePrices.length} variants.`
    )
  }

  logger.info("[Catalogue] Done.")
}
