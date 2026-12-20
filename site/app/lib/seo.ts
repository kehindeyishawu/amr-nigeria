export const SITE_URL = "https://amr.yishawu.workers.dev";
export const SITE_NAME = "Antibiotic resistance in Nigeria";

export const PAGES = ["/", "/resistance", "/trends", "/comparison", "/gaps", "/methods"];

/** Title, description and sharing tags for one page. */
export function pageMeta(title: string, description: string, path: string) {
  const fullTitle = path === "/" ? title : `${title} | ${SITE_NAME}`;
  const url = SITE_URL + path;
  return [
    { title: fullTitle },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: `${SITE_URL}/og.png` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    {
      property: "og:image:alt",
      content: "A round plate of 100 dots, 55 of them violet: the share of E. coli that resisted.",
    },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}
