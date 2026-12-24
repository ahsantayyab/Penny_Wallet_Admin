"use client";

import { createContext, FormEvent, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Button, INPUT, Notice } from "./ui";

export interface ActionField {
  name: string;
  label: string;
  type?: "text" | "number" | "email" | "password" | "textarea" | "select";
  options?: { value: string; label: string }[];
  value?: string;
  optional?: boolean;
  min?: number;
  minLength?: number;
}

export interface Action {
  title: string;
  note?: ReactNode;
  fields?: ActionField[];
  button: string;
  danger?: boolean;
  /** The key stays the same while this window is open, so pressing twice can't act twice. */
  run: (values: Record<string, string>, key: string) => Promise<ReactNode | void>;
}

const Context = createContext<(action: Action) => void>(() => {});
/** Opens a confirmation window. Everything that changes something goes through one. */
export const useAction = () => useContext(Context);

export function ActionProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<{ action: Action; key: string } | null>(null);
  const start = useCallback((action: Action) => setOpen({ action, key: crypto.randomUUID() }), []);
  return (
    <Context.Provider value={start}>
      {children}
      {open && <ActionWindow key={open.key} action={open.action} actionKey={open.key} close={() => setOpen(null)} />}
    </Context.Provider>
  );
}

function ActionWindow({ action, actionKey, close }: { action: Action; actionKey: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ReactNode>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()]));
    setBusy(true);
    setError("");
    try {
      const shown = await action.run(values, actionKey);
      if (shown) setResult(shown);
      else close();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} onClose={close} aria-labelledby="action-title" className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border bg-surface p-6 text-ink backdrop:bg-black/50">
      <h2 id="action-title" className="text-lg font-bold">{action.title}</h2>
      {result ? (
        <div className="mt-4 space-y-5">
          <div className="text-sm">{result}</div>
          <Button kind="main" className="w-full" onClick={close}>Done</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-3 space-y-4">
          {action.note && <div className="text-sm text-muted">{action.note}</div>}
          {error && <Notice>{error}</Notice>}
          {action.fields?.map((f) => (
            <label key={f.name} className="block text-sm font-medium">
              {f.label}
              {f.optional && <span className="font-normal text-muted"> (optional)</span>}
              {f.type === "textarea" ? (
                <textarea name={f.name} defaultValue={f.value} required={!f.optional} rows={4} className={`${INPUT} mt-1 py-2`} />
              ) : f.type === "select" ? (
                <select name={f.name} defaultValue={f.value} className={`${INPUT} mt-1`}>
                  {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input name={f.name} type={f.type ?? "text"} step={f.type === "number" ? 1 : undefined} min={f.min} minLength={f.minLength} defaultValue={f.value} required={!f.optional} autoComplete="off" className={`${INPUT} mt-1`} />
              )}
            </label>
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={close}>Cancel</Button>
            <Button type="submit" kind={action.danger ? "danger" : "main"} disabled={busy}>{busy ? "Working…" : action.button}</Button>
          </div>
        </form>
      )}
    </dialog>
  );
}
