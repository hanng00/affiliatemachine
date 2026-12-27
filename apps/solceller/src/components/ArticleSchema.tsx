import { canonicalUrl } from "@affiliate/seo";
import { siteConfig } from "@/config/site";
import { factsChecked } from "@/config/sources";

/** Article markup with the site as publisher. The shared schema only knows Person authors. */
export function ArticleSchema({ headline, description, path }: { headline: string; description: string; path: string }) {
  const publisher = {
    "@type": "Organization",
    name: siteConfig.name,
    url: canonicalUrl(siteConfig.domain, "/"),
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    inLanguage: "sv-SE",
    mainEntityOfPage: canonicalUrl(siteConfig.domain, path),
    author: publisher,
    publisher,
    datePublished: "2026-01-15",
    dateModified: factsChecked.iso,
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />;
}
