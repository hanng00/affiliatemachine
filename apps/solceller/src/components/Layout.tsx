import { Outlet, Link } from "react-router-dom";
import { ConsentBanner } from "@affiliate/analytics";
import { siteConfig } from "@/config/site";
import { useState } from "react";

/** What pages can tell the layout. */
export interface LayoutContext {
  /** Whether the header lies on the photo opening (white on dark) or on white. */
  setOnPhoto: (onPhoto: boolean) => void;
}

function BrandMark() {
  return (
    <Link to="/" className="flex min-h-11 items-center gap-2.5 text-xl font-semibold tracking-[-0.01em]">
      <svg aria-hidden="true" width="26" height="22" viewBox="0 0 26 22" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M5 2 L25 2 L21 20 L1 20 Z" strokeLinejoin="round" />
        <path d="M15 2 L11 20 M3 11 L23 11" />
      </svg>
      {siteConfig.name}
    </Link>
  );
}

function Header({ onPhoto }: { onPhoto: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const white = onPhoto && !menuOpen;

  return (
    <header
      className={`inset-x-0 top-0 z-30 ${onPhoto ? "absolute" : "relative"} ${white ? "text-white" : "bg-white text-foreground"}`}
    >
      <div className="wrap flex h-16 items-center justify-between md:h-20">
        <BrandMark />

        <nav className="hidden gap-8 md:flex">
          {siteConfig.navigation.map((item) => (
            <a key={item.href} href={item.href} className="flex min-h-11 items-center underline-offset-4 hover:underline">
              {item.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          aria-label="Meny"
          aria-expanded={menuOpen}
          className="-mr-2.5 flex h-11 w-11 items-center justify-center md:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <svg aria-hidden="true" width="24" height="18" viewBox="0 0 24 18" stroke="currentColor" strokeWidth="2">
            {menuOpen ? <path d="M4 1 L20 17 M20 1 L4 17" /> : <path d="M0 3H24M0 15H24" />}
          </svg>
        </button>
      </div>

      {menuOpen && (
        <nav className="wrap border-b border-border pb-4 md:hidden">
          {siteConfig.navigation.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="flex min-h-12 items-center border-t border-border text-lg"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-foreground text-white">
      <div className="wrap flex flex-col gap-8 py-14 md:py-16">
        <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-4">
          <BrandMark />
          <nav className="flex flex-wrap gap-x-8">
            {siteConfig.navigation.map((item) => (
              <a key={item.href} href={item.href} className="flex min-h-11 items-center underline-offset-4 hover:underline">
                {item.label}
              </a>
            ))}
          </nav>
        </div>
        <p className="max-w-[65ch] text-base text-[#C9D3D8]">
          Sidan innehåller annonslänkar (annonssamarbete). Vi kan få ersättning om du begär offert via oss.
          Det kostar dig inget extra. Beräkningarna är uppskattningar; den bindande offerten kommer från
          installatören.
        </p>
        <div className="flex flex-col gap-1 text-sm text-[#A9B6BD]">
          <p>© {currentYear} {siteConfig.name}</p>
          <p>
            Takfoto:{" "}
            <a href="https://openaerialmap.org/" className="underline underline-offset-2">
              WeRobotics via OpenAerialMap
            </a>
            ,{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/deed.sv" className="underline underline-offset-2">
              CC BY 4.0
            </a>
            . Beskuret, med inritade solpaneler.
          </p>
        </div>
      </div>
    </footer>
  );
}

export function Layout() {
  const [onPhoto, setOnPhoto] = useState(true);

  return (
    <div className="relative flex min-h-screen flex-col">
      <Header onPhoto={onPhoto} />
      <main className="flex-1">
        <Outlet context={{ setOnPhoto } satisfies LayoutContext} />
      </main>
      <Footer />
      <ConsentBanner />
    </div>
  );
}
