# Managing the RiderZone catalogue

Everything below happens in **Medusa Admin**: http://localhost:9000/app locally, `/app` on the live backend. You don't need to change any code.

## How a product is structured

| You see in Admin | What it does on the website |
|---|---|
| **Categories** (Products → Categories) | The T-Shirts / Shirts / Pants / Shorts pages. Add more categories or nest subcategories, for example Shirts → Linen Shirts. |
| **Collections** (Products → Collections) | Featured edits on the homepage: The Essentials, The Resort Edit, The Tailoring Edit. |
| **Tags** | `bestseller`, `new`, `trending` decide which homepage section a product appears in. A product can have several. |
| **Options: Size and Colour** | Shared by all products. Each product picks the sizes and colours it comes in. |
| **Variants** | One per size + colour, for example "Navy / M". Each has its own **SKU, price and stock**. |
| **Media** | The product gallery. You can attach photos to specific variants, so choosing "White" shows the white photos. |
| **Price Lists** (Pricing → Price Lists) | Sales. A sale price shows as a discounted price with the original struck through. |
| **Inventory** | Stock per variant. At 0, that size or colour shows as sold out and can't be added to the cart. |

Prices are entered in **rupees including GST**. ₹2,490 means the customer pays ₹2,490.

## Product details (metadata)

Open a product → **Metadata** (the "…" menu → Edit metadata). The storefront reads these keys:

| Key | Example | Shown as |
|---|---|---|
| `fabric` | `100% Supima cotton single jersey, 180 GSM` | Fabric section |
| `care` | `Machine wash cold; Do not bleach; Dry flat in shade` | Care list (separate items with `;`) |
| `specifications` | `Fit: Regular; Neckline: Crew; Origin: Made in India` | Specification table (`Label: value`, separated by `;`) |
| `swatches` | `White:#F5F3EE; Black:#111111; Navy:#1F2A44` | Colour swatch circles (colour name must match the Colour option value) |
| `size_guide` | `tops` or `bottoms` | Which size chart opens from "Size guide" |

## Common tasks

**Add a new product**
1. Go to Products → **Create**.
2. Fill in the title, description and photos.
3. Choose **Size** and **Colour** in the options step, ticking only the sizes and colours you sell. Admin generates one variant per combination.
4. Set each variant's price and SKU.
5. In Organize, pick the category, collection and tags. Set the sales channel to **RiderZone Online Store**.
6. Publish. Then go to Inventory and enter stock for each variant at **RiderZone Warehouse**.
7. Add the metadata keys above.

**Add a new colour**
1. Go to Products → Options → Colour → add the value, for example "Olive".
2. On the product, add Olive to its Colour option. Admin creates the new variants.
3. Add `Olive:#556B2F` to the product's `swatches` metadata.

**Run a sale**
1. Go to Pricing → Price Lists → Create.
2. Choose type **Sale** and optionally set start and end dates.
3. Add products and enter the sale prices.

**Free-shipping threshold or shipping prices**
- Go to Settings → Locations → RiderZone Warehouse → India delivery.
- Standard is ₹149, and free when the cart subtotal is ₹2,999 or more. Express is ₹349.

**GST rates**
- Go to Settings → Tax Regions → India.
- Set the GST rate(s) your accountant confirms. Prices stay as entered (GST-inclusive). The rate only changes how the tax portion is reported on orders.

## Sample data

`npm run backend:seed` creates 13 sample products:
- 24 colour options across them
- 144 variants, a few deliberately sold out so you can see that state
- a "Season Sale" price list.

It is safe to re-run; anything that already exists is skipped.

Sample photos are from Unsplash (free for commercial use). Replace them with RiderZone photography before launch, and delete or edit the sample products as you like.
