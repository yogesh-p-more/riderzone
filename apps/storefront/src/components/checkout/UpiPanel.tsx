"use client"

import { useRouter } from "next/navigation"
import { Check, Copy, Smartphone } from "lucide-react"
import { useState, useTransition } from "react"
import { submitUtr } from "@/app/actions/payment"
import { formatPrice } from "@/lib/money"

type Props = {
  orderId: string
  orderNumber: string
  amount: number
  vpa: string
  payeeName: string
  upiUri: string
  qrSvg: string
  referenceSubmitted: boolean
}

export function UpiPanel({
  orderId,
  orderNumber,
  amount,
  vpa,
  payeeName,
  upiUri,
  qrSvg,
  referenceSubmitted,
}: Props) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(referenceSubmitted)
  const [pending, startTransition] = useTransition()

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(vpa)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setError("Couldn't copy. Select the UPI ID and copy it manually.")
    }
  }

  const onSubmit = (form: FormData) => {
    setError(null)
    startTransition(async () => {
      const result = await submitUtr(orderId, String(form.get("utr") ?? ""))
      if (result.ok) {
        setSent(true)
        router.refresh()
      } else {
        setError(result.error)
      }
    })
  }

  return (
    <section className="upi-panel" aria-labelledby="upi-title">
      <h2 id="upi-title" className="h4">
        Pay {formatPrice(amount)} by UPI
      </h2>

      <div className="upi-panel__grid">
        <figure className="upi-qr">
          <div dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <figcaption>Scan with any UPI app</figcaption>
        </figure>

        <div className="upi-panel__details">
          <dl className="upi-facts">
            <div>
              <dt>Amount</dt>
              <dd className="upi-facts__amount">{formatPrice(amount)}</dd>
            </div>
            <div>
              <dt>UPI ID</dt>
              <dd className="upi-facts__vpa">
                <span>{vpa}</span>
                <button type="button" className="upi-copy" onClick={copy}>
                  {copied ? <Check size={15} strokeWidth={2} /> : <Copy size={15} strokeWidth={1.5} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </dd>
            </div>
            <div>
              <dt>Pay to</dt>
              <dd>{payeeName}</dd>
            </div>
            <div>
              <dt>Note / remark</dt>
              <dd>{orderNumber}</dd>
            </div>
          </dl>
          <a href={upiUri} className="btn btn-primary w-100 upi-open">
            <Smartphone size={18} strokeWidth={1.5} aria-hidden="true" /> Pay with UPI app
          </a>
          <p className="small-print mt-2 mb-0">
            Opens your UPI app with the amount filled in (on phones). Add {orderNumber} as the note
            if you pay by UPI ID instead.
          </p>
        </div>
      </div>

      <div className="upi-utr">
        {sent ? (
          <p className="upi-utr__done" role="status">
            <Check size={18} strokeWidth={2} aria-hidden="true" /> Thanks, we have your transaction ID.
            We&apos;ll confirm by email once the payment shows in our account, usually within a few
            hours.
          </p>
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              onSubmit(new FormData(e.currentTarget))
            }}
          >
            <label htmlFor="utr" className="form-label">
              Paid already? Enter the 12-digit UPI transaction ID
            </label>
            <div className="upi-utr__row">
              <input
                id="utr"
                name="utr"
                inputMode="numeric"
                autoComplete="off"
                maxLength={14}
                placeholder="e.g. 412345678901"
                className={`form-control ${error ? "is-invalid" : ""}`}
                aria-invalid={Boolean(error)}
                aria-describedby="utr-help"
              />
              <button type="submit" className="btn btn-outline-dark" disabled={pending}>
                {pending ? "Sending…" : "Submit"}
              </button>
            </div>
            <p id="utr-help" className="form-text">
              Find it in your UPI app&apos;s payment history, called UTR, UPI Ref No. or Transaction
              ID.
            </p>
          </form>
        )}
        {error && (
          <p className="form-error mt-2" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}
