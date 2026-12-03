import Image from "next/image"
import Link from "next/link"
import { categoryNames, listCategories } from "@/services/catalog"
import { listProducts } from "@/services/search"

export async function ShopByCategory() {
  const categories = await listCategories()
  const tiles = await Promise.all(
    categories.map(async (category) => {
      const { products, total } = await listProducts({
        categories: categoryNames(category),
      })
      // Use the second product's photo where possible so the tiles differ from the rails.
      const image = (products[1] ?? products[0])?.image ?? null
      return { category, image, total }
    })
  )

  return (
    <section className="rz-section" aria-labelledby="shop-by-category">
      <div className="container">
        <div className="section-head">
          <h2 id="shop-by-category">Shop by category</h2>
        </div>
        <div className="category-tiles">
          {tiles.map(({ category, image, total }) => (
            <Link key={category.id} href={`/shop/${category.handle}`} className="category-tile">
              <span className="category-tile__media">
                {image && (
                  <Image
                    src={image}
                    alt=""
                    fill
                    sizes="(min-width: 992px) 25vw, 50vw"
                  />
                )}
              </span>
              <span className="category-tile__name">{category.name}</span>
              <span className="category-tile__count">
                {total} {total === 1 ? "style" : "styles"}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
