import { Link } from "react-router-dom";
import { SEOHead } from "@affiliate/seo";
import { siteConfig } from "@/config/site";
import { PhotoHero } from "@/components/RoofPhoto";

export default function NotFoundPage() {
  return (
    <>
      <SEOHead
        title={`Sidan finns inte | ${siteConfig.name}`}
        description="Sidan du sökte finns inte."
        siteName={siteConfig.name}
        noIndex
      />
      <PhotoHero title="Sidan finns inte">
        <p className="text-lg">Adressen kan vara felskriven, eller så har sidan tagits bort.</p>
        <Link to="/" className="btn mt-5 w-full sm:w-auto">
          Till solcellskalkylatorn
        </Link>
      </PhotoHero>
    </>
  );
}
