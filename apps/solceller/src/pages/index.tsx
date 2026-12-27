import { useEffect, useMemo, useState } from "react";
import { SEOHead, SchemaScript, canonicalUrl } from "@affiliate/seo";
import { useTrackActivation } from "@affiliate/analytics";
import { calculateSolar, defaultAssumptions, formatSek, regions } from "@affiliate/solar-calculator";
import { siteConfig } from "@/config/site";
import { Estimate, formatNumber, type RegionId } from "@/components/Estimate";
import { Faq } from "@/components/Faq";
import { LeadCapture } from "@/components/LeadCapture";
import { RoofCloseUp } from "@/components/RoofPhoto";
import { RoofTool } from "@/components/RoofTool";

const faqs = [
  {
    question: "Hur räknar kalkylatorn ut min besparing?",
    answer:
      "Vi använder ytan du ritar in på ditt tak och publika antaganden: cirka 0,19 kWp per kvadratmeter användbar takyta, runt 950 kWh per installerad kWp och år för svenska förhållanden, samt elpris och ersättning för såld överskottsel. Resultatet är en uppskattning – den bindande offerten kommer alltid från installatören.",
  },
  {
    question: "Vad är grönt avdrag för solceller?",
    answer:
      "Grönt avdrag är en skattereduktion på 15 % av kostnaden för material och arbete vid installation av solceller, upp till 50 000 kr per person och år. Avdraget dras direkt på fakturan av installatören, så du behöver inte ansöka själv.",
  },
  {
    question: "Hur många solpaneler får plats på mitt tak?",
    answer:
      "Det beror på takets storlek, lutning och skuggning. En modern panel är ungefär 2 m² och cirka 0,42 kWp. Av den yta du ritar räknar vi med att en del går bort för kanter, takfönster och skugga, och dimensionerar i hela paneler.",
  },
  {
    question: "Är beräkningen exakt?",
    answer:
      "Nej, det är en uppskattning för att ge dig en känsla för storleksordningen. Faktisk produktion påverkas av takets väderstreck, lutning, skuggning och din elförbrukning. För ett exakt pris och en detaljerad dimensionering behöver du en offert från en installatör.",
  },
  {
    question: "Kostar det något att använda kalkylatorn?",
    answer:
      "Nej. Kalkylatorn är helt gratis och kräver ingen inloggning. Om du väljer att begära offert via våra länkar kan vi få ersättning från installatören – det kostar dig inget extra.",
  },
];

const steps = [
  {
    show: "photo",
    alt: "Ett hustak sett rakt uppifrån",
    title: "Sök din adress",
    text: "Vi zoomar in på ditt hus på en satellitbild.",
  },
  {
    show: "outline",
    alt: "Samma tak med ena takhalvan markerad",
    title: "Markera taket",
    text: "Vi föreslår ett tak. Blev det fel trycker du på rätt hus, eller drar över taket för att markera det.",
  },
  {
    show: "panels",
    alt: "Samma tak med tio inritade solpaneler",
    title: "Se vad du sparar",
    text: "Paneler, pris, besparing och återbetalningstid. Allt innan du lämnar några uppgifter.",
  },
] as const;

const a = defaultAssumptions;
const kr = (n: number) => `${n.toLocaleString("sv-SE", { minimumFractionDigits: 2 })} kr per kWh`;
const production = regions.map((r) => r.kwhPerKwpYear);

/** Straight from the calculator's own numbers, so the table can't drift from the math. */
const assumptionRows = [
  {
    label: "Elproduktion",
    value: `${formatNumber(Math.min(...production))}–${formatNumber(Math.max(...production))} kWh per kWp och år, beroende på var du bor`,
    source: "Energimyndigheten",
  },
  { label: "Pris för anläggningen", value: `${formatSek(a.costPerKwp)} per kWp`, source: "Vårt antagande" },
  {
    label: "Grönt avdrag",
    value: `${formatNumber(a.greenDeductionRate * 100)} %, högst ${formatSek(a.greenDeductionMaxPerPerson)} per person och år. Vi räknar på två ägare`,
    source: "Skatteverket",
  },
  { label: "El du slipper köpa", value: kr(a.electricityPrice), source: "Vårt antagande" },
  { label: "El du säljer", value: kr(a.sellPrice), source: "Vårt antagande" },
  { label: "Andel el du använder själv", value: `${formatNumber(a.selfConsumptionShare * 100)} %`, source: "Vårt antagande" },
];

export default function HomePage() {
  const [roofAreaSqm, setRoofAreaSqm] = useState(0);
  const [regionId, setRegionId] = useState<RegionId>("mellan");

  const region = regions.find((r) => r.id === regionId) ?? regions[1];
  const result = useMemo(
    () => calculateSolar({ roofAreaSqm }, { ...a, kwhPerKwpYear: region.kwhPerKwpYear }),
    [roofAreaSqm, region.kwhPerKwpYear]
  );

  // Activation = a real estimate exists (roof drawn/found → kWp > 0). Fired once
  // per session; magnitude = the annual saving the visitor sees.
  const trackActivation = useTrackActivation("roof_estimated");
  useEffect(() => {
    if (result.kwp > 0) trackActivation(result.annualSavings);
  }, [result.kwp, result.annualSavings, trackActivation]);

  const { contact } = siteConfig;

  return (
    <>
      <SEOHead
        title={siteConfig.title}
        description={siteConfig.description}
        canonical={canonicalUrl(siteConfig.domain, "/")}
        ogImage={siteConfig.ogImage}
        siteName={siteConfig.name}
      />
      <SchemaScript
        schema={{
          type: "WebSite",
          name: siteConfig.name,
          url: canonicalUrl(siteConfig.domain, "/"),
          description: siteConfig.description,
        }}
      />
      <SchemaScript schema={{ type: "FAQPage", questions: faqs }} />

      <RoofTool
        title="Rita solceller på taket och se vad du sparar"
        placeholder="Storgatan 12, Linköping"
        panelCount={(sqm) => calculateSolar({ roofAreaSqm: sqm }).panels}
        roofAreaSqm={result.panels > 0 ? roofAreaSqm : 0}
        onAreaChange={setRoofAreaSqm}
        oneSideByDefault
      >
        {(address) => (
          <>
            <Estimate
              result={result}
              electricityPrice={a.electricityPrice}
              selfConsumptionShare={a.selfConsumptionShare}
              priceLabel="Pris efter grönt avdrag"
              price={result.netCost}
              priceNote={`${formatSek(result.grossCost)} före avdrag`}
              regionId={regionId}
              onRegionChange={setRegionId}
              methodHref="#sa-raknar-vi"
            />
            <LeadCapture
              roofAreaSqm={roofAreaSqm}
              kwp={result.kwp}
              annualSavings={result.annualSavings}
              netCost={result.netCost}
              region={regionId}
              address={address}
              source="villa"
            />
          </>
        )}
      </RoofTool>

      <section id="sa-funkar-det" className="wrap section">
        <h2 className="heading-2">Rita solceller på ditt tak – så funkar det</h2>
        <ol className="mt-8 grid gap-9 md:mt-12 md:grid-cols-3 md:gap-8">
          {steps.map((s, i) => (
            <li key={s.title}>
              <RoofCloseUp show={s.show} alt={s.alt} />
              <h3 className="mt-3.5 text-[1.3125rem]">
                {i + 1}. {s.title}
              </h3>
              <p className="mt-1 max-w-[36ch] text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="sa-raknar-vi" className="bg-secondary">
        <div className="wrap section grid gap-x-20 gap-y-7 lg:grid-cols-[2fr_3fr]">
          <div>
            <h2 className="heading-2">Så räknar vi</h2>
            <p className="mt-4 max-w-[42ch] text-muted-foreground">
              Kalkylen bygger på taket du markerar och siffrorna här. Vi räknar på ena sidan av taket, den som
              ligger mest åt söder, om du inte väljer hela. Vi antar att 70 % av den ytan går att använda, och
              räknar bara med hela paneler.
            </p>
          </div>
          <table className="w-full text-left align-top text-base md:text-[1.0625rem]">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="w-[38%] py-3.5 pr-4 font-semibold">Vi räknar med</th>
                <th scope="col" className="py-3.5 font-semibold">Värde och källa</th>
              </tr>
            </thead>
            <tbody>
              {assumptionRows.map((r) => (
                <tr key={r.label} className="border-b border-border align-top">
                  <th scope="row" className="py-3.5 pr-4 font-normal">{r.label}</th>
                  <td className="py-3.5">
                    <span className="block font-semibold">{r.value}</span>
                    <span className="text-muted-foreground">{r.source}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Rita på tak — owns "rita solceller på tak" intent vs municipal solkartor */}
      <section className="wrap section grid gap-x-20 gap-y-5 lg:grid-cols-[2fr_3fr]">
        <h2 className="heading-2">Rita solceller på tak – direkt på kartan</h2>
        <div className="max-w-[65ch] space-y-4">
          <p>
            Många kommuner har en solkarta som visar hur mycket solen strålar på taket, men inte vad en
            anläggning faktiskt kostar eller sparar dig. Här gör du tvärtom: du ritar in solcellerna på ditt
            eget tak på en satellitkarta, och vi räknar direkt fram antal paneler, installerad effekt (kWp),
            årsproduktion, besparing och återbetalningstid – inklusive grönt avdrag. Inga proffsprogram, ingen
            inloggning och inget pris att betala.
          </p>
          <p>
            Äger du en villa?{" "}
            <a href="/villa" className="link">Se solceller för villa och grönt avdrag</a>. Driver du en
            bostadsrättsförening? Då gäller andra förutsättningar – momsavdrag, IMD och stordriftsfördelar.{" "}
            <a href="/brf" className="link">Rita taket och få en BRF-kalkyl och offert</a>.
          </p>
        </div>
      </section>

      {/* Grönt avdrag explainer — captures informational intent */}
      <section id="gront-avdrag" className="wrap section grid gap-x-20 gap-y-5 pt-0 lg:grid-cols-[2fr_3fr]">
        <h2 className="heading-2">Grönt avdrag för solceller 2026</h2>
        <div className="max-w-[65ch] space-y-4">
          <p>
            Vid installation av solceller får du grönt avdrag – en skattereduktion på 15 % av kostnaden för
            material och arbete. Avdraget är på upp till 50 000 kr per person och år och dras direkt på fakturan
            av installatören, precis som ROT- och RUT-avdrag. Bor ni två som äger huset tillsammans kan ni dela
            på avdraget.
          </p>
          <p>
            En typisk villainstallation på 8–10 kWp kostar runt 17 000 kr per kWp. Efter grönt avdrag landar
            priset normalt en bra bit lägre, och med dagens elpriser brukar återbetalningstiden hamna runt 8–12
            år – varefter elen i praktiken är gratis under panelernas resterande livslängd på 25–30 år. Använd
            kalkylatorn ovan för en uppskattning för just ditt tak.
          </p>
        </div>
      </section>

      <section id="om" className="bg-secondary">
        <div className="wrap section grid gap-x-20 gap-y-5 lg:grid-cols-[2fr_3fr]">
          <h2 className="heading-2">Vi säljer inga solceller</h2>
          <div className="flex max-w-[65ch] items-start gap-5">
            {contact?.photo && (
              <img src={contact.photo} alt={contact.name} width={96} height={96} loading="lazy" className="h-24 w-24 rounded object-cover" />
            )}
            <div className="space-y-4">
              <p>
                {siteConfig.name} är en kalkylator, inte en installatör. Begär du offert via oss kan vi få
                ersättning från installatören. Det kostar dig inget extra.
              </p>
              <p>
                Vill du gå vidare läser {contact?.name ?? "vi"} din kalkyl och svarar personligen
                {contact && ` inom ${contact.replyWithin}`}. Dina uppgifter används bara för den förfrågan och
                raderas efter 90 dagar.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Faq title="Vanliga frågor" questions={faqs} />
    </>
  );
}
