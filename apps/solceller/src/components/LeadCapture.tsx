import { useEffect, useRef, useState } from "react";
import { apiHostname } from "@affiliate/sites";
import { trackLead } from "@affiliate/analytics";
import { formatSek } from "@affiliate/solar-calculator";
import { siteConfig } from "@/config/site";

const timelines = [
  { id: "3m", label: "Inom 3 månader" },
  { id: "12m", label: "Inom ett år" },
  { id: "curious", label: "Jag vill bara veta mer" },
] as const;
type Timeline = (typeof timelines)[number]["id"];

interface LeadCaptureProps {
  roofAreaSqm: number;
  kwp: number;
  annualSavings: number;
  netCost: number;
  region: string;
  address?: string;
  /** Different roofs calculated here in the last 30 days, from the worker's own count. */
  roofsCounted: number | null;
  source: "villa" | "brf";
}

/**
 * Two-step lead form under the estimate.
 *
 * - Foot-in-the-door: step 1 is a single tap (timeline), step 2 asks for contact.
 * - Hick's law: one primary action per step; phone is optional.
 * - Fitts's law: full-width tap targets, plus a sticky mobile bar when the form is
 *   off-screen (2/3 of sessions are mobile and the form sits below the map there).
 * - Peak-end: the success state recaps the visitor's own numbers.
 *
 * Copy is deliberately limited to what we do today: leads are followed up by hand.
 * It names a person and a reply time only when `siteConfig.contact` is set.
 * No partner names, installer counts or "sent to installers" claims until a
 * real buyer exists (marknadsföringslagen + GDPR purpose limitation).
 */
export function LeadCapture({
  roofAreaSqm,
  kwp,
  annualSavings,
  netCost,
  region,
  address,
  roofsCounted,
  source,
}: LeadCaptureProps) {
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function chooseTimeline(id: Timeline) {
    setTimeline(id);
    trackLead({ event: "lead_step", form: source, step: `timeline_${id}`, value: annualSavings });
    // Move focus straight to the next field (fewer taps, keyboard stays open on mobile).
    requestAnimationFrame(() => emailRef.current?.focus());
  }

  function scrollToForm() {
    rootRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    trackLead({ event: "lead_step", form: source, step: "sticky_cta_tap" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setErrorMessage("Ange en giltig e-postadress, t.ex. namn@exempel.se");
      setStatus("error");
      return;
    }

    setStatus("submitting");
    setErrorMessage("");
    trackLead({ event: "lead_step", form: source, step: "submit" });

    try {
      const apiUrl = import.meta.env.DEV
        ? "http://localhost:8787/lead"
        : `https://${apiHostname(siteConfig.domain)}/lead`;

      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          phone: phone.trim() || undefined,
          timeline: timeline ?? undefined,
          roofAreaSqm,
          kwp,
          annualSavings,
          netCost,
          region,
          address,
          source,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error?.message || "Något gick fel");
      }

      setStatus("success");
      trackLead({ event: "generate_lead", form: source, value: annualSavings });
    } catch (err) {
      // Without this a failing POST /lead looks the same as nobody submitting.
      trackLead({ event: "lead_step", form: source, step: "submit_error" });
      setStatus("error");
      setErrorMessage(err instanceof Error ? err.message : "Något gick fel. Försök igen.");
    }
  }

  const { contact } = siteConfig;
  const who = contact?.name ?? "Vi";
  const savingsLine = `${kwp.toLocaleString("sv-SE")} kWp som sparar ungefär ${formatSek(annualSavings)} per år`;

  if (status === "success") {
    return (
      <div ref={rootRef} role="status" className="bg-secondary p-6 sm:p-7">
        <h2 className="text-[1.625rem] leading-tight">Tack, vi har din förfrågan</h2>
        <p className="mt-3">
          {address && <strong className="block font-semibold">{address}</strong>}
          <span className="text-muted-foreground">{savingsLine}</span>
        </p>
        <h3 className="mt-6 text-lg">Det här händer nu</h3>
        <ol className="mt-1 list-decimal space-y-1.5 pl-6">
          <li>{who} går igenom din kalkyl.</li>
          <li className="break-words">
            Du får ett personligt svar till {email.trim()}
            {contact && ` inom ${contact.replyWithin}`}.
          </li>
          <li>Du bestämmer själv om du vill gå vidare.</li>
        </ol>
      </div>
    );
  }

  return (
    <>
      <div ref={rootRef} id="offert" className="scroll-mt-6 bg-secondary p-6 sm:p-7">
        <h2 className="text-[1.625rem] leading-tight">
          {timeline ? "Vart ska vi skicka svaret?" : "Vill du ha hjälp med en offert?"}
        </h2>
        <div className="mt-3 flex items-center gap-4">
          {contact?.photo && (
            <img src={contact.photo} alt={contact.name} width={64} height={64} className="h-16 w-16 rounded object-cover" />
          )}
          <p className="text-muted-foreground">
            {who} läser din kalkyl och svarar personligen{contact && ` inom ${contact.replyWithin}`}. Det är
            gratis och du binder dig inte.
          </p>
        </div>

        {!timeline ? (
          <fieldset className="mt-5">
            <legend className="font-semibold">När vill du installera?</legend>
            <div className="mt-2.5 grid gap-2.5">
              {timelines.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => chooseTimeline(t.id)}
                  className="flex min-h-15 items-center justify-between rounded border border-input bg-white px-4.5 text-left text-lg font-medium hover:border-foreground"
                >
                  {t.label}
                  <svg aria-hidden="true" width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M2 2 L8 8 L2 14" />
                  </svg>
                </button>
              ))}
            </div>
            {roofsCounted && (
              <p className="mt-4 text-base text-muted-foreground">
                Vi har räknat på {roofsCounted.toLocaleString("sv-SE")} tak de senaste 30 dagarna.
              </p>
            )}
          </fieldset>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4" noValidate>
            <div>
              <label htmlFor="lead-email" className="font-semibold">
                E-post
              </label>
              <input
                ref={emailRef}
                id="lead-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="namn@exempel.se"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={status === "submitting"}
                aria-invalid={status === "error"}
                aria-describedby={status === "error" ? "lead-error" : undefined}
                className="field mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="lead-phone" className="font-semibold">
                Telefon <span className="font-normal text-muted-foreground">om du hellre vill bli uppringd</span>
              </label>
              <input
                id="lead-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="070-123 45 67"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={status === "submitting"}
                className="field mt-1.5"
              />
            </div>
            {status === "error" && (
              <p id="lead-error" role="alert" className="text-destructive">
                {errorMessage}
              </p>
            )}
            <button type="submit" disabled={status === "submitting"} className="btn">
              {status === "submitting" ? "Skickar…" : "Få hjälp med offert"}
            </button>
            <p className="text-base text-muted-foreground">
              Uppgifterna används bara för den här förfrågan och raderas efter 90 dagar.
            </p>
            <button type="button" onClick={() => setTimeline(null)} className="link min-h-11 self-start text-base">
              Ändra när du vill installera
            </button>
          </form>
        )}
      </div>

      {/* Sticky mobile CTA while the form is off-screen */}
      {!inView && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-between gap-4 border-t border-border bg-white px-5 py-3 lg:hidden">
          <p className="text-base leading-tight">
            <span className="text-muted-foreground">Du sparar ungefär</span>
            <strong className="block font-semibold">{formatSek(annualSavings)} per år</strong>
          </p>
          <button type="button" onClick={scrollToForm} className="btn min-h-12 px-5 text-base">
            Få offert
          </button>
        </div>
      )}
    </>
  );
}
