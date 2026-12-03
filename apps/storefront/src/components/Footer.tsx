import Link from "next/link"
import { listCategories, listCollections } from "@/services/catalog"
import { site } from "@/content/site"
import { config } from "@/lib/config"

export async function Footer() {
  const [categories, collections] = await Promise.all([
    listCategories(),
    listCollections(),
  ])

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="row g-5">
          <div className="col-lg-4">
            <p className="wordmark" style={{ color: "#fff" }}>
              RiderZone
            </p>
            <p className="mt-3">{site.footer.blurb}</p>
            {config.instagramUrl && (
              <a href={config.instagramUrl} rel="noopener noreferrer" target="_blank">
                Instagram
              </a>
            )}
          </div>
          <nav className="col-6 col-lg-2" aria-labelledby="f-shop">
            <h2 id="f-shop">Shop</h2>
            <ul>
              {categories.map((c) => (
                <li key={c.id}>
                  <Link href={`/shop/${c.handle}`}>{c.name}</Link>
                </li>
              ))}
              <li>
                <Link href="/shop">Everything</Link>
              </li>
            </ul>
          </nav>
          <nav className="col-6 col-lg-3" aria-labelledby="f-coll">
            <h2 id="f-coll">Collections</h2>
            <ul>
              {collections.map((c) => (
                <li key={c.id}>
                  <Link href={`/collections/${c.handle}`}>{c.title}</Link>
                </li>
              ))}
              <li>
                <Link href="/shop?sale=1">Sale</Link>
              </li>
            </ul>
          </nav>
          <nav className="col-6 col-lg-3" aria-labelledby="f-help">
            <h2 id="f-help">Help</h2>
            <ul>
              {site.footer.help.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="site-footer__mark" aria-hidden="true">
          RiderZone
        </div>
      </div>
      <div className="site-footer__base">
        <div className="container d-flex flex-wrap justify-content-between gap-2">
          <span>© {new Date().getFullYear()} RiderZone. Prices include GST.</span>
        </div>
      </div>
    </footer>
  )
}
