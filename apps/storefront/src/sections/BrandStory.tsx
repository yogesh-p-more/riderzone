import Image from "next/image"
import { site } from "@/content/site"

export function BrandStory() {
  const { story } = site
  return (
    <section className="rz-section" aria-labelledby="story-title">
      <div className="container">
        <div className="story">
          <div className="story__media">
            <Image src={story.image} alt={story.imageAlt} fill sizes="(min-width: 992px) 42vw, 100vw" />
          </div>
          <div>
            <h2 id="story-title">{story.heading}</h2>
            <hr className="rule-gold" />
            <blockquote>
              <p>{story.quote}</p>
            </blockquote>
            <p className="mt-4 text-muted-rz">{story.body}</p>
            <div className="values">
              {story.values.map((v) => (
                <div key={v.title}>
                  <h3>{v.title}</h3>
                  <p>{v.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
