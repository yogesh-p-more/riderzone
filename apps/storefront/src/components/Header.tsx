import Link from "next/link"
import { listCategories } from "@/services/catalog"
import { site } from "@/content/site"
import { HeaderControls } from "./HeaderControls"

export type NavLink = { label: string; href: string }

export async function Header() {
  const categories = await listCategories()
  const links: NavLink[] = [
    ...categories.map((c) => ({ label: c.name, href: `/shop/${c.handle}` })),
    { label: "New in", href: "/shop?label=new" },
    { label: "Sale", href: "/shop?sale=1" },
  ]

  return (
    <>
      <a href="#main" className="visually-hidden-focusable">
        Skip to content
      </a>
      <div className="announcement">{site.announcement}</div>
      <header className="site-header">
        <HeaderControls links={links}>
          <Link href="/" className="wordmark" aria-label="RiderZone home">
            RiderZone
          </Link>
        </HeaderControls>
      </header>
    </>
  )
}
