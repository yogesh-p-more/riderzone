import type { Metadata } from "next"
import { Breadcrumbs } from "@/components/Breadcrumbs"
import { getRegion } from "@/services/catalog"
import { formatPrice } from "@/lib/money"

export const metadata: Metadata = {
  title: "Shipping & delivery",
  description: "Delivery options, charges and timelines for RiderZone orders across India.",
}

export const revalidate = 300

const num = (v: unknown, fallback: number) => (typeof v === "number" ? v : fallback)

/** Values come from the India region's metadata (Admin -> Settings -> Regions). */
export default async function ShippingPage() {
  const region = await getRegion()
  const m = region.metadata ?? {}
  const rate = num(m.shipping_rate, 149)
  const threshold = num(m.free_shipping_threshold, 2999)

  return (
    <div className="container rz-section--tight" style={{ maxWidth: 820 }}>
      <Breadcrumbs items={[{ label: "Shipping & delivery" }]} />
      <h1 className="mt-3 mb-4">Shipping & delivery</h1>
      <p className="lede">
        We deliver across India. Orders are packed within {num(m.handling_days_min, 1)}–
        {num(m.handling_days_max, 2)} business days.
      </p>
      <h2 className="h3 mt-5">Standard delivery</h2>
      <p>
        {formatPrice(rate)}, free on orders of {formatPrice(threshold)} or more. Arrives in{" "}
        {num(m.transit_days_min, 3)}–{num(m.transit_days_max, 7)} business days after dispatch.
      </p>
      <h2 className="h3 mt-5">Express delivery</h2>
      <p>Available at checkout for most pin codes. Arrives in 1–3 business days after dispatch.</p>
      <h2 className="h3 mt-5">Tracking</h2>
      <p>
        You&apos;ll receive an email with tracking details as soon as your order ships. Exact
        charges for your address are shown at checkout before you pay.
      </p>
    </div>
  )
}
