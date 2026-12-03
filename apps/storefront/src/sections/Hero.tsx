import Image from "next/image"
import Link from "next/link"
import { site } from "@/content/site"

export function Hero() {
  const { hero } = site
  return (
    <section className="hero" aria-labelledby="hero-title">
      <Image src={hero.image} alt={hero.imageAlt} fill priority sizes="100vw" />
      <div className="hero__content">
        <div className="container">
          <div className="hero__copy">
            <p>{hero.headline}</p>
            <div className="hero__actions">
              <Link href="/shop?label=new" className="btn btn-light-rz">
                Shop new arrivals
              </Link>
              <Link href="/shop" className="link-rule">
                Browse everything
              </Link>
            </div>
          </div>
        </div>
        {/*
          The wordmark is set as SVG text stretched to exactly the viewport width
          (textLength), so it spans edge to edge at every screen size. The real
          heading text sits alongside for search engines and screen readers.
        */}
        <h1 id="hero-title" className="hero__wordmark">
          <span className="visually-hidden">RiderZone</span>
          <svg viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
            <text x="4" y="196" textLength="992" lengthAdjust="spacingAndGlyphs">
              RiderZone
            </text>
          </svg>
        </h1>
      </div>
    </section>
  )
}
