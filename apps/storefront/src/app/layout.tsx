import type { Metadata, Viewport } from "next"
import { Bodoni_Moda, Jost } from "next/font/google"
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { config } from "@/lib/config"
import "@/styles/main.scss"

const display = Bodoni_Moda({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  style: ["normal", "italic"],
})

const body = Jost({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(config.baseUrl),
  title: {
    default: "RiderZone | Essential menswear in natural fabrics",
    template: "%s | RiderZone",
  },
  description:
    "Supima cotton tees, Oxford and poplin shirts, selvedge denim and linen shorts, made in India. Free standard delivery over ₹2,999.",
  openGraph: {
    type: "website",
    siteName: "RiderZone",
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = {
  themeColor: "#F7F5F0",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "RiderZone",
    url: config.baseUrl,
    ...(config.instagramUrl ? { sameAs: [config.instagramUrl] } : {}),
  }

  return (
    <html lang="en-IN" className={`${display.variable} ${body.variable}`}>
      <body>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
      </body>
    </html>
  )
}
