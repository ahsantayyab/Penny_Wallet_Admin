"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Banknote, HeartHandshake, Percent, Store, Users, UsersRound, Wallet } from "lucide-react";
import { ChartCard, Donut, RankBars, TimeChart } from "@/components/charts";
import { Notice, Page, Stat, Table, Tabs } from "@/components/ui";
import { pw, usd, useApi, when } from "@/lib/api";

interface Stats {
  stats: Record<"totalUsers" | "totalStores" | "pendingStores" | "customerCoins" | "heldCoins" | "storeCoins" | "familyCoins" | "openWithdrawals" | "feesEarned" | "totalDonations" | "donationsGiven", number>;
  recentDonations: { id: string; userName: string; causeName: string; amount: number; createdAt: string }[];
}

interface Analytics {
  unit: "day" | "week" | "month";
  points: { at: string; credit: number; withdrawal: number; donation: number; reward: number; customers: number; stores: number }[];
  activity: { type: string; amount: number; count: number }[];
  topStores: { id: string; name: string; amount: number }[];
  causes: { id: string; name: string; raised: number; given: number }[];
}

const RANGES: Record<string, string> = { "7 days": "7", "30 days": "30", "90 days": "90", "12 months": "365" };
const TYPES: Record<string, string> = { credit: "Receipts claimed", donation: "Donations", withdrawal: "Withdrawals", reward: "Rewards", family_contribution: "Added to a family wallet", family_withdrawal: "Taken from a family wallet", transfer: "Transfers" };
const MONEY = [
  { key: "credit", label: "Change given", colour: "var(--series-1)" },
  { key: "withdrawal", label: "Withdrawn", colour: "var(--series-2)" },
  { key: "donation", label: "Donated", colour: "var(--series-3)" },
  { key: "reward", label: "Rewards", colour: "var(--series-4)" },
];
const PEOPLE = [
  { key: "customers", label: "Customers", colour: "var(--series-1)" },
  { key: "stores", label: "Stores", colour: "var(--series-2)" },
];

const n = (v: number) => v.toLocaleString("en-US");

export default function Overview() {
  const [range, setRange] = useState("30 days");
  const { data, error } = useApi<Stats>("/api/admin/stats");
  const fresh = useApi<Analytics>(`/api/admin/analytics?days=${RANGES[range]}`);
  const risk = useApi<{ mismatches: unknown[] }>("/api/admin/risk");
  const s = data?.stats;
  const todo = s
    ? [
        { href: "/withdrawals", count: s.openWithdrawals, text: "withdrawals to pay or decline" },
        { href: "/stores", count: s.pendingStores, text: "stores waiting for approval" },
        { href: "/holds", count: risk.data?.mismatches.length ?? 0, text: "balances that don't match their records" },
      ].filter((t) => t.count > 0)
    : [];
  return (
    <Page title="Overview" note="How Penny Wallet is doing right now, and what needs you." error={error} loading={!s} printDetail={`Graphs: last ${range}`}>
      {s && data && (
        <>
          {todo.length > 0 && (
            <ul className="grid gap-3 print:hidden md:grid-cols-3">
              {todo.map((t) => (
                <li key={t.href}>
                  <Link href={t.href} className="flex h-full items-center gap-4 rounded-2xl bg-copper-soft px-5 py-4 text-copper transition-opacity hover:opacity-80">
                    <b className="text-2xl tabular-nums">{n(t.count)}</b>
                    <span className="flex-1 text-sm font-medium">{t.text}</span>
                    <ArrowRight size={18} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 print:grid-cols-4 print:gap-2">
            <Stat icon={Wallet} label="In customer wallets" value={pw(s.customerCoins)} note={`${pw(s.heldCoins)} more on hold`} />
            <Stat icon={Store} label="In store balances" value={pw(s.storeCoins)} note={`${n(s.totalStores)} approved stores`} />
            <Stat icon={UsersRound} label="In family wallets" value={pw(s.familyCoins)} />
            <Stat icon={Percent} label="Withdrawal fees earned" value={usd(s.feesEarned)} note="Paid withdrawals only" />
            <Stat icon={Users} label="Customers" value={n(s.totalUsers)} />
            <Stat icon={Banknote} label="Open withdrawals" value={n(s.openWithdrawals)} />
            <Stat icon={HeartHandshake} label="Donated in total" value={usd(s.totalDonations)} note={`${usd(s.donationsGiven)} given to charity`} />
            <Stat icon={HeartHandshake} label="Donations still to give" value={usd(s.totalDonations - s.donationsGiven)} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 print:pt-0">
            <h2 className="text-xl font-bold">Activity <span className="hidden print:inline">in the last {range}</span></h2>
            <Tabs value={range} options={Object.keys(RANGES)} onChange={setRange} />
          </div>
          {fresh.error && <Notice>{fresh.error}</Notice>}
          <Charts fresh={fresh.data} stats={s} />

          <h2 className="pt-4 text-xl font-bold print:pt-0">Latest donations</h2>
          <Table head={["Customer", "Cause", "Amount", "When"]} empty="No donations yet." rows={data.recentDonations.map((d) => ({ key: d.id, cells: [d.userName, d.causeName, pw(d.amount), when(d.createdAt)] }))} />
        </>
      )}
    </Page>
  );
}

function Charts({ fresh, stats: s }: { fresh?: Analytics; stats: Stats["stats"] }) {
  // The last graphs stay, faded, while a new period loads, so the page doesn't jump.
  const [data, setData] = useState(fresh);
  if (fresh && fresh !== data) setData(fresh);
  if (!data) return <p className="h-96 text-sm text-muted">Loading the graphs…</p>;

  const date = (i: number, options: Intl.DateTimeFormatOptions) => new Date(data.points[i].at).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
  const label = (i: number) => date(i, data.unit === "month" ? { month: "short" } : { month: "short", day: "numeric" });
  const long = (i: number) => (data.unit === "month" ? date(i, { month: "long", year: "numeric" }) : `${data.unit === "week" ? "Week of " : ""}${date(i, { dateStyle: "medium" })}`);
  const points = data.points as unknown as Record<string, number>[];
  const each = { day: "Each day", week: "Each week", month: "Each month" }[data.unit];
  const places = [
    { key: "customers", label: "Customers can spend", value: s.customerCoins, colour: "var(--series-1)" },
    { key: "stores", label: "Stores", value: s.storeCoins, colour: "var(--series-2)" },
    { key: "families", label: "Family wallets", value: s.familyCoins, colour: "var(--series-3)" },
    { key: "held", label: "On hold", value: s.heldCoins, colour: "var(--series-4)" },
  ];
  const none = (keys: string[]) => points.every((p) => keys.every((k) => !p[k]));

  return (
    <div aria-busy={!fresh} className={`grid gap-6 transition-opacity lg:grid-cols-2 print:grid-cols-2 print:gap-3 ${fresh ? "" : "opacity-50"}`}>
      <ChartCard className="lg:col-span-2 print:col-span-2" title="Coins moved" note={`${each}, in PW Coins`} empty={none(MONEY.map((m) => m.key))} table={{ head: ["When", ...MONEY.map((m) => m.label)], rows: points.map((p, i) => ({ key: String(i), cells: [long(i), ...MONEY.map((m) => pw(p[m.key]))] })) }}>
        <TimeChart name="Coins moved over time" kind="lines" series={MONEY} data={points} label={label} long={long} format={pw} />
      </ChartCard>
      <ChartCard title="New customers and stores" note={each} empty={none(["customers", "stores"])} table={{ head: ["When", "Customers", "Stores"], rows: points.map((p, i) => ({ key: String(i), cells: [long(i), n(p.customers), n(p.stores)] })) }}>
        <TimeChart name="New customers and stores over time" kind="bars" series={PEOPLE} data={points} label={label} long={long} />
      </ChartCard>
      <ChartCard title="What people do" note="Number of times" empty={data.activity.length === 0} table={{ head: ["What", "Times", "Coins"], rows: data.activity.map((a) => ({ key: a.type, cells: [TYPES[a.type] ?? a.type, n(a.count), pw(a.amount)] })) }}>
        <RankBars colour="var(--series-1)" rows={data.activity.map((a) => ({ key: a.type, label: TYPES[a.type] ?? a.type, value: a.count, text: n(a.count) }))} />
      </ChartCard>
      <ChartCard title="Stores that gave the most change" note="Top six" empty={data.topStores.length === 0} table={{ head: ["Store", "Change given"], rows: data.topStores.map((t) => ({ key: t.id, cells: [t.name, pw(t.amount)] })) }}>
        <RankBars colour="var(--series-1)" rows={data.topStores.map((t) => ({ key: t.id, label: <Link href={`/stores/${t.id}`} className="hover:underline">{t.name}</Link>, value: t.amount, text: pw(t.amount) }))} />
      </ChartCard>
      <ChartCard title="Donations by cause" note="All time. The solid part is already given to charity." empty={data.causes.length === 0} table={{ head: ["Cause", "Donated", "Given"], rows: data.causes.map((c) => ({ key: c.id, cells: [c.name, usd(c.raised), usd(c.given)] })) }}>
        <RankBars colour="var(--series-3)" rows={data.causes.map((c) => ({ key: c.id, label: c.name, value: c.raised, part: c.given, text: `${usd(c.given)} of ${usd(c.raised)}` }))} />
      </ChartCard>
      <ChartCard className="lg:col-span-2 print:col-span-2" title="Where the coins are now" note="All coins in Penny Wallet at this moment" empty={places.every((p) => p.value === 0)} table={{ head: ["Where", "Coins"], rows: places.map((p) => ({ key: p.key, cells: [p.label, pw(p.value)] })) }}>
        <Donut name="Where the coins are now" parts={places} format={pw} />
      </ChartCard>
    </div>
  );
}
