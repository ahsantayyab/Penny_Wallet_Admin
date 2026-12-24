"use client";

import { useState } from "react";
import { useAction } from "@/components/actions";
import { Button, Page, Pill, Table, Tabs, Two } from "@/components/ui";
import { pw, send, usd, useApi, when } from "@/lib/api";

interface Withdrawal { id: string; userName: string; userEmail: string; amountPW: number; feePW: number; accountType?: "checking" | "savings" | "iban"; accountName?: string; routingNumber?: string; bankName: string; ibanNumber: string; phoneNumber: string; status: string; adminNote?: string; createdAt: string }

export default function Withdrawals() {
  const [status, setStatus] = useState("pending");
  const { data, error, reload } = useApi<{ withdrawals: Withdrawal[] }>(`/api/admin/withdrawals?status=${status}`);
  const act = useAction();

  function decide(w: Withdrawal, to: "processing" | "paid" | "rejected") {
    const payout = usd(w.amountPW - w.feePW);
    act({
      title: { processing: "Start on this withdrawal?", paid: `Mark ${payout} as paid?`, rejected: "Decline this withdrawal?" }[to],
      note: {
        processing: "It tells other admins you're handling it.",
        paid: "Do this only after you've sent the bank transfer. It doesn't send money by itself, and it can't be undone.",
        rejected: `${pw(w.amountPW)}, including the fee, goes back to ${w.userName}.`,
      }[to],
      fields: to === "processing" ? undefined : [{ name: "adminNote", label: to === "paid" ? "Bank transfer reference" : "Reason (the customer will see it)" }],
      button: { processing: "Start", paid: "Mark as paid", rejected: "Decline" }[to],
      danger: to === "rejected",
      run: async (v) => {
        await send(`/api/admin/withdrawals/${w.id}`, "PATCH", { status: to, ...v });
        await reload();
      },
    });
  }

  return (
    <Page title="Withdrawals" printDetail={status} note="Send each bank transfer yourself, then mark it as paid here." error={error}>
      <Tabs value={status} options={["pending", "processing", "paid", "rejected", "all"]} onChange={setStatus} />
      {data && (
        <Table
          head={["Customer", "To pay", "Bank details", "Status", "Asked", ""]}
          empty="Nothing here."
          rows={data.withdrawals.map((w) => ({
            key: w.id,
            cells: [
              <Two key="c" top={w.userName} bottom={w.userEmail} />,
              <Two key="p" top={usd(w.amountPW - w.feePW)} bottom={`${pw(w.amountPW)} less ${pw(w.feePW)} fee`} />,
              <Account key="b" w={w} />,
              <Two key="s" top={<Pill>{w.status}</Pill>} bottom={w.adminNote} />,
              when(w.createdAt),
              (w.status === "pending" || w.status === "processing") && (
                <div key="a" className="flex flex-wrap gap-2">
                  {w.status === "pending" && <Button onClick={() => decide(w, "processing")}>Start</Button>}
                  <Button kind="main" onClick={() => decide(w, "paid")}>Paid</Button>
                  <Button onClick={() => decide(w, "rejected")}>Decline</Button>
                </div>
              ),
            ],
          }))}
        />
      )}
    </Page>
  );
}

const TYPES = { checking: "US checking", savings: "US savings", iban: "IBAN" };

function Account({ w }: { w: Withdrawal }) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Two top={w.bankName} bottom={<span className="select-all">{shown ? w.ibanNumber : `•••• ${w.ibanNumber.slice(-4)}`}</span>} />
      <button type="button" aria-expanded={shown} onClick={() => setShown(!shown)} className="text-xs font-semibold text-primary underline print:hidden">{shown ? "Hide" : "Show account"}</button>
      {shown && (
        <dl className="mt-1 text-xs text-muted">
          {[["Name", w.accountName], ["Type", w.accountType && TYPES[w.accountType]], ["Routing", w.routingNumber], ["Phone", w.phoneNumber]].map(([k, v]) => v && <div key={k}><dt className="inline">{k}: </dt><dd className="inline select-all">{v}</dd></div>)}
        </dl>
      )}
    </>
  );
}
