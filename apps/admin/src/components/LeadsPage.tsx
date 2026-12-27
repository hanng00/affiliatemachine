import { useEffect, useState } from "react";

/** A solkalkylatorn.se lead, as the solceller worker stores it. */
interface Lead {
  id: string;
  createdAt: string;
  email: string;
  phone?: string;
  address?: string;
  source: "villa" | "brf";
  timeline?: string;
  roofAreaSqm: number;
  kwp: number;
  annualSavings: number;
  netCost: number;
}

const PASSWORD_KEY = "admin_leads_password";

const timelineLabel: Record<string, string> = {
  "3m": "Inom 3 månader",
  "12m": "Inom ett år",
  curious: "Är nyfiken",
};

const sek = (n: number) => `${Math.round(n).toLocaleString("sv-SE")} kr`;

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ok"; leads: Lead[] };

/**
 * Leads from solkalkylatorn.se, newest first. Behind a password because the
 * admin has no login of its own; the password is kept on this device only.
 */
export function LeadsPage() {
  const [password, setPassword] = useState(() => localStorage.getItem(PASSWORD_KEY) ?? "");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function load(pw: string) {
    setState({ kind: "loading" });
    const res = await fetch("/api/leads", { headers: { Authorization: `Bearer ${pw}` } });
    if (res.status === 401) {
      localStorage.removeItem(PASSWORD_KEY);
      setState({ kind: "error", message: "Wrong key." });
      return;
    }
    if (res.status === 429) {
      setState({ kind: "error", message: "Too many wrong keys today. Try again tomorrow." });
      return;
    }
    if (res.status === 404) {
      setState({ kind: "error", message: "Leads are closed: no key (LEADS_PASSWORD) is set on the admin worker yet." });
      return;
    }
    if (!res.ok) {
      setState({ kind: "error", message: `Couldn't load leads (HTTP ${res.status}).` });
      return;
    }
    localStorage.setItem(PASSWORD_KEY, pw);
    const data = (await res.json()) as { leads: Lead[] };
    setState({ kind: "ok", leads: data.leads });
  }

  useEffect(() => {
    if (password) void load(password);
    // Only on first visit, with a remembered password.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state.kind !== "ok") {
    return (
      <form
        className="mx-auto mt-8 flex max-w-sm flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (password) void load(password);
        }}
      >
        <label className="text-sm font-medium text-foreground" htmlFor="leads-password">
          Key
        </label>
        <input
          id="leads-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-3 text-base"
        />
        <button
          type="submit"
          disabled={!password || state.kind === "loading"}
          className="rounded-lg bg-slate-900 px-4 py-3 text-base font-medium text-white disabled:opacity-50"
        >
          {state.kind === "loading" ? "Loading…" : "Show leads"}
        </button>
        {state.kind === "error" && <p className="text-sm text-rose-600">{state.message}</p>}
      </form>
    );
  }

  const { leads } = state;
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-foreground">Leads · solkalkylatorn.se</h2>
        <span className="text-sm text-muted-foreground">{leads.length}</span>
      </div>
      {leads.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-card py-12 text-center text-sm text-muted-foreground">
          No leads yet. Leads are kept for 90 days.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {leads.map((l) => (
            <li key={l.id} className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {new Date(l.createdAt).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" })}
                </span>
                <span className="uppercase">{l.source}</span>
              </div>
              <a href={`mailto:${l.email}`} className="mt-1 block break-all text-base font-medium text-blue-700">
                {l.email}
              </a>
              {l.phone && (
                <a href={`tel:${l.phone}`} className="block text-base text-blue-700">
                  {l.phone}
                </a>
              )}
              {l.address && <div className="mt-1 text-sm text-foreground">{l.address}</div>}
              <div className="mt-2 text-sm text-muted-foreground">
                {l.timeline ? `${timelineLabel[l.timeline] ?? l.timeline} · ` : ""}
                {l.kwp} kWp · {Math.round(l.roofAreaSqm)} m² · sparar ca {sek(l.annualSavings)}/år · {sek(l.netCost)} efter avdrag
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
