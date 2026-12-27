import { Link } from "react-router-dom";
import { SEOHead, SchemaScript, canonicalUrl } from "@affiliate/seo";
import { brfAssumptions as a, calculateSolar, formatSek } from "@affiliate/solar-calculator";
import { siteConfig } from "@/config/site";
import { factsChecked, sources } from "@/config/sources";
import { ArticleSchema } from "@/components/ArticleSchema";
import { aboutKwh, aboutSek, formatNumber } from "@/components/Estimate";
import { PhotoHero } from "@/components/RoofPhoto";
import { SourceLink } from "@/components/SourceLink";

const headline = "Solceller för BRF 2027: kostnad, IMD, moms och beslut";
const description =
  "Guide för styrelsen: vad solceller kostar för en BRF, vad IMD gör med kalkylen, när momsen får dras av och vem som beslutar.";

/** Same shares as the calculator on /brf. */
const WITH_IMD = 0.75;
const WITHOUT_IMD = 0.45;
const system = (panels: number, selfConsumptionShare: number) =>
  calculateSolar({ roofAreaSqm: panels * a.panelAreaSqm, usableShare: 1 }, { ...a, selfConsumptionShare });

const sizes = [
  { label: "20 kW", panels: 48 },
  { label: "30 kW", panels: 72 },
  { label: "50 kW", panels: 119 },
  { label: "100 kW", panels: 238 },
].map((s) => ({ ...s, without: system(s.panels, WITHOUT_IMD), withImd: system(s.panels, WITH_IMD) }));
const medium = sizes[2];

const cell = "whitespace-nowrap py-3.5 pr-6";

export default function BrfLandingPage() {
  return (
    <>
      <SEOHead
        title="Solceller för BRF 2027: kostnad, IMD och moms | Solkalkylatorn"
        description={description}
        canonical={canonicalUrl(siteConfig.domain, "/brf/guide")}
        ogImage={siteConfig.ogImage}
        ogType="article"
        siteName={siteConfig.name}
      />
      <ArticleSchema headline={headline} description={description} path="/brf/guide" />
      <SchemaScript
        schema={{
          type: "BreadcrumbList",
          items: [
            { name: "Start", url: canonicalUrl(siteConfig.domain, "/") },
            { name: "Solceller för BRF", url: canonicalUrl(siteConfig.domain, "/brf/guide") },
          ],
        }}
      />

      <PhotoHero title="Solceller för er bostadsrättsförening">
        <p className="text-lg">
          Markera föreningens tak och få en första kalkyl att ta med till styrelsen.
        </p>
        <Link to="/brf" className="btn mt-5 w-full sm:w-auto">
          Räkna på vårt tak
        </Link>
      </PhotoHero>

      {/* The answer first */}
      <section id="kort" className="wrap section grid gap-x-20 gap-y-5 lg:grid-cols-[2fr_3fr]">
        <h2 className="heading-2">Kort om solceller för BRF</h2>
        <div className="max-w-[65ch]">
          <ul className="list-disc space-y-3 pl-5">
            <li>
              <strong className="font-semibold">Kostnad:</strong> ungefär {aboutSek(medium.without.grossCost)}{" "}
              inklusive moms för 50 kW.
            </li>
            <li>
              <strong className="font-semibold">Återbetalning:</strong> ungefär{" "}
              {formatNumber(medium.withImd.paybackYears)} år med IMD och {formatNumber(medium.without.paybackYears)} år
              utan, före eventuellt momsavdrag.
            </li>
            <li>
              <strong className="font-semibold">Avdrag:</strong> föreningar får inte grönt avdrag. Momsen kan ibland
              dras av, ofta bara till en del.
            </li>
            <li>
              <strong className="font-semibold">Beslut:</strong> stämman ska besluta om solcellerna är en väsentlig
              förändring av fastigheten.
            </li>
          </ul>
          <p className="mt-5 text-base text-muted-foreground">Uppgifterna kontrollerades {factsChecked.label}.</p>
        </div>
      </section>

      {/* Price table — captures "solceller brf pris", "solceller bostadsrättsförening kostnad" */}
      <section id="priser" className="bg-secondary">
        <div className="wrap section">
          <div className="max-w-5xl">
            <h2 className="heading-2">Vad kostar solceller för en BRF?</h2>
            <p className="mt-4 max-w-[65ch] text-muted-foreground">
              Vi räknar med {formatSek(a.costPerKwp)} per kWp inklusive moms. Som jämförelse anger{" "}
              <SourceLink source={sources.anlaggning} /> ungefär 1 100 000 kr exklusive moms för 100 kW. Större
              anläggningar kostar mindre per kW än små.
            </p>
            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-left text-base">
                <thead>
                  <tr className="border-b border-border">
                    {["Storlek", "Pris inkl. moms", "Besparing utan IMD", "Besparing med IMD", "Paneler", "El per år"].map((h) => (
                      <th key={h} scope="col" className={`${cell} font-semibold`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sizes.map((s) => (
                    <tr key={s.label}>
                      <th scope="row" className={`${cell} font-medium`}>{s.label}</th>
                      <td className={`${cell} font-semibold`}>{aboutSek(s.without.grossCost)}</td>
                      <td className={cell}>{aboutSek(s.without.annualSavings)} per år</td>
                      <td className={cell}>{aboutSek(s.withImd.annualSavings)} per år</td>
                      <td className={cell}>{s.panels} st</td>
                      <td className={cell}>{aboutKwh(s.without.annualKwh)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 max-w-[65ch] text-base text-muted-foreground">
              Uppskattningar för Mellansverige. Vi räknar med {formatNumber(a.electricityPrice)} kr per kWh för el ni
              slipper köpa och {formatNumber(a.sellPrice * 100)} öre för el ni säljer. Med lägre elpris tar det längre
              tid innan anläggningen har betalat sig.
            </p>
          </div>
        </div>
      </section>

      {/* IMD section */}
      <section id="imd" className="wrap section grid gap-x-20 gap-y-5 lg:grid-cols-[2fr_3fr]">
        <h2 className="heading-2">Vad gör IMD med kalkylen?</h2>
        <div className="max-w-[65ch] space-y-4">
          <p>
            IMD betyder individuell mätning och debitering. Föreningen har ett gemensamt elavtal och fakturerar varje
            lägenhet för den el den använder. Medlemmarna delar då på en elnätsavgift i stället för att betala var
            sin.
          </p>
          <p>
            Utan IMD räcker solelen till hissar, tvättstuga, fläktar och belysning, och resten säljs. Med IMD kan den
            användas i lägenheterna också. Vi räknar med att föreningen själv använder {WITH_IMD * 100} % av solelen
            med IMD och {WITHOUT_IMD * 100} % utan. Hur det blir hos er beror på hur mycket el huset använder mitt på
            dagen.
          </p>
        </div>
      </section>

      {/* VAT — captures "momsavdrag solceller brf" */}
      <section id="moms" className="wrap section grid gap-x-20 gap-y-5 pt-0 lg:grid-cols-[2fr_3fr]">
        <h2 className="heading-2">Får en BRF dra av momsen på solceller?</h2>
        <div className="max-w-[65ch] space-y-4">
          <p>
            Ja, för den del av solelen som föreningen säljer i en momspliktig verksamhet, till exempel till ett
            elhandelsföretag. För el som används i bostäderna är avdragsrätten begränsad. Källa:{" "}
            <SourceLink source={sources.brfMoms} />.
          </p>
          <p>
            Hur det blir med IMD beror på hur ni har ordnat elen och i vilken ordning ni bygger. Fråga Skatteverket
            eller er revisor innan ni räknar in avdraget. Kalkylatorn drar av hela momsen när IMD är ikryssat, och
            det är det bästa fallet.
          </p>
        </div>
      </section>

      {/* Battery storage — captures "batterilagring solceller brf", "solceller med batterilagring" */}
      <section id="batterilagring" className="bg-secondary">
        <div className="wrap section grid gap-x-20 gap-y-5 lg:grid-cols-[2fr_3fr]">
          <h2 className="heading-2">Ska föreningen ha batteri också?</h2>
          <div className="max-w-[65ch] space-y-4">
            <p>Ett batteri kan göra nytta på tre sätt. Be installatören räkna på vart och ett för sig:</p>
            <ul className="list-disc space-y-3 pl-5">
              <li>
                <strong className="font-semibold">Mer egen el.</strong> Överskottet från dagen används på kvällen.
              </li>
              <li>
                <strong className="font-semibold">Lägre effekttoppar.</strong> Batteriet hjälper till när hissar,
                laddboxar och värmepumpar går samtidigt. Det ger pengar om ert elnätsavtal har en effektavgift.
              </li>
              <li>
                <strong className="font-semibold">Stödtjänster.</strong> Batteriet kan hjälpa till att hålla elnätet
                i balans mot ersättning. Ersättningen varierar, så räkna inte hem batteriet på den.
              </li>
            </ul>
            <p>Batteri ingår inte i vår kalkyl.</p>
          </div>
        </div>
      </section>

      {/* Process */}
      <section id="beslut" className="wrap section">
        <div className="max-w-3xl">
          <h2 className="heading-2">Så går det till, från idé till beslut</h2>
          <ol className="mt-8 space-y-6">
            {[
              { title: "Gör en första kalkyl", desc: "Markera taket och se storlek, kostnad och besparing med och utan IMD." },
              { title: "Ta in offerter", desc: "Be flera installatörer räkna på samma storlek, så går offerterna att jämföra." },
              { title: "Kontrollera moms och stadgar", desc: "Fråga revisorn om momsen och läs vad stadgarna säger om större förändringar." },
              { title: "Fatta beslut", desc: "Är det en väsentlig förändring av fastigheten beslutar stämman, normalt med enkel majoritet. Ta frågan dit om ni är osäkra." },
              { title: "Installera och följ upp", desc: "Jämför elen ni får med kalkylen efter ett år." },
            ].map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="w-6 shrink-0 text-lg font-semibold">{i + 1}</span>
                <div>
                  <h3 className="text-lg">{s.title}</h3>
                  <p className="mt-0.5 text-muted-foreground">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-base text-muted-foreground">
            Källa om beslut: <SourceLink source={sources.brfBeslut} />.
          </p>
          <Link to="/brf" className="btn mt-8">
            Räkna på vårt tak
          </Link>
          <p className="mt-8">
            Äger du ett eget hus?{" "}
            <Link to="/villa" className="link">
              Läs om solceller för villa
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
