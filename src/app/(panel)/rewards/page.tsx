"use client";

import { useAction } from "@/components/actions";
import { Button, Page, Pill, Table, Two } from "@/components/ui";
import { pw, send, useApi } from "@/lib/api";

interface Rule { id: string; name: string; trigger: string; target: number; amountPW: number; budgetPW: number; givenPW: number; active: boolean }

const TRIGGERS = [
  { value: "receipts_every", label: "Every time they claim this many receipts" },
  { value: "receipts_once", label: "Once, when they reach this many receipts" },
  { value: "donated_every", label: "Every time they donate this many PW Coins" },
];

function earnedBy(r: Rule) {
  const n = r.target.toLocaleString("en-US");
  const receipts = r.target === 1 ? "receipt" : "receipts";
  return { receipts_every: `Every ${n} ${receipts}`, receipts_once: `Once, at ${n} ${receipts}`, donated_every: `Every ${n} PW donated` }[r.trigger] ?? r.trigger;
}

export default function Rewards() {
  const { data, error, reload } = useApi<{ rules: Rule[] }>("/api/admin/rewards");
  const act = useAction();

  const edit = (r?: Rule) =>
    act({
      title: r ? `Edit ${r.name}` : "Add a reward",
      note: "Penny Wallet pays for rewards. They create new coins that you owe to customers.",
      fields: [
        { name: "name", label: "Name customers will see", value: r?.name, minLength: 2 },
        { name: "trigger", label: "They earn it", type: "select", options: TRIGGERS, value: r?.trigger },
        { name: "target", label: "How many", type: "number", min: 1, value: r && String(r.target) },
        { name: "amountPW", label: "Reward in PW Coins (100 PW = $1)", type: "number", min: 1, value: r && String(r.amountPW) },
        { name: "budgetPW", label: "Stop after giving out this many PW in total (0 = no limit)", type: "number", min: 0, value: String(r?.budgetPW ?? 0) },
      ],
      button: r ? "Save" : "Add reward",
      run: async (v) => {
        const body = { name: v.name, trigger: v.trigger, target: Number(v.target), amountPW: Number(v.amountPW), budgetPW: Number(v.budgetPW) };
        await send(r ? `/api/admin/rewards/${r.id}` : "/api/admin/rewards", r ? "PATCH" : "POST", body);
        await reload();
      },
    });

  return (
    <Page title="Rewards" note="Customers earn these automatically. Changes apply right away." error={error} loading={!data} actions={<Button kind="main" onClick={() => edit()}>Add reward</Button>}>
      {data && (
        <Table
          head={["Reward", "Amount", "Given so far", "Status", ""]}
          empty="No rewards yet. Customers earn nothing extra until you add one."
          rows={data.rules.map((r) => ({
            key: r.id,
            cells: [
              <Two key="n" top={r.name} bottom={earnedBy(r)} />,
              pw(r.amountPW),
              <Two key="g" top={pw(r.givenPW)} bottom={r.budgetPW > 0 ? `of ${pw(r.budgetPW)}` : "no limit"} />,
              <Pill key="s" tone={r.active ? "good" : "neutral"}>{r.active ? "on" : "off"}</Pill>,
              <div key="a" className="flex flex-wrap gap-2">
                <Button onClick={() => edit(r)}>Edit</Button>
                <Button
                  onClick={() =>
                    act({
                      title: r.active ? `Turn off ${r.name}?` : `Turn on ${r.name}?`,
                      note: r.active ? "Customers stop earning it. Coins they already earned stay theirs." : "Customers can earn it again.",
                      button: r.active ? "Turn off" : "Turn on",
                      run: async () => {
                        await send(`/api/admin/rewards/${r.id}`, "PATCH", { active: !r.active });
                        await reload();
                      },
                    })
                  }
                >
                  {r.active ? "Turn off" : "Turn on"}
                </Button>
                <Button
                  onClick={() =>
                    act({
                      title: `Delete ${r.name}?`,
                      note: "This can't be undone. Coins customers already earned stay theirs.",
                      button: "Delete",
                      danger: true,
                      run: async () => {
                        await send(`/api/admin/rewards/${r.id}`, "DELETE");
                        await reload();
                      },
                    })
                  }
                >
                  Delete
                </Button>
              </div>,
            ],
          }))}
        />
      )}
    </Page>
  );
}
