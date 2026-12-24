"use client";

import { useAction } from "@/components/actions";
import { CSV_LINK, Button, Page, Pill, Stat, Table, Two } from "@/components/ui";
import { pw, send, usd, useApi, when } from "@/lib/api";

interface Cause { id: string; name: string; description: string; category: string; bankAccount?: string; totalRaised: number; totalSettled: number; active: boolean }

export default function Donations() {
  const { data, error, reload } = useApi<{ causes: Cause[] }>("/api/admin/donations");
  const act = useAction();

  const raised = data?.causes.reduce((s, c) => s + c.totalRaised, 0) ?? 0;
  const given = data?.causes.reduce((s, c) => s + c.totalSettled, 0) ?? 0;

  const edit = (c?: Cause) =>
    act({
      title: c ? `Edit ${c.name}` : "Add a cause",
      note: c ? undefined : "Add only organisations you have an agreement with.",
      fields: [
        { name: "name", label: "Name", value: c?.name, minLength: 2 },
        { name: "category", label: "Category", value: c?.category, minLength: 2 },
        { name: "description", label: "Description", type: "textarea", value: c?.description },
        { name: "bankAccount", label: "Bank account", value: c?.bankAccount, optional: true },
      ],
      button: c ? "Save" : "Add cause",
      run: async (v) => {
        await send(c ? `/api/admin/donations/${c.id}` : "/api/admin/donations", c ? "PATCH" : "POST", v);
        await reload();
      },
    });

  const settle = (c: Cause) =>
    act({
      title: `Record money given from ${c.name}`,
      note: `${pw(c.totalRaised - c.totalSettled)} (${usd(c.totalRaised - c.totalSettled)}) is left to give. Send the money first. This only records it. Everyone will see the amount, the date and who received it.`,
      fields: [
        { name: "amount", label: "Amount given, in PW Coins (100 PW = $1)", type: "number", min: 1 },
        { name: "recipient", label: "Given to (school, hospital or charity)", minLength: 2 },
        { name: "reference", label: "Bank transfer reference (only admins see it)", minLength: 3 },
      ],
      button: "Record",
      run: async (v, key) => {
        await send(`/api/admin/donations/${c.id}/settle`, "POST", { amount: Number(v.amount), recipient: v.recipient, reference: v.reference }, key);
        await reload();
      },
    });

  const history = (c: Cause) =>
    act({
      title: `Money given from ${c.name}`,
      button: "Load payments",
      run: async () => {
        const { settlements } = await send<{ settlements: { id: string; amount: number; recipient: string; reference: string; actorName: string; createdAt: string }[] }>(`/api/admin/donations/${c.id}/settle`);
        if (settlements.length === 0) return <p>No payments recorded yet.</p>;
        return <ul className="space-y-2">{settlements.map((s) => <li key={s.id}><Two top={`${usd(s.amount)} to ${s.recipient}`} bottom={`${s.reference}, ${s.actorName}, ${when(s.createdAt)}`} /></li>)}</ul>;
      },
    });

  return (
    <Page title="Donations" error={error} loading={!data} actions={<><a href="/api/admin/donations/export" className={CSV_LINK}>Download CSV</a><Button kind="main" onClick={() => edit()}>Add cause</Button></>}>
      {data && (
        <>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Donated by customers" value={usd(raised)} />
          <Stat label="Given to charity" value={usd(given)} />
          <Stat label="Still to give" value={usd(raised - given)} note="Customers see these three totals too" />
        </div>
        <Table
          head={["Cause", "Donated", "Given", "Left to give", "Status", ""]}
          empty="No causes yet."
          rows={data.causes.map((c) => ({
            key: c.id,
            cells: [
              <Two key="n" top={c.name} bottom={c.category} />,
              usd(c.totalRaised),
              usd(c.totalSettled),
              <b key="o">{usd(c.totalRaised - c.totalSettled)}</b>,
              <Pill key="s" tone={c.active ? "good" : "neutral"}>{c.active ? "showing" : "hidden"}</Pill>,
              <div key="a" className="flex flex-wrap gap-2">
                {c.totalRaised > c.totalSettled && <Button kind="main" onClick={() => settle(c)}>Record giving</Button>}
                <Button onClick={() => history(c)}>History</Button>
                <Button onClick={() => edit(c)}>Edit</Button>
                <Button
                  onClick={() =>
                    act({
                      title: c.active ? `Hide ${c.name}?` : `Show ${c.name}?`,
                      note: c.active ? "Customers won't be able to donate to it. Its records stay." : "Customers can donate to it again.",
                      button: c.active ? "Hide" : "Show",
                      run: async () => {
                        await send(`/api/admin/donations/${c.id}`, "PATCH", { active: !c.active });
                        await reload();
                      },
                    })
                  }
                >
                  {c.active ? "Hide" : "Show"}
                </Button>
                {c.totalRaised === 0 && (
                  <Button
                    onClick={() =>
                      act({
                        title: `Delete ${c.name}?`,
                        note: "Nobody has donated to it yet. This can't be undone.",
                        button: "Delete",
                        danger: true,
                        run: async () => {
                          await send(`/api/admin/donations/${c.id}`, "DELETE");
                          await reload();
                        },
                      })
                    }
                  >
                    Delete
                  </Button>
                )}
              </div>,
            ],
          }))}
        />
        </>
      )}
    </Page>
  );
}
