"use client";

import { ReactNode, useEffect, useState } from "react";
import { LucideIcon, Printer } from "lucide-react";

export type Tone = "neutral" | "good" | "warn" | "bad";
const TONES: Record<Tone, string> = {
  neutral: "bg-soft text-muted",
  good: "bg-positive-soft text-positive",
  warn: "bg-copper-soft text-copper",
  bad: "bg-danger-soft text-danger",
};

const STATUS: Record<string, Tone> = {
  active: "good", approved: "good", paid: "good", completed: "good", resolved: "good", released: "neutral",
  pending: "warn", processing: "warn", open: "warn", suspended: "bad", rejected: "bad", failed: "bad", "on hold": "bad",
};

export function Pill({ children, tone }: { children: string; tone?: Tone }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${TONES[tone ?? STATUS[children] ?? "neutral"]}`}>{children}</span>;
}

export function Button({ kind = "plain", ...props }: { kind?: "main" | "plain" | "danger" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const look = {
    main: "bg-primary text-on-primary hover:bg-primary-dark",
    danger: "bg-danger text-on-danger",
    plain: "border bg-surface text-ink hover:bg-soft",
  }[kind];
  return <button type="button" {...props} className={`inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-colors disabled:opacity-50 print:hidden ${look} ${props.className ?? ""}`} />;
}

export const INPUT = "min-h-11 w-full rounded-xl border bg-surface px-3 text-sm text-ink";

export function Notice({ children, tone = "bad" }: { children: ReactNode; tone?: Tone }) {
  return <div role={tone === "bad" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${TONES[tone]}`}>{children}</div>;
}

/** Opens the browser's print window, which can also save a PDF. The page title becomes the file name. */
function PrintButton({ title }: { title: string }) {
  return (
    <Button
      onClick={() => {
        const old = document.title;
        document.title = `Penny Wallet - ${title} - ${new Date().toLocaleDateString("en-CA")}`;
        window.addEventListener("afterprint", () => (document.title = old), { once: true });
        window.print();
      }}
    >
      <Printer size={16} aria-hidden /> Print or save PDF
    </Button>
  );
}

/** Only on paper: whose report this is, when it was made and which filter was on. */
function PrintHeading({ detail }: { detail?: string }) {
  const [made, setMade] = useState("");
  useEffect(() => {
    const stamp = () => setMade(new Date().toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" }));
    stamp();
    window.addEventListener("beforeprint", stamp);
    return () => window.removeEventListener("beforeprint", stamp);
  }, []);
  return (
    <div className="hidden items-end justify-between border-b-2 border-primary pb-3 print:flex">
      <p className="text-lg font-bold">Penny Wallet</p>
      <p className="text-right text-muted">{detail && <span className="block capitalize text-ink">{detail}</span>}Made on {made}</p>
    </div>
  );
}

/** `print` is off for pages that make no sense on paper. `printDetail` says which filter was on. */
export function Page({ title, note, actions, error, loading, print = true, printDetail, children }: { title: string; note?: string; actions?: ReactNode; error?: string; loading?: boolean; print?: boolean; printDetail?: string; children?: ReactNode }) {
  return (
    <div className="space-y-6 print:space-y-4">
      {print && <PrintHeading detail={printDetail} />}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
          {note && <p className="mt-1 max-w-2xl text-sm text-muted print:hidden">{note}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {print && !loading && <PrintButton title={title} />}
          {actions}
        </div>
      </header>
      {error && <Notice>{error}</Notice>}
      {loading && !error ? <p className="text-sm text-muted">Loading…</p> : children}
    </div>
  );
}

export function Card({ title, note, children, className = "" }: { title?: string; note?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border bg-surface p-5 shadow-card sm:p-6 print:p-3 ${className}`}>
      {title && <h2 className="text-base font-semibold print:text-sm">{title}</h2>}
      {note && <p className="mt-0.5 text-sm text-muted print:text-xs">{note}</p>}
      <div className={title ? "mt-5 print:mt-3" : ""}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, note, icon: Icon }: { label: string; value: string; note?: string; icon?: LucideIcon }) {
  return (
    <div className="keep rounded-2xl border bg-surface p-5 shadow-card print:p-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted print:text-xs">{label}</p>
        {Icon && <Icon size={20} className="shrink-0 text-primary print:hidden" aria-hidden />}
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums print:text-lg">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

/** Rows of cells. Scrolls sideways on small screens. */
export function Table({ head, rows, empty }: { head: string[]; rows: { key: string; cells: ReactNode[] }[]; empty: string }) {
  if (rows.length === 0) return <p className="rounded-2xl border bg-surface shadow-card p-10 text-center text-sm text-muted">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border bg-surface shadow-card print:overflow-visible print:rounded-none print:border-0">
      <table className="w-full text-left text-sm print:text-xs">
        <thead>
          <tr className="border-b bg-soft text-xs text-muted">
            {head.map((h, i) => <th key={i} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b align-top transition-colors last:border-0 hover:bg-soft/60">
              {r.cells.map((c, i) => <td key={i} className="px-4 py-3 tabular-nums">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Tabs({ label = "Filter", value, options, onChange }: { label?: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2 print:hidden">
      {label !== "Filter" && <span className="text-sm text-muted">{label}</span>}
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)} className={`min-h-10 rounded-full transition-colors px-4 text-sm font-medium capitalize ${o === value ? "bg-primary text-on-primary" : "border bg-surface text-muted hover:bg-soft"}`}>
          {o.replaceAll("_", " ")}
        </button>
      ))}
    </div>
  );
}

export function Two({ top, bottom }: { top: ReactNode; bottom?: ReactNode }) {
  return (
    <>
      <span className="font-medium">{top}</span>
      {bottom && <span className="block text-xs text-muted">{bottom}</span>}
    </>
  );
}

export const CSV_LINK = "inline-flex min-h-10 items-center rounded-xl border bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-soft";
