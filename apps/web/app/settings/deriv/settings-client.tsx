"use client";

import { useState } from "react";
import { Alert, Badge, Button, Field, Input } from "../../../components/ui/primitives";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function DerivConnectionForm() {
  const [token, setToken] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const masked = token ? `${"*".repeat(Math.max(token.length - 4, 4))}${token.slice(-4)}` : "No token entered";

  async function saveToken() {
    if (token.trim().length < 8) {
      setMessage({ type: "error", text: "Enter a Deriv token before saving." });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch(`${apiUrl}/api/deriv/connect-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token })
      });
      if (!response.ok) throw new Error("Token save failed");
      const json = await response.json();
      const result = (json && typeof json === "object" && "data" in json ? json.data : json) as { tokenLast4?: string };
      setToken("");
      setMessage({ type: "success", text: `Token saved. Stored token ends in ${result.tokenLast4 ?? "****"}.` });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Token save failed" });
    } finally {
      setSaving(false);
    }
  }

  function testConnection() {
    // TODO: Replace with a backend endpoint that authorizes against Deriv and returns account type without exposing secrets.
    setMessage({ type: "info", text: "Connection test placeholder: backend verification endpoint is not implemented yet." });
  }

  return (
    <div className="grid gap-4">
      <div className="rounded-lg border border-border bg-white/[0.035] p-4">
        <Badge variant="info">App ID</Badge>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          The Deriv App ID identifies this application when connecting to Deriv WebSocket endpoints. Keep tokens scoped and prefer demo accounts for testing.
        </p>
      </div>
      <Field label="Deriv token">
        <Input
          type="password"
          autoComplete="off"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder="Paste demo token for local MVP"
        />
      </Field>
      <div className="rounded-md border border-border bg-slate-950/50 p-3">
        <p className="text-xs text-muted-foreground">Masked preview</p>
        <p className="mt-1 break-all text-sm font-semibold text-slate-100">{masked}</p>
      </div>
      <Alert>
        Local MVP token storage uses the existing placeholder endpoint. Production should encrypt tokens at rest with managed keys and strict audit controls.
      </Alert>
      {message ? <Alert variant={message.type === "error" ? "danger" : message.type === "success" ? "info" : "warning"}>{message.text}</Alert> : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="button" onClick={() => void saveToken()} disabled={saving}>{saving ? "Saving" : "Save Token"}</Button>
        <Button type="button" variant="secondary" onClick={testConnection}>Test Connection</Button>
      </div>
    </div>
  );
}
