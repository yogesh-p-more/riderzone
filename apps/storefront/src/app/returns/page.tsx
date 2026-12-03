import type { Metadata } from "next"
import { Breadcrumbs } from "@/components/Breadcrumbs"
import { getRegion } from "@/services/catalog"

export const metadata: Metadata = {
  title: "Returns & exchanges",
  description: "How to return or exchange a RiderZone order.",
}

export const revalidate = 300

/** The return window comes from the India region's metadata in Medusa Admin. */
export default async function ReturnsPage() {
  const region = await getRegion()
  const days =
    typeof region.metadata?.return_window_days === "number"
      ? region.metadata.return_window_days
      : 7
  const free = region.metadata?.free_returns === true

  return (
    <div className="container rz-section--tight" style={{ maxWidth: 820 }}>
      <Breadcrumbs items={[{ label: "Returns & exchanges" }]} />
      <h1 className="mt-3 mb-4">Returns & exchanges</h1>
      <p className="lede">
        Not the right fit? You can return or exchange unworn pieces within {days} days of delivery.
      </p>
      <h2 className="h3 mt-5">What can be returned</h2>
      <p>
        Items must be unworn, unwashed and have their original tags attached. Sale items can be
        exchanged for a different size.
      </p>
      <h2 className="h3 mt-5">How to start a return</h2>
      <p>
        Email us with your order number and the item you&apos;d like to return or exchange.
        {free
          ? " Return pickup is free."
          : " A pickup fee may be deducted from your refund; exchanges for a different size are free."}
      </p>
      <h2 className="h3 mt-5">Refunds</h2>
      <p>
        Refunds go back to the original payment method within 5–7 business days after we receive
        and check the item.
      </p>
    </div>
  )
}
