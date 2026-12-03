import { readFileSync } from "node:fs"
import path from "node:path"

/**
 * Della brand theme for Medusa Admin, applied through the `admin.vite` hook
 * in medusa-config.ts. It only adds a stylesheet, fonts and a page title to
 * the admin's HTML; Medusa's own code is untouched.
 *
 * To change colours or the logo, edit theme.css / replace della-logo.png and
 * restart the backend.
 */
const dir = path.join(process.cwd(), "admin-theme")

function themeCss(): string {
  const logo = readFileSync(path.join(dir, "della-logo.png")).toString("base64")
  return readFileSync(path.join(dir, "theme.css"), "utf8").replaceAll(
    "__DELLA_LOGO__",
    `data:image/png;base64,${logo}`
  )
}

const FONTS =
  "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600&display=swap"

export function dellaAdminTheme() {
  return {
    name: "della-admin-theme",
    transformIndexHtml(html: string) {
      return {
        html: html.replace(/<title>[^<]*<\/title>/, "<title>Della Admin</title>"),
        tags: [
          {
            tag: "link",
            attrs: { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
            injectTo: "head" as const,
          },
          { tag: "link", attrs: { rel: "stylesheet", href: FONTS }, injectTo: "head" as const },
          // Last in <head> so it wins over Medusa's own styles.
          { tag: "style", children: themeCss(), injectTo: "head" as const },
          // Hides menu links employees can't use (enforcement is on the backend).
          {
            tag: "script",
            children: readFileSync(path.join(dir, "employee-nav.js"), "utf8"),
            injectTo: "body" as const,
          },
        ],
      }
    },
  }
}
