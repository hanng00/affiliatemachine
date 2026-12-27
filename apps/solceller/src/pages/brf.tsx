import { useMemo, useState } from "react";
import { SEOHead, SchemaScript, canonicalUrl } from "@affiliate/seo";
import {
  applyMomsavdrag,
  brfAssumptions,
  calculateSolar,
  formatSek,
  regions,
} from "@affiliate/solar-calculator";
import { siteConfig } from "@/config/site";
import { Estimate, type RegionId } from "@/components/Estimate";
import { Faq } from "@/components/Faq";
import { LeadCapture } from "@/components/LeadCapture";
import { RoofTool } from "@/components/RoofTool";

const USABLE_SHARE = 0.8;

const faqs = [
  {
    question: "Kan en BRF få grönt avdrag?",
    answer:
      "Nej, grönt avdrag gäller bara privatpersoner. Men om föreningen inför IMD (individuell mätning och debitering) och blir momsregistrerad kan ni istället dra av momsen på hela investeringen — det ger en reduktion på 20 %, ofta mer i kronor än grönt avdrag.",
  },
  {
    question: "Vad innebär IMD för solcellsekonomin?",
    answer:
      "Med IMD köper föreningen in all el gemensamt och säljer vidare till medlemmarna. Solelen används direkt i lägenheterna istället för bara gemensam el. Det höjer egenanvändningen från ~40 % till 60–80 %, och föreningen blir momsregistrerad och kan dra av moms på investeringen.",
  },
  {
    question: "Behöver stämman besluta om solceller?",
    answer:
      "Ja, installation av solceller är normalt ett stämmobeslut med enkel majoritet. Styrelsen kan förbereda genom att ta in offerter och presentera en kalkyl — den här sidan ger er ett underlag att visa på stämman.",
  },
  {
    question: "Hur stor anläggning passar en typisk BRF?",
    answer:
      "En medelstor BRF installerar ofta 30–50 kWp (70–115 paneler) till en kostnad av 400 000–750 000 kr. Stora föreningar med mycket takyta kan gå upp till 100 kWp+. Dimensionera efter gemensam elförbrukning och eventuell IMD-plan.",
  },
  {
    question: "Vad händer med överskottselen?",
    answer:
      "Sedan 2026 är skattereduktionen på 60 öre/kWh borta. Överskottsel säljs till spotpris (~50–70 öre/kWh). Därför är det viktigt att dimensionera rätt och maximera egenanvändning. Med batterilagring kan föreningen lagra dagsproduktion och använda kvällstid.",
  },
];

export default function BrfPage() {
  const [roofAreaSqm, setRoofAreaSqm] = useState(0);
  const [regionId, setRegionId] = useState<RegionId>("stockholm");
  const [withImd, setWithImd] = useState(true);

  const region = regions.find((r) => r.id === regionId) ?? regions[2];
  const assumptions = {
    ...brfAssumptions,
    kwhPerKwpYear: region.kwhPerKwpYear,
    selfConsumptionShare: withImd ? 0.75 : 0.45,
  };
  const result = useMemo(
    () => calculateSolar({ roofAreaSqm, usableShare: USABLE_SHARE }, assumptions),
    [roofAreaSqm, region.kwhPerKwpYear, withImd]
  );
  const momsavdrag = withImd ? applyMomsavdrag(result.grossCost) : 0;
  const netCostBrf = result.grossCost - momsavdrag;

  return (
    <>
      <SEOHead
        title="Solceller BRF – kalkyl & offert för bostadsrättsföreningar 2026 | Solkalkylatorn"
        description="Solceller för BRF: rita ert tak och se direkt kostnad, besparing och återbetalning – med och utan IMD och momsavdrag. Få offert och ett kalkylunderlag till stämman. Kostnadsfritt."
        canonical={canonicalUrl(siteConfig.domain, "/brf")}
        ogImage={siteConfig.ogImage}
        siteName={siteConfig.name}
      />
      <SchemaScript
        schema={{
          type: "WebSite",
          name: siteConfig.name,
          url: canonicalUrl(siteConfig.domain, "/brf"),
          description: "Solcellskalkylator för bostadsrättsföreningar (BRF) – rita taket, se besparingen och få offert.",
        }}
      />
      <SchemaScript schema={{ type: "FAQPage", questions: faqs }} />

      <RoofTool
        title="Solceller för BRF – kalkyl och offert"
        placeholder="Sveavägen 44, Stockholm"
        panelCount={(sqm) => calculateSolar({ roofAreaSqm: sqm, usableShare: USABLE_SHARE }, brfAssumptions).panels}
        roofAreaSqm={result.panels > 0 ? roofAreaSqm : 0}
        onAreaChange={setRoofAreaSqm}
        oneSideByDefault={false}
      >
        {(address) => (
          <>
            <Estimate
              result={result}
              electricityPrice={assumptions.electricityPrice}
              selfConsumptionShare={assumptions.selfConsumptionShare}
              priceLabel={withImd ? "Pris efter momsavdrag" : "Investeringskostnad"}
              price={netCostBrf}
              priceNote={withImd ? `${formatSek(result.grossCost)} före avdrag` : undefined}
              regionId={regionId}
              onRegionChange={setRegionId}
              methodHref="#ekonomi"
            />
            <label className="flex min-h-11 cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={withImd}
                onChange={(e) => setWithImd(e.target.checked)}
                className="mt-1 h-5 w-5 accent-foreground"
              />
              <span>
                IMD (individuell mätning)
                <span className="block text-base text-muted-foreground">
                  {withImd ? "75 % egenanvändning och momsavdrag" : "45 % egenanvändning, inget momsavdrag"}
                </span>
              </span>
            </label>
            <LeadCapture
              roofAreaSqm={roofAreaSqm}
              kwp={result.kwp}
              annualSavings={result.annualSavings}
              netCost={netCostBrf}
              region={regionId}
              address={address}
              source="brf"
            />
          </>
        )}
      </RoofTool>

      {/* BRF-specific economics section */}
      <section id="ekonomi" className="bg-secondary">
        <div className="wrap section">
          <div className="max-w-3xl">
            <h2 className="heading-2">
              Ekonomi: Solceller i BRF 2026
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Ska er bostadsrättsförening ta in <strong className="text-foreground">offert på solceller</strong>?
              Börja med en egen kalkyl: rita taket ovan, se kostnad, besparing och återbetalning, och ta sedan in
              jämförbara offerter från installatörer med BRF-erfarenhet. Då blir anbuden lätta att jämföra och ni
              har ett färdigt underlag till stämman.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Spelreglerna har ändrats. Sedan 1 januari 2026 är skattereduktionen på 60 öre/kWh för
              överskottsel borta. Det innebär att <strong className="text-foreground">egenanvändning är allt</strong> —
              den mest lönsamma kilowattimmen är den som aldrig lämnar huset.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="border-t border-foreground pt-4">
                <h3 className="text-lg">Med IMD</h3>
                <ul className="mt-3 space-y-2 text-muted-foreground">
                  <li>60–80 % egenanvändning</li>
                  <li>Momsavdrag (20 % av kostnaden)</li>
                  <li>Medlemmarna slipper fasta nätavgifter</li>
                  <li>Kortare återbetalningstid</li>
                </ul>
              </div>
              <div className="border-t border-foreground pt-4">
                <h3 className="text-lg">Utan IMD</h3>
                <ul className="mt-3 space-y-2 text-muted-foreground">
                  <li>40–50 % egenanvändning</li>
                  <li>Inget momsavdrag</li>
                  <li>Solelen täcker bara gemensam el</li>
                  <li>Enklare att införa (inget stämmobeslut för IMD)</li>
                </ul>
              </div>
            </div>

            <div className="mt-8 border-t border-foreground pt-4">
              <h3 className="text-lg">Typisk BRF-investering 2026</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div>
                  <div className="text-base text-muted-foreground">Anläggning (30 kWp)</div>
                  <div className="text-lg font-semibold">360 000–460 000 kr</div>
                </div>
                <div>
                  <div className="text-base text-muted-foreground">Besparing per år</div>
                  <div className="text-lg font-semibold">50 000–75 000 kr</div>
                </div>
                <div>
                  <div className="text-base text-muted-foreground">Återbetalningstid</div>
                  <div className="text-lg font-semibold">6–9 år</div>
                </div>
              </div>
              <p className="mt-3 text-base text-muted-foreground">
                Källa: Solcellsstockholm.se, Brfpris.se (2026). Pris exkl. moms vid IMD.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Faq title="Vanliga frågor — BRF" questions={faqs} />
    </>
  );
}
