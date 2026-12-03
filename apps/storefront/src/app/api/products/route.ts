import { NextResponse, type NextRequest } from "next/server"
import { getSummaries } from "@/services/catalog"

/** Product cards by id, for the wishlist and "recently viewed" (stored in the browser). */
export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .filter((id) => /^prod_[A-Z0-9]{10,40}$/i.test(id))
    .slice(0, 24)
  const products = await getSummaries(ids)
  return NextResponse.json({ products })
}
