import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import QRCode from "qrcode"
import { CartLines } from "@/components/checkout/CartLines"
import { OrderTotals } from "@/components/checkout/OrderTotals"
import { UpiPanel } from "@/components/checkout/UpiPanel"
import { getOrder, getUpiPayment, type PaymentStatus } from "@/services/order"

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

const STATUS: Record<PaymentStatus, { label: string; text: string }> = {
  pending: {
    label: "Awaiting payment",
    text: "Your order is reserved. Pay by UPI below to complete it.",
  },
  processing: {
    label: "Verifying payment",
    text: "We're matching your UPI transaction with our bank account. We'll email you as soon as it's confirmed.",
  },
  paid: {
    label: "Paid",
    text: "Payment received and confirmed. We'll email you when your order ships.",
  },
  failed: {
    label: "Payment failed",
    text: "We couldn't confirm a payment for this order. If money left your account, contact us with your transaction ID.",
  },
  cancelled: {
    label: "Cancelled",
    text: "This order has been cancelled. Any payment received will be refunded to your UPI account.",
  },
}

type Props = { params: Promise<{ id: string }> }

export default async function OrderPage({ params }: Props) {
  const { id } = await params
  const [order, payment] = await Promise.all([getOrder(id), getUpiPayment(id)])
  if (!order) {
    notFound()
  }

  const status: PaymentStatus = payment?.status ?? "pending"
  const awaiting = payment && (status === "pending" || status === "processing")
  const qrSvg = awaiting
    ? await QRCode.toString(payment.upi_uri, {
        type: "svg",
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#111111", light: "#ffffff" },
      })
    : ""
  const orderNumber = payment?.order_number ?? `#${order.display_id}`
  const a = order.shipping_address

  return (
    <div className="container rz-page order-page">
      <header className="order-head">
        <p className="order-head__number">Order {orderNumber}</p>
        <h1>Thank you{a?.first_name ? `, ${a.first_name}` : ""}.</h1>
        <p className="lede">
          Your order is placed. A copy of these details is saved under order number{" "}
          <strong>{orderNumber}</strong>.
        </p>
        <div className={`pay-status pay-status--${status}`} role="status">
          <span className="pay-status__label">{STATUS[status].label}</span>
          <span>{STATUS[status].text}</span>
        </div>
      </header>

      <div className="checkout-grid">
        <div>
          {awaiting && (
            <UpiPanel
              orderId={order.id}
              orderNumber={payment.order_number}
              amount={payment.amount}
              vpa={payment.vpa}
              payeeName={payment.payee_name}
              upiUri={payment.upi_uri}
              qrSvg={qrSvg}
              referenceSubmitted={payment.reference_submitted}
            />
          )}

          <section className="order-block" aria-labelledby="deliver-title">
            <h2 id="deliver-title" className="h5">
              Delivering to
            </h2>
            {a && (
              <address className="co-summary">
                {a.first_name} {a.last_name}
                <br />
                {a.address_1}
                {a.address_2 && <>, {a.address_2}</>}
                <br />
                {a.city}, {a.province} {a.postal_code}
                <br />
                {a.phone}
                <br />
                {order.email}
              </address>
            )}
            {order.shipping_methods?.[0] && (
              <p className="small-print">{order.shipping_methods[0].name}</p>
            )}
          </section>

          <div className="d-flex gap-3 flex-wrap mt-4">
            <Link href={`/order/${order.id}`} className="btn btn-outline-dark">
              Refresh payment status
            </Link>
            <Link href="/shop" className="link-rule align-self-center">
              Continue shopping
            </Link>
          </div>
        </div>

        <aside className="summary-card" aria-label="Order summary">
          <h2 className="h4">Order summary</h2>
          <CartLines items={order.items ?? []} editable={false} />
          <OrderTotals totals={order} shippingKnown />
        </aside>
      </div>
    </div>
  )
}
