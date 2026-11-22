import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  CheckCircle2,
  ClipboardCheck,
  CloudUpload,
  Download,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app/AppShell";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { cn } from "@/lib/utils";

type TratativaRow = Database["public"]["Tables"]["tratativas"]["Row"];

const PILARES_IMPACTO = [
  "Falha operacional",
  "Infraestrutura",
  "Processo",
  "Passageiro",
  "Regra de negócio",
  "Sistema",
  "Tempo de espera",
] as const;

export const Route = createFileRoute("/_authenticated/analises")({
  component: AnalisesPage,
});

function AnalisesPage() {
  const { user, profile } = Route.useRouteContext();
  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const defaultAnalyst =
    (typeof meta?.["full_name"] === "string" && meta["full_name"]) ||
    (typeof meta?.["name"] === "string" && meta["name"]) ||
    profile?.full_name ||
    user.email?.split("@")[0] ||
    "";

  const [registros, setRegistros] = useState<TratativaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [idChamada, setIdChamada] = useState("");
  const [bpAgente, setBpAgente] = useState("");
  const [supervisor, setSupervisor] = useState("");
  const [pilarImpacto, setPilarImpacto] = useState<string>("");
  const [inadmissivel, setInadmissivel] = useState<"SIM" | "NÃO" | "">("");
  const [analistaResponsavel, setAnalistaResponsavel] = useState(defaultAnalyst);
  const [resumo, setResumo] = useState("");

  const [search, setSearch] = useState("");
  const [filterInadmissivel, setFilterInadmissivel] = useState<"TODOS" | "SIM" | "NÃO">("TODOS");

  const carregarTratativas = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("tratativas")
      .select("*")
      .order("data_registro", { ascending: false });

    if (error) {
      console.error("Erro ao carregar tratativas:", error);
      toast.error("Não foi possível carregar o histórico de tratativas.");
    } else {
      setRegistros(data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    void carregarTratativas();

    const channel = supabase
      .channel("tratativas-realtime-sync")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tratativas",
        },
        () => {
          void carregarTratativas();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  const handleSalvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!inadmissivel || !pilarImpacto) return;

    setSaving(true);
    const now = new Date();
    const dataFmt = now.toISOString().replace("T", " ").substring(0, 16);
    const cleanId = idChamada.trim().toUpperCase();
    const cleanBp = bpAgente.trim().toUpperCase();
    const cleanSup = supervisor.trim().toUpperCase();
    const cleanAnalista = (analistaResponsavel.trim() || defaultAnalyst || "N/A").toUpperCase();
    const cleanResumo = resumo.trim();

    const rowKey = `WEB_${Date.now()}_${cleanId.slice(0, 12)}`;
    const rowHash = `${cleanSup}|${pilarImpacto}|${inadmissivel}|${cleanAnalista}`.slice(0, 24);

    const { error } = await supabase.from("tratativas").insert({
      row_key: rowKey,
      row_hash: rowHash,
      data_registro: dataFmt,
      id_chamada: cleanId,
      bp_agente: cleanBp,
      supervisor: cleanSup,
      pilar_impacto: pilarImpacto,
      inadmissivel,
      analista_responsavel: cleanAnalista,
      resumo: cleanResumo,
      origem: "WEB",
      created_by: user.id,
    });

    setSaving(false);

    if (error) {
      console.error("Erro ao registrar tratativa:", error);
      toast.error("Erro ao salvar análise no Supabase.");
      return;
    }

    toast.success("Análise registrada e sincronizada em tempo real!");
    setIdChamada("");
    setBpAgente("");
    setSupervisor("");
    setPilarImpacto("");
    setInadmissivel("");
    setResumo("");
  };

  const filtrados = useMemo(() => {
    const q = search.toLowerCase().trim();
    return registros.filter((item) => {
      const matchStatus =
        filterInadmissivel === "TODOS" || item.inadmissivel === filterInadmissivel;
      const matchQuery =
        !q ||
        item.id_chamada.toLowerCase().includes(q) ||
        item.bp_agente.toLowerCase().includes(q) ||
        item.supervisor.toLowerCase().includes(q) ||
        item.pilar_impacto.toLowerCase().includes(q) ||
        (item.analista_responsavel ?? "").toLowerCase().includes(q) ||
        item.resumo.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [registros, search, filterInadmissivel]);

  const totalSim = useMemo(
    () => registros.filter((r) => r.inadmissivel === "SIM").length,
    [registros],
  );

  const handleExportarExcel = async () => {
    if (filtrados.length === 0) {
      toast.warning("Nenhum registro para exportar.");
      return;
    }
    const XLSX = await import("xlsx");
    const rows = filtrados.map((r) => ({
      "Data e Hora": r.data_registro,
      "ID da Chamada": r.id_chamada,
      "BP do Agente": r.bp_agente,
      Supervisor: r.supervisor,
      "Pilar de Impacto": r.pilar_impacto,
      "É Inadmissível?": r.inadmissivel,
      "Resumo / Parecer": r.resumo,
      "Analista Responsável": r.analista_responsavel ?? "N/A",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Monitorias_Gestao");
    XLSX.writeFile(wb, "Base_Monitorias_e_Qualidade_LATAM.xlsx");
  };

  return (
    <AppShell email={user.email ?? ""}>
      <div className="flex flex-col gap-5 min-w-0">
        <header className="glass-panel flex flex-col justify-between gap-4 p-5 md:p-6 xl:flex-row xl:items-center">
          <div>
            <span className="eyebrow">Gestão & Monitoria</span>
            <h1 className="mt-1 flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-foreground">
              <ClipboardCheck className="h-6 w-6 text-primary" />
              <span>Análises e Tratativas</span>
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Sincronizado em tempo real com Supabase e a base Monitorias_Gestao.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="stat-chip">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-primary-soft">
                <ClipboardCheck className="h-4 w-4" />
              </span>
              <div>
                <div className="field-label !mb-0">Total registrado</div>
                <div className="text-sm font-black text-foreground">{registros.length}</div>
              </div>
            </div>

            <div className="stat-chip">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-destructive/15 text-destructive">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <div>
                <div className="field-label !mb-0">Inadmissíveis</div>
                <div className="text-sm font-black text-destructive">{totalSim}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleExportarExcel()}
              className="btn-ghost-glass px-3.5 py-2.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar Excel</span>
            </button>

            <button
              type="button"
              onClick={() => void carregarTratativas()}
              className="btn-ghost-glass px-3.5 py-2.5 text-xs"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
              <span>Atualizar</span>
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <section className="glass-panel flex flex-col gap-4 p-5">
            <div className="border-b border-border pb-3">
              <span className="eyebrow">Novo registro</span>
              <h2 className="mt-0.5 text-sm font-bold text-foreground">
                Parecer de Monitoria
              </h2>
            </div>

            <form onSubmit={(e) => void handleSalvar(e)} className="flex flex-col gap-3.5 text-xs">
              <div>
                <label htmlFor="id_chamada" className="field-label">
                  1. ID da Chamada *
                </label>
                <input
                  id="id_chamada"
                  type="text"
                  required
                  value={idChamada}
                  onChange={(e) => setIdChamada(e.target.value)}
                  placeholder="Ex: 515151616813"
                  className="field-input font-mono"
                />
              </div>

              <div>
                <label htmlFor="bp_agente" className="field-label">
                  2. BP do Agente *
                </label>
                <input
                  id="bp_agente"
                  type="text"
                  required
                  value={bpAgente}
                  onChange={(e) => setBpAgente(e.target.value)}
                  placeholder="Ex: 4713252"
                  className="field-input font-mono"
                />
              </div>

              <div>
                <label htmlFor="supervisor" className="field-label">
                  3. Supervisor *
                </label>
                <input
                  id="supervisor"
                  type="text"
                  required
                  value={supervisor}
                  onChange={(e) => setSupervisor(e.target.value)}
                  placeholder="Ex: CARLOS SILVA"
                  className="field-input"
                />
              </div>

              <div>
                <label htmlFor="pilar_impacto" className="field-label">
                  4. Pilar de Impacto *
                </label>
                <select
                  id="pilar_impacto"
                  required
                  value={pilarImpacto}
                  onChange={(e) => setPilarImpacto(e.target.value)}
                  className="field-input"
                >
                  <option value="" disabled>
                    Selecione um pilar...
                  </option>
                  {PILARES_IMPACTO.map((pilar) => (
                    <option key={pilar} value={pilar}>
                      {pilar}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="field-label">5. É Inadmissível? *</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setInadmissivel("SIM")}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-extrabold transition-all",
                      inadmissivel === "SIM"
                        ? "border-destructive bg-destructive/20 text-destructive"
                        : "border-border bg-surface-deep text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <ShieldAlert className="h-3.5 w-3.5" /> SIM
                  </button>
                  <button
                    type="button"
                    onClick={() => setInadmissivel("NÃO")}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-extrabold transition-all",
                      inadmissivel === "NÃO"
                        ? "border-success bg-success/20 text-success"
                        : "border-border bg-surface-deep text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> NÃO
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="analista_responsavel" className="field-label">
                  6. Analista Responsável *
                </label>
                <input
                  id="analista_responsavel"
                  type="text"
                  required
                  value={analistaResponsavel}
                  onChange={(e) => setAnalistaResponsavel(e.target.value)}
                  className="field-input"
                />
              </div>

              <div>
                <label htmlFor="resumo" className="field-label">
                  7. Resumo / Parecer da Análise *
                </label>
                <textarea
                  id="resumo"
                  rows={3}
                  required
                  value={resumo}
                  onChange={(e) => setResumo(e.target.value)}
                  placeholder="Descreva os detalhes observados..."
                  className="field-input resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving || !inadmissivel}
                className="btn-brand mt-1 w-full py-2.5 text-xs disabled:opacity-50"
              >
                <CloudUpload className="h-4 w-4" />
                <span>{saving ? "Salvando..." : "Registrar Análise"}</span>
              </button>
            </form>
          </section>

          <section className="glass-panel flex flex-col gap-4 p-5 lg:col-span-2 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-foreground">
                  Histórico de Tratativas ({filtrados.length})
                </h2>
                <div className="flex items-center gap-1 ml-2">
                  {(["TODOS", "SIM", "NÃO"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setFilterInadmissivel(status)}
                      className={cn(
                        "enhanced-chip cursor-pointer",
                        filterInadmissivel === status && "active",
                      )}
                    >
                      {status === "TODOS" ? "Todas" : `Inadmissível: ${status}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative min-w-[210px]">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar ID, BP, supervisor, analista..."
                  className="field-input !pl-8"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-surface-deep/80">
              <table className="enhanced-table whitespace-nowrap">
                <thead>
                  <tr>
                    <th>Data/Hora</th>
                    <th>ID Chamada</th>
                    <th>BP Agente</th>
                    <th>Supervisor</th>
                    <th>Pilar de Impacto</th>
                    <th className="text-center">Inadmissível?</th>
                    <th>Analista</th>
                    <th>Resumo</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        Carregando registros...
                      </td>
                    </tr>
                  ) : filtrados.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        Nenhum registro encontrado.
                      </td>
                    </tr>
                  ) : (
                    filtrados.map((item) => (
                      <tr key={item.id} className="hover:bg-surface-hover/60">
                        <td className="font-mono text-[11px] text-muted-foreground">
                          {item.data_registro}
                        </td>
                        <td className="font-mono font-bold text-foreground">{item.id_chamada}</td>
                        <td className="font-mono text-foreground/90">{item.bp_agente}</td>
                        <td className="font-semibold text-foreground">{item.supervisor}</td>
                        <td className="font-bold text-primary-soft">{item.pilar_impacto}</td>
                        <td className="text-center">
                          <span
                            className={cn(
                              "rounded-md border px-2 py-0.5 text-[10px] font-black",
                              item.inadmissivel === "SIM"
                                ? "border-destructive/30 bg-destructive/15 text-destructive"
                                : "border-success/30 bg-success/15 text-success",
                            )}
                          >
                            {item.inadmissivel}
                          </span>
                        </td>
                        <td className="text-xs text-muted-foreground">
                          {item.analista_responsavel || "N/A"}
                        </td>
                        <td className="max-w-xs truncate text-foreground/85" title={item.resumo}>
                          {item.resumo}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}