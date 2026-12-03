/**
 * Server-side rules for customer input at checkout. Medusa only checks that
 * fields have the right type; these check that they're usable for delivery
 * within India.
 */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
/** Indian mobile number: 10 digits starting 6-9, optionally prefixed +91 / 91 / 0. */
export const PHONE_PATTERN = /^(?:\+?91|0)?[6-9]\d{9}$/
/** Indian PIN code: 6 digits, not starting with 0. */
export const PIN_PATTERN = /^[1-9]\d{5}$/
/** UPI transaction reference (UTR / RRN): 12 digits. */
export const UTR_PATTERN = /^\d{12}$/

type AddressLike = {
  first_name?: string | null
  last_name?: string | null
  address_1?: string | null
  city?: string | null
  province?: string | null
  postal_code?: string | null
  country_code?: string | null
  phone?: string | null
} | null | undefined

export function normalisePhone(phone: string): string {
  return phone.replace(/[\s()-]/g, "")
}

/** Returns a list of human-readable problems; empty means the address is usable. */
export function addressProblems(address: AddressLike, label: string): string[] {
  if (!address) {
    return [`${label} is missing.`]
  }
  const problems: string[] = []
  const required: [keyof NonNullable<AddressLike>, string][] = [
    ["first_name", "first name"],
    ["last_name", "last name"],
    ["address_1", "address"],
    ["city", "city"],
    ["province", "state"],
  ]
  for (const [key, name] of required) {
    const value = address[key]
    if (typeof value !== "string" || value.trim().length < 2) {
      problems.push(`${label}: enter a ${name}.`)
    }
  }
  if (!PIN_PATTERN.test(address.postal_code ?? "")) {
    problems.push(`${label}: PIN code must be 6 digits.`)
  }
  if ((address.country_code ?? "").toLowerCase() !== "in") {
    problems.push(`${label}: we currently deliver within India only.`)
  }
  if (!PHONE_PATTERN.test(normalisePhone(address.phone ?? ""))) {
    problems.push(`${label}: enter a 10-digit Indian mobile number.`)
  }
  return problems
}
