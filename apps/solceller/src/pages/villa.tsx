import { Link } from "react-router-dom";
import { SEOHead, SchemaScript, canonicalUrl } from "@affiliate/seo";
import { calculateSolar, defaultAssumptions as a, formatSek, regions } from "@affiliate/solar-calculator";
import { siteConfig } from "@/config/site";
import { factsChecked, sources } from "@/config/sources";
import { ArticleSchema } from "@/components/ArticleSchema";
import { aboutKwh, aboutSek, formatNumber, krPerKwh } from "@/components/Estimate";
import { Faq } from "@/components/Faq";
import { PhotoHero } from "@/components/RoofPhoto";
import { SourceLink } from "@/components/SourceLink";

const headline = "Solceller för villa 2027: pris, grönt avdrag och återbetalning";
const description =
  "Vad kostar solceller till villan 2027, och när har de betalat sig? Pris för 5–15 kW, grönt avdrag på 15 % och en kalkyl för ditt eget tak.";

/** Everything below comes from the calculator, so the page and the tool never disagree. */
const system = (panels: number, assumptions = a) =>
  calculateSolar({ roofAreaSqm: panels * a.panelAreaSqm, usableShare: 1 }, assumptions);

const sizes = [
  { label: "5 kW", ...system(12) },
  { label: "8 kW", ...system(19) },
  { label: "10 kW", ...system(24) },
  { label: "15 kW", ...system(36) },
];
const typical = sizes[2];

const higher = { electricityPrice: 2, sellPrice: 0.7 };
const payback = regions.map((r) => {
  const local = { ...a, kwhPerKwpYear: r.kwhPerKwpYear };
  return {
    label: r.label,
    ours: system(24, local).paybackYears,
    higher: system(24, { ...local, ...higher }).paybackYears,
  };
});
const allYears = payback.flatMap((p) => [p.ours, p.higher]);
const paybackRange = `${Math.floor(Math.min(...allYears))}–${Math.ceil(Math.max(...allYears))} år`;

const faqs = [
  {
    question: "Vad kostar solceller för en villa?",
    answer: `En anläggning på 10 kW kostar ungefär ${aboutSek(typical.grossCost)} före och ${aboutSek(typical.netCost)} efter grönt avdrag, om man räknar med ${formatSek(a.costPerKwp)} per kWp inklusive moms och installation. Större anläggningar brukar kosta mindre per kW.`,
  },
  {
    question: "Lönar sig solceller 2027?",
    answer: `Det beror på elpriset, var du bor och hur mycket av solelen du använder själv. I våra räkneexempel tar det ${paybackRange} innan anläggningen har betalat sig. Den blir mer lönsam ju mer av elen du använder själv.`,
  },
  {
    question: "Hur mycket el ger 10 kW solceller?",
    answer: `Ungefär ${aboutKwh(typical.annualKwh)} per år i Mellansverige. Energimyndigheten anger 800–1 100 kWh per kW och år för ett tak mot söder utan skugga. Mot öster eller väster blir det mindre.`,
  },
  {
    question: "Vem kan få grönt avdrag för solceller?",
    answer:
      "Du ska ha fyllt 18 år senast vid årets slut och äga bostaden när arbetet utförs. Företaget som installerar ska vara godkänt för F-skatt. Avdraget är 15 % av kostnaden för arbete och material, högst 50 000 kr per person och år.",
  },
];

const cell = "whitespace-nowrap py-3.5 pr-6";

export default function VillaLandingPage() {
  return (
    <>
      <SEOHead
        title="Solceller villa 2027: pris och återbetalning | Solkalkylatorn"
        description={description}
        canonical={canonicalUrl(siteConfig.domain, "/villa")}
        ogImage={siteConfig.ogImage}
        ogType="article"
        siteName={siteConfig.name}
      />
      <ArticleSchema headline={headline} description={description} path="/villa" />
      <SchemaScript
        schema={{
          type: "BreadcrumbList",
          items: [
            { name: "Start", url: canonicalUrl(siteConfig.domain, "/") },
            { name: "Solceller för villa", url: canonicalUrl(siteConfig.domain, "/villa") },
          ],
        }}
      />
      <SchemaScript schema={{ type: "FAQPage", questions: faqs }} />

      <PhotoHero title="Solceller för din villa">
        <p className="text-lg">
          Sök din adress, markera taket och se vad solceller kostar och sparar på just ditt hus.
        </p>
        <Link to="/" className="btn mt-5 w-full sm:w-auto">
          Räkna på mitt tak
        </Link>
      </PhotoHero>

      {/* The answer first */}
      <section id="kort" className="wrap section grid gap-x-20 gap-y-5 lg:grid-cols-[2fr_3fr]">
        <h2 className="heading-2">Kort om solceller på villan</h2>
        <div className="max-w-[65ch]">
          <ul className="list-disc space-y-3 pl-5">
            <li>
              <strong className="font-semibold">Pris:</strong> ungefär {aboutSek(typical.netCost)} för 10 kW efter
              grönt avdrag.
            </li>
            <li>
              <strong className="font-semibold">El:</strong> ungefär {aboutKwh(typical.annualKwh)} per år från{" "}
              {typical.panels} paneler i Mellansverige.
            </li>
            <li>
              <strong className="font-semibold">Återbetalning:</strong> {paybackRange} i våra räkneexempel, beroende
              på elpris och var du bor.
            </li>
            <li>
              <strong className="font-semibold">Grönt avdrag:</strong> 15 % av kostnaden, högst 50 000 kr per person
              och år.
            </li>
          </ul>
          <p className="mt-5 text-base text-muted-foreground">Uppgifterna kontrollerades {factsChecked.label}.</p>
        </div>
      </section>

      {/* Price table — captures "vad kostar solceller", "solceller pris", "solceller 10 kw pris" */}
      <section id="priser" className="bg-secondary">
        <div className="wrap section">
          <div className="max-w-5xl">
            <h2 className="heading-2">Vad kostar solceller till en villa?</h2>
            <p className="mt-4 max-w-[65ch] text-muted-foreground">
              Vi räknar med {formatSek(a.costPerKwp)} per kWp, inklusive moms och installation. Som jämförelse anger{" "}
              <SourceLink source={sources.anlaggning} /> ungefär 92 500 kr för 5 kW och 225 000 kr för 15 kW. Små
              anläggningar kostar alltså mer per kW och stora mindre.
            </p>
            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-left text-base">
                <thead>
                  <tr className="border-b border-border">
                    {["Storlek", "Efter grönt avdrag", "Före avdrag", "Besparing per år", "Paneler", "El per år"].map((h) => (
                      <th key={h} scope="col" className={`${cell} font-semibold`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sizes.map((s) => (
                    <tr key={s.label}>
                      <th scope="row" className={`${cell} font-medium`}>{s.label}</th>
                      <td className={`${cell} font-semibold`}>{aboutSek(s.netCost)}</td>
                      <td className={cell}>{aboutSek(s.grossCost)}</td>
                      <td className={cell}>{aboutSek(s.annualSavings)}</td>
                      <td className={cell}>{s.panels} st</td>
                      <td className={cell}>{aboutKwh(s.annualKwh)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 max-w-[65ch] text-base text-muted-foreground">
              Uppskattningar för Mellansverige med samma antaganden som i kalkylatorn.{" "}
              <a href="/#sa-raknar-vi" className="underline underline-offset-2">Se alla antaganden</a>. Priset du
              betalar står i offerten från installatören.
            </p>
          </div>
        </div>
      </section>

      {/* Lönar sig solceller — captures "lönar sig solceller", "återbetalningstid solceller" */}
      <section id="lonsamhet" className="wrap section">
        <div className="max-w-5xl">
          <h2 className="heading-2">Lönar sig solceller 2027?</h2>
          <div className="mt-4 max-w-[65ch] space-y-4 text-muted-foreground">
            <p>
              Det beror mest på vad elen är värd för dig. El du använder själv ersätter el du annars hade köpt, med
              elpris, elnätsavgift, energiskatt och moms. El du säljer ger betydligt mindre. Skattereduktionen på
              60 öre per kWh för såld el togs bort den 1 januari 2026, så din egen användning spelar större roll nu.
            </p>
            <p>
              Tabellen visar hur lång tid det tar innan 10 kW har betalat sig, efter grönt avdrag. Kalkylatorn räknar
              med {krPerKwh(a.electricityPrice)} för el du slipper köpa och{" "}
              {formatNumber(a.sellPrice * 100)} öre för el du säljer. Den andra kolumnen
              visar {krPerKwh(higher.electricityPrice)} och {formatNumber(higher.sellPrice * 100)} öre.
            </p>
          </div>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full max-w-3xl text-left text-base">
              <thead>
                <tr className="border-b border-border">
                  {["Var du bor", "Som i kalkylatorn", "Med högre elpris"].map((h) => (
                    <th key={h} scope="col" className={`${cell} whitespace-normal align-bottom font-semibold`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payback.map((p) => (
                  <tr key={p.label}>
                    <th scope="row" className={`${cell} font-medium`}>{p.label}</th>
                    <td className={cell}>{formatNumber(p.ours)} år</td>
                    <td className={cell}>{formatNumber(p.higher)} år</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 max-w-[65ch] text-base text-muted-foreground">
            Vi antar att du använder {formatNumber(a.selfConsumptionShare * 100)} % av solelen själv. Lån, service och
            byte av växelriktare ingår inte.
          </p>
        </div>
      </section>

      {/* Grönt avdrag + what changes at new year */}
      <section id="gront-avdrag" className="bg-secondary">
        <div className="wrap section grid gap-x-20 gap-y-5 lg:grid-cols-[2fr_3fr]">
          <h2 className="heading-2">Grönt avdrag och regler 2027</h2>
          <div className="max-w-[65ch] space-y-4">
            <p>
              Grönt avdrag för solceller är 15 % av kostnaden för arbete och material, högst 50 000 kr per person och
              år. Du ska äga bostaden när arbetet utförs, och företaget ska vara godkänt för F-skatt. Vid fast pris
              räknas 97 % av totalpriset som arbete och material, så avdraget blir 14,55 % av hela priset. Källa:{" "}
              <SourceLink source={sources.gronTeknik} />.
            </p>
            <p>
              I exemplet på 10 kW är avdraget {aboutSek(typical.greenDeduction)}. Det ryms inom taket för en person,
              så ni behöver inte vara två ägare för att få hela summan.
            </p>
            <p>
              Den 1 januari 2027 försvinner också de särskilda reglerna om elnätsavgifter för små elproducenter. Ditt
              elnätsföretag bestämmer om det kostar något att mata in el. Fråga dem innan du skriver på. Källa:{" "}
              <SourceLink source={sources.inmatning} />.
            </p>
          </div>
        </div>
      </section>

      <Faq title="Vanliga frågor om solceller på villa" questions={faqs} />

      {/* Cross-segment link — captures BRF visitors who landed on villa */}
      <section className="wrap section pt-0">
        <h2 className="heading-2">Vad skulle ditt tak ge?</h2>
        <p className="mt-3 max-w-[65ch] text-muted-foreground">
          Sök adressen och markera taket. Du ser hela kalkylen innan du lämnar några uppgifter.
        </p>
        <Link to="/" className="btn mt-6">
          Räkna på mitt tak
        </Link>
        <p className="mt-8">
          Bor du i bostadsrätt?{" "}
          <Link to="/brf/guide" className="link">
            Läs om solceller för BRF
          </Link>
        </p>
      </section>
    </>
  );
}
