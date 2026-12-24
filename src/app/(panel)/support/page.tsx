"use client";

import { useState } from "react";
import { useAction } from "@/components/actions";
import { Button, Card, Page, Pill, Tabs } from "@/components/ui";
import { send, useApi, when } from "@/lib/api";

interface Inquiry { id: string; source: string; name: string; email: string; subject: string; message: string; status: string; adminReply?: string; createdAt: string }

export default function Support() {
  const [status, setStatus] = useState("open");
  const [source, setSource] = useState("all");
  const { data, error, reload } = useApi<{ inquiries: Inquiry[] }>(`/api/admin/support?status=${status}&source=${source === "customers" ? "user" : source === "stores" ? "store" : "all"}`);
  const act = useAction();
  return (
    <Page title="Support" printDetail={status} error={error}>
      <Tabs value={status} options={["open", "resolved", "all"]} onChange={setStatus} />
      <Tabs label="From" value={source} options={["all", "customers", "stores"]} onChange={setSource} />
      {data?.inquiries.length === 0 && <p className="text-sm text-muted">No messages here.</p>}
      {data?.inquiries.map((i) => (
        <Card key={i.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">{i.subject}</h2>
              <p className="text-xs text-muted">{i.name} · {i.email} · {when(i.createdAt)}</p>
            </div>
            <Pill>{i.status}</Pill>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-sm">{i.message}</p>
          {i.adminReply && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-soft p-3 text-sm"><b>Your reply:</b> {i.adminReply}</p>}
          <div className="mt-4 flex gap-2">
            <Button
              kind="main"
              onClick={() =>
                act({
                  title: `Reply to ${i.name}`,
                  note: "They'll see it under Support when they're logged in. The message is then marked as resolved.",
                  fields: [{ name: "adminReply", label: "Reply", type: "textarea", value: i.adminReply }],
                  button: "Send reply",
                  run: async (v) => {
                    await send(`/api/admin/support/${i.id}`, "PATCH", { ...v, status: "resolved" });
                    await reload();
                  },
                })
              }
            >
              Reply
            </Button>
            <Button
              onClick={() =>
                act({
                  title: i.status === "open" ? "Mark as resolved?" : "Open this again?",
                  button: i.status === "open" ? "Mark as resolved" : "Open again",
                  run: async () => {
                    await send(`/api/admin/support/${i.id}`, "PATCH", { status: i.status === "open" ? "resolved" : "open" });
                    await reload();
                  },
                })
              }
            >
              {i.status === "open" ? "Mark as resolved" : "Open again"}
            </Button>
          </div>
        </Card>
      ))}
    </Page>
  );
}
