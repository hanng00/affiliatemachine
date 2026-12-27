import { Link } from "react-router-dom";
import { SEOHead, SchemaScript, canonicalUrl } from "@affiliate/seo";
import { siteConfig } from "@/config/site";
import { PhotoHero } from "@/components/RoofPhoto";

const description =
  "Räkna ut vad solceller kostar och sparar för just ditt hus. Rita taket, se besparing och återbetalning inklusive grönt avdrag. Jämför offerter gratis.";

const faqs = [
  {
    question: "Vad kostar solceller för en villa 2026?",
    answer:
      "Ett komplett solcellssystem för en villa kostar 13 000–18 000 kr per installerad kW inklusive installation och moms. En normalvilla väljer oftast en 10 kW-anläggning, vilket ger ungefär 120 000–180 000 kr före grönt avdrag. Med grönt avdrag på 15 % sänks priset direkt på fakturan.",
  },
  {
    question: "Lönar sig solceller 2026?",
    answer:
      "För de flesta villaägare ja. En normalvilla får en återbetalningstid på 8–10 år och en årlig avkastning på 8–12 % skattefritt. Efter återbetalningen har du i praktiken gratis el i 15–20 år till. Sedan skattereduktionen för såld överskottsel försvann 1 januari 2026 är egenanvändning viktigare än någonsin.",
  },
  {
    question: "Hur fungerar grönt avdrag för solceller 2026?",
    answer:
      "Som privatperson får du 15 % skattereduktion på kostnaden för material och arbete, upp till 50 000 kr per person och år. Bor ni två kan ni dela och få upp till 100 000 kr i avdrag. Avdraget dras direkt på fakturan av installatören.",
  },
];

export default function VillaLandingPage() {
  return (
    <>
      <SEOHead
        title="Solceller för villa 2026 – kalkylator, grönt avdrag & offerter | Solkalkylatorn"
        description={description}
        canonical={canonicalUrl(siteConfig.domain, "/villa")}
        ogImage={siteConfig.ogImage}
        siteName={siteConfig.name}
      />

      <SchemaScript
        schema={{
          type: "Article",
          headline: "Solceller för villa 2026 – kalkylator, grönt avdrag och offerter",
          description,
          author: siteConfig.name,
          datePublished: "2026-01-15",
        }}
      />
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
          Rita in ditt tak på kartan och se direkt hur mycket du kan spara, inklusive grönt avdrag på 15 %.
        </p>
        <Link to="/" className="btn mt-5 w-full sm:w-auto">
          Rita mitt tak
        </Link>
      </PhotoHero>

      {/* Benefits */}
      <section id="fordelar" className="bg-secondary">
        <div className="wrap section">
          <div className="max-w-5xl">
            <h2 className="heading-2">
              Varför solceller på villan?
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  title: "Sänk elräkningen",
                  text: "En typisk villa sparar 15 000–25 000 kr per år. Med grönt avdrag (15 %) blir återbetalningstiden 8–12 år — sedan är elen gratis.",
                },
                {
                  title: "Öka husets värde",
                  text: "Studier visar att bostäder med solceller säljs till ett premium. Köpare värderar energieffektivitet allt högre.",
                },
                {
                  title: "Minska klimatavtrycket",
                  text: "En genomsnittlig villaanläggning undviker ca 500 kg CO₂ per år — utan att du behöver ändra din livsstil.",
                },
              ].map((b) => (
                <div key={b.title} className="border-t border-foreground pt-4">
                  <h3 className="mt-3 text-lg">{b.title}</h3>
                  <p className="mt-2 text-base text-muted-foreground">{b.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="wrap section">
        <div className="max-w-5xl">
          <h2 className="heading-2">
            Så funkar kalkylatorn
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { n: "1", t: "Sök din adress", d: "Vi zoomar in på ditt hus med satellitbild från Google." },
              { n: "2", t: "Rita taket", d: "Markera ytan — vi räknar fram paneler, kWp och kostnad." },
              { n: "3", t: "Se din besparing", d: "Elkostnad, besparing och återbetalning med grönt avdrag." },
            ].map((s) => (
              <div key={s.n} className="flex gap-4">
                <span className="w-6 shrink-0 text-lg font-semibold">
                  {s.n}
                </span>
                <div>
                  <h3 className="text-lg">{s.t}</h3>
                  <p className="mt-1 text-base text-muted-foreground">{s.d}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <Link
              to="/"
              className="btn mt-6"
            >
              Prova kalkylatorn
            </Link>
          </div>
        </div>
      </section>

      {/* Price table — captures "vad kostar solceller", "solceller pris 2026", "solcellspaket pris" */}
      <section id="priser" className="bg-background">
        <div className="wrap section">
          <div className="max-w-5xl">
            <h2 className="heading-2">
              Vad kostar solceller 2026?
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Ett komplett solcellssystem för en villa kostar <strong className="text-foreground">13 000–18 000 kr per
              installerad kW</strong> inklusive installation och moms. En normalvilla väljer oftast en 10 kW-anläggning.
              Med grönt avdrag (15 %) sänks priset direkt på fakturan.
            </p>
            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-left text-base">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-3.5 pr-6 font-semibold">Storlek</th>
                    <th className="py-3.5 pr-6 font-semibold">Paneler</th>
                    <th className="py-3.5 pr-6 font-semibold">Pris före avdrag</th>
                    <th className="py-3.5 pr-6 font-semibold">Efter grönt avdrag</th>
                    <th className="py-3.5 pr-6 font-semibold">Återbetalning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[
                    { size: "5 kW (mindre villa)", panels: "13–15 st", gross: "80 000–110 000 kr", net: "68 000–94 000 kr", payback: "11–13 år" },
                    { size: "8 kW (medelvilla)", panels: "19–21 st", gross: "100 000–130 000 kr", net: "85 000–111 000 kr", payback: "9–11 år" },
                    { size: "10 kW (normalvilla)", panels: "24–26 st", gross: "120 000–180 000 kr", net: "102 000–153 000 kr", payback: "8–10 år" },
                    { size: "15 kW (stor villa)", panels: "33–39 st", gross: "175 000–240 000 kr", net: "149 000–204 000 kr", payback: "7–9 år" },
                  ].map((r) => (
                    <tr key={r.size} className="text-foreground">
                      <td className="py-3.5 pr-6 font-medium">{r.size}</td>
                      <td className="py-3.5 pr-6 text-muted-foreground">{r.panels}</td>
                      <td className="py-3.5 pr-6">{r.gross}</td>
                      <td className="py-3.5 pr-6 font-semibold">{r.net}</td>
                      <td className="py-3.5 pr-6">{r.payback}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-base text-muted-foreground">
              Riktvärden 2026 inkl. moms och grönt avdrag 15 %. Källa: Solguide.se, Elprisguiden.nu, Solceller24.se.
              Spann = lägsta–högsta offert beroende på taktyp, region och tillverkare. Rita ditt tak ovan för en
              uppskattning för just ditt hus.
            </p>
          </div>
        </div>
      </section>

      {/* Lönar sig solceller — captures "lönar sig solceller", "är solceller lönsamt" */}
      <section className="bg-secondary">
        <div className="wrap section">
          <div className="max-w-3xl">
            <h2 className="heading-2">
              Lönar sig solceller 2026?
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Ja — för de flesta villaägare är solceller en av de tryggaste investeringarna du kan göra. En
              normalvilla får en <strong className="text-foreground">återbetalningstid på 8–10 år</strong> och en årlig
              avkastning på 8–12 %, skattefritt. Efter återbetalningen har du i praktiken gratis el i 15–20 år till.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Sedan 1 januari 2026 är skattereduktionen på 60 öre/kWh för såld överskottsel borta. Det gör
              <strong className="text-foreground"> egenanvändning viktigare än någonsin</strong> — den el du producerar
              och använder själv är värd 2–3 kr/kWh (du slipper elpris, nätavgift, energiskatt och moms), medan såld el
              bara ger 40–90 öre/kWh. Ju mer du använder själv, desto snabbare betalar anläggningen av sig.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Bankkonto", value: "2–3 %", note: "ränta" },
                { label: "Börsen", value: "~7 %", note: "snitt, med risk" },
                { label: "Solceller", value: "8–12 %", note: "skattefritt, låg risk" },
              ].map((c) => (
                <div key={c.label} className="border-t border-foreground pt-4">
                  <div className="text-base text-muted-foreground">{c.label}</div>
                  <div className="mt-0.5 text-2xl font-semibold">{c.value}</div>
                  <div className="text-base text-muted-foreground">{c.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Grönt avdrag */}
      <section className="bg-background">
        <div className="wrap section">
          <div className="max-w-3xl">
            <h2 className="heading-2">Grönt avdrag 2026</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Som privatperson får du <strong className="text-foreground">15 % skattereduktion</strong> på kostnaden
              för material och arbete — upp till 50 000 kr per person och år. Bor ni två kan ni dela: upp till
              100 000 kr i avdrag. Avdraget dras direkt på fakturan av installatören.
            </p>
            <div className="mt-6 border-t border-foreground pt-4">
              <h3 className="text-lg">Räkneexempel</h3>
              <div className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
                <div>
                  <div className="text-base text-muted-foreground">Installationskostnad</div>
                  <div className="text-lg font-semibold">170 000 kr</div>
                </div>
                <div>
                  <div className="text-base text-muted-foreground">Grönt avdrag (15 %)</div>
                  <div className="text-lg font-semibold">−25 500 kr</div>
                </div>
                <div>
                  <div className="text-base text-muted-foreground">Nettopris</div>
                  <div className="text-lg font-semibold">144 500 kr</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cross-segment link — captures BRF visitors who landed on villa */}
      <section className="bg-background">
        <div className="wrap section">
          <div className="flex flex-wrap items-center gap-x-12 gap-y-2 border-t border-foreground pt-6">
            <div className="flex-1">
              <h3 className="text-lg">Bor du i en bostadsrättsförening?</h3>
              <p className="mt-0.5 text-base text-muted-foreground">
                BRF:er har andra förutsättningar — momsavdrag, IMD och stordriftsfördelar. Vi har en egen kalkylator.
              </p>
            </div>
            <Link
              to="/brf/guide"
              className="link flex min-h-11 items-center"
            >
              Solceller för BRF
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="wrap section">
        <div className="max-w-2xl">
          <h2 className="heading-2">Redo att ta reda på vad du sparar?</h2>
          <p className="mt-3 text-base text-muted-foreground">
            Det tar under en minut. Rita ditt tak och se resultatet direkt — helt gratis.
          </p>
          <Link
            to="/"
            className="btn mt-6"
          >
            Starta kalkylatorn
          </Link>
        </div>
      </section>
    </>
  );
}
