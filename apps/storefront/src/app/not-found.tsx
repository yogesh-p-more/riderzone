import Link from "next/link"

export default function NotFound() {
  return (
    <div className="container rz-section">
      <div className="empty-state">
        <h1>This page isn&apos;t here</h1>
        <p>The link may be old, or the piece may no longer be available.</p>
        <div className="d-flex gap-3 flex-wrap">
          <Link href="/shop" className="btn btn-primary">
            Browse the shop
          </Link>
          <Link href="/search" className="btn btn-outline-dark">
            Search
          </Link>
        </div>
      </div>
    </div>
  )
}
