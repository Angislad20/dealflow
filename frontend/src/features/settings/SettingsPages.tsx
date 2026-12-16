import { useMutation } from "@tanstack/solid-query";
import { Check, KeyRound } from "lucide-solid";
import { For, Show, createEffect, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Button, Card, Input } from "../../components/ui";
import { t } from "../../i18n/translations";
import { changePassword, updateOrganizationName } from "../../services/auth";
import { authSession, setAuthSession } from "../../stores/auth";
import {
  DISPLAY_CURRENCIES,
  displayCurrency,
  locale,
  setDisplayCurrency,
  setLocale,
  type Locale,
} from "../../stores/preferences";
import { setTheme, theme } from "../../stores/theme";

const LANGUAGES: { code: Locale; label: string }[] = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
];

export function PreferencesPage() {
  const isEn = () => locale() === "en";

  const [orgName, setOrgName] = createSignal(authSession()?.organization.name ?? "");
  const [orgSaved, setOrgSaved] = createSignal(false);
  const [orgError, setOrgError] = createSignal<string | null>(null);

  const [currentPassword, setCurrentPassword] = createSignal("");
  const [newPassword, setNewPassword] = createSignal("");
  const [pwSaved, setPwSaved] = createSignal(false);
  const [pwError, setPwError] = createSignal<string | null>(null);

  createEffect(() => {
    const current = authSession();
    if (current) {
      setOrgName(current.organization.name);
    }
  });

  const canEditOrg = () => {
    const role = authSession()?.user.role;
    return role === "admin" || role === "partner";
  };

  const orgMutation = useMutation(() => ({
    mutationFn: () => updateOrganizationName(orgName().trim()),
    onSuccess: (updatedOrg) => {
      const current = authSession();
      if (current) {
        setAuthSession({ ...current, organization: updatedOrg });
      }
      setOrgError(null);
      setOrgSaved(true);
    },
    onError: (err: Error) => {
      setOrgSaved(false);
      setOrgError(err.message);
    },
  }));

  const passwordMutation = useMutation(() => ({
    mutationFn: () =>
      changePassword({
        current_password: currentPassword(),
        new_password: newPassword(),
      }),
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setPwError(null);
      setPwSaved(true);
    },
    onError: (err: Error) => {
      setPwSaved(false);
      setPwError(err.message);
    },
  }));

  function handleOrgSubmit(event: SubmitEvent) {
    event.preventDefault();
    setOrgSaved(false);
    setOrgError(null);
    if (orgName().trim().length < 2) {
      setOrgError(
        isEn()
          ? "Organization name must be at least 2 characters."
          : "Le nom de l'organisation doit contenir au moins 2 caractères.",
      );
      return;
    }
    orgMutation.mutate();
  }

  function handlePasswordSubmit(event: SubmitEvent) {
    event.preventDefault();
    setPwSaved(false);
    setPwError(null);
    if (newPassword().length < 8) {
      setPwError(
        isEn()
          ? "New password must be at least 8 characters."
          : "Le nouveau mot de passe doit contenir au moins 8 caractères.",
      );
      return;
    }
    passwordMutation.mutate();
  }

  return (
    <PageShell title={t("prefs.title")} description={t("prefs.subtitle")}>
      <div class="grid gap-6 lg:grid-cols-2">
        <Show when={authSession()}>
          {(session) => (
            <>
              <Card
                title={isEn() ? "Workspace & Profile" : "Espace & Profil"}
                subtitle={
                  isEn()
                    ? "Your isolated fund workspace and signed-in account details"
                    : "Votre espace fonds isolé et les informations du compte connecté"
                }
              >
                <div class="space-y-4">
                  <div class="grid gap-3 rounded-sm border border-border bg-bg/50 p-3.5 text-xs sm:grid-cols-2">
                    <div>
                      <p class="text-text-muted">{isEn() ? "Full name" : "Nom complet"}</p>
                      <p class="mt-0.5 font-medium text-text">{session().user.full_name}</p>
                    </div>
                    <div>
                      <p class="text-text-muted">{isEn() ? "Email" : "Email"}</p>
                      <p class="mt-0.5 font-medium text-text">{session().user.email}</p>
                    </div>
                    <div>
                      <p class="text-text-muted">{isEn() ? "Role" : "Rôle"}</p>
                      <div class="mt-1">
                        <Badge variant="accent">{session().user.role}</Badge>
                      </div>
                    </div>
                    <div>
                      <p class="text-text-muted">
                        {isEn() ? "Workspace ID" : "Identifiant d'espace"}
                      </p>
                      <p class="mt-0.5 font-mono text-[11px] text-text-muted">
                        {session().organization.id}
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleOrgSubmit} class="space-y-3">
                    <Show when={orgError()}>
                      <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                        {orgError()}
                      </div>
                    </Show>
                    <Show when={orgSaved()}>
                      <div class="flex items-center gap-1.5 rounded-sm border border-success/30 bg-success-soft px-3 py-2 text-xs text-success">
                        <Check size={13} />
                        {isEn()
                          ? "Organization name updated."
                          : "Nom de l'organisation mis à jour."}
                      </div>
                    </Show>
                    <div class="flex flex-col gap-2 sm:flex-row sm:items-end">
                      <div class="flex-1">
                        <Input
                          label={
                            isEn() ? "Organization / Fund name" : "Nom de l'organisation / fonds"
                          }
                          value={orgName()}
                          onInput={(e) => {
                            setOrgName(e.currentTarget.value);
                            setOrgSaved(false);
                          }}
                          disabled={!canEditOrg()}
                        />
                      </div>
                      <Show when={canEditOrg()}>
                        <Button type="submit" size="sm" disabled={orgMutation.isPending}>
                          {orgMutation.isPending ? t("common.saving") : t("common.save")}
                        </Button>
                      </Show>
                    </div>
                  </form>
                </div>
              </Card>

              <Card
                title={isEn() ? "Account Security" : "Sécurité du compte"}
                subtitle={
                  isEn()
                    ? "Update your password without affecting your active workspace"
                    : "Modifiez votre mot de passe d'accès à l'espace"
                }
              >
                <form onSubmit={handlePasswordSubmit} class="space-y-3">
                  <Show when={pwError()}>
                    <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                      {pwError()}
                    </div>
                  </Show>
                  <Show when={pwSaved()}>
                    <div class="flex items-center gap-1.5 rounded-sm border border-success/30 bg-success-soft px-3 py-2 text-xs text-success">
                      <Check size={13} />
                      {isEn()
                        ? "Password updated successfully."
                        : "Mot de passe modifié avec succès."}
                    </div>
                  </Show>

                  <Input
                    label={isEn() ? "Current password" : "Mot de passe actuel"}
                    type="password"
                    value={currentPassword()}
                    onInput={(e) => setCurrentPassword(e.currentTarget.value)}
                    required
                  />
                  <Input
                    label={
                      isEn()
                        ? "New password (min. 8 chars, A-z, 0-9, no emojis)"
                        : "Nouveau mot de passe (8 car. min, Maj, min, chiffre, sans émojis)"
                    }
                    type="password"
                    minLength={8}
                    value={newPassword()}
                    onInput={(e) => setNewPassword(e.currentTarget.value)}
                    required
                  />
                  <div class="flex justify-end pt-1">
                    <Button type="submit" size="sm" disabled={passwordMutation.isPending}>
                      <KeyRound size={13} />
                      {passwordMutation.isPending
                        ? t("common.saving")
                        : isEn()
                          ? "Update password"
                          : "Modifier le mot de passe"}
                    </Button>
                  </div>
                </form>
              </Card>
            </>
          )}
        </Show>

        <Card title={t("prefs.languageTitle")} subtitle={t("prefs.languageSubtitle")}>
          <div class="flex gap-2.5">
            <For each={LANGUAGES}>
              {(item) => (
                <button
                  type="button"
                  onClick={() => setLocale(item.code)}
                  class={`cursor-pointer rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                    locale() === item.code
                      ? "border-accent bg-accent/15 text-text"
                      : "border-border-strong bg-surface text-text-muted hover:text-text"
                  }`}
                >
                  {item.label}
                </button>
              )}
            </For>
          </div>
        </Card>

        <Card title={t("prefs.themeTitle")} subtitle={t("prefs.themeSubtitle")}>
          <div class="flex gap-2.5">
            <button
              type="button"
              onClick={() => setTheme("light")}
              class={`cursor-pointer rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                theme() === "light"
                  ? "border-accent bg-accent/15 text-text"
                  : "border-border-strong bg-surface text-text-muted hover:text-text"
              }`}
            >
              {t("theme.light")}
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              class={`cursor-pointer rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                theme() === "dark"
                  ? "border-accent bg-accent/15 text-text"
                  : "border-border-strong bg-surface text-text-muted hover:text-text"
              }`}
            >
              {t("theme.dark")}
            </button>
          </div>
        </Card>

        <Card
          title={t("prefs.currencyTitle")}
          subtitle={t("prefs.currencySubtitle")}
          class="lg:col-span-2"
        >
          <div class="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <For each={DISPLAY_CURRENCIES}>
              {(curr) => (
                <button
                  type="button"
                  onClick={() => setDisplayCurrency(curr.code)}
                  class={`cursor-pointer rounded-sm border px-3.5 py-2.5 text-left transition-colors ${
                    displayCurrency() === curr.code
                      ? "border-accent bg-accent/15 text-text"
                      : "border-border-strong bg-surface text-text-muted hover:text-text"
                  }`}
                >
                  <span class="block text-sm font-semibold">{curr.code}</span>
                  <span class="mt-0.5 block text-xs opacity-80">{curr.label}</span>
                </button>
              )}
            </For>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
