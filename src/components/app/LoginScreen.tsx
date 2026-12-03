import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "@/lib/auth";
import { isFirebaseConfigured } from "@/lib/firebase";

export function LoginScreen({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-screen place-items-center bg-linear-to-b from-background to-muted p-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-soft">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-linear-to-br from-primary to-primary-glow font-semibold text-primary-foreground">FA</div>
          <div>
            <h1 className="font-semibold">Centre d'accueil Fahs-Anjra</h1>
            <p className="text-xs text-muted-foreground">Gestion quotidienne</p>
          </div>
        </div>
        {isFirebaseConfigured ? (
          <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault(); setBusy(true); setErr("");
            try { await signIn(email, pw); onDone(); } catch { setErr("E-mail ou mot de passe incorrect."); } finally { setBusy(false); }
          }}>
            <div className="space-y-1.5"><Label htmlFor="email">E-mail</Label><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="pw">Mot de passe</Label><Input id="pw" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <Button className="w-full" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</Button>
          </form>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Firebase n'est pas encore configuré. Vous pouvez tester l'application en mode démo : les données restent dans ce navigateur.
            </p>
            <Button className="w-full" onClick={async () => { await signIn("", ""); onDone(); }}>Entrer en mode démo</Button>
          </div>
        )}
      </div>
    </div>
  );
}
