import { randomUUID } from "node:crypto"
import {
  AbstractPaymentProvider,
  MedusaError,
  PaymentSessionStatus,
} from "@medusajs/framework/utils"
import type {
  AuthorizePaymentInput,
  AuthorizePaymentOutput,
  CancelPaymentInput,
  CancelPaymentOutput,
  CapturePaymentInput,
  CapturePaymentOutput,
  DeletePaymentInput,
  DeletePaymentOutput,
  GetPaymentStatusInput,
  GetPaymentStatusOutput,
  InitiatePaymentInput,
  InitiatePaymentOutput,
  ProviderWebhookPayload,
  RefundPaymentInput,
  RefundPaymentOutput,
  RetrievePaymentInput,
  RetrievePaymentOutput,
  UpdatePaymentInput,
  UpdatePaymentOutput,
  WebhookActionResult,
} from "@medusajs/framework/types"

export type UpiDirectOptions = {
  /** The UPI ID payments are sent to, e.g. name@bank. */
  vpa: string
  /** Name shown in the customer's UPI app. */
  payeeName: string
}

const VPA_PATTERN = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/

/**
 * Direct UPI transfer to the store's own UPI ID.
 *
 * There is no bank callback for a direct transfer, so this provider never
 * reports a payment as paid by itself:
 *  - authorizePayment lets the order be placed, with the payment held as
 *    "authorized" (shown to the customer as "Pending verification");
 *  - the owner checks their bank or UPI app, then presses **Capture** on the
 *    order in Medusa Admin. Only that marks the order as Paid.
 *
 * No PINs, OTPs or bank credentials pass through here: the customer pays in
 * their own UPI app.
 */
class UpiDirectProviderService extends AbstractPaymentProvider<UpiDirectOptions> {
  static identifier = "upi-direct"

  protected options_: UpiDirectOptions

  static validateOptions(options: Record<string, unknown>): void {
    if (typeof options.vpa !== "string" || !VPA_PATTERN.test(options.vpa)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "UPI_PAYEE_VPA must be a valid UPI ID such as name@bank."
      )
    }
    if (typeof options.payeeName !== "string" || !options.payeeName.trim()) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "UPI_PAYEE_NAME is required."
      )
    }
  }

  constructor(container: Record<string, unknown>, options: UpiDirectOptions) {
    super(container, options)
    this.options_ = options
  }

  async initiatePayment(
    input: InitiatePaymentInput
  ): Promise<InitiatePaymentOutput> {
    return {
      id: `upi_${randomUUID()}`,
      status: PaymentSessionStatus.PENDING,
      data: {
        method: "upi_direct",
        vpa: this.options_.vpa,
        payee_name: this.options_.payeeName,
        amount: Number(input.amount),
        currency_code: input.currency_code,
        verification: "pending",
      },
    }
  }

  /** Places the order without treating money as received. */
  async authorizePayment(
    input: AuthorizePaymentInput
  ): Promise<AuthorizePaymentOutput> {
    return {
      status: PaymentSessionStatus.AUTHORIZED,
      data: {
        ...input.data,
        verification: "pending",
        order_placed_at: new Date().toISOString(),
      },
    }
  }

  /** Runs only when the owner presses Capture in Admin after checking their bank. */
  async capturePayment(
    input: CapturePaymentInput
  ): Promise<CapturePaymentOutput> {
    return {
      data: {
        ...input.data,
        verification: "verified_by_owner",
        captured_at: new Date().toISOString(),
      },
    }
  }

  async getPaymentStatus(
    input: GetPaymentStatusInput
  ): Promise<GetPaymentStatusOutput> {
    const data = input.data ?? {}
    if (data.verification === "verified_by_owner") {
      return { status: PaymentSessionStatus.CAPTURED, data }
    }
    if (data.verification === "cancelled") {
      return { status: PaymentSessionStatus.CANCELED, data }
    }
    if (data.order_placed_at) {
      return { status: PaymentSessionStatus.AUTHORIZED, data }
    }
    return { status: PaymentSessionStatus.PENDING, data }
  }

  async cancelPayment(input: CancelPaymentInput): Promise<CancelPaymentOutput> {
    return { data: { ...input.data, verification: "cancelled" } }
  }

  async deletePayment(input: DeletePaymentInput): Promise<DeletePaymentOutput> {
    return { data: input.data }
  }

  /** Records the refund in Medusa. The owner sends the money back from their UPI app. */
  async refundPayment(input: RefundPaymentInput): Promise<RefundPaymentOutput> {
    return {
      data: {
        ...input.data,
        refunded_amount: Number(input.amount),
        refunded_at: new Date().toISOString(),
      },
    }
  }

  async retrievePayment(
    input: RetrievePaymentInput
  ): Promise<RetrievePaymentOutput> {
    return { data: input.data }
  }

  async updatePayment(input: UpdatePaymentInput): Promise<UpdatePaymentOutput> {
    return {
      status: PaymentSessionStatus.PENDING,
      data: {
        ...input.data,
        amount: Number(input.amount),
        currency_code: input.currency_code,
      },
    }
  }

  async getWebhookActionAndData(
    _payload: ProviderWebhookPayload["payload"]
  ): Promise<WebhookActionResult> {
    // Direct transfers have no webhook; verification is manual.
    return { action: "not_supported" }
  }
}

export default UpiDirectProviderService
