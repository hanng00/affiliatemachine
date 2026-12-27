import { lazy, Suspense, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { AddressAutocomplete } from "@/components/AddressAutocomplete";
import type { LayoutContext } from "@/components/Layout";
import { PhotoHero } from "@/components/RoofPhoto";
import { geocodeText, type Coordinates } from "@/lib/geocode";
import { countRoof } from "@/lib/roof-count";

// Client-only island. Leaflet touches `window`, so it must never render during
// prerender. It also only loads once someone has searched.
const RoofMap = lazy(() => import("@/components/RoofMap"));

interface RoofToolProps {
  title: string;
  placeholder: string;
  panelCount: (sqm: number) => number;
  roofAreaSqm: number;
  onAreaChange: (sqm: number) => void;
  /** Count only the sunnier side of the roof until the visitor says otherwise. */
  oneSideByDefault: boolean;
  /** The estimate, shown once a roof is marked. `roofsCounted` is null until it's worth showing. */
  children: (address: string, roofsCounted: number | null) => React.ReactNode;
}

/** Address search on the photo opening; the map and estimate replace it after a search. */
export function RoofTool({ title, placeholder, panelCount, roofAreaSqm, onAreaChange, oneSideByDefault, children }: RoofToolProps) {
  const { setOnPhoto } = useOutletContext<LayoutContext>();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<Coordinates | null>(null);

  useEffect(() => {
    setOnPhoto(!open);
    return () => setOnPhoto(true);
  }, [open, setOnPhoto]);

  const [roofsCounted, setRoofsCounted] = useState<number | null>(null);
  const hasEstimate = roofAreaSqm > 0;
  useEffect(() => {
    if (target && hasEstimate) countRoof(target).then(setRoofsCounted);
  }, [target, hasEstimate]);

  function show(coords: Coordinates | null) {
    setError(null);
    setTarget(coords);
    setOpen(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function searchAgain() {
    setOpen(false);
    setTarget(null);
    onAreaChange(0);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) {
      setError("Skriv en adress först.");
      return;
    }
    setSearching(true);
    setError(null);
    try {
      const coords = await geocodeText(query.trim());
      if (coords) show(coords);
      else setError("Vi hittade inte adressen. Prova med gata, nummer och ort.");
    } catch {
      setError("Sökningen gick inte igenom. Försök igen.");
    } finally {
      setSearching(false);
    }
  }

  if (!open) {
    return (
      <PhotoHero title={title}>
        <form onSubmit={handleSearch} className="flex flex-col gap-2">
          <label htmlFor="address" className="font-semibold">
            Adress
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <AddressAutocomplete
              id="address"
              value={query}
              onChange={setQuery}
              onSelect={(lat, lon) => show({ lat, lon })}
              placeholder={placeholder}
              disabled={searching}
            />
            <button type="submit" disabled={searching} className="btn">
              {searching ? "Söker…" : "Visa taket"}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-destructive">
              {error}{" "}
              <button type="button" onClick={() => show(null)} className="link text-foreground">
                Hitta huset på kartan själv
              </button>
            </p>
          )}
          <p className="mt-1 text-base text-muted-foreground">
            Gratis och utan inloggning. Du ser hela kalkylen direkt.
          </p>
        </form>
      </PhotoHero>
    );
  }

  return (
    <section className="grid border-t border-border lg:grid-cols-2">
      <div className="min-w-0">
        <Suspense fallback={<div className="h-[22rem] bg-muted lg:h-[38rem]" />}>
          <RoofMap
            target={target}
            onAreaChange={onAreaChange}
            panelCount={panelCount}
            oneSideByDefault={oneSideByDefault}
          />
        </Suspense>
      </div>
      <div className="flex min-w-0 flex-col gap-7 px-5 pb-12 pt-6 lg:px-11 lg:pt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 text-base">
          <h1 className="tracking-normal text-muted-foreground">{target && query ? query : "Hitta huset på kartan"}</h1>
          <button type="button" onClick={searchAgain} className="link min-h-11">
            Sök en annan adress
          </button>
        </div>
        {roofAreaSqm > 0 ? (
          children(target ? query : "", roofsCounted)
        ) : (
          <div className="max-w-md">
            <h2 className="text-[1.625rem] leading-tight">Markera taket</h2>
            <p className="mt-2 text-muted-foreground">
              Tryck på ditt hus på kartan. Går det inte väljer du Markera taket och drar över det med
              fingret eller musen. Det behöver inte bli exakt.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
