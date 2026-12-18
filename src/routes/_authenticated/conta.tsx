import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app/AppShell";
import { UserAvatar, getUserIdentity } from "@/components/app/UserAvatar";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { isAllowedEmail, type AppRole } from "@/lib/access";
import { signOutEverywhere } from "@/lib/sign-out";
import {
  ALL_FILTERS,
  ALL_PAGES,
  createDefaultPermissions,
  isPageAllowed,
  extractPermissionsFromProfile,
  loadUserPermissions,
  saveUserPermissions,
  type FilterKey,
  type PageKey,
  type ProfileRow,
  type UserAccessPermissions,
} from "@/lib/user-access";
import { cn } from "@/lib/utils";

type ManagedUserItem = {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  permissions: UserAccessPermissions;
  dirtyProfile: boolean;
  dirtyPermissions: boolean;
  saving: boolean;
  expandedCustom: boolean;
};

export const Route = createFileRoute("/_authenticated/conta")({
  head: () => ({
    meta: [
      { title: "Minha conta — Qualidade LATAM" },
      { name: "description", content: "Gerencie seu acesso ao painel Qualidade LATAM." },
      { property: "og:title", content: "Minha conta — Qualidade LATAM" },
      { property: "og:description", content: "Dados de acesso e segurança da sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ContaPage,
});

function ContaPage() {
  const { user, profile } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const email = user.email ?? "";
  const allowed = isAllowedEmail(email);
  const providers = (user.app_metadata["providers"] as string[] | undefined) ?? [];
  const hasPassword = providers.includes("email");

  const currentRole: AppRole = profile?.role ?? "analista";
  const isAdmin = currentRole === "admin";
  const isGestor = currentRole === "gestor";
  const canManageUsers = isAdmin || isGestor;

  const displayName: string = String(profile?.full_name?.trim() || email.split("@")[0] || "Usuário");
  const rawAvatar = user?.user_metadata?.["avatar_url"];
  const avatarUrl = typeof rawAvatar === "string" ? rawAvatar.trim() : "";
  const userInitials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase() ?? "")
    .join("");

  const [initializing, setInitializing] = useState(true);
  const [myPermissions, setMyPermissions] = useState<UserAccessPermissions>(() =>
    createDefaultPermissions(false),
  );
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  const [usersList, setUsersList] = useState<ManagedUserItem[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setInitializing(false), 180);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    void loadUserPermissions(user.id).then((perms) => {
      if (!active) return;
      setMyPermissions(perms);
      if (!isAdmin && !isPageAllowed(perms, "conta")) {
        void navigate({ to: "/painel" });
      }
    });
    return () => {
      active = false;
    };
  }, [user?.id, isAdmin, navigate]);

  const fetchAllUsers = useCallback(async () => {
    if (!canManageUsers) return;
    setLoadingUsers(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("full_name", { ascending: true });

      if (error) {
        toast.error("Não foi possível carregar os usuários do banco.");
        setLoadingUsers(false);
        return;
      }

      const rows = (data ?? []) as ProfileRow[];
      const enriched = await Promise.all(
        rows.map(async (row) => {
          const rawPerms = (row as ProfileRow & { permissions?: unknown }).permissions;
          const perms =
            rawPerms !== undefined && rawPerms !== null
              ? extractPermissionsFromProfile(row.id, rawPerms)
              : await loadUserPermissions(row.id);
          const safeRole: AppRole =
            row.role === "admin" || row.role === "gestor" || row.role === "analista"
              ? row.role
              : "analista";
          return {
            id: row.id,
            email: row.email ?? "",
            fullName: row.full_name ?? "",
            role: safeRole,
            permissions: perms,
            dirtyProfile: false,
            dirtyPermissions: false,
            saving: false,
            expandedCustom: false,
          } satisfies ManagedUserItem;
        }),
      );

      setUsersList(enriched);
    } finally {
      setLoadingUsers(false);
    }
  }, [canManageUsers]);

  useEffect(() => {
    if (canManageUsers) {
      void fetchAllUsers();
    }
  }, [canManageUsers, fetchAllUsers]);

  async function handlePassword(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: next, current_password: current });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setCurrent("");
    setNext("");
    toast.success("Senha alterada com sucesso.");
  }

  function updateRowField(
    targetId: string,
    patch: Partial<Pick<ManagedUserItem, "fullName" | "email" | "role" | "expandedCustom">>,
  ) {
    setUsersList((prev) =>
      prev.map((u) => {
        if (u.id !== targetId) return u;
        if (!isAdmin && patch.role === "admin" && u.role !== "admin") {
          toast.warning("Gestores não podem atribuir o perfil admin.");
          return u;
        }
        const profileChanged =
          patch.fullName !== undefined || patch.email !== undefined || patch.role !== undefined;
        return {
          ...u,
          ...patch,
          dirtyProfile: profileChanged ? true : u.dirtyProfile,
        };
      }),
    );
  }

  function setRowBlockMode(targetId: string, mode: "block_all" | "allow_all" | "toggle_custom") {
    if (!isAdmin) return;
    setUsersList((prev) =>
      prev.map((u) => {
        if (u.id !== targetId) return u;
        if (mode === "toggle_custom") {
          return {
            ...u,
            expandedCustom: !u.expandedCustom,
            permissions: { ...u.permissions, blocked_all: false },
            dirtyPermissions: true,
          };
        }
        const nextPerms = createDefaultPermissions(mode === "block_all");
        return {
          ...u,
          permissions: nextPerms,
          dirtyPermissions: true,
        };
      }),
    );
  }

  function toggleRowPage(targetId: string, pageKey: PageKey) {
    if (!isAdmin) return;
    setUsersList((prev) =>
      prev.map((u) => {
        if (u.id !== targetId) return u;
        const currentVal = u.permissions.pages[pageKey];
        const nextPages = { ...u.permissions.pages, [pageKey]: !currentVal };
        return {
          ...u,
          permissions: {
            ...u.permissions,
            blocked_all: false,
            pages: nextPages,
          },
          dirtyPermissions: true,
        };
      }),
    );
  }

  function toggleRowFilter(targetId: string, filterKey: FilterKey) {
    if (!isAdmin) return;
    setUsersList((prev) =>
      prev.map((u) => {
        if (u.id !== targetId) return u;
        const currentVal = u.permissions.filters[filterKey];
        const nextFilters = { ...u.permissions.filters, [filterKey]: !currentVal };
        return {
          ...u,
          permissions: {
            ...u.permissions,
            blocked_all: false,
            filters: nextFilters,
          },
          dirtyPermissions: true,
        };
      }),
    );
  }

  async function handleSaveUserRow(targetId: string) {
    const target = usersList.find((u) => u.id === targetId);
    if (!target) return;

    if (!isAdmin && target.role === "admin") {
      toast.error("Apenas administradores podem manter ou definir o perfil admin.");
      return;
    }

    const nextEmail = target.email.trim();
    if (!nextEmail) {
      toast.error("O e-mail do usuário não pode ficar vazio.");
      return;
    }

    setUsersList((prev) =>
      prev.map((u) => (u.id === targetId ? { ...u, saving: true } : u)),
    );

    try {
      let profileUpdated = false;
      if (target.dirtyProfile) {
        const { data: updatedRows, error: profileError } = await supabase
          .from("profiles")
          .update({
            full_name: target.fullName.trim() || null,
            email: nextEmail,
            role: target.role,
          })
          .eq("id", target.id)
          .select("id");

        if (profileError) {
          const isForbidden =
            profileError.code === "42501" ||
            profileError.message.toLowerCase().includes("row-level security") ||
            profileError.message.toLowerCase().includes("permission denied");
          toast.error(
            isForbidden
              ? "RLS 403 no Supabase: verifique policies/triggers da tabela profiles no SQL Editor."
              : `Erro ao atualizar perfil: ${profileError.message}`,
          );
          return;
        }

        if (!updatedRows || updatedRows.length === 0) {
          toast.error("Nenhuma linha atualizada no Supabase (RLS bloqueou o UPDATE).");
          return;
        }
        profileUpdated = true;
      }

      if (isAdmin && target.dirtyPermissions) {
        const permResult = await saveUserPermissions(target.id, target.permissions);
        if (target.id === user.id) {
          setMyPermissions(target.permissions);
        }
        toast.success(
          permResult.persistedRemote
            ? `Permissões e perfil de ${nextEmail} salvos no banco.`
            : `Permissões aplicadas para ${nextEmail}${profileUpdated ? " e perfil salvo no banco" : ""}.`,
        );
      } else if (profileUpdated) {
        toast.success(`Perfil de ${nextEmail} atualizado.`);
      }

      setUsersList((prev) =>
        prev.map((u) =>
          u.id === targetId
            ? { ...u, email: nextEmail, dirtyProfile: false, dirtyPermissions: false }
            : u,
        ),
      );
    } finally {
      setUsersList((prev) =>
        prev.map((u) => (u.id === targetId ? { ...u, saving: false } : u)),
      );
    }
  }

  const filteredUsers = usersList.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const restrictedForMe = !isAdmin && myPermissions.blocked_all;

  return (
    <AppShell email={email}>
      {initializing ? (
        <div
          className="mx-auto flex w-full max-w-6xl flex-col gap-5"
          role="status"
          aria-live="polite"
        >
          <div className="glass-panel space-y-3 p-6">
            <Skeleton className="h-3 w-24 rounded-md" />
            <Skeleton className="h-7 w-64 rounded-lg" />
            <div className="flex gap-2 pt-1">
              <Skeleton className="h-6 w-44 rounded-full" />
              <Skeleton className="h-6 w-32 rounded-full" />
            </div>
          </div>
          <div className="glass-panel space-y-3 p-6">
            <Skeleton className="h-5 w-48 rounded-lg" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <header className="glass-panel p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-16 w-16 shrink-0 rounded-2xl border border-brand-indigo/40 object-cover shadow-md"
                  />
                ) : (
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-brand-indigo/40 bg-accent text-lg font-extrabold text-primary-soft shadow-md">
                    {userInitials || "KL"}
                  </div>
                )}

                <div>
                  <span className="eyebrow">Minha conta</span>
                  <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">
                    {displayName}
                  </h1>
                  <p className="text-xs font-medium text-muted-foreground">{email}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold">
                    {allowed ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-success">
                        <BadgeCheck className="h-3.5 w-3.5" /> Acesso aos dados liberado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-primary-soft">
                        <ShieldAlert className="h-3.5 w-3.5" /> Sem acesso aos dados (use um e-mail
                        @konecta.com)
                      </span>
                    )}
                    <span className="rounded-full border border-border bg-secondary px-3 py-1 uppercase text-foreground">
                      Perfil: {currentRole}
                    </span>
                    <span className="rounded-full border border-border bg-secondary px-3 py-1 text-muted-foreground">
                      Entrou com: {providers.length ? providers.join(", ") : "e-mail"}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void signOutEverywhere(queryClient)}
                className="btn-ghost-glass px-4 py-2 text-xs"
              >
                <LogOut className="h-4 w-4" /> Sair
              </button>
            </div>
          </header>

          {restrictedForMe && (
            <div className="glass-panel border-destructive/40 bg-destructive/10 p-4 text-xs font-semibold text-destructive flex items-center gap-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                Sua conta possui bloqueio geral aplicado pelo administrador. Os recursos
                restringidos permanecem ocultos para o seu perfil.
              </span>
            </div>
          )}

          {hasPassword && (
            <section className="glass-panel p-6">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary/15 text-primary-soft">
                  <KeyRound className="h-4 w-4" />
                </span>
                <h2 className="text-base font-bold text-foreground">Alterar senha</h2>
              </div>
              <form onSubmit={handlePassword} className="mt-5 grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="current" className="field-label">
                    Senha atual
                  </label>
                  <input
                    id="current"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                    className="field-input !py-2.5 !text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="next" className="field-label">
                    Nova senha
                  </label>
                  <input
                    id="next"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={next}
                    onChange={(e) => setNext(e.target.value)}
                    className="field-input !py-2.5 !text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-brand h-10 px-5 text-xs disabled:opacity-60"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />} Salvar nova senha
                  </button>
                </div>
              </form>
            </section>
          )}

          {canManageUsers && (
            <section className="glass-panel flex flex-col gap-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-primary-soft border border-brand-indigo/30">
                    {isAdmin ? (
                      <Users className="h-4 w-4" />
                    ) : (
                      <UserCog className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <span className="eyebrow">
                      {isAdmin ? "Administração de Usuários" : "Gestão de Usuários (Visão Gestor)"}
                    </span>
                    <h2 className="text-base font-extrabold text-foreground">
                      {isAdmin
                        ? "Usuários com acesso ao sistema"
                        : "Perfis e informações de usuários"}
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      {isAdmin
                        ? "Altere dados do perfil, tipo de perfil, bloqueie/libere tudo ou personalize páginas e filtros. Recursos bloqueados somem da visão do usuário."
                        : "Altere informações do perfil e tipo de perfil (exceto perfil admin)."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Buscar nome, e-mail ou perfil..."
                    className="field-input !w-60"
                  />
                  <button
                    type="button"
                    onClick={() => void fetchAllUsers()}
                    className="btn-ghost-glass px-3 py-2 text-xs"
                  >
                    <RefreshCw className={cn("h-3.5 w-3.5", loadingUsers && "animate-spin")} />
                    <span>Atualizar</span>
                  </button>
                </div>
              </div>

              {loadingUsers ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="rounded-xl border border-border bg-surface-deep/60 p-6 text-center text-xs text-muted-foreground">
                  Nenhum usuário encontrado na base de perfis.
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {filteredUsers.map((u) => {
                    const rowBlockedAll = u.permissions.blocked_all;
                    const rowDirty = u.dirtyProfile || u.dirtyPermissions;
                    const rowInitials = (u.fullName || u.email || "U")
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part: string) => part[0]?.toUpperCase() ?? "")
                      .join("");

                    return (
                      <div
                        key={u.id}
                        className="rounded-xl border border-border bg-surface-deep/75 p-3.5 transition-colors hover:border-brand-indigo/40"
                      >
                        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                          <div className="flex items-center gap-3 xl:w-10 shrink-0">
                            <div className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-card text-xs font-extrabold text-primary-soft">
                              {rowInitials || "U"}
                            </div>
                          </div>

                          <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
                            <div>
                              <span className="field-label">Nome</span>
                              <input
                                type="text"
                                value={u.fullName}
                                onChange={(e) =>
                                  updateRowField(u.id, { fullName: e.target.value })
                                }
                                placeholder="Nome do usuário"
                                className="field-input"
                              />
                            </div>
                            <div>
                              <span className="field-label">E-mail</span>
                              <input
                                type="email"
                                value={u.email}
                                onChange={(e) => updateRowField(u.id, { email: e.target.value })}
                                placeholder="usuario@konecta.com"
                                className="field-input"
                              />
                            </div>
                            <div>
                              <span className="field-label">Tipo de perfil</span>
                              <select
                                value={u.role}
                                disabled={!isAdmin && u.role === "admin"}
                                onChange={(e) =>
                                  updateRowField(u.id, { role: e.target.value as AppRole })
                                }
                                className="field-input"
                              >
                                <option value="analista">analista</option>
                                <option value="gestor">gestor</option>
                                {isAdmin && <option value="admin">admin</option>}
                              </select>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setRowBlockMode(u.id, "block_all")}
                                  className={cn(
                                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-bold transition-all cursor-pointer",
                                    rowBlockedAll
                                      ? "border-destructive bg-destructive/20 text-destructive"
                                      : "border-border bg-secondary text-muted-foreground hover:text-destructive hover:border-destructive/40",
                                  )}
                                  title="Bloqueia todo o acesso ao sistema e oculta os módulos"
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                  <span>Bloquear tudo</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setRowBlockMode(u.id, "allow_all")}
                                  className={cn(
                                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-bold transition-all cursor-pointer",
                                    !rowBlockedAll &&
                                      Object.values(u.permissions.pages).every(Boolean) &&
                                      Object.values(u.permissions.filters).every(Boolean)
                                      ? "border-success/40 bg-success/15 text-success"
                                      : "border-border bg-secondary text-muted-foreground hover:text-success hover:border-success/40",
                                  )}
                                  title="Libera todas as páginas e filtros do sistema"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Liberar tudo</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setRowBlockMode(u.id, "toggle_custom")}
                                  className={cn(
                                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-bold transition-all cursor-pointer",
                                    u.expandedCustom
                                      ? "border-brand-indigo bg-accent text-primary-soft"
                                      : "border-border bg-secondary text-foreground hover:bg-surface-hover",
                                  )}
                                >
                                  <SlidersHorizontal className="h-3.5 w-3.5 text-primary-soft" />
                                  <span>Personalizar</span>
                                  {u.expandedCustom ? (
                                    <ChevronUp className="h-3 w-3" />
                                  ) : (
                                    <ChevronDown className="h-3 w-3" />
                                  )}
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              disabled={u.saving || !rowDirty}
                              onClick={() => void handleSaveUserRow(u.id)}
                              className={cn(
                                "btn-brand px-3.5 py-2 text-[11px] disabled:opacity-45",
                                rowDirty && "ring-2 ring-brand-indigo/50",
                              )}
                            >
                              {u.saving ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Save className="h-3.5 w-3.5" />
                              )}
                              <span>Salvar</span>
                            </button>
                          </div>
                        </div>

                        {isAdmin && u.expandedCustom && (
                          <div className="mt-3.5 flex flex-col gap-3.5 rounded-xl border border-border/80 bg-card/70 p-4 text-xs">
                            <div className="flex items-center justify-between border-b border-border/60 pb-2">
                              <span className="flex items-center gap-1.5 font-bold text-foreground">
                                <ShieldCheck className="h-4 w-4 text-primary-soft" />
                                <span>
                                  Permissões de {u.fullName || u.email} — o que estiver desmarcado
                                  desaparece da visão do usuário
                                </span>
                              </span>
                            </div>

                            <div>
                              <span className="field-label">Páginas / Módulos</span>
                              <div className="flex flex-wrap gap-2">
                                {ALL_PAGES.map((pg) => {
                                  const active =
                                    !u.permissions.blocked_all && u.permissions.pages[pg.key];
                                  return (
                                    <button
                                      key={pg.key}
                                      type="button"
                                      onClick={() => toggleRowPage(u.id, pg.key)}
                                      className={cn(
                                        "rounded-lg border px-3 py-1.5 text-[11px] font-bold transition-all cursor-pointer",
                                        active
                                          ? "border-brand-indigo bg-accent text-foreground"
                                          : "border-destructive/35 bg-destructive/10 text-destructive line-through",
                                      )}
                                    >
                                      {pg.label} ({active ? "Visível" : "Oculto"})
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div>
                              <span className="field-label">Filtros do Painel</span>
                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                                {ALL_FILTERS.map((flt) => {
                                  const active =
                                    !u.permissions.blocked_all && u.permissions.filters[flt.key];
                                  return (
                                    <button
                                      key={flt.key}
                                      type="button"
                                      onClick={() => toggleRowFilter(u.id, flt.key)}
                                      className={cn(
                                        "rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-all cursor-pointer truncate",
                                        active
                                          ? "border-border bg-surface-deep text-foreground hover:border-brand-indigo/50"
                                          : "border-destructive/35 bg-destructive/10 text-destructive line-through",
                                      )}
                                      title={`${flt.label}: ${active ? "Visível" : "Bloqueado (oculto)"}`}
                                    >
                                      {flt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </AppShell>
  );
}