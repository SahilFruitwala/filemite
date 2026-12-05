import { useId, useState } from "react";
import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUi } from "@/i18n/react";

export function PasswordForm({
  fileName,
  error,
  busy,
  onSubmit,
  compact = false,
}: {
  fileName: string;
  error?: string;
  busy?: boolean;
  onSubmit: (password: string) => void;
  compact?: boolean;
}) {
  const { password: text } = useUi().common;
  const [password, setPassword] = useState("");
  const id = useId();

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (password) onSubmit(password);
      }}
    >
      {!compact && (
        <div className="flex items-center gap-2 text-sm font-medium">
          <Lock className="size-4" />
          {text.protected(fileName)}
        </div>
      )}
      <label className="sr-only" htmlFor={id}>
        {text.label(fileName)}
      </label>
      <div className={compact ? "flex flex-col gap-2" : "flex gap-2"}>
        <Input
          id={id}
          autoComplete="off"
          aria-invalid={!!error}
          placeholder={text.placeholder}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" size="lg" variant="ink" disabled={!password || busy}>
          {text.unlock}
        </Button>
      </div>
      {error ? (
        <p className="text-xs font-medium text-danger">{error}</p>
      ) : (
        !compact && (
          <p className="text-xs text-muted-foreground">
            {text.note}
          </p>
        )
      )}
    </form>
  );
}
