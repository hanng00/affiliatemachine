import { formatKwh, formatSek, regions, type SolarResult } from "@affiliate/solar-calculator";

export type RegionId = (typeof regions)[number]["id"];

export const formatNumber = (n: number) => n.toLocaleString("sv-SE");

/** 1.5 → "1,50 kr per kWh" */
export const krPerKwh = (n: number) =>
  `${n.toLocaleString("sv-SE", { minimumFractionDigits: 2 })} kr per kWh`;

/** Rounded for running text and tables, where exact kronor would claim too much. */
export const aboutSek = (n: number) => formatSek(Math.round(n / 1000) * 1000);
export const aboutKwh = (n: number) => formatKwh(Math.round(n / 100) * 100);

interface EstimateProps {
  result: SolarResult;
  electricityPrice: number;
  selfConsumptionShare: number;
  priceLabel: string;
  price: number;
  priceNote?: string;
  regionId: RegionId;
  onRegionChange: (id: RegionId) => void;
  /** Section that explains the numbers. */
  methodHref: string;
}

/** The answer: yearly saving first, where it comes from, then the facts behind it. */
export function Estimate({
  result,
  electricityPrice,
  selfConsumptionShare,
  priceLabel,
  price,
  priceNote,
  regionId,
  onRegionChange,
  methodHref,
}: EstimateProps) {
  const avoided = Math.round(result.annualKwh * selfConsumptionShare * electricityPrice);
  const sold = result.annualSavings - avoided;
  const paybackYears = Math.round((price / result.annualSavings) * 10) / 10;

  const facts: { label: string; note?: string; value: string }[] = [
    { label: priceLabel, note: priceNote, value: formatSek(price) },
    { label: "Återbetalningstid", value: `${formatNumber(paybackYears)} år` },
    { label: "Paneler", note: `${formatNumber(result.kwp)} kWp`, value: `${result.panels} st` },
    { label: "Produktion per år", value: formatKwh(result.annualKwh) },
  ];

  return (
    <>
      <div>
        <p className="text-lg">Du sparar ungefär</p>
        <p className="mt-0.5 whitespace-nowrap text-[clamp(2.75rem,12vw,4rem)] font-medium leading-none tracking-[-0.03em]">
          {formatSek(result.annualSavings)}
          <span className="text-[1.375rem] tracking-normal"> per år</span>
        </p>
        <div aria-hidden="true" className="mt-5 flex h-3 gap-[3px]">
          <div className="bg-panel" style={{ flexGrow: avoided }} />
          <div className="bg-panel-soft" style={{ flexGrow: sold }} />
        </div>
        <div className="mt-2.5 flex justify-between gap-4 text-base leading-snug">
          <p>
            <strong className="block font-semibold">{formatSek(avoided)}</strong>
            <span className="text-muted-foreground">el du slipper köpa</span>
          </p>
          <p className="text-right">
            <strong className="block font-semibold">{formatSek(sold)}</strong>
            <span className="text-muted-foreground">el du säljer</span>
          </p>
        </div>
      </div>

      <dl className="border-t border-border">
        {facts.map((f) => (
          <div key={f.label} className="flex items-baseline justify-between gap-4 border-b border-border py-3.5">
            <dt>
              {f.label}
              {f.note && <span className="block text-base text-muted-foreground">{f.note}</span>}
            </dt>
            <dd className="whitespace-nowrap text-xl font-semibold">{f.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-base text-muted-foreground">
        <label htmlFor="region">En uppskattning för</label>
        <select
          id="region"
          value={regionId}
          onChange={(e) => onRegionChange(e.target.value as RegionId)}
          className="min-h-11 rounded border border-input bg-white px-3 text-foreground"
        >
          {regions.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
        <a href={methodHref} className="link text-foreground">
          Så räknar vi
        </a>
      </div>
    </>
  );
}
