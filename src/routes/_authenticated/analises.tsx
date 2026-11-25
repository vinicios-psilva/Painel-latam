import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  ClipboardCheck,
  CloudUpload,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell, type AnalisesView } from "@/components/app/AppShell";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { hasMinRole } from "@/lib/access";
import {
  fetchRemoteGlossario,
  getPilares,
  getSubmotivos1ByPilar,
  getSubmotivos2ByPilarAndSub1,
  loadSavedGlossario,
  parseGlossarioFromExcelFile,
  saveGlossarioEverywhere,
  type GlossarioMap,
} from "@/lib/glossario-sheet";
import { cn } from "@/lib/utils";

type TratativaRow = Database["public"]["Tables"]["tratativas"]["Row"];
type NpsRecordRow = Database["public"]["Tables"]["nps_records"]["Row"];

const GIAN_REPORT_URL = "https://gian-251.github.io/reportslatam/index.html";
const VALID_VIEWS: AnalisesView[] = ["incluir", "detratores", "analises", "inadmissiveis"];

export const Route = createFileRoute("/_authenticated/analises")({
  validateSearch: (search: Record<string, unknown>): { view: AnalisesView } => {
    const raw = typeof search["view"] === "string" ? search["view"] : "incluir";
    return {
      view: VALID_VIEWS.includes(raw as AnalisesView) ? (raw as AnalisesView) : "incluir",
    };
  },
  component: AnalisesPage,
});

function AnalisesPage() {
  const { user, profile } = Route.useRouteContext();
  const { view } = Route.useSearch();
  const navigate = useNavigate();
  const userRole = profile?.role ?? "analista";

  const canViewBaseAnalises = hasMinRole(userRole, "gestor");
  const canViewInadmissiveis = hasMinRole(userRole, "gestor");

  const effectiveView: AnalisesView =
    (view === "analises" && !canViewBaseAnalises) ||
    (view === "inadmissiveis" && !canViewInadmissiveis)
      ? "incluir"
      : view;

  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const analystName =
    (typeof meta?.["full_name"] === "string" && meta["full_name"]) ||
    (typeof meta?.["name"] === "string" && meta["name"]) ||
    profile?.full_name ||
    user.email?.split("@")[0] ||
    "Analista";
  const analystEmail = user.email ?? "";
  const analystSignature = `${analystName} (${analystEmail})`;

  // Glossário dinâmico sincronizado com a aba "Glossário" da planilha
  const [glossario, setGlossario] = useState<GlossarioMap>(() => loadSavedGlossario());
  const glossarioInputRef = useRef<HTMLInputElement | null>(null);

  // Bases de dados
  const [registros, setRegistros] = useState<TratativaRow[]>([]);
  const [detratores, setDetratores] = useState<NpsRecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingDetratores, setLoadingDetratores] = useState(false);
  const [saving, setSaving] = useState(false);

  // Campos da análise e da BASE NPS
  const [idChamada, setIdChamada] = useState("");
  const [buscandoId, setBuscandoId] = useState(false);
  const [npsInfo, setNpsInfo] = useState<NpsRecordRow | null>(null);

  const [numeroPnr, setNumeroPnr] = useState("");
  const [dataContato, setDataContato] = useState("");
  const [bpAgente, setBpAgente] = useState("");
  const [rkAgente, setRkAgente] = useState("");
  const [nomeOperador, setNomeOperador] = useState("");
  const [supervisor, setSupervisor] = useState("");
  const [coordenador, setCoordenador] = useState("");
  const [sagSkill, setSagSkill] = useState("");
  const [sagAgente, setSagAgente] = useState("");
  const [estadoAtuacao, setEstadoAtuacao] = useState("");
  const [canal, setCanal] = useState("");
  const [turno, setTurno] = useState("");
  const [senioridade, setSenioridade] = useState("");
  const [motivoBaseNps, setMotivoBaseNps] = useState("");

  // Cascata do Glossário
  const [pilarImpacto, setPilarImpacto] = useState("");
  const [subMotivo1, setSubMotivo1] = useState("");
  const [subMotivo2, setSubMotivo2] = useState("");

  const [inadmissivel, setInadmissivel] = useState<"SIM" | "NÃO" | "">("");
  const [resumo, setResumo] = useState("");
  const [agoraPreview, setAgoraPreview] = useState(() => new Date().toLocaleString("pt-BR"));
  const [search, setSearch] = useState("");

  useEffect(() => {
    void fetchRemoteGlossario().then((remote) => {
      if (remote) setGlossario(remote);
    });
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setAgoraPreview(new Date().toLocaleString("pt-BR"));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const pilaresDisponiveis = useMemo(() => getPilares(glossario), [glossario]);

  const submotivos1Disponiveis = useMemo(
    () => (pilarImpacto ? getSubmotivos1ByPilar(glossario, pilarImpacto) : []),
    [glossario, pilarImpacto],
  );

  const submotivos2Disponiveis = useMemo(
    () =>
      pilarImpacto && subMotivo1
        ? getSubmotivos2ByPilarAndSub1(glossario, pilarImpacto, subMotivo1)
        : [],
    [glossario, pilarImpacto, subMotivo1],
  );

  const exemploGlossarioAtual = useMemo(() => {
    if (!pilarImpacto || !subMotivo1) return null;
    const match = submotivos2Disponiveis.find((item) => item.submotivo2 === subMotivo2);
    const ex = match?.exemplo ?? submotivos2Disponiveis[0]?.exemplo ?? "";
    return ex.trim() ? ex : null;
  }, [pilarImpacto, subMotivo1, subMotivo2, submotivos2Disponiveis]);

  const handleImportarGlossarioPlanilha = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const novoGlossario = await parseGlossarioFromExcelFile(file);
      await saveGlossarioEverywhere(novoGlossario);
      setGlossario(novoGlossario);
      setPilarImpacto("");
      setSubMotivo1("");
      setSubMotivo2("");
      toast.success(
        `Glossário atualizado da planilha (${Object.keys(novoGlossario).length} pilares carregados)!`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao ler aba Glossário da planilha.";
      toast.error(msg);
    } finally {
      e.target.value = "";
    }
  };

  // Busca automática das informações pertinentes ao ID de contato detrator na BASE NPS
  const buscarDadosBaseNps = async (idBusca: string) => {
    const clean = idBusca.trim();
    if (!clean) return;

    setBuscandoId(true);
    const { data, error } = await supabase
      .from("nps_records")
      .select("*")
      .ilike("row_key", `%${clean}%`)
      .limit(1)
      .maybeSingle();

    setBuscandoId(false);

    if (error || !data) {
      setNpsInfo(null);
      toast.info("ID não encontrado automaticamente na BASE NPS. Preencha os campos manualmente.");
      return;
    }

    setNpsInfo(data);
    setDataContato(data.data ?? "");
    setBpAgente(data.bp_agente ?? "");
    setNomeOperador(data.agente ?? "");
    setSupervisor(data.supervisor ?? "");
    setSagSkill(data.sag ?? "");
    setSagAgente(data.sag ?? "");
    setEstadoAtuacao(data.estado ?? "");
    setCanal(data.canal ?? "");
    setTurno(data.turno ?? "");
    setSenioridade(data.safra ?? "");
    setMotivoBaseNps(data.motivo ?? "");
    toast.success("Informações da BASE NPS carregadas com sucesso!");
  };

  const abrirReportGian = () => {
    const params = new URLSearchParams({
      id_chamada: idChamada.trim(),
      pnr: numeroPnr.trim(),
      data_contato: dataContato,
      bp: bpAgente.trim(),
      rk: rkAgente.trim(),
      operador: nomeOperador.trim(),
      supervisor: supervisor.trim(),
      coordenador: coordenador.trim(),
      sag: sagAgente || sagSkill,
      estado: estadoAtuacao,
      canal,
      turno,
      senioridade,
      motivo: motivoBaseNps,
      pilar: pilarImpacto,
      submotivo1: subMotivo1,
      submotivo2: subMotivo2,
      analista: analystSignature,
    });

    window.open(`${GIAN_REPORT_URL}?${params.toString()}`, "_blank", "noopener,noreferrer");
  };

  const handleSelectInadmissivel = (valor: "SIM" | "NÃO") => {
    setInadmissivel(valor);
    if (valor === "SIM") {
      toast.warning("Caso Inadmissível selecionado! Abrindo formulário de Report com dados da base...");
      abrirReportGian();
    }
  };

  const carregarTratativas = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("tratativas")
      .select("*")
      .order("data_registro", { ascending: false });

    if (error) {
      console.error("Erro ao carregar tratativas:", error);
      toast.error("Não foi possível carregar o histórico de análises.");
    } else {
      setRegistros(data ?? []);
    }
    setLoading(false);
  };

  const carregarBaseDetratores = async () => {
    setLoadingDetratores(true);
    const { data, error } = await supabase
      .from("nps_records")
      .select("*")
      .gt("d", 0)
      .order("data", { ascending: false })
      .limit(500);

    if (!error && data) {
      setDetratores(data);
    }
    setLoadingDetratores(false);
  };

  useEffect(() => {
    void carregarTratativas();
    if (effectiveView === "detratores") {
      void carregarBaseDetratores();
    }

    const channel = supabase
      .channel("tratativas-realtime-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tratativas" },
        () => {
          void carregarTratativas();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [effectiveView]);

  const handleSalvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!inadmissivel || !pilarImpacto || !subMotivo1) return;

    setSaving(true);
    const now = new Date();
    const dataFmt = now.toISOString().replace("T", " ").substring(0, 19);
    const cleanId = idChamada.trim();
    const cleanBp = bpAgente.trim().toUpperCase();
    const cleanSup = supervisor.trim().toUpperCase();

    const pilarCompleto = [pilarImpacto, subMotivo1, subMotivo2].filter(Boolean).join(" > ");

    const resumoEstruturado = [
      numeroPnr ? `PNR: ${numeroPnr}` : null,
      nomeOperador ? `Operador: ${nomeOperador} (RK: ${rkAgente || "-"})` : null,
      coordenador ? `Coord.: ${coordenador}` : null,
      `Resumo: ${resumo.trim()}`,
    ]
      .filter(Boolean)
      .join(" | ");

    const rowKey = `WEB_${Date.now()}_${cleanId.slice(0, 16)}`;
    const rowHash = `${cleanSup}|${pilarCompleto}|${inadmissivel}|${analystEmail}`.slice(0, 24);

    const { error } = await supabase.from("tratativas").insert({
      row_key: rowKey,
      row_hash: rowHash,
      data_registro: dataFmt,
      id_chamada: cleanId,
      bp_agente: cleanBp,
      supervisor: cleanSup,
      pilar_impacto: pilarCompleto,
      inadmissivel,
      analista_responsavel: analystSignature,
      resumo: resumoEstruturado,
      origem: "WEB",
      created_by: user.id,
    });

    setSaving(false);

    if (error) {
      console.error("Erro ao registrar análise:", error);
      toast.error("Erro ao salvar análise no Supabase.");
      return;
    }

    toast.success("Análise salva com data/hora automática e assinatura do analista!");
    setIdChamada("");
    setNpsInfo(null);
    setNumeroPnr("");
    setDataContato("");
    setBpAgente("");
    setRkAgente("");
    setNomeOperador("");
    setSupervisor("");
    setCoordenador("");
    setSagSkill("");
    setSagAgente("");
    setEstadoAtuacao("");
    setCanal("");
    setTurno("");
    setSenioridade("");
    setMotivoBaseNps("");
    setPilarImpacto("");
    setSubMotivo1("");
    setSubMotivo2("");
    setInadmissivel("");
    setResumo("");
  };

  const registrosFiltrados = useMemo(() => {
    const q = search.toLowerCase().trim();
    const base =
      effectiveView === "inadmissiveis"
        ? registros.filter((r) => r.inadmissivel === "SIM")
        : registros;

    if (!q) return base;
    return base.filter(
      (item) =>
        item.id_chamada.toLowerCase().includes(q) ||
        item.bp_agente.toLowerCase().includes(q) ||
        item.supervisor.toLowerCase().includes(q) ||
        item.pilar_impacto.toLowerCase().includes(q) ||
        (item.analista_responsavel ?? "").toLowerCase().includes(q) ||
        item.resumo.toLowerCase().includes(q),
    );
  }, [registros, search, effectiveView]);

  const detratoresFiltrados = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return detratores;
    return detratores.filter(
      (d) =>
        d.row_key.toLowerCase().includes(q) ||
        d.agente.toLowerCase().includes(q) ||
        d.bp_agente.toLowerCase().includes(q) ||
        d.supervisor.toLowerCase().includes(q) ||
        d.motivo.toLowerCase().includes(q),
    );
  }, [detratores, search]);

  const handleExportarExcel = async () => {
    if (registrosFiltrados.length === 0) {
      toast.warning("Nenhum registro para exportar.");
      return;
    }
    const XLSX = await import("xlsx");
    const rows = registrosFiltrados.map((r) => ({
      "AVALIADOR": r.analista_responsavel,
      "DATA DA ANÁLISE": r.data_registro,
      "ID (BASE NPS)": r.id_chamada,
      "BP (BASE NPS)": r.bp_agente,
      "SUPERVISÃO DO OPERADOR (BASE NPS)": r.supervisor,
      "PILAR / SUBMOTIVOS": r.pilar_impacto,
      "INADMISSÍVEL": r.inadmissivel,
      "RESUMO DO ATENDIMENTO": r.resumo,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Análises");
    XLSX.writeFile(wb, "Base_Monitorias_e_Qualidade_LATAM.xlsx");
  };

  return (
    <AppShell email={analystEmail} activeAnalisesView={effectiveView}>
      <div className="flex flex-col gap-5 min-w-0">
        <header className="glass-panel flex flex-col justify-between gap-4 p-5 md:p-6 xl:flex-row xl:items-center">
          <div>
            <span className="eyebrow">Qualidade LATAM · Monitoria</span>
            <h1 className="mt-1 flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-foreground">
              <ClipboardCheck className="h-6 w-6 text-primary" />
              <span>
                {effectiveView === "incluir" && "Incluir Análise"}
                {effectiveView === "detratores" && "Base de Detratores (BASE NPS)"}
                {effectiveView === "analises" && "Base de Análises"}
                {effectiveView === "inadmissiveis" && "Inadmissíveis"}
              </span>
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Analista responsável: <strong>{analystName}</strong> ({analystEmail}) · Data/Hora:{" "}
              <span className="font-mono">{agoraPreview}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {effectiveView === "incluir" && (
              <>
                <input
                  ref={glossarioInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => void handleImportarGlossarioPlanilha(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => glossarioInputRef.current?.click()}
                  className="btn-ghost-glass px-3.5 py-2.5 text-xs"
                  title="Atualiza Pilares e Subpilares lendo diretamente a aba Glossário da planilha Excel"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-primary-soft" />
                  <span>Atualizar Glossário (.xlsx)</span>
                </button>
              </>
            )}

            {(effectiveView === "analises" || effectiveView === "inadmissiveis") && (
              <button
                type="button"
                onClick={() => void handleExportarExcel()}
                className="btn-ghost-glass px-3.5 py-2.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Exportar Excel</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                void (effectiveView === "detratores"
                  ? carregarBaseDetratores()
                  : carregarTratativas())
              }
              className="btn-ghost-glass px-3.5 py-2.5 text-xs"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
              <span>Atualizar</span>
            </button>
          </div>
        </header>

        {/* VISÃO 1: INCLUIR ANÁLISE */}
        {effectiveView === "incluir" && (
          <form onSubmit={(e) => void handleSalvar(e)} className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Etapa 1: Dados da BASE NPS */}
            <section className="glass-panel flex flex-col gap-3.5 p-5 text-xs">
              <div className="border-b border-border pb-2.5">
                <span className="eyebrow">Etapa 1 · Consulta Automática</span>
                <h2 className="mt-0.5 text-sm font-bold text-foreground">
                  Dados do Contato (BASE NPS)
                </h2>
              </div>

              <div>
                <label htmlFor="id_chamada" className="field-label">
                  ID (BASE NPS) *
                </label>
                <div className="flex gap-2">
                  <input
                    id="id_chamada"
                    type="text"
                    required
                    value={idChamada}
                    onChange={(e) => setIdChamada(e.target.value)}
                    onBlur={() => void buscarDadosBaseNps(idChamada)}
                    placeholder="Cole o ID de contato detrator..."
                    className="field-input font-mono"
                  />
                  <button
                    type="button"
                    disabled={buscandoId || !idChamada.trim()}
                    onClick={() => void buscarDadosBaseNps(idChamada)}
                    className="btn-ghost-glass shrink-0 px-3"
                    title="Buscar informações na BASE NPS"
                  >
                    <Search className={cn("h-4 w-4", buscandoId && "animate-spin")} />
                  </button>
                </div>
              </div>

              {npsInfo && (
                <div className="rounded-xl border border-primary/35 bg-primary/10 p-3 text-[11px] space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-primary-soft">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Informações carregadas (BASE NPS)</span>
                  </div>
                  <div><strong>SAG SKILL (BASE NPS):</strong> {npsInfo.sag}</div>
                  <div><strong>DATA DO CONTATO (BASE NPS):</strong> {npsInfo.data}</div>
                  <div><strong>ESTADO / CANAL / TURNO (BASE NPS):</strong> {npsInfo.estado} · {npsInfo.canal} · {npsInfo.turno}</div>
                  <div><strong>SENIORIDADE (BASE NPS):</strong> {npsInfo.safra}</div>
                  <div><strong>MOTIVO DO CONTATO (BASE NPS):</strong> {npsInfo.motivo}</div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="field-label">NÚMERO DA PNR</label>
                  <input
                    type="text"
                    value={numeroPnr}
                    onChange={(e) => setNumeroPnr(e.target.value.toUpperCase())}
                    placeholder="Ex: OAAHSHB"
                    className="field-input font-mono"
                  />
                </div>
                <div>
                  <label className="field-label">DATA DO CONTATO (BASE NPS)</label>
                  <input
                    type="text"
                    value={dataContato}
                    onChange={(e) => setDataContato(e.target.value)}
                    className="field-input font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="field-label">BP (BASE NPS) *</label>
                  <input
                    type="text"
                    required
                    value={bpAgente}
                    onChange={(e) => setBpAgente(e.target.value)}
                    className="field-input font-mono"
                  />
                </div>
                <div>
                  <label className="field-label">RK (BASE NPS)</label>
                  <input
                    type="text"
                    value={rkAgente}
                    onChange={(e) => setRkAgente(e.target.value)}
                    placeholder="Ex: rk101361"
                    className="field-input font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="field-label">NOME DO OPERADOR (BASE NPS) *</label>
                <input
                  type="text"
                  required
                  value={nomeOperador}
                  onChange={(e) => setNomeOperador(e.target.value)}
                  className="field-input"
                />
              </div>

              <div>
                <label className="field-label">SUPERVISÃO DO OPERADOR (BASE NPS) *</label>
                <input
                  type="text"
                  required
                  value={supervisor}
                  onChange={(e) => setSupervisor(e.target.value)}
                  className="field-input"
                />
              </div>

              <div>
                <label className="field-label">COORDENADOR DO OPERADOR</label>
                <input
                  type="text"
                  value={coordenador}
                  onChange={(e) => setCoordenador(e.target.value)}
                  className="field-input"
                />
              </div>
            </section>

            {/* Etapa 2: Glossário Dinâmico da Planilha */}
            <section className="glass-panel flex flex-col gap-3.5 p-5 text-xs">
              <div className="border-b border-border pb-2.5">
                <span className="eyebrow">Etapa 2 · Aba Glossário</span>
                <h2 className="mt-0.5 text-sm font-bold text-foreground">
                  Pilar e Subpilares de Impacto
                </h2>
              </div>

              <div>
                <label htmlFor="pilar_impacto" className="field-label">
                  Pilar de Impacto NPS (Glossário) *
                </label>
                <select
                  id="pilar_impacto"
                  required
                  value={pilarImpacto}
                  onChange={(e) => {
                    setPilarImpacto(e.target.value);
                    setSubMotivo1("");
                    setSubMotivo2("");
                  }}
                  className="field-input"
                >
                  <option value="" disabled>
                    Selecione o pilar...
                  </option>
                  {pilaresDisponiveis.map((pilar) => (
                    <option key={pilar} value={pilar}>
                      {pilar}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="submotivo_1" className="field-label">
                  Submotivo 1 (Vinculado ao Pilar) *
                </label>
                <select
                  id="submotivo_1"
                  required
                  disabled={!pilarImpacto}
                  value={subMotivo1}
                  onChange={(e) => {
                    const novoSub1 = e.target.value;
                    setSubMotivo1(novoSub1);
                    const opcoesSub2 = getSubmotivos2ByPilarAndSub1(
                      glossario,
                      pilarImpacto,
                      novoSub1,
                    );
                    setSubMotivo2(opcoesSub2[0]?.submotivo2 ?? "");
                  }}
                  className="field-input disabled:opacity-50"
                >
                  <option value="" disabled>
                    {pilarImpacto ? "Selecione o submotivo 1..." : "Escolha o Pilar primeiro"}
                  </option>
                  {submotivos1Disponiveis.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              {submotivos2Disponiveis.some((item) => item.submotivo2) && (
                <div>
                  <label htmlFor="submotivo_2" className="field-label">
                    Submotivo 2 (Glossário) *
                  </label>
                  <select
                    id="submotivo_2"
                    required
                    value={subMotivo2}
                    onChange={(e) => setSubMotivo2(e.target.value)}
                    className="field-input"
                  >
                    {submotivos2Disponiveis.map((item, idx) => (
                      <option key={idx} value={item.submotivo2}>
                        {item.submotivo2}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {exemploGlossarioAtual && (
                <div className="rounded-xl border border-border/80 bg-surface-deep/70 p-3 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    Exemplo de cenário (Glossário):
                  </span>{" "}
                  <em>&ldquo;{exemploGlossarioAtual}&rdquo;</em>
                </div>
              )}

              <div>
                <span className="field-label">É Inadmissível? *</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSelectInadmissivel("SIM")}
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
                    onClick={() => handleSelectInadmissivel("NÃO")}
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

              {inadmissivel === "SIM" && (
                <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-[11px]">
                  <p className="font-bold text-destructive">Report de Inadmissível</p>
                  <p className="mt-1 text-muted-foreground">
                    Os dados desta análise já foram preenchidos automaticamente. Clique abaixo caso
                    precise abrir novamente o gerador de Report para preencher apenas a descrição:
                  </p>
                  <button
                    type="button"
                    onClick={abrirReportGian}
                    className="btn-brand mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Abrir Gerador de Report</span>
                  </button>
                </div>
              )}
            </section>

            {/* Etapa 3: Analista Logado, Data/Hora Automática e Parecer */}
            <section className="glass-panel flex flex-col justify-between gap-3.5 p-5 text-xs">
              <div className="flex flex-col gap-3.5">
                <div className="border-b border-border pb-2.5">
                  <span className="eyebrow">Etapa 3 · Auditoria e Parecer</span>
                  <h2 className="mt-0.5 text-sm font-bold text-foreground">
                    Conclusão da Análise
                  </h2>
                </div>

                <div>
                  <label className="field-label flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5 text-primary" />
                    <span>Analista Responsável (Logado)</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={analystSignature}
                    className="field-input bg-surface-deep/70 font-semibold text-foreground/90 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="field-label flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Data da Análise (Automática)</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={agoraPreview}
                    className="field-input bg-surface-deep/70 font-mono text-muted-foreground cursor-not-allowed"
                  />
                </div>

                <div>
                  <label htmlFor="resumo" className="field-label">
                    Resumo do Atendimento *
                  </label>
                  <textarea
                    id="resumo"
                    rows={6}
                    required
                    value={resumo}
                    onChange={(e) => setResumo(e.target.value)}
                    placeholder="Estrutura: Solicitação do passageiro + o que foi realizado pelo operador + o que deveria ter feito em casos de oportunidades."
                    className="field-input resize-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || !inadmissivel || !pilarImpacto || !subMotivo1}
                className="btn-brand w-full py-2.5 text-xs disabled:opacity-50"
              >
                <CloudUpload className="h-4 w-4" />
                <span>{saving ? "Salvando..." : "Salvar Análise"}</span>
              </button>
            </section>
          </form>
        )}

        {/* VISÃO 2: BASE DE DETRATORES */}
        {effectiveView === "detratores" && (
          <section className="glass-panel flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <h2 className="text-sm font-bold text-foreground">
                Base de Detratores — BASE NPS ({detratoresFiltrados.length})
              </h2>
              <div className="relative min-w-[250px]">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar ID, operador, BP, motivo..."
                  className="field-input !pl-8"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-surface-deep/80">
              <table className="enhanced-table whitespace-nowrap">
                <thead>
                  <tr>
                    <th>ID (BASE NPS)</th>
                    <th>DATA DO CONTATO (BASE NPS)</th>
                    <th>BP (BASE NPS)</th>
                    <th>NOME DO OPERADOR (BASE NPS)</th>
                    <th>SUPERVISÃO (BASE NPS)</th>
                    <th>SAG (BASE NPS)</th>
                    <th>MOTIVO (BASE NPS)</th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingDetratores ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        Carregando Base de Detratores...
                      </td>
                    </tr>
                  ) : detratoresFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        Nenhum contato detrator encontrado.
                      </td>
                    </tr>
                  ) : (
                    detratoresFiltrados.map((d) => (
                      <tr key={d.row_key}>
                        <td className="font-mono font-bold">{d.row_key}</td>
                        <td className="font-mono text-xs">{d.data}</td>
                        <td className="font-mono">{d.bp_agente}</td>
                        <td>{d.agente}</td>
                        <td>{d.supervisor}</td>
                        <td>{d.sag}</td>
                        <td className="max-w-xs truncate">{d.motivo}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => {
                              setIdChamada(d.row_key);
                              void buscarDadosBaseNps(d.row_key);
                              void navigate({ to: "/analises", search: { view: "incluir" } });
                            }}
                            className="text-xs font-bold text-primary-soft hover:underline"
                          >
                            Analisar ID
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* VISÕES 3 E 4: BASE DE ANÁLISES E INADMISSÍVEIS */}
        {(effectiveView === "analises" || effectiveView === "inadmissiveis") && (
          <section className="glass-panel flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <h2 className="text-sm font-bold text-foreground">
                {effectiveView === "inadmissiveis"
                  ? `Base de Inadmissíveis (${registrosFiltrados.length})`
                  : `Base de Análises (${registrosFiltrados.length})`}
              </h2>
              <div className="relative min-w-[250px]">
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
                    <th>DATA DA ANÁLISE</th>
                    <th>ID (BASE NPS)</th>
                    <th>BP (BASE NPS)</th>
                    <th>SUPERVISÃO (BASE NPS)</th>
                    <th>PILAR / SUBMOTIVOS</th>
                    <th className="text-center">INADMISSÍVEL</th>
                    <th>AVALIADOR (NOME E E-MAIL)</th>
                    <th>RESUMO DO ATENDIMENTO</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        Carregando registros...
                      </td>
                    </tr>
                  ) : registrosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        Nenhum registro encontrado.
                      </td>
                    </tr>
                  ) : (
                    registrosFiltrados.map((item) => (
                      <tr key={item.id}>
                        <td className="font-mono text-[11px] text-muted-foreground">
                          {item.data_registro}
                        </td>
                        <td className="font-mono font-bold">{item.id_chamada}</td>
                        <td className="font-mono">{item.bp_agente}</td>
                        <td>{item.supervisor}</td>
                        <td className="font-semibold text-primary-soft">{item.pilar_impacto}</td>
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
                        <td className="text-xs">{item.analista_responsavel}</td>
                        <td className="max-w-xs truncate" title={item.resumo}>
                          {item.resumo}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
} 