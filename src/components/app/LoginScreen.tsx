import { useState } from "react";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "@/lib/auth";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useI18n } from "@/lib/i18n";

export function LoginScreen({ onDone }: { onDone: () => void }) {
  const { t, toggleLang } = useI18n();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="grid min-h-screen place-items-center bg-linear-to-b from-background to-muted p-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-soft">
        <div className="mb-5 flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-primary to-primary-glow font-semibold text-primary-foreground">
              FA
            </div>
            <div>
              <h1 className="font-semibold">{t.app.fullTitle}</h1>
              <p className="text-xs text-muted-foreground">{t.app.dailyMgmt}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleLang}
            className="h-8 shrink-0 gap-1.5 px-2.5 text-xs"
          >
            <Languages className="size-3.5" />
            {t.app.switchLang}
          </Button>
        </div>
        {isFirebaseConfigured ? (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setErr("");
              try {
                await signIn(email, pw);
                onDone();
              } catch {
                setErr(t.login.badCreds);
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="email">{t.login.email}</Label>
              <Input
                id="email"
                dir="ltr"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pw">{t.login.password}</Label>
              <Input
                id="pw"
                dir="ltr"
                type="password"
                required
                value={pw}
                onChange={(e) => setPw(e.target.value)}
              />
            </div>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <Button className="w-full" disabled={busy}>
              {busy ? t.login.submitting : t.login.submit}
            </Button>
          </form>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{t.login.demoDesc}</p>
            <Button
              className="w-full"
              onClick={async () => {
                await signIn("", "");
                onDone();
              }}
            >
              {t.login.demoEnter}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
