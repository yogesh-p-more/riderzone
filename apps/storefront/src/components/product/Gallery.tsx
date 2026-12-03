"use client"

import Image from "next/image"
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut } from "lucide-react"
import { useEffect, useRef, useState, type PointerEvent } from "react"

type Props = {
  images: string[]
  title: string
  /** Shown in alt text, e.g. "Navy". */
  colour: string
}

/**
 * Product photos: main image with click-to-zoom (pans with the pointer),
 * thumbnails, and a full-screen viewer. Re-mounted (keyed) when the colour
 * changes, so it always starts on that colour's first photo.
 */
export function Gallery({ images, title, colour }: Props) {
  const [index, setIndex] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const [origin, setOrigin] = useState("50% 50%")
  const dialog = useRef<HTMLDialogElement>(null)
  const count = images.length
  const current = images[index]
  const alt = (i: number) =>
    `${title}${colour ? ` in ${colour}` : ""}, photo ${i + 1} of ${count}`

  const go = (step: number) => {
    setZoomed(false)
    setIndex((i) => (i + step + count) % count)
  }

  const pan = (e: PointerEvent<HTMLDivElement>) => {
    if (!zoomed) {
      return
    }
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 100
    const y = ((e.clientY - r.top) / r.height) * 100
    setOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`)
  }

  useEffect(() => {
    const d = dialog.current
    if (!d) {
      return
    }
    const onKey = (e: KeyboardEvent) => {
      if (!d.open) {
        return
      }
      if (e.key === "ArrowRight") {
        go(1)
      } else if (e.key === "ArrowLeft") {
        go(-1)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count])

  if (!count) {
    return <div className="gallery-main gallery-main--empty" aria-hidden="true" />
  }

  return (
    <div className="pdp-gallery">
      <div
        className={`gallery-main ${zoomed ? "is-zoomed" : ""}`}
        onPointerMove={pan}
        onPointerLeave={() => setZoomed(false)}
      >
        <button
          type="button"
          className="gallery-main__zoom-hit"
          aria-label={zoomed ? "Zoom out" : "Zoom in"}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            setOrigin(
              `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}% ${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`
            )
            setZoomed((z) => !z)
          }}
        />
        <Image
          key={current}
          src={current}
          alt={alt(index)}
          fill
          priority={index === 0}
          sizes="(min-width: 992px) 58vw, 100vw"
          style={{ transformOrigin: origin }}
        />
        <div className="gallery-main__tools">
          <span className="gallery-main__hint" aria-hidden="true">
            {zoomed ? <ZoomOut size={16} strokeWidth={1.5} /> : <ZoomIn size={16} strokeWidth={1.5} />}
          </span>
          <button
            type="button"
            className="gallery-tool"
            aria-label="View full screen"
            onClick={() => {
              setZoomed(false)
              dialog.current?.showModal()
            }}
          >
            <Expand size={18} strokeWidth={1.5} />
          </button>
        </div>
        {count > 1 && (
          <>
            <button type="button" className="gallery-step gallery-step--prev" aria-label="Previous photo" onClick={() => go(-1)}>
              <ChevronLeft size={22} strokeWidth={1.5} />
            </button>
            <button type="button" className="gallery-step gallery-step--next" aria-label="Next photo" onClick={() => go(1)}>
              <ChevronRight size={22} strokeWidth={1.5} />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <ul className="gallery-thumbs" aria-label="Photos">
          {images.map((url, i) => (
            <li key={url}>
              <button
                type="button"
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                onClick={() => {
                  setZoomed(false)
                  setIndex(i)
                }}
              >
                <Image src={url} alt="" fill sizes="96px" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog ref={dialog} className="lightbox" aria-label={`${title} photos`}>
        <button
          type="button"
          className="lightbox__close"
          aria-label="Close full screen"
          onClick={() => dialog.current?.close()}
        >
          <X size={24} strokeWidth={1.5} />
        </button>
        <div className="lightbox__stage">
          <Image src={current} alt={alt(index)} fill sizes="100vw" />
        </div>
        {count > 1 && (
          <div className="lightbox__nav">
            <button type="button" aria-label="Previous photo" onClick={() => go(-1)}>
              <ChevronLeft size={26} strokeWidth={1.5} />
            </button>
            <span>
              {index + 1} / {count}
            </span>
            <button type="button" aria-label="Next photo" onClick={() => go(1)}>
              <ChevronRight size={26} strokeWidth={1.5} />
            </button>
          </div>
        )}
      </dialog>
    </div>
  )
}
