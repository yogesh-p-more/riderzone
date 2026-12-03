/**
 * Checkout input rules. The storefront checks these first for friendly inline
 * errors; the Medusa backend checks the same rules again before an order is
 * placed (apps/backend/src/lib/checkout-rules.ts).
 */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const PHONE_PATTERN = /^(?:\+?91|0)?[6-9]\d{9}$/
export const PIN_PATTERN = /^[1-9]\d{5}$/
export const UTR_PATTERN = /^\d{12}$/

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const

export type CheckoutDetails = {
  email: string
  first_name: string
  last_name: string
  phone: string
  address_1: string
  address_2: string
  city: string
  province: string
  postal_code: string
}

export type FieldErrors = Partial<Record<keyof CheckoutDetails, string>>

export function normalisePhone(phone: string): string {
  return phone.replace(/[\s()-]/g, "")
}

export function validateDetails(d: CheckoutDetails): FieldErrors {
  const errors: FieldErrors = {}
  if (!EMAIL_PATTERN.test(d.email)) {
    errors.email = "Enter an email address like name@example.com."
  }
  if (d.first_name.length < 2) {
    errors.first_name = "Enter your first name."
  }
  if (d.last_name.length < 1) {
    errors.last_name = "Enter your last name."
  }
  if (!PHONE_PATTERN.test(normalisePhone(d.phone))) {
    errors.phone = "Enter a 10-digit mobile number."
  }
  if (d.address_1.length < 5) {
    errors.address_1 = "Enter your house number and street."
  }
  if (d.city.length < 2) {
    errors.city = "Enter your city."
  }
  if (!(INDIAN_STATES as readonly string[]).includes(d.province)) {
    errors.province = "Choose your state."
  }
  if (!PIN_PATTERN.test(d.postal_code)) {
    errors.postal_code = "PIN code is 6 digits."
  }
  for (const [key, value] of Object.entries(d)) {
    if (value.length > 200) {
      errors[key as keyof CheckoutDetails] = "That's too long."
    }
  }
  return errors
}
