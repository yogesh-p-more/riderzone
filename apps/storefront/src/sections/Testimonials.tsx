import { site } from "@/content/site"

/** Renders nothing until real customer quotes are added in src/content/site.ts. */
export function Testimonials() {
  if (!site.testimonials.length) {
    return null
  }
  return (
    <section className="rz-section rz-section--white" aria-labelledby="testimonials-title">
      <div className="container">
        <div className="section-head">
          <h2 id="testimonials-title">What customers say</h2>
        </div>
        <div className="testimonials">
          {site.testimonials.slice(0, 3).map((t) => (
            <figure key={t.name + t.quote.slice(0, 12)}>
              <blockquote>
                <p>{t.quote}</p>
              </blockquote>
              <figcaption>
                {t.name}
                {t.city ? `, ${t.city}` : ""}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
