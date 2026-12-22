import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { AppRole } from "@/lib/access";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"] & {
  permissions?: unknown;
};

export type PageKey = "painel" | "analises" | "conta";

export type FilterKey =
  | "date_range"
  | "period"
  | "agent_search"
  | "pre_filters"
  | "mes"
  | "supervisor"
  | "agente_filtro"
  | "estado"
  | "site"
  | "modelo"
  | "canal"
  | "turno"
  | "canalContato"
  | "sag"
  | "tipo"
  | "safra"
  | "estadoChamada";

export type UserAccessPermissions = {
  blocked_all: boolean;
  pages: Record<PageKey, boolean>;
  filters: Record<FilterKey, boolean>;
};

export const ALL_PAGES: { key: PageKey; label: string; path: string }[] = [
  { key: "painel", label: "Painel / Indicadores", path: "/painel" },
  { key: "analises", label: "Análises / Monitoria", path: "/analises" },
  { key: "conta", label: "Minha conta", path: "/conta" },
];

export const ALL_FILTERS: { key: FilterKey; label: string }[] = [
  { key: "date_range", label: "Intervalo de datas" },
  { key: "period", label: "Período (Mensal/Quarter)" },
  { key: "agent_search", label: "Busca de Agente/BP" },
  { key: "pre_filters", label: "Pré-Filtros (SP/SSA)" },
  { key: "mes", label: "Filtro: Mês" },
  { key: "supervisor", label: "Filtro: Supervisor" },
  { key: "agente_filtro", label: "Filtro: Agente (BP)" },
  { key: "estado", label: "Filtro: Estado" },
  { key: "site", label: "Filtro: Site" },
  { key: "modelo", label: "Filtro: Modelo" },
  { key: "canal", label: "Filtro: Canal" },
  { key: "turno", label: "Filtro: Turno" },
  { key: "canalContato", label: "Filtro: Canal Contato" },
  { key: "sag", label: "Filtro: SAG" },
  { key: "tipo", label: "Filtro: Tipo" },
  { key: "safra", label: "Filtro: Safra" },
  { key: "estadoChamada", label: "Filtro: Estado Chamada" },
];

const STORAGE_PREFIX = "latam_user_permissions_v1_";
const PERM_TTL_MS = 5 * 60 * 1000;
let permissionsColumnUnsupported = false;
const inflightLoads = new Map<string, Promise<UserAccessPermissions>>();

function isMissingColumnError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string };
  if (e.code === "42703" || e.code === "PGRST204") return true;
  if (typeof e.message === "string" && e.message.toLowerCase().includes("permissions")) {
    return true;
  }
  return false;
}

export function createDefaultPermissions(blockedAll = false): UserAccessPermissions {
  const allow = !blockedAll;
  return {
    blocked_all: blockedAll,
    pages: {
      painel: allow,
      analises: allow,
      conta: true,
    },
    filters: {
      date_range: allow,
      period: allow,
      agent_search: allow,
      pre_filters: allow,
      mes: allow,
      supervisor: allow,
      agente_filtro: allow,
      estado: allow,
      site: allow,
      modelo: allow,
      canal: allow,
      turno: allow,
      canalContato: allow,
      sag: allow,
      tipo: allow,
      safra: allow,
      estadoChamada: allow,
    },
  };
}

export function normalizePermissions(raw: unknown): UserAccessPermissions {
  const base = createDefaultPermissions(false);
  if (!raw || typeof raw !== "object") return base;

  const obj = raw as Partial<UserAccessPermissions>;
  if (obj.blocked_all === undefined && obj.pages === undefined && obj.filters === undefined) {
    return base;
  }

  const blockedAll = Boolean(obj.blocked_all);
  const pages = {
    painel: typeof obj.pages?.painel === "boolean" ? obj.pages.painel : !blockedAll,
    analises: typeof obj.pages?.analises === "boolean" ? obj.pages.analises : !blockedAll,
    conta: typeof obj.pages?.conta === "boolean" ? obj.pages.conta : true,
  };

  const filters = { ...base.filters };
  if (obj.filters && typeof obj.filters === "object") {
    for (const item of ALL_FILTERS) {
      if (typeof obj.filters[item.key] === "boolean") {
        filters[item.key] = obj.filters[item.key];
      }
    }
  }

  return {
    blocked_all: blockedAll,
    pages,
    filters,
  };
}

type StoredPermEnvelope = {
  savedAt: number;
  permissions: UserAccessPermissions;
};

function readPermEnvelope(userId: string): StoredPermEnvelope | null {
  try {
    const saved = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!saved) return null;
    const parsed = JSON.parse(saved) as Partial<StoredPermEnvelope>;
    if (parsed && typeof parsed === "object" && "permissions" in parsed) {
      return {
        savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : 0,
        permissions: normalizePermissions(parsed.permissions),
      };
    }
    return { savedAt: 0, permissions: normalizePermissions(parsed) };
  } catch {
    return null;
  }
}

export function getLocalUserPermissions(userId: string): UserAccessPermissions {
  return readPermEnvelope(userId)?.permissions ?? createDefaultPermissions(false);
}

export function setLocalUserPermissions(userId: string, perms: UserAccessPermissions): void {
  try {
    const envelope: StoredPermEnvelope = { savedAt: Date.now(), permissions: perms };
    window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(envelope));
    window.dispatchEvent(
      new CustomEvent("latam:permissions-updated", { detail: { userId, permissions: perms } }),
    );
  } catch {
    // Ignora falha de storage
  }
}

export function extractPermissionsFromProfile(
  userId: string,
  rawPermissions: unknown,
): UserAccessPermissions {
  const normalized = normalizePermissions(rawPermissions);
  setLocalUserPermissions(userId, normalized);
  return normalized;
}

export async function loadUserPermissions(userId: string): Promise<UserAccessPermissions> {
  const envelope = readPermEnvelope(userId);
  const localPerms = envelope?.permissions ?? createDefaultPermissions(false);
  if (!userId || permissionsColumnUnsupported) {
    return localPerms;
  }
  if (envelope && Date.now() - envelope.savedAt < PERM_TTL_MS) {
    return localPerms;
  }

  const existing = inflightLoads.get(userId);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("permissions")
        .eq("id", userId)
        .maybeSingle();

      if (error) {
        if (isMissingColumnError(error)) {
          permissionsColumnUnsupported = true;
        }
        return localPerms;
      }

      if (data && typeof data === "object" && "permissions" in data) {
        return extractPermissionsFromProfile(
          userId,
          (data as { permissions?: unknown }).permissions,
        );
      }
    } catch (err) {
      if (isMissingColumnError(err)) {
        permissionsColumnUnsupported = true;
      }
    }
    return localPerms;
  })().finally(() => {
    inflightLoads.delete(userId);
  });

  inflightLoads.set(userId, promise);
  return promise;
}

export async function saveUserPermissions(
  userId: string,
  perms: UserAccessPermissions,
): Promise<{ ok: boolean; persistedRemote: boolean }> {
  const normalized = normalizePermissions(perms);
  setLocalUserPermissions(userId, normalized);

  if (!userId || permissionsColumnUnsupported) {
    return { ok: true, persistedRemote: false };
  }

  try {
    const { error } = await supabase
      .from("profiles")
      .update({ permissions: normalized } as never)
      .eq("id", userId);

    if (error) {
      if (isMissingColumnError(error)) {
        permissionsColumnUnsupported = true;
      }
      return { ok: true, persistedRemote: false };
    }

    return { ok: true, persistedRemote: true };
  } catch (err) {
    if (isMissingColumnError(err)) {
      permissionsColumnUnsupported = true;
    }
    return { ok: true, persistedRemote: false };
  }
}

export function isPageAllowed(perms: UserAccessPermissions, page: PageKey): boolean {
  if (perms.blocked_all && page !== "conta") return false;
  return perms.pages[page] !== false;
}

export function isFilterAllowed(perms: UserAccessPermissions, filter: FilterKey): boolean {
  if (perms.blocked_all) return false;
  return perms.filters[filter] !== false;
}

export function applyUserPermissionsToPainelDom(
  perms: UserAccessPermissions,
  role: AppRole | null,
): void {
  if (role === "admin") return;

  const setHidden = (el: Element | null | undefined, shouldHide: boolean) => {
    if (!el) return;
    const htmlEl = el as HTMLElement;
    if (shouldHide) {
      htmlEl.style.setProperty("display", "none", "important");
      htmlEl.setAttribute("data-blocked-by-admin", "true");
    } else if (htmlEl.getAttribute("data-blocked-by-admin") === "true") {
      htmlEl.style.removeProperty("display");
      htmlEl.removeAttribute("data-blocked-by-admin");
    }
  };

  if (perms.blocked_all) {
    const painelRoot = document.getElementById("painel-root");
    setHidden(painelRoot, true);
    return;
  }

  setHidden(document.getElementById("painel-root"), false);

  const dateStart = document.getElementById("date-start");
  const dateBox =
    dateStart?.closest(".rounded-xl, div:has(#date-start)") ??
    dateStart?.parentElement?.parentElement;
  setHidden(dateBox, !isFilterAllowed(perms, "date_range"));

  const periodWrapper = document.getElementById("period-selector-wrapper");
  setHidden(periodWrapper, !isFilterAllowed(perms, "period"));

  const agentSearch = document.getElementById("agent-search-input");
  const searchBox =
    agentSearch?.closest(".rounded-xl, div:has(#agent-search-input)") ??
    agentSearch?.parentElement;
  setHidden(searchBox, !isFilterAllowed(perms, "agent_search"));

  const filterKeys: FilterKey[] = [
    "mes",
    "supervisor",
    "agente_filtro",
    "estado",
    "site",
    "modelo",
    "canal",
    "turno",
    "canalContato",
    "sag",
    "tipo",
    "safra",
    "estadoChamada",
  ];

  for (const fk of filterKeys) {
    const labelEl = document.getElementById(`label-${fk}`);
    const wrapper = labelEl?.closest(".dropdown-wrapper");
    setHidden(wrapper, !isFilterAllowed(perms, fk));
  }

  const preFilterLabel = Array.from(
    document.querySelectorAll("#main-content-area span, #main-content-area div"),
  ).find(
    (node) =>
      node.textContent?.includes("Pré-Filtros:") &&
      node.querySelectorAll("button").length >= 4,
  );
  setHidden(preFilterLabel, !isFilterAllowed(perms, "pre_filters"));
}