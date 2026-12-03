/**
 * Editorial copy and brand imagery for the storefront. Edit freely.
 * Product data never lives here; it always comes from Medusa.
 */

const unsplash = (id: string, w = 2400) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=80&fm=jpg&fit=crop&crop=faces,entropy`

export const site = {
  announcement: "Free standard delivery across India on orders over ₹2,999",

  hero: {
    image: unsplash("1620012253295-c15cc3e65df4"),
    imageAlt: "A man in a sky-blue Oxford shirt and patterned tie, standing in afternoon light",
    headline: "Clothes made to be worn hard and look better for it.",
    body: "Long-staple cottons, Japanese selvedge and European linen, cut in India and finished by hand.",
  },

  story: {
    image: unsplash("1586790170083-2f9ceadc732d", 1400),
    imageAlt: "Portrait of a man wearing a plain white crew-neck tee",
    heading: "Why we started RiderZone",
    quote:
      "We wanted a white tee that still looked right after a hundred washes. Finding the fabric took a year; everything else followed from it.",
    body: "RiderZone makes a small wardrobe of essentials and does them properly: denser knits, natural fibres, honest pricing and nothing made just to fill a rail.",
    values: [
      {
        title: "Fabric first",
        text: "Supima and Pima cottons, Egyptian Giza poplin, Japanese selvedge, European flax linen.",
      },
      {
        title: "Made in India",
        text: "Cut and sewn by partner workshops we visit, paid fairly and credited by name.",
      },
      {
        title: "Built to last",
        text: "Taped seams, horn and mother-of-pearl buttons, and care instructions that actually help.",
      },
    ],
  },

  /**
   * Real customer quotes only. Add them here (with permission) once you have them;
   * the section stays hidden while this list is empty.
   */
  testimonials: [] as { quote: string; name: string; city?: string }[],

  footer: {
    blurb: "Essential menswear in natural fabrics, made in India.",
    help: [
      { label: "Shipping & delivery", href: "/shipping" },
      { label: "Returns & exchanges", href: "/returns" },
      { label: "Size guide", href: "/size-guide" },
    ],
  },
}
