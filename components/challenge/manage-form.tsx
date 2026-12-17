"use client";
import { useState, useTransition, type ReactNode } from "react";
import { coachAction } from "@/lib/challenge/actions";
import { field, secondary } from "@/lib/challenge/model";
export function ManageForm({
  op,
  id,
  children,
  label,
  reason = false,
}: {
  op: string;
  id?: string;
  children?: ReactNode;
  label: string;
  reason?: boolean;
}) {
  const [pending, run] = useTransition(),
    [msg, set] = useState("");
  return (
    <form
      className="my-3 flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const fields = Object.fromEntries(
          Array.from(data.entries())
            .filter(([k]) => !["key", "op", "reason"].includes(k))
            .map(([k, v]) => [k, v === "" ? null : v]),
        );
        const action = String(data.get("op") || op);
        if (action === "task") {
          fields.active = data.has("active") ? "true" : "false";
          if (fields.mode === "done") fields.cap = fields.target = null;
        }
        run(async () => {
          try {
            set(
              (await coachAction(
                action,
                String(data.get("key") || id || "") || null,
                fields,
                String(data.get("reason") || ""),
              )) || "השינוי נשמר",
            );
          } catch {
            set("לא ניתן לשמור. נסו שוב.");
          }
        });
      }}
    >
      {children}
      {reason && (
        <label>
          סיבה (רשות)
          <input className={field} name="reason" maxLength={500} />
        </label>
      )}
      <button className={secondary} disabled={pending}>
        {pending ? "שומר…" : label}
      </button>
      <span role="status">{msg}</span>
    </form>
  );
}
