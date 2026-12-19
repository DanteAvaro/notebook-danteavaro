import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { simplifySlug } from "./quartz/util/path"
import type { Root } from "hast"
import type { VFile } from "vfile"

const config = await loadQuartzConfig()

function formatDate(value: unknown): string | undefined {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10)
  }

  if (typeof value === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }

  return undefined
}

config.plugins.transformers.push({
  name: "AcademicStructuredData",

  htmlPlugins() {
    return [
      () => (tree: Root, file: VFile) => {
        const fm = file.data.frontmatter as
          Record<string, unknown> | undefined

        if (!fm || !fm.author || !fm.title) return

        const slug = file.data.slug
        const baseUrl = config.configuration.baseUrl

        const url = slug && baseUrl
          ? `https://${baseUrl}/${encodeURI(simplifySlug(slug)).replace(/^\/+/, "")}`
          : undefined

        const schema = {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: fm.title,
          author: {
            "@type": "Person",
            name: fm.author
          },
          description: fm.description,
          inLanguage: fm.lang ?? fm.language,
          genre: fm.type,
          creativeWorkStatus: fm.status,
          keywords: fm.tags,
          datePublished: formatDate(fm.published ?? fm.date),
          dateModified: formatDate(fm.modified),
          url: url
        }

        const json = JSON.stringify(schema)
          .replace(/</g, "\\u003c")

        tree.children.unshift({
          type: "element",
          tagName: "script",
          properties: {
            type: "application/ld+json"
          },
          children: [
            {
              type: "text",
              value: json
            }
          ]
        })
      }
    ]
  }
})

export default config
export const layout = await loadQuartzLayout()