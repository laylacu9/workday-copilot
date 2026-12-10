const APP_NAME = "AI Workplace Productivity Assistant";

/** Per-page title, description and share tags. */
export function pageHead(title: string, description: string) {
  const fullTitle = `${title} | ${APP_NAME}`;
  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
