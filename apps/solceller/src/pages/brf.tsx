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
import { sources } from "@/config/sources";
import { Estimate, formatNumber, krPerKwh, type RegionId } from "@/components/Estimate";
import { Faq } from "@/components/Faq";
import { SourceLink } from "@/components/SourceLink";
import { LeadCapture } from "@/components/LeadCapture";
import { RoofTool } from "@/components/RoofTool";

const USABLE_SHARE = 0.8;

const faqs = [
  {
    question: "Kan en BRF få grönt avdrag för solceller?",
    answer:
      "Nej, grönt avdrag är en skattereduktion för privatpersoner. En förening kan i stället ha rätt att dra av moms, om den säljer el i en momspliktig verksamhet. Avdraget gäller den del av anläggningen som hör till försäljningen.",
  },
  {
    question: "Vad betyder IMD för kalkylen?",
    answer:
      "IMD är individuell mätning och debitering: föreningen köper in elen gemensamt och fakturerar varje lägenhet för det den använder. Då kan solelen användas även i lägenheterna och inte bara till hissar, tvättstuga och belysning. Vi räknar med att föreningen själv använder 75 % av solelen med IMD och 45 % utan. Båda är våra antaganden.",
  },
  {
    question: "Får föreningen dra av momsen på solcellerna?",
    answer:
      "Ibland, och ofta bara för en del. Skatteverket medger avdrag för den del av solelen som säljs i en momspliktig verksamhet, till exempel till ett elhandelsföretag. För el som används i bostäderna är avdragsrätten begränsad. Fråga Skatteverket eller föreningens revisor innan ni räknar med avdraget.",
  },
  {
    question: "Måste stämman besluta om solceller?",
    answer:
      "Ofta, men inte alltid. Styrelsen beslutar om löpande förvaltning och underhåll. Räknas solcellerna som en väsentlig förändring av fastigheten ska stämman besluta, normalt med enkel majoritet. Läs stadgarna, och ta frågan till stämman om ni är osäkra.",
  },
  {
    question: "Vad händer med elen vi inte använder?",
    answer:
      "Överskottet säljs till ett elhandelsföretag. Såld el ger mindre än vad det kostar att köpa el, så kalkylen blir bättre ju mer av solelen föreningen använder själv. Skattereduktionen på 60 öre per kWh för såld el togs bort den 1 januari 2026.",
  },
];

/** The two cases side by side, before any momsavdrag, from the calculator's own numbers. */
const paybackYears = (selfConsumptionShare: number) =>
  formatNumber(calculateSolar({ roofAreaSqm: 200 }, { ...brfAssumptions, selfConsumptionShare }).paybackYears);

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
        title="Solceller BRF – kalkyl och offert för föreningen | Solkalkylatorn"
        description="Markera föreningens tak på kartan och se kostnad, besparing och återbetalningstid, med och utan IMD. Ett första underlag till styrelsen. Gratis."
        canonical={canonicalUrl(siteConfig.domain, "/brf")}
        ogImage={siteConfig.ogImage}
        siteName={siteConfig.name}
      />
      <SchemaScript
        schema={{
          type: "BreadcrumbList",
          items: [
            { name: "Start", url: canonicalUrl(siteConfig.domain, "/") },
            { name: "Kalkyl för BRF", url: canonicalUrl(siteConfig.domain, "/brf") },
          ],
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
        {(address, roofsCounted) => (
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
                  {withImd ? "Vi räknar med 75 % egen användning och fullt momsavdrag" : "Vi räknar med 45 % egen användning och inget momsavdrag"}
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
              roofsCounted={roofsCounted}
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
              Så räknar vi på solceller för en BRF
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Vi räknar med {formatSek(brfAssumptions.costPerKwp)} per kWp inklusive moms. Som jämförelse anger{" "}
              <SourceLink source={sources.anlaggning} /> ungefär 1 100 000 kr exklusive moms för 100 kW. El ni
              slipper köpa är värd {krPerKwh(brfAssumptions.electricityPrice)} i kalkylen och el ni säljer{" "}
              {formatNumber(brfAssumptions.sellPrice * 100)} öre. Elpriserna är våra antaganden.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Det som påverkar resultatet mest är hur stor del av solelen ni{" "}
              <strong className="text-foreground">använder själva</strong>. Där gör IMD, individuell mätning och
              debitering, stor skillnad.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="border-t border-foreground pt-4">
                <h3 className="text-lg">Med IMD</h3>
                <ul className="mt-3 space-y-2 text-muted-foreground">
                  <li>Solelen används även i lägenheterna</li>
                  <li>Vi räknar med 75 % egen användning</li>
                  <li>Återbetalning på ungefär {paybackYears(0.75)} år före momsavdrag</li>
                  <li>Föreningen blir momspliktig för elen</li>
                </ul>
              </div>
              <div className="border-t border-foreground pt-4">
                <h3 className="text-lg">Utan IMD</h3>
                <ul className="mt-3 space-y-2 text-muted-foreground">
                  <li>Solelen täcker bara den gemensamma elen</li>
                  <li>Vi räknar med 45 % egen användning</li>
                  <li>Återbetalning på ungefär {paybackYears(0.45)} år</li>
                  <li>Inga nya elavtal för medlemmarna</li>
                </ul>
              </div>
            </div>

            <div className="mt-8 border-t border-foreground pt-4">
              <h3 className="text-lg">Räkna försiktigt med momsavdraget</h3>
              <p className="mt-3 text-muted-foreground">
                Med IMD ikryssat drar kalkylatorn av hela momsen. Det är det bästa fallet. Enligt{" "}
                <SourceLink source={sources.brfMoms} /> gäller avdraget den del av solelen som säljs i en
                momspliktig verksamhet, och det är begränsat för el till bostäder. Stäm av med revisorn innan
                siffran går till stämman.
              </p>
              <p className="mt-3">
                <a href="/brf/guide" className="link">Läs guiden om solceller för BRF</a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <Faq title="Vanliga frågor från föreningar" questions={faqs} />
    </>
  );
}
