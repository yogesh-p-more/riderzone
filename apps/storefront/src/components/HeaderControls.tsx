"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Menu, Search, X } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import type { NavLink } from "./Header"
import { HeaderBag } from "./HeaderBag"

export function HeaderControls({
  links,
  children,
}: {
  links: NavLink[]
  children: ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)

  // Close overlays on navigation.
  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
  }, [pathname])

  useEffect(() => {
    if (searchOpen) {
      searchInput.current?.focus()
    }
  }, [searchOpen])

  useEffect(() => {
    if (!menuOpen) {
      return
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false)
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [menuOpen])

  // Query-string links (New in, Sale) share /shop, so only plain paths are marked current.
  const current = (href: string) => !href.includes("?") && pathname === href

  return (
    <>
      <div className="container site-header__inner">
        <div className="d-flex align-items-center">
          <button
            type="button"
            className="icon-btn d-lg-none ms-n2"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={22} strokeWidth={1.5} />
          </button>
          <nav className="main-nav d-none d-lg-flex" aria-label="Main">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={current(l.href) ? "page" : undefined}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        {children}

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label={searchOpen ? "Close search" : "Search"}
            aria-expanded={searchOpen}
            aria-controls="header-search"
            onClick={() => setSearchOpen((o) => !o)}
          >
            {searchOpen ? <X size={22} strokeWidth={1.5} /> : <Search size={22} strokeWidth={1.5} />}
          </button>
          <HeaderBag />
        </div>
      </div>

      {searchOpen && (
        <div className="header-search" id="header-search">
          <form
            className="container"
            role="search"
            action="/search"
            onSubmit={(e) => {
              e.preventDefault()
              const q = searchInput.current?.value.trim()
              if (q) {
                router.push(`/search?q=${encodeURIComponent(q)}`)
              }
            }}
          >
            <label htmlFor="site-search" className="visually-hidden">
              Search products
            </label>
            <input
              ref={searchInput}
              id="site-search"
              name="q"
              type="search"
              placeholder="Search shirts, linen, selvedge…"
              autoComplete="off"
              enterKeyHint="search"
            />
          </form>
        </div>
      )}

      {/* Mobile menu: Bootstrap offcanvas styles, React state. */}
      <div
        id="mobile-menu"
        className={`offcanvas offcanvas-start ${menuOpen ? "show" : ""}`}
        style={{ visibility: menuOpen ? "visible" : "hidden" }}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
      >
        <div className="offcanvas-header">
          <span className="wordmark">RiderZone</span>
          <button
            type="button"
            className="btn-close"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
        </div>
        <nav className="offcanvas-body mobile-nav" aria-label="Mobile">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
          <hr className="rule-gold" />
          <Link href="/search" className="small-print" style={{ fontSize: "1rem" }}>
            Search the shop
          </Link>
          <Link href="/wishlist" className="small-print" style={{ fontSize: "1rem" }}>
            Wishlist
          </Link>
        </nav>
      </div>
      {menuOpen && (
        <div className="offcanvas-backdrop fade show" onClick={() => setMenuOpen(false)} />
      )}
    </>
  )
}
