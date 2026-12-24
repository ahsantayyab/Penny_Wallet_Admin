"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { Card, Table } from "./ui";

export interface Series { key: string; label: string; colour: string }

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const whole = (n: number) => n.toLocaleString("en-US");

/** A graph in a card. The same numbers are always available as a table. */
export function ChartCard({ title, note, table, empty, className, children }: { title: string; note?: string; table: { head: string[]; rows: { key: string; cells: ReactNode[] }[] }; empty?: boolean; className?: string; children: ReactNode }) {
  return (
    <Card title={title} note={note} className={className}>
      {empty ? (
        <p className="py-16 text-center text-sm text-muted">Nothing to show for this period.</p>
      ) : (
        <>
          {children}
          <details className="mt-4 text-sm print:hidden">
            <summary className="w-fit text-muted hover:text-ink">Show as a table</summary>
            <div className="mt-3 max-h-72 overflow-y-auto"><Table head={table.head} rows={table.rows} empty="" /></div>
          </details>
        </>
      )}
    </Card>
  );
}

function Legend({ series, totals }: { series: Series[]; totals: string[] }) {
  return (
    <ul className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-sm print:mb-2 print:gap-x-4 print:text-xs">
      {series.map((s, i) => (
        <li key={s.key} className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-[4px]" style={{ background: s.colour }} aria-hidden />
          <span className="text-muted">{s.label}</span>
          <b className="tabular-nums">{totals[i]}</b>
        </li>
      ))}
    </ul>
  );
}

/** Round steps for the scale: 1, 2 or 5 times a power of ten. */
function scale(max: number) {
  const raw = Math.max(max, 1) / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power);
  const top = Math.ceil(Math.max(max, 1) / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}

const HEIGHT = 260;
const PAD = { top: 10, right: 12, bottom: 28, left: 44 };

/** Several measures over time, as lines or as bars side by side. */
export function TimeChart({ kind, series, data, label, long, format = whole, name }: { kind: "lines" | "bars"; series: Series[]; data: Record<string, number>[]; label: (i: number) => string; long: (i: number) => string; format?: (n: number) => string; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    // Printing resizes the page; the drawing then shrinks as a whole instead of being laid out again.
    const watch = new ResizeObserver(([e]) => !window.matchMedia("print").matches && e.contentRect.width > 0 && setWidth(Math.round(e.contentRect.width)));
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const { top, ticks } = scale(Math.max(...data.flatMap((d) => series.map((s) => d[s.key]))));
  const plot = width - PAD.left - PAD.right;
  const band = plot / data.length;
  const x = (i: number) => PAD.left + band * (i + 0.5);
  const base = HEIGHT - PAD.bottom;
  const y = (v: number) => base - (v / top) * (base - PAD.top);
  const every = Math.ceil(data.length / Math.max(2, Math.floor(plot / 64)));
  const bar = Math.max(3, Math.min(20, (band * 0.7 - 2 * (series.length - 1)) / series.length));
  const side = active !== null && x(active) > width / 2;

  return (
    <>
      <Legend series={series} totals={series.map((s) => format(data.reduce((sum, d) => sum + d[s.key], 0)))} />
      <div ref={box} className="relative">
        <svg
          viewBox={`0 0 ${width} ${HEIGHT}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`${name}. Use the left and right arrow keys to read each point, or open the table below.`}
          tabIndex={0}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.floor((((e.clientX - r.left) / r.width) * width - PAD.left) / band);
            setActive(Math.max(0, Math.min(data.length - 1, i)));
          }}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            setActive((a) => Math.max(0, Math.min(data.length - 1, a === null ? (step > 0 ? 0 : data.length - 1) : a + step)));
          }}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--line)" />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize={12} fill="var(--muted)">{compact.format(t)}</text>
            </g>
          ))}
          {data.map((_, i) => i % every === 0 && <text key={i} x={x(i)} y={HEIGHT - 8} textAnchor="middle" fontSize={12} fill="var(--muted)">{label(i)}</text>)}
          {kind === "lines" && active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={base} stroke="var(--muted)" />}
          {kind === "lines"
            ? series.map((s) => (
                <g key={s.key}>
                  <polyline points={data.map((d, i) => `${x(i)},${y(d[s.key])}`).join(" ")} fill="none" stroke={s.colour} strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" />
                  {(data.length === 1 || active !== null) && <circle cx={x(active ?? 0)} cy={y(data[active ?? 0]?.[s.key] ?? 0)} r={4.5} fill={s.colour} stroke="var(--surface)" strokeWidth={2} />}
                </g>
              ))
            : data.map((d, i) =>
                series.map((s, k) => {
                  const h = base - y(d[s.key]);
                  if (h <= 0) return null;
                  const left = x(i) - (series.length * bar + (series.length - 1) * 2) / 2 + k * (bar + 2);
                  const r = Math.min(4, bar / 2, h);
                  return <path key={`${i}${s.key}`} d={`M${left},${base}v${-(h - r)}q0,${-r} ${r},${-r}h${bar - 2 * r}q${r},0 ${r},${r}v${h - r}z`} fill={s.colour} opacity={active === null || active === i ? 1 : 0.45} />;
                })
              )}
        </svg>
        {active !== null && data[active] && (
          <div role="status" className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-xl border bg-surface px-3 py-2 text-xs shadow-lg print:hidden" style={side ? { right: `${100 - ((x(active) - 10) / width) * 100}%` } : { left: `${((x(active) + 10) / width) * 100}%` }}>
            <p className="mb-1 text-muted">{long(active)}</p>
            {series.map((s) => (
              <p key={s.key} className="flex items-center gap-2">
                <span className="h-0.5 w-3 rounded" style={{ background: s.colour }} />
                <b className="tabular-nums">{format(data[active][s.key])}</b> <span className="text-muted">{s.label}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export interface Part { key: string; label: string; value: number; colour: string }

/** Parts of one total. */
export function Donut({ parts, format, name }: { parts: Part[]; format: (n: number) => string; name: string }) {
  const [active, setActive] = useState<string | null>(null);
  const total = parts.reduce((s, p) => s + p.value, 0);
  const shown = parts.find((p) => p.key === active);
  const round = 2 * Math.PI * 70;
  const share = (v: number) => (v > 0 && v / total < 0.01 ? "under 1%" : `${Math.round((v / total) * 100)}%`);
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
      <div className="relative w-52 shrink-0 print:w-36">
        <svg viewBox="0 0 180 180" role="img" aria-label={name} className="-rotate-90">
          {parts.map((p, i) => {
            const before = parts.slice(0, i).reduce((s, q) => s + q.value, 0);
            const length = (p.value / total) * round;
            return (
              <circle
                key={p.key}
                cx={90}
                cy={90}
                r={70}
                fill="none"
                stroke={p.colour}
                strokeWidth={active === p.key ? 30 : 26}
                strokeDasharray={`${Math.max(0, length - (length === round ? 0 : 2))} ${round}`}
                strokeDashoffset={-(before / total) * round}
                onPointerEnter={() => setActive(p.key)}
                onPointerLeave={() => setActive(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <b className="text-lg tabular-nums print:text-sm">{format(shown?.value ?? total)}</b>
          <span className="text-xs text-muted">{shown?.label ?? "in total"}</span>
        </div>
      </div>
      <ul className="min-w-56 flex-1 divide-y text-sm print:text-xs">
        {parts.map((p) => (
          <li key={p.key} onPointerEnter={() => setActive(p.key)} onPointerLeave={() => setActive(null)} className="flex items-center gap-3 py-2.5">
            <span className="h-3 w-3 shrink-0 rounded-[4px]" style={{ background: p.colour }} aria-hidden />
            <span className="flex-1 text-muted">{p.label}</span>
            <b className="tabular-nums">{format(p.value)}</b>
            <span className="w-16 text-right tabular-nums text-muted">{share(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Named amounts, longest first. With `part`, the solid piece shows how much of the bar is done. */
export function RankBars({ rows, colour }: { rows: { key: string; label: ReactNode; value: number; text: string; part?: number }[]; colour: string }) {
  const top = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-4 print:space-y-2">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex justify-between gap-4 text-sm print:text-xs">
            <span className="min-w-0 truncate font-medium">{r.label}</span>
            <span className="shrink-0 tabular-nums text-muted">{r.text}</span>
          </div>
          <div className="mt-1.5 h-3 print:mt-1 print:h-2 overflow-hidden rounded-r" style={{ width: `${Math.max(1, (r.value / top) * 100)}%`, background: r.part === undefined ? colour : `color-mix(in srgb, ${colour} 28%, var(--surface))` }}>
            {r.part !== undefined && <div className="h-full rounded-r" style={{ width: `${(r.part / r.value) * 100}%`, background: colour }} />}
          </div>
        </li>
      ))}
    </ul>
  );
}
