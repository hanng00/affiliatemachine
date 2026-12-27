import { useEffect, useMemo, useState } from "react";
import { SEOHead, SchemaScript, canonicalUrl } from "@affiliate/seo";
import { useTrackActivation } from "@affiliate/analytics";
import { calculateSolar, defaultAssumptions, formatSek, regions } from "@affiliate/solar-calculator";
import { siteConfig } from "@/config/site";
import { sources } from "@/config/sources";
import { aboutSek, Estimate, formatNumber, type RegionId } from "@/components/Estimate";
import { Faq } from "@/components/Faq";
import { LeadCapture } from "@/components/LeadCapture";
import { RoofCloseUp } from "@/components/RoofPhoto";
import { RoofTool } from "@/components/RoofTool";
import { SourceLink } from "@/components/SourceLink";

const faqs = [
  {
    question: "Hur räknar kalkylatorn ut min besparing?",
    answer:
      "Vi mäter takytan du markerar, ser hur många hela paneler som får plats och räknar ut hur mycket el de ger där du bor. Elen du använder själv värderas till vad du slipper betala, och resten till vad du får när du säljer den. Alla antaganden står under Så räknar vi.",
  },
  {
    question: "Vad är grönt avdrag för solceller?",
    answer:
      "Grönt avdrag är en skattereduktion på 15 % av kostnaden för arbete och material när du installerar solceller. Du kan få högst 50 000 kr per person och år. Installatören drar normalt av summan på fakturan och begär pengarna från Skatteverket.",
  },
  {
    question: "Hur många solpaneler får plats på mitt tak?",
    answer:
      "Räkna med ungefär 2 kvadratmeter per panel. Vi antar att 70 % av den markerade ytan går att använda, eftersom kanter, takfönster och skorsten tar plats. På 60 kvadratmeter tak får det plats 21 paneler, ungefär 8,8 kWp.",
  },
  {
    question: "Hur säker är beräkningen?",
    answer:
      "Det är en uppskattning som visar storleksordningen. Takets väderstreck, lutning och skugga påverkar hur mycket el du får, och elpriset och din egen användning påverkar vad den är värd. Priset får du först i en offert från en installatör.",
  },
  {
    question: "Kostar det något att använda kalkylatorn?",
    answer:
      "Nej. Den är gratis och kräver ingen inloggning. Begär du offert via oss kan vi få ersättning från installatören. Det kostar dig inget extra.",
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
/** 24 panels, about 10 kWp: the worked example under grönt avdrag. */
const example = calculateSolar({ roofAreaSqm: 24 * a.panelAreaSqm, usableShare: 1 });
const production = regions.map((r) => r.kwhPerKwpYear);

/** Straight from the calculator's own numbers, so the table can't drift from the math. */
const assumptionRows = [
  {
    label: "Elproduktion",
    value: `${formatNumber(Math.min(...production))}–${formatNumber(Math.max(...production))} kWh per kWp och år, beroende på var du bor`,
    source: sources.anlaggning,
  },
  { label: "Pris för anläggningen", value: `${formatSek(a.costPerKwp)} per kWp`, source: "Vårt antagande" },
  {
    label: "Grönt avdrag",
    value: `${formatNumber(a.greenDeductionRate * 100)} %, högst ${formatSek(a.greenDeductionMaxPerPerson)} per person och år. Vi räknar på två ägare`,
    source: sources.gronTeknik,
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
                    <span className="text-muted-foreground">
                      {typeof r.source === "string" ? r.source : <SourceLink source={r.source} />}
                    </span>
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
            {siteConfig.name} är en gratis solcellskalkylator för svenska tak. Du söker din adress, markerar
            taket på en satellitbild och ser hur många paneler som får plats, hur mycket el de ger, vad de kostar
            efter grönt avdrag och hur lång tid det tar innan de har betalat sig.
          </p>
          <p>
            Många kommuner har en solkarta som visar hur mycket sol taket får. Den svarar sällan på vad en
            anläggning kostar eller sparar. Det gör vi här, utan att du behöver lämna några uppgifter.
          </p>
          <p>
            Äger du huset själv? Läs mer om <a href="/villa" className="link">solceller för villa</a>. Sitter du i
            en styrelse? Då gäller andra regler, och ni har en egen{" "}
            <a href="/brf" className="link">kalkyl för BRF</a>.
          </p>
        </div>
      </section>

      {/* Grönt avdrag explainer — captures informational intent */}
      <section id="gront-avdrag" className="wrap section grid gap-x-20 gap-y-5 pt-0 lg:grid-cols-[2fr_3fr]">
        <h2 className="heading-2">Grönt avdrag för solceller 2027</h2>
        <div className="max-w-[65ch] space-y-4">
          <p>
            Grönt avdrag sänker kostnaden för solceller med 15 % på arbete och material. Du kan få högst 50 000 kr
            per person och år. Äger ni huset tillsammans kan ni dela på avdraget. Installatören drar normalt av
            det på fakturan. Källa: <SourceLink source={sources.gronTeknik} />.
          </p>
          <p>
            Ett exempel: {example.panels} paneler på ungefär {Math.round(example.kwp)} kWp kostar i vår kalkyl{" "}
            {aboutSek(example.grossCost)}. Grönt avdrag blir {aboutSek(example.greenDeduction)}, så du betalar{" "}
            {aboutSek(example.netCost)}. I Mellansverige tar det ungefär{" "}
            {formatNumber(example.paybackYears)} år innan anläggningen har betalat sig med våra antaganden.
          </p>
          <p>
            <a href="/villa#priser" className="link">Se pris för fler storlekar</a>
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
