"use client";

import { FormEvent, useState } from "react";
import { useAction } from "@/components/actions";
import { Button, Card, INPUT, Notice, Page } from "@/components/ui";
import { send, useApi } from "@/lib/api";

interface Settings {
  platformName: string;
  supportEmail: string;
  maxCoinChangePerTransaction: number;
  withdrawalFeePercent: number;
  maintenanceMode: boolean;
  minWithdrawalPW: number;
  maxWithdrawalPW: number;
  receiptExpiryHours: number;
}

export default function SettingsPage() {
  const { data, error, reload } = useApi<{ settings: Settings }>("/api/admin/settings");
  const act = useAction();
  return (
    <Page
      title="Settings"
      print={false}
      error={error}
      loading={!data}
      actions={
        <Button
          onClick={() =>
            act({
              title: "Change your password",
              note: "You'll stay logged in here. Every other device is signed out.",
              fields: [
                { name: "currentPassword", label: "Current password", type: "password" },
                { name: "newPassword", label: "New password (12 or more characters)", type: "password", minLength: 12 },
              ],
              button: "Change password",
              run: async (v) => {
                await send("/api/admin/password", "POST", v);
                return "Your password is changed.";
              },
            })
          }
        >
          Change my password
        </Button>
      }
    >
      {data && <SettingsForm initial={data.settings} saved={reload} />}
    </Page>
  );
}

function SettingsForm({ initial, saved }: { initial: Settings; saved: () => Promise<unknown> }) {
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const num = (k: string) => Number(f.get(k));
    setBusy(true);
    setMessage(null);
    try {
      await send("/api/admin/settings", "PATCH", {
        platformName: f.get("platformName"),
        supportEmail: f.get("supportEmail"),
        maxCoinChangePerTransaction: num("maxCoinChangePerTransaction"),
        withdrawalFeePercent: num("withdrawalFeePercent"),
        minWithdrawalPW: num("minWithdrawalPW"),
        maxWithdrawalPW: num("maxWithdrawalPW"),
        receiptExpiryHours: Math.round(num("receiptExpiryHours") * 24),
        maintenanceMode: f.get("maintenanceMode") === "on",
      });
      await saved();
      setMessage({ tone: "good", text: "Settings saved. They apply right away." });
    } catch (err) {
      setMessage({ tone: "bad", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const input = (name: keyof Settings, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm font-medium">
      {label}
      <input name={name} required defaultValue={String(initial[name])} {...props} className={`${INPUT} mt-1`} />
    </label>
  );
  const whole = { type: "number", min: 0, step: 1 };
  const check = (name: keyof Settings, label: string) => (
    <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
      <input name={name} type="checkbox" defaultChecked={Boolean(initial[name])} className="h-5 w-5 accent-[var(--primary)]" /> {label}
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card title="Money">
        <div className="grid gap-4 sm:grid-cols-2">
          {input("withdrawalFeePercent", "Withdrawal fee (%)", { type: "number", min: 0, max: 50, step: 0.01 })}
          {input("minWithdrawalPW", "Smallest withdrawal in PW (100 PW = $1, 0 = no minimum)", whole)}
          {input("maxWithdrawalPW", "Largest withdrawal in PW (100 PW = $1, 0 = no maximum)", whole)}
          {input("maxCoinChangePerTransaction", "Most change on one receipt, in PW (up to 99)", { ...whole, min: 1, max: 99 })}
          {input("receiptExpiryHours", "Days until an unclaimed QR code expires (0 = never)", { ...whole, max: 365, step: "any", defaultValue: String(initial.receiptExpiryHours / 24) })}
        </div>
        <p className="mt-3 text-sm text-muted">A QR code always stops working once it&apos;s scanned and claimed. The number of days also applies to codes stores have already made.</p>
      </Card>
      <Card title="Platform">
        <div className="grid gap-4 sm:grid-cols-2">
          {input("platformName", "Name")}
          {input("supportEmail", "Support email", { type: "email" })}
        </div>
        <div className="mt-3">{check("maintenanceMode", "Maintenance mode: customers and stores can't use their accounts")}</div>
      </Card>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Button type="submit" kind="main" disabled={busy}>{busy ? "Saving…" : "Save settings"}</Button>
    </form>
  );
}
