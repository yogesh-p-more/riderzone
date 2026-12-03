/**
 * Body measurements for each size, in inches. These are a standard Indian
 * menswear starting point: replace them with RiderZone's own pattern
 * measurements before launch. Products choose a chart through their
 * `size_guide` metadata (tops / bottoms).
 */
export const sizeGuides = {
  tops: {
    title: "Tops: T-shirts and shirts",
    columns: ["Size", "Chest", "Shoulder", "Length"],
    rows: [
      ["XS", "34–36", "16.5", "26.5"],
      ["S", "36–38", "17", "27"],
      ["M", "38–40", "17.5", "28"],
      ["L", "40–42", "18.25", "29"],
      ["XL", "42–44", "19", "30"],
      ["XXL", "44–46", "19.75", "31"],
    ],
    howTo: [
      "Chest: around the fullest part, under the arms, tape level.",
      "Shoulder: seam to seam across the back.",
      "Length: from the highest point of the shoulder to the hem.",
    ],
  },
  bottoms: {
    title: "Bottoms: pants and shorts",
    columns: ["Size", "Waist", "Hip", "Inseam (pants)"],
    rows: [
      ["XS", "28", "35", "30"],
      ["S", "30", "37", "30"],
      ["M", "32", "39", "31"],
      ["L", "34", "41", "31"],
      ["XL", "36", "43", "32"],
      ["XXL", "38", "45", "32"],
    ],
    howTo: [
      "Waist: around your natural waist, where your trousers usually sit.",
      "Hip: around the fullest part of the seat.",
      "Inseam: from the crotch seam to the bottom of the leg.",
    ],
  },
} as const

export type SizeGuideKey = keyof typeof sizeGuides
