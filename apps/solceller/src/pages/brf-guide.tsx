import { Link } from "react-router-dom";
import { SEOHead, SchemaScript, canonicalUrl } from "@affiliate/seo";
import { siteConfig } from "@/config/site";
import { PhotoHero } from "@/components/RoofPhoto";

const description =
  "Så lönar sig solceller för er BRF. Interaktiv kalkylator, ekonomi med och utan IMD, momsavdrag och underlag till stämman. Kostnadsfritt.";

export default function BrfLandingPage() {
  return (
    <>
      <SEOHead
        title="Solceller för bostadsrättsförening 2026 – kalkyl, IMD & offerter | Solkalkylatorn"
        description={description}
        canonical={canonicalUrl(siteConfig.domain, "/brf/guide")}
        ogImage={siteConfig.ogImage}
        siteName={siteConfig.name}
      />

      <SchemaScript
        schema={{
          type: "Article",
          headline: "Solceller för bostadsrättsförening 2026 – kalkyl, IMD och offerter",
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
            { name: "Solceller för BRF", url: canonicalUrl(siteConfig.domain, "/brf/guide") },
          ],
        }}
      />

      <PhotoHero title="Solceller för er bostadsrättsförening">
        <p className="text-lg">
          Rita ert tak och få ett kalkylunderlag till stämman på en minut. För dig som sitter i styrelsen.
        </p>
        <Link to="/brf" className="btn mt-5 w-full sm:w-auto">
          Öppna BRF-kalkylatorn
        </Link>
      </PhotoHero>

      {/* Why */}
      <section id="varfor" className="bg-secondary">
        <div className="wrap section">
          <div className="max-w-5xl">
            <h2 className="heading-2">
              Varför investerar BRF:er i solceller?
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {[
                {
                  title: "Sänk avgiften",
                  text: "En 50 kWp-anläggning sparar 80 000–120 000 kr/år. Det motsvarar hundralappar per månad och medlem som kan lyftas från avgiften.",
                },
                {
                  title: "+10–14 % fastighetsvärde",
                  text: "Köpare prioriterar energieffektiva bostäder. Med EU:s nya energideklarationer (EPBD) ökar värdet av synlig energiåtgärd.",
                },
                {
                  title: "Stordriftsfördelar",
                  text: "En BRF betalar 12 000–14 000 kr/kWp jämfört med villans 17 000. Större anläggning = lägre styckpris.",
                },
                {
                  title: "Batterilagring + effektstyrning",
                  text: "Kombinera med batteri för att kapa effekttoppar, lagra dagsel till kväll, och tjäna på stödtjänster till Svenska Kraftnät.",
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

      {/* IMD section */}
      <section className="wrap section">
        <div className="max-w-3xl">
          <h2 className="heading-2">
            IMD — nyckeln till maximal lönsamhet
          </h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Individuell mätning och debitering</strong> innebär att
            föreningen köper in all el gemensamt och säljer vidare till medlemmarna. Det ger tre fördelar:
          </p>
          <ol className="mt-6 space-y-4">
            {[
              "Egenanvändningen ökar från ~40 % till 60–80 % — solelen används i lägenheter, inte bara gemensamma ytor.",
              "Föreningen blir momsregistrerad och kan dra av moms (20 %) på hela investeringen — ofta mer än grönt avdrag.",
              "Medlemmarna slipper sina individuella nätavgifter (ofta 3 000–5 000 kr/år per hushåll).",
            ].map((item, i) => (
              <li key={i} className="flex gap-3 text-base text-muted-foreground">
                <span className="w-6 shrink-0 text-lg font-semibold">
                  {i + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Price table — captures "solceller brf pris", "solceller bostadsrättsförening kostnad" */}
      <section id="priser" className="bg-secondary">
        <div className="wrap section">
          <div className="max-w-5xl">
            <h2 className="heading-2">
              Vad kostar solceller för en BRF 2026?
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Priset ligger på <strong className="text-foreground">12 000–17 000 kr per installerad kW</strong> inklusive
              moms — något lägre per kW än för villor tack vare stordriftsfördelar. Momsregistrerade föreningar (med IMD)
              kan dra av momsen, vilket sänker nettokostnaden med 20 %.
            </p>
            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-left text-base">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-3.5 pr-6 font-semibold">Anläggning</th>
                    <th className="py-3.5 pr-6 font-semibold">Paneler</th>
                    <th className="py-3.5 pr-6 font-semibold">Pris inkl. moms</th>
                    <th className="py-3.5 pr-6 font-semibold">Efter momsavdrag (IMD)</th>
                    <th className="py-3.5 pr-6 font-semibold">Besparing/år</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[
                    { size: "Liten (20 kW)", panels: "~46 st", gross: "240 000–320 000 kr", net: "192 000–256 000 kr", save: "30 000–45 000 kr" },
                    { size: "Medel (30 kW)", panels: "~70 st", gross: "360 000–460 000 kr", net: "288 000–368 000 kr", save: "50 000–75 000 kr" },
                    { size: "Stor (50 kW)", panels: "~115 st", gross: "570 000–750 000 kr", net: "456 000–600 000 kr", save: "80 000–120 000 kr" },
                    { size: "Mycket stor (100 kW)", panels: "~230 st", gross: "1,1–1,5 mkr", net: "880 000 kr–1,2 mkr", save: "160 000–240 000 kr" },
                  ].map((r) => (
                    <tr key={r.size} className="text-foreground">
                      <td className="py-3.5 pr-6 font-medium">{r.size}</td>
                      <td className="py-3.5 pr-6 text-muted-foreground">{r.panels}</td>
                      <td className="py-3.5 pr-6">{r.gross}</td>
                      <td className="py-3.5 pr-6 font-semibold">{r.net}</td>
                      <td className="py-3.5 pr-6">{r.save}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-base text-muted-foreground">
              Riktvärden 2026. Källa: Solcellerstockholm.se, Brfpris.se. Besparing baserad på SE3-elpris och
              60–80 % egenförbrukning med IMD. Faktiskt pris beror på takets förutsättningar och dimensionering.
            </p>
          </div>
        </div>
      </section>

      {/* Battery storage — captures breakout terms "batterilagring solceller brf", "solceller med batterilagring" */}
      <section id="batterilagring" className="wrap section">
        <div className="max-w-3xl">
          <h2 className="heading-2">
            Batterilagring för BRF — lönar det sig?
          </h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            Allt fler föreningar kombinerar solceller med batterilagring. Men ett batteri lönar sig
            <strong className="text-foreground"> sällan på enbart lagring av solel</strong> — ersättningen för såld el
            är låg och prisskillnaden mellan köpt och såld el är liten. Lönsamheten kommer från tre andra håll:
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              { t: "Egenanvändning", d: "Lagra dagens överskott och använd kvällstid när förbrukningen är som högst." },
              { t: "Effekttoppar", d: "Kapa effekttoppar från hissar, laddboxar och värmepumpar — sänker effekttariffen." },
              { t: "Stödtjänster", d: "Hyr ut batterikapacitet till Svenska Kraftnät via en aggregator och få betalt även när solen inte skiner." },
            ].map((b) => (
              <div key={b.t} className="border-t border-foreground pt-4">
                <h3 className="text-lg">{b.t}</h3>
                <p className="mt-1.5 text-base text-muted-foreground">{b.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 border-t border-foreground pt-4 leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Kostnad:</strong> Batterisystem för flerbostadshus (40–200 kWh) ligger
            på cirka <strong className="text-foreground">3 000–5 000 kr/kWh</strong> före momsavdrag. Med rätt styrning
            och effekttariff hamnar återbetalningstiden ofta på 4–8 år. Inget grönt avdrag för BRF, men momsavdrag
            gäller för momsregistrerade föreningar.
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="bg-secondary">
        <div className="wrap section">
          <div className="max-w-3xl">
            <h2 className="heading-2">
              Från idé till solel — så ser processen ut
            </h2>
            <div className="mt-8 space-y-6">
              {[
                { step: "1", title: "Förstudie & kalkyl", desc: "Använd vår kalkylator för att få ett initialt underlag. Stäm av med installatör." },
                { step: "2", title: "Styrelse & offerter", desc: "Ta in 3–4 offerter. Presentera alternativ för styrelsen. Besluta om stämmoförslag." },
                { step: "3", title: "Stämmobeslut", desc: "Enkel majoritet räcker normalt. Presentera kalkylen med ROI och månadsavgiftseffekt." },
                { step: "4", title: "Installation", desc: "Installatören projekterar, söker bygglov vid behov, monterar. Vanlig tid: 2–4 veckor." },
                { step: "5", title: "Drift & uppföljning", desc: "Övervaka produktion. Utvärdera efter 12 månader. Överväg batterilagring som tillägg." },
              ].map((s) => (
                <div key={s.step} className="flex gap-4">
                  <span className="w-6 shrink-0 text-lg font-semibold">
                    {s.step}
                  </span>
                  <div>
                    <h3 className="text-lg">{s.title}</h3>
                    <p className="mt-0.5 text-base text-muted-foreground">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Cross-segment link — captures villa visitors who landed on BRF */}
      <section className="bg-background">
        <div className="wrap section">
          <div className="flex flex-wrap items-center gap-x-12 gap-y-2 border-t border-foreground pt-6">
            <div className="flex-1">
              <h3 className="text-lg">Äger du en villa istället?</h3>
              <p className="mt-0.5 text-base text-muted-foreground">
                Som privatperson får du grönt avdrag på 15 %. Räkna på solceller för ditt eget hus.
              </p>
            </div>
            <Link
              to="/villa"
              className="link flex min-h-11 items-center"
            >
              Solceller för villa
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="wrap section">
        <div className="max-w-2xl">
          <h2 className="heading-2">
            Redo att räkna på solceller för er BRF?
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            Rita taket på kartan och få ett kalkylunderlag — kostnadsfritt och utan köpkrav.
          </p>
          <Link
            to="/brf"
            className="btn mt-6"
          >
            Starta BRF-kalkylatorn
          </Link>
        </div>
      </section>
    </>
  );
}
