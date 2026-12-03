import { Hero } from "@/sections/Hero"
import { ShopByCategory } from "@/sections/ShopByCategory"
import { ProductRail } from "@/sections/ProductRail"
import { FeaturedCollections } from "@/sections/FeaturedCollections"
import { SalePromo } from "@/sections/SalePromo"
import { BrandStory } from "@/sections/BrandStory"
import { Testimonials } from "@/sections/Testimonials"
import { SocialGallery } from "@/sections/SocialGallery"
import { productsWithLabel } from "@/services/search"

export const revalidate = 120

export default async function HomePage() {
  const [newIn, bestsellers, trending] = await Promise.all([
    productsWithLabel("new"),
    productsWithLabel("bestseller"),
    productsWithLabel("trending"),
  ])

  return (
    <>
      <Hero />
      <ProductRail
        id="new-in"
        title="New arrivals"
        intro="The latest additions to the RiderZone wardrobe."
        products={newIn}
        href="/shop?label=new"
        linkLabel="See all new arrivals"
      />
      <ShopByCategory />
      <FeaturedCollections />
      <ProductRail
        id="bestsellers"
        title="Best sellers"
        intro="The pieces customers come back for."
        products={bestsellers}
        href="/shop?label=bestseller"
        linkLabel="See all best sellers"
      />
      <SalePromo />
      <ProductRail
        id="trending"
        title="Trending now"
        products={trending}
        href="/shop?label=trending"
        linkLabel="See what's trending"
        white
      />
      <BrandStory />
      <Testimonials />
      <SocialGallery products={[...newIn, ...bestsellers]} />
    </>
  )
}
