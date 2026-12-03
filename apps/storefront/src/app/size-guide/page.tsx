import type { Metadata } from "next"
import { Breadcrumbs } from "@/components/Breadcrumbs"
import { SizeGuideTable } from "@/components/SizeGuideTable"

export const metadata: Metadata = {
  title: "Size guide",
  description: "RiderZone size charts for tops and bottoms, with how to measure.",
}

export default function SizeGuidePage() {
  return (
    <div className="container rz-section--tight">
      <Breadcrumbs items={[{ label: "Size guide" }]} />
      <h1 className="mt-3 mb-4">Size guide</h1>
      <p className="lede mb-5">
        Measure your body, not a garment, and pick the size your measurements fall into. Between
        two sizes? Take the larger for a relaxed fit, the smaller for a closer one.
      </p>
      <SizeGuideTable guide="tops" />
      <SizeGuideTable guide="bottoms" />
    </div>
  )
}
