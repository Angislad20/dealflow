import { useMutation } from "@tanstack/solid-query";
import { Lock, ShieldCheck } from "lucide-solid";
import { Show, createSignal } from "solid-js";

import { Button, Card, Input } from "../../components/ui";
import { loginUser, registerUser } from "../../services/auth";
import { setAuthSession } from "../../stores/auth";
import { locale, setLocale } from "../../stores/preferences";

export function LoginPage() {
  const isEn = () => locale() === "en";
  const [mode, setMode] = createSignal<"login" | "register">("login");
  const [organizationName, setOrganizationName] = createSignal("");
  const [fullName, setFullName] = createSignal("");
  const [email, setEmail] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);

  const authMutation = useMutation(() => ({
    mutationFn: () =>
      mode() === "login"
        ? loginUser({ email: email().trim(), password: password() })
        : registerUser({
            organization_name: organizationName().trim(),
            full_name: fullName().trim(),
            email: email().trim(),
            password: password(),
          }),
    onSuccess: (session) => {
      setError(null);
      setAuthSession(session);
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  }));

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setError(null);
    authMutation.mutate();
  }

  return (
    <div class="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10 text-text">
      <div class="w-full max-w-md space-y-6">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span aria-hidden="true" class="h-6 w-1 rounded-xs bg-accent" />
            <div>
              <p class="text-base font-semibold tracking-[0.14em] text-text">DEALFLOW</p>
              <p class="text-[11px] tracking-[0.1em] text-text-muted uppercase">
                Private Equity Intelligence
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLocale(locale() === "fr" ? "en" : "fr")}
            class="inline-flex h-8 cursor-pointer items-center justify-center rounded-sm border border-border px-2.5 text-xs font-medium text-text-muted hover:bg-surface-subtle hover:text-text"
          >
            {locale().toUpperCase()}
          </button>
        </div>

        <Card>
          <div class="mb-5 grid grid-cols-2 gap-1 rounded-sm border border-border bg-bg/60 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              class={`cursor-pointer rounded-sm py-1.5 text-xs font-medium transition-colors ${
                mode() === "login"
                  ? "bg-surface text-text shadow-xs"
                  : "text-text-muted hover:text-text"
              }`}
            >
              {isEn() ? "Sign in" : "Connexion"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              class={`cursor-pointer rounded-sm py-1.5 text-xs font-medium transition-colors ${
                mode() === "register"
                  ? "bg-surface text-text shadow-xs"
                  : "text-text-muted hover:text-text"
              }`}
            >
              {isEn() ? "Create workspace" : "Créer un espace"}
            </button>
          </div>

          <form onSubmit={handleSubmit} class="space-y-4">
            <Show when={error()}>
              <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                {error()}
              </div>
            </Show>

            <Show when={mode() === "register"}>
              <Input
                label={isEn() ? "Fund / Organization name *" : "Nom du fonds / organisation *"}
                placeholder={
                  isEn() ? "e.g. West Africa Growth Fund" : "ex. Fonds Afrique Croissance"
                }
                value={organizationName()}
                onInput={(e) => setOrganizationName(e.currentTarget.value)}
                required
              />
              <Input
                label={isEn() ? "Full name *" : "Nom complet *"}
                placeholder={isEn() ? "e.g. Christ Koffi" : "ex. Christ Koffi"}
                value={fullName()}
                onInput={(e) => setFullName(e.currentTarget.value)}
                required
              />
            </Show>

            <Input
              label={isEn() ? "Work email *" : "Email professionnel *"}
              type="email"
              placeholder="analyste@fonds.com"
              value={email()}
              onInput={(e) => setEmail(e.currentTarget.value)}
              required
            />

            <Input
              label={isEn() ? "Password *" : "Mot de passe *"}
              type="password"
              minLength={mode() === "register" ? 8 : 1}
              placeholder={
                mode() === "register"
                  ? isEn()
                    ? "Min. 8 chars (A-z, 0-9, no emojis)"
                    : "8 car. min (Maj, min, chiffre, sans émojis)"
                  : "••••••••"
              }
              value={password()}
              onInput={(e) => setPassword(e.currentTarget.value)}
              required
            />

            <Button type="submit" class="w-full" disabled={authMutation.isPending}>
              <Lock size={14} />
              {authMutation.isPending
                ? isEn()
                  ? "Authenticating..."
                  : "Authentification..."
                : mode() === "login"
                  ? isEn()
                    ? "Sign in"
                    : "Se connecter"
                  : isEn()
                    ? "Create isolated workspace"
                    : "Créer l'espace sécurisé"}
            </Button>
          </form>

          <div class="mt-5 flex items-start gap-2 border-t border-border pt-4 text-[11px] text-text-muted">
            <ShieldCheck size={14} class="mt-0.5 shrink-0 text-accent" />
            <p>
              {isEn()
                ? "Strict multi-organization isolation: every fund workspace only accesses its own companies, theses, screenings, documents, and pipeline."
                : "Isolation multi-organisations stricte : chaque espace fonds accède uniquement à ses propres entreprises, thèses, screenings, documents et pipeline."}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
