"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { chooseShipping, placeOrder, saveDetails } from "@/app/actions/checkout"
import { formatPrice } from "@/lib/money"
import {
  INDIAN_STATES,
  validateDetails,
  type CheckoutDetails,
  type FieldErrors,
} from "@/lib/validation"

type ShippingOption = { id: string; name: string; amount: number }

type Props = {
  details: CheckoutDetails | null
  shippingOptions: ShippingOption[]
  selectedShippingId: string | null
  total: number
}

const FIELDS: {
  name: keyof CheckoutDetails
  label: string
  type?: string
  autoComplete: string
  inputMode?: "numeric" | "tel" | "email"
  optional?: boolean
  half?: boolean
}[] = [
  { name: "first_name", label: "First name", autoComplete: "given-name", half: true },
  { name: "last_name", label: "Last name", autoComplete: "family-name", half: true },
  { name: "phone", label: "Mobile number", type: "tel", autoComplete: "tel-national", inputMode: "tel" },
  { name: "address_1", label: "House number and street", autoComplete: "address-line1" },
  { name: "address_2", label: "Area, landmark", autoComplete: "address-line2", optional: true },
  { name: "city", label: "City", autoComplete: "address-level2", half: true },
  { name: "postal_code", label: "PIN code", autoComplete: "postal-code", inputMode: "numeric", half: true },
]

export function CheckoutForm({ details, shippingOptions, selectedShippingId, total }: Props) {
  const router = useRouter()
  const [editing, setEditing] = useState(!details)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [shipError, setShipError] = useState<string | null>(null)
  const [payError, setPayError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [placing, startPlacing] = useTransition()

  const detailsDone = Boolean(details) && !editing
  const shippingDone = detailsDone && Boolean(selectedShippingId)

  const onDetails = (form: FormData) => {
    const values = Object.fromEntries(
      [...form.entries()].map(([k, v]) => [k, String(v).trim()])
    ) as CheckoutDetails
    const local = validateDetails({ ...values, address_2: values.address_2 ?? "" })
    setErrors(local)
    setFormError(null)
    if (Object.keys(local).length) {
      const first = Object.keys(local)[0]
      document.getElementById(`co-${first}`)?.focus()
      return
    }
    startTransition(async () => {
      const result = await saveDetails(form)
      if (result.ok) {
        setEditing(false)
        router.refresh()
      } else {
        setErrors(result.fieldErrors ?? {})
        setFormError(result.error ?? null)
      }
    })
  }

  const onShipping = (id: string) => {
    setShipError(null)
    startTransition(async () => {
      const result = await chooseShipping(id)
      if (result.ok) {
        router.refresh()
      } else {
        setShipError(result.error ?? "Couldn't set delivery.")
      }
    })
  }

  const onPlace = () => {
    setPayError(null)
    startPlacing(async () => {
      // On success the action redirects to the order page.
      const result = await placeOrder()
      if (result && !result.ok) {
        setPayError(result.error)
      }
    })
  }

  const input = (f: (typeof FIELDS)[number]) => (
    <div key={f.name} className={f.half ? "col-6" : "col-12"}>
      <label htmlFor={`co-${f.name}`} className="form-label">
        {f.label}
        {f.optional && <span className="text-muted"> (optional)</span>}
      </label>
      <input
        id={`co-${f.name}`}
        name={f.name}
        type={f.type ?? "text"}
        inputMode={f.inputMode}
        autoComplete={f.autoComplete}
        defaultValue={details?.[f.name] ?? ""}
        required={!f.optional}
        maxLength={f.name === "postal_code" ? 6 : 200}
        className={`form-control ${errors[f.name] ? "is-invalid" : ""}`}
        aria-invalid={Boolean(errors[f.name])}
        aria-describedby={errors[f.name] ? `co-${f.name}-err` : undefined}
      />
      {errors[f.name] && (
        <div id={`co-${f.name}-err`} className="invalid-feedback">
          {errors[f.name]}
        </div>
      )}
    </div>
  )

  return (
    <div className="checkout-steps">
      {/* 1. Contact and delivery address */}
      <section className="co-step" aria-labelledby="step-details">
        <div className="co-step__head">
          <h2 id="step-details" className="h4">
            <span className="co-step__num">1</span> Contact and delivery address
          </h2>
          {detailsDone && (
            <button type="button" className="link-rule" onClick={() => setEditing(true)}>
              Edit
            </button>
          )}
        </div>

        {detailsDone && details ? (
          <address className="co-summary">
            {details.first_name} {details.last_name}
            <br />
            {details.address_1}
            {details.address_2 && <>, {details.address_2}</>}
            <br />
            {details.city}, {details.province} {details.postal_code}
            <br />
            {details.phone} <br />
            {details.email}
          </address>
        ) : (
          <form
            noValidate
            className="row g-3"
            onSubmit={(e) => {
              // Not a form action: React resets action forms, which would wipe what was typed.
              e.preventDefault()
              onDetails(new FormData(e.currentTarget))
            }}
          >
            <div className="col-12">
              <label htmlFor="co-email" className="form-label">
                Email
              </label>
              <input
                id="co-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                defaultValue={details?.email ?? ""}
                required
                maxLength={200}
                className={`form-control ${errors.email ? "is-invalid" : ""}`}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "co-email-err" : "co-email-help"}
              />
              {errors.email ? (
                <div id="co-email-err" className="invalid-feedback">
                  {errors.email}
                </div>
              ) : (
                <div id="co-email-help" className="form-text">
                  Your order confirmation and payment updates go here.
                </div>
              )}
            </div>
            {FIELDS.slice(0, 5).map(input)}
            {FIELDS.slice(5).map(input)}
            <div className="col-12">
              <label htmlFor="co-province" className="form-label">
                State
              </label>
              <select
                id="co-province"
                name="province"
                autoComplete="address-level1"
                defaultValue={details?.province ?? ""}
                required
                className={`form-select ${errors.province ? "is-invalid" : ""}`}
                aria-invalid={Boolean(errors.province)}
              >
                <option value="" disabled>
                  Choose a state
                </option>
                {INDIAN_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              {errors.province && <div className="invalid-feedback">{errors.province}</div>}
            </div>
            <p className="small-print col-12 m-0">We deliver within India only.</p>
            {formError && (
              <p className="form-error col-12" role="alert">
                {formError}
              </p>
            )}
            <div className="col-12">
              <button type="submit" className="btn btn-primary" disabled={pending}>
                {pending ? "Saving…" : "Continue to delivery"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 2. Delivery option */}
      <section className={`co-step ${detailsDone ? "" : "is-locked"}`} aria-labelledby="step-delivery">
        <div className="co-step__head">
          <h2 id="step-delivery" className="h4">
            <span className="co-step__num">2</span> Delivery
          </h2>
        </div>
        {detailsDone &&
          (shippingOptions.length ? (
            <fieldset className="choice-list" disabled={pending}>
              <legend className="visually-hidden">Delivery option</legend>
              {shippingOptions.map((o) => (
                <label key={o.id} className={`choice ${o.id === selectedShippingId ? "is-selected" : ""}`}>
                  <input
                    type="radio"
                    name="shipping"
                    value={o.id}
                    checked={o.id === selectedShippingId}
                    onChange={() => onShipping(o.id)}
                  />
                  <span className="choice__label">{o.name}</span>
                  <span className="choice__price">{o.amount === 0 ? "Free" : formatPrice(o.amount)}</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <p className="form-error">No delivery options are available for this address.</p>
          ))}
        {shipError && (
          <p className="form-error" role="alert">
            {shipError}
          </p>
        )}
      </section>

      {/* 3. Payment */}
      <section className={`co-step ${shippingDone ? "" : "is-locked"}`} aria-labelledby="step-payment">
        <div className="co-step__head">
          <h2 id="step-payment" className="h4">
            <span className="co-step__num">3</span> Payment
          </h2>
        </div>
        {shippingDone && (
          <>
            <div className="choice is-selected">
              <input type="radio" checked readOnly aria-label="UPI" />
              <span className="choice__label">
                UPI
                <span className="choice__note">
                  Google Pay, PhonePe, Paytm, BHIM or your bank&apos;s UPI app
                </span>
              </span>
            </div>
            <ol className="pay-steps">
              <li>Place your order. We hold the items for you.</li>
              <li>
                Scan the QR code or tap &quot;Pay with UPI app&quot; on the next page and pay{" "}
                <strong>{formatPrice(total)}</strong>.
              </li>
              <li>
                Enter the 12-digit UPI transaction ID. We check it against our bank account and
                email you once the payment is confirmed.
              </li>
            </ol>
            <p className="small-print">
              We never ask for your UPI PIN or an OTP. Enter your PIN only inside your own UPI app.
            </p>
            {payError && (
              <p className="form-error" role="alert">
                {payError}
              </p>
            )}
            <button
              type="button"
              className="btn btn-primary w-100"
              disabled={placing || pending}
              onClick={onPlace}
            >
              {placing ? "Placing order…" : `Place order and pay ${formatPrice(total)}`}
            </button>
          </>
        )}
      </section>
    </div>
  )
}
