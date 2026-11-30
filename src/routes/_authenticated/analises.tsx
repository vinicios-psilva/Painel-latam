import { ReportDesvioCard, type ReportDesvioData } from "@/routes/_authenticated/ReportDesvioCard";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  ClipboardCheck,
  CloudUpload,
  Download,
  FileSpreadsheet,
  Lock,
  MessageSquareQuote,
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

const VALID_VIEWS: AnalisesView[] = ["incluir", "detratores", "analises", "inadmissiveis"];

const MOTIVOS_CONTATO_OPCOES = [
  "Não identificado",
  "Reembolso",
  "Reembolso (ou Cancelamento e Reembolso)",
  "Cancelamento e Reembolso (ou Cancelamento / LATAM Pass)",
  "Cancelamento",
  "Remarcação voluntária (ou Remarcação / Reserva de agência)",
  "Remarcação involuntária",
  "Bagagem",
  "Informação",
  "Pagamento",
  "Serviços especiais",
  "Check-in",
  "Erro app",
  "Upgrade",
  "Erro de compra",
  "Assento",
  "Compra de passagem com milhas",
] as const;

function isCanalVoz(canalValor: string): boolean {
  const normalized = canalValor.trim().toUpperCase();
  return normalized === "VOZ" || normalized === "VOICE" || normalized === "TELEFONE";
}

function formatRkFromBp(bpValor: string, rowKey?: string): string {
  const digits = bpValor.replace(/\D/g, "");
  if (digits) {
    return `rk${digits.slice(-6).padStart(6, "0")}`;
  }
  const match = (rowKey ?? "").match(/rk\d+/i);
  return match ? match[0].toLowerCase() : "";
}

function createInitialReportData(): ReportDesvioData {
  return {
    modelo: "blue",
    agente: "",
    rkBp: "",
    celula: "PV2 LUA",
    supervisor: "",
    data: "",
    duracao: "00:00:00",
    hora: "",
    idChamada: "",
    notaNps: "",
    resumo: "",
    oportunidade: "",
    acao: "Feedback individual",
    retorno: "24 horas",
    responsavel: "",
  };
}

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

  const [glossario, setGlossario] = useState<GlossarioMap>(() => loadSavedGlossario());
  const glossarioInputRef = useRef<HTMLInputElement | null>(null);

  const [registros, setRegistros] = useState<TratativaRow[]>([]);
  const [detratores, setDetratores] = useState<NpsRecordRow[]>([]);
  const [emailsMap, setEmailsMap] = useState<Record<string, { email: string; coordenador: string }>>({});
  const [loading, setLoading] = useState(true);
  const [loadingDetratores, setLoadingDetratores] = useState(false);
  const [saving, setSaving] = useState(false);

  const [idChamada, setIdChamada] = useState("");
  const [buscandoId, setBuscandoId] = useState(false);
  const [npsInfo, setNpsInfo] = useState<NpsRecordRow | null>(null);
  const [baseNpsBloqueada, setBaseNpsBloqueada] = useState(false);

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
  const [dataRespostaNps, setDataRespostaNps] = useState("");
  const [sagPesquisa, setSagPesquisa] = useState("");

  const [notaNps, setNotaNps] = useState("");
  const [categoriaCliente, setCategoriaCliente] = useState("");
  const [motivoInsatisfacao, setMotivoInsatisfacao] = useState("");
  const [verbatim1, setVerbatim1] = useState("");
  const [verbatim2, setVerbatim2] = useState("");

  const [motivoContato, setMotivoContato] = useState("");
  const [submotivoContato, setSubmotivoContato] = useState("");
  const [qtdAtendimentosJornada, setQtdAtendimentosJornada] = useState("");
  const [agenteConsiderouBot, setAgenteConsiderouBot] = useState<"Sim" | "Não" | "">("");
  const [agenteFomentouNps, setAgenteFomentouNps] = useState<"Sim" | "Não" | "">("");
  const [possibilidadeRechamada, setPossibilidadeRechamada] = useState<"Sim" | "Não" | "">("");

  const [pilarImpacto, setPilarImpacto] = useState("");
  const [subMotivo1, setSubMotivo1] = useState("");
  const [subMotivo2, setSubMotivo2] = useState("");

  const [inadmissivel, setInadmissivel] = useState<"SIM" | "NÃO" | "">("");
  const [resumo, setResumo] = useState("");
  const [reportData, setReportData] = useState<ReportDesvioData>(createInitialReportData);
  const [agoraPreview, setAgoraPreview] = useState(() => new Date().toLocaleString("pt-BR"));
  const [search, setSearch] = useState("");

  const supervisorEmailAtual = useMemo(() => {
    const key = supervisor.trim().toUpperCase();
    return key ? emailsMap[key]?.email ?? null : null;
  }, [supervisor, emailsMap]);

  const mostrarCampoBot = useMemo(() => {
    const canalAtivo = (canal || npsInfo?.canal || "").trim();
    if (!canalAtivo || canalAtivo === "-") return true;
    return !isCanalVoz(canalAtivo);
  }, [canal, npsInfo]);

  useEffect(() => {
    if (!mostrarCampoBot) {
      setAgenteConsiderouBot("");
    }
  }, [mostrarCampoBot]);

  useEffect(() => {
    void fetchRemoteGlossario().then((remote) => {
      if (remote) setGlossario(remote);
    });

    void supabase
      .from("supervisores_emails")
      .select("supervisor,email,coordenador")
      .then(({ data }) => {
        if (!data) return;
        const map: Record<string, { email: string; coordenador: string }> = {};
        for (const item of data) {
          map[item.supervisor.trim().toUpperCase()] = {
            email: item.email,
            coordenador: item.coordenador,
          };
        }
        setEmailsMap(map);
      });
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setAgoraPreview(new Date().toLocaleString("pt-BR"));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const [dataParte = "", horaParte = ""] = dataContato.split(" ");
    setReportData((prev) => ({
      ...prev,
      modelo: inadmissivel === "SIM" ? "red" : "blue",
      agente: nomeOperador || prev.agente,
      rkBp: [rkAgente, bpAgente].filter(Boolean).join(" / ") || prev.rkBp,
      celula: sagSkill || sagAgente || prev.celula,
      supervisor: supervisor || prev.supervisor,
      responsavel: supervisor || prev.responsavel,
      data: dataParte || prev.data,
      hora: horaParte ? horaParte.slice(0, 5) : prev.hora,
      idChamada: idChamada || prev.idChamada,
      notaNps: notaNps || prev.notaNps,
      resumo: resumo || prev.resumo,
    }));
  }, [
    inadmissivel,
    nomeOperador,
    rkAgente,
    bpAgente,
    sagSkill,
    sagAgente,
    supervisor,
    dataContato,
    idChamada,
    notaNps,
    resumo,
  ]);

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

  const buscarDadosBaseNps = async (idBusca: string) => {
    const clean = idBusca.trim();
    if (!clean) return;

    setBuscandoId(true);
    let found: NpsRecordRow | null = null;
    let lastError: unknown = null;

    for (const col of ["id_chamada", "id_busca", "row_key"] as const) {
      const { data, error } = await supabase
        .from("nps_records")
        .select("*")
        .eq(col, clean)
        .limit(1)
        .maybeSingle();

      if (error) {
        lastError = error;
      }
      if (data) {
        found = data;
        break;
      }
    }

    setBuscandoId(false);

    if (!found) {
      if (lastError) {
        console.error("Erro ao consultar BASE NPS:", lastError);
      }
      setNpsInfo(null);
      setBaseNpsBloqueada(false);
      toast.info("ID não encontrado automaticamente na BASE NPS. Preencha os campos manualmente.");
      return;
    }

    const bpVal = found.bp_agente ?? "";
    const rkVal =
      found.rk && found.rk !== "-" ? found.rk.trim() : formatRkFromBp(bpVal, found.row_key);

    const notaVal =
      found.nota_nps && found.nota_nps !== "-"
        ? found.nota_nps
        : found.d > 0
          ? "0"
          : found.p > 0
            ? "10"
            : found.n > 0
              ? "8"
              : "-";

    const categoriaVal =
      found.categoria_cliente && found.categoria_cliente !== "-"
        ? found.categoria_cliente
        : found.tipo && found.tipo !== "-"
          ? found.tipo
          : "LATAM";

    const motivoInsatVal =
      found.motivo_insatisfacao && found.motivo_insatisfacao !== "-"
        ? found.motivo_insatisfacao
        : found.q_nps_m && found.q_nps_m !== "-"
          ? found.q_nps_m
          : "-";

    const supUpper = (found.supervisor ?? "").trim().toUpperCase();
    const coordFromEmailBase = emailsMap[supUpper]?.coordenador;

    setNpsInfo(found);
    setBaseNpsBloqueada(true);
    setDataContato(found.data ?? "");
    setBpAgente(bpVal);
    setRkAgente(rkVal);
    setNomeOperador(found.agente ?? "");
    setSupervisor(found.supervisor ?? "");
    if (coordFromEmailBase && coordFromEmailBase !== "-") {
      setCoordenador(coordFromEmailBase);
    }
    setSagSkill(found.sag ?? "");
    setSagAgente(found.sag ?? "");
    setEstadoAtuacao(found.estado ?? "");
    setCanal(found.canal ?? "");
    setTurno(found.turno ?? "");
    setSenioridade(found.safra ?? "");
    setMotivoBaseNps(found.motivo ?? "");
    setDataRespostaNps(found.data_resposta ?? "-");
    setSagPesquisa(found.sag ?? "-");
    setNotaNps(notaVal);
    setCategoriaCliente(categoriaVal);
    setMotivoInsatisfacao(motivoInsatVal);
    setVerbatim1(found.verbatim_1 || "-");
    setVerbatim2(found.verbatim_2 || "-");

    if (found.duracao_ultima_chamada && found.duracao_ultima_chamada !== "-") {
      setReportData((prev) => ({ ...prev, duracao: found.duracao_ultima_chamada }));
    }

    toast.success("Informações da BASE NPS carregadas e bloqueadas para edição!");
  };

  const handleSelectInadmissivel = (valor: "SIM" | "NÃO") => {
    setInadmissivel(valor);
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
      .limit(50);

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

    const rowKey = `WEB_${Date.now()}_${cleanId.slice(0, 16)}`;
    const rowHash = `${cleanSup}|${pilarCompleto}|${inadmissivel}|${analystEmail}`.slice(0, 24);

    const { error } = await supabase.from("tratativas").insert({
      row_key: rowKey,
      row_hash: rowHash,
      origem: "WEB",
      created_by: user.id,
      analista_responsavel: analystSignature,
      data_registro: dataFmt,
      id_chamada: cleanId || "-",
      bp_agente: cleanBp || "-",
      supervisor: cleanSup || "-",
      pilar_impacto: pilarCompleto,
      inadmissivel,
      resumo: resumo.trim() || "-",
      numero_pnr: numeroPnr.trim().toUpperCase(),
      sag_skill: sagSkill || "-",
      data_contato: dataContato || "-",
      rk: rkAgente || "-",
      nome_operador: nomeOperador.trim().toUpperCase() || "-",
      coordenador: coordenador.trim().toUpperCase() || "-",
      sag_agente: sagAgente || "-",
      estado_atuacao: estadoAtuacao || "-",
      canal: canal || "-",
      turno: turno || "-",
      senioridade: senioridade || "-",
      motivo_base_nps: motivoBaseNps || "-",
      motivo_contato: motivoContato || "-",
      abertura_motivo_contato: submotivoContato.trim() || "-",
      kpi_analisado: "NPS",
      data_resposta_nps: dataRespostaNps || "-",
      nota_nps: notaNps || "-",
      sag_pesquisa: sagPesquisa || sagSkill || "-",
      categoria_cliente: categoriaCliente || "-",
      motivo_insatisfacao: motivoInsatisfacao || "-",
      verbatim_1: verbatim1 || "-",
      verbatim_2: verbatim2 || "-",
      qtd_atendimentos_jornada: qtdAtendimentosJornada || "-",
      agente_considerou_bot: mostrarCampoBot && agenteConsiderouBot ? agenteConsiderouBot : "-",
      pilar_nps: pilarImpacto,
      sub_motivo_1: subMotivo1,
      sub_motivo_2: subMotivo2 || "-",
      agente_fomentou_nps: agenteFomentouNps || "-",
      oportunidades_processo: reportData.oportunidade.trim() || "-",
      possibilidade_rechamada: possibilidadeRechamada || "-",
    });

    if (error) {
      setSaving(false);
      console.error("Erro ao registrar análise:", error);
      toast.error("Erro ao salvar análise no Supabase.");
      return;
    }

    const tituloReport =
      reportData.modelo === "red"
        ? "Report de Desvio Inadmissível"
        : "Report de Desvio de Conhecimento";

    await supabase.from("report_envios").insert({
      tratativa_row_key: rowKey,
      modelo: reportData.modelo,
      titulo_report: tituloReport,
      agente: reportData.agente || nomeOperador || "-",
      rk_bp: reportData.rkBp || cleanBp || "-",
      celula: reportData.celula || sagSkill || "PV2 LUA",
      supervisor: cleanSup || "-",
      supervisor_email: supervisorEmailAtual,
      data_contato: reportData.data || dataContato || "-",
      duracao: reportData.duracao || "00:00:00",
      hora: reportData.hora || "",
      id_chamada: cleanId || "-",
      nota_nps: reportData.notaNps || notaNps || "-",
      resumo: reportData.resumo.trim() || resumo.trim() || "-",
      oportunidade: reportData.oportunidade.trim() || "-",
      acao: reportData.acao || "Feedback individual",
      retorno: reportData.retorno || "24 horas",
      responsavel: reportData.responsavel || cleanSup || "-",
      avaliador: analystSignature,
      status: supervisorEmailAtual ? "PENDENTE" : "SEM_EMAIL",
    });

    setSaving(false);

    toast.success("Análise e Report de Desvio salvos com sucesso!");
    setIdChamada("");
    setNpsInfo(null);
    setBaseNpsBloqueada(false);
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
    setDataRespostaNps("");
    setSagPesquisa("");
    setNotaNps("");
    setCategoriaCliente("");
    setMotivoInsatisfacao("");
    setVerbatim1("");
    setVerbatim2("");
    setMotivoContato("");
    setSubmotivoContato("");
    setQtdAtendimentosJornada("");
    setAgenteConsiderouBot("");
    setAgenteFomentouNps("");
    setPossibilidadeRechamada("");
    setPilarImpacto("");
    setSubMotivo1("");
    setSubMotivo2("");
    setInadmissivel("");
    setResumo("");
    setReportData(createInitialReportData());

    void carregarTratativas();
    if (canViewBaseAnalises) {
      void navigate({ to: "/analises", search: { view: "analises" } });
    }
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
        item.nome_operador.toLowerCase().includes(q) ||
        item.supervisor.toLowerCase().includes(q) ||
        item.pilar_impacto.toLowerCase().includes(q) ||
        item.motivo_contato.toLowerCase().includes(q) ||
        item.sub_motivo_1.toLowerCase().includes(q) ||
        item.sub_motivo_2.toLowerCase().includes(q) ||
        item.origem.toLowerCase().includes(q) ||
        (item.analista_responsavel ?? "").toLowerCase().includes(q) ||
        item.resumo.toLowerCase().includes(q),
    );
  }, [registros, search, effectiveView]);

  const detratoresFiltrados = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return detratores;
    return detratores.filter(
      (d) =>
        d.id_chamada.toLowerCase().includes(q) ||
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
      ORIGEM: r.origem,
      AVALIADOR: r.analista_responsavel,
      "DATA DA ANÁLISE": r.data_registro,
      "NÚMERO DA PNR": r.numero_pnr,
      "ID (BASE NPS)": r.id_chamada,
      "DATA DO CONTATO": r.data_contato,
      "BP (BASE NPS)": r.bp_agente,
      "RK (BASE NPS)": r.rk,
      "NOME DO OPERADOR": r.nome_operador,
      "SUPERVISÃO DO OPERADOR": r.supervisor,
      COORDENADOR: r.coordenador,
      SAG: r.sag_agente,
      CANAL: r.canal,
      "NOTA NPS": r.nota_nps,
      "CATEGORIA CLIENTE": r.categoria_cliente,
      "MOTIVO INSATISFAÇÃO": r.motivo_insatisfacao,
      "MOTIVO CONTATO": r.motivo_contato,
      "ABERTURA MOTIVO": r.abertura_motivo_contato,
      "PILAR NPS": r.pilar_nps,
      "SUBMOTIVO 1": r.sub_motivo_1,
      "SUBMOTIVO 2": r.sub_motivo_2,
      INADMISSÍVEL: r.inadmissivel,
      "FOMENTOU NPS": r.agente_fomentou_nps,
      "POSSIBILIDADE RECHAMADA": r.possibilidade_rechamada,
      "RESUMO DO ATENDIMENTO": r.resumo,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Análises");
    XLSX.writeFile(wb, "Base_Monitorias_e_Qualidade_LATAM.xlsx");
  };

  const lockedInputCls =
    "field-input bg-surface-deep/75 font-medium text-muted-foreground cursor-not-allowed";

  return (
    <AppShell email={analystEmail} activeAnalisesView={effectiveView}>
      <div className="flex flex-col gap-5 min-w-0">
        <header className="glass-panel flex flex-col justify-between gap-4 p-5 md:p-6 xl:flex-row xl:items-center">
          <div>
            <span className="eyebrow">
              Qualidade <span className="latam-brand-text">LATAM</span> · Monitoria
            </span>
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
                <Download className="h-3.5 w-3.5 text-primary-soft" />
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
              <RefreshCw className={cn("h-3.5 w-3.5 text-primary-soft", loading && "animate-spin")} />
              <span>Atualizar</span>
            </button>
          </div>
        </header>

        {effectiveView === "incluir" && (
          <form onSubmit={(e) => void handleSalvar(e)} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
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
                      <Search className={cn("h-4 w-4 text-primary-soft", buscandoId && "animate-spin")} />
                    </button>
                  </div>
                </div>

                {npsInfo && (
                  <div className="flex items-center gap-1.5 rounded-xl border border-brand-indigo/35 bg-accent p-2.5 text-[11px] font-bold text-primary-soft">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>Base NPS vinculada — campos da base bloqueados para edição.</span>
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
                    <label className="field-label flex items-center gap-1">
                      {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <span>DATA DO CONTATO (BASE NPS)</span>
                    </label>
                    <input
                      type="text"
                      readOnly={baseNpsBloqueada}
                      value={dataContato}
                      onChange={(e) => setDataContato(e.target.value)}
                      className={cn(baseNpsBloqueada ? lockedInputCls : "field-input", "font-mono")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="field-label flex items-center gap-1">
                      {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <span>BP (BASE NPS) *</span>
                    </label>
                    <input
                      type="text"
                      required
                      readOnly={baseNpsBloqueada}
                      value={bpAgente}
                      onChange={(e) => {
                        const v = e.target.value;
                        setBpAgente(v);
                        if (!baseNpsBloqueada) {
                          setRkAgente(formatRkFromBp(v));
                        }
                      }}
                      className={cn(baseNpsBloqueada ? lockedInputCls : "field-input", "font-mono")}
                    />
                  </div>
                  <div>
                    <label className="field-label flex items-center gap-1">
                      {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <span>RK (BASE NPS)</span>
                    </label>
                    <input
                      type="text"
                      readOnly={baseNpsBloqueada}
                      value={rkAgente}
                      onChange={(e) => setRkAgente(e.target.value)}
                      placeholder="Preenchido automaticamente..."
                      className={cn(baseNpsBloqueada ? lockedInputCls : "field-input", "font-mono")}
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label flex items-center gap-1">
                    {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                    <span>NOME DO OPERADOR (BASE NPS) *</span>
                  </label>
                  <input
                    type="text"
                    required
                    readOnly={baseNpsBloqueada}
                    value={nomeOperador}
                    onChange={(e) => setNomeOperador(e.target.value)}
                    className={baseNpsBloqueada ? lockedInputCls : "field-input"}
                  />
                </div>

                <div>
                  <label className="field-label flex items-center gap-1">
                    {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                    <span>SUPERVISÃO DO OPERADOR (BASE NPS) *</span>
                  </label>
                  <input
                    type="text"
                    required
                    readOnly={baseNpsBloqueada}
                    value={supervisor}
                    onChange={(e) => setSupervisor(e.target.value)}
                    className={baseNpsBloqueada ? lockedInputCls : "field-input"}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="field-label flex items-center gap-1">
                      {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <span>CANAL (BASE NPS)</span>
                    </label>
                    <input
                      type="text"
                      readOnly={baseNpsBloqueada}
                      value={canal}
                      onChange={(e) => setCanal(e.target.value)}
                      placeholder="Ex: VOZ ou CHAT"
                      className={baseNpsBloqueada ? lockedInputCls : "field-input"}
                    />
                  </div>
                  <div>
                    <label className="field-label flex items-center gap-1">
                      {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <span>NOTA NPS (BASE NPS)</span>
                    </label>
                    <input
                      type="text"
                      readOnly={baseNpsBloqueada}
                      value={notaNps}
                      onChange={(e) => setNotaNps(e.target.value)}
                      placeholder="Ex: 0 a 10"
                      className={cn(baseNpsBloqueada ? lockedInputCls : "field-input", "font-mono")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="field-label flex items-center gap-1">
                      {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <span>CATEGORIA DO CLIENTE (BASE NPS)</span>
                    </label>
                    <input
                      type="text"
                      readOnly={baseNpsBloqueada}
                      value={categoriaCliente}
                      onChange={(e) => setCategoriaCliente(e.target.value)}
                      className={baseNpsBloqueada ? lockedInputCls : "field-input"}
                    />
                  </div>
                  <div>
                    <label className="field-label flex items-center gap-1">
                      {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <span>MOTIVO DA INSATISFAÇÃO (BASE NPS)</span>
                    </label>
                    <input
                      type="text"
                      readOnly={baseNpsBloqueada}
                      value={motivoInsatisfacao}
                      onChange={(e) => setMotivoInsatisfacao(e.target.value)}
                      className={baseNpsBloqueada ? lockedInputCls : "field-input"}
                    />
                  </div>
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

                <div className="space-y-2 rounded-xl border border-border bg-surface-deep/75 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                    <MessageSquareQuote className="h-3.5 w-3.5 text-primary" />
                    <span>Verbatins do Cliente — Leitura do Monitor (BASE NPS)</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-muted-foreground">
                      Verbatim 1 (BASE NPS)
                    </span>
                    <textarea
                      rows={2}
                      readOnly={baseNpsBloqueada}
                      value={verbatim1}
                      onChange={(e) => setVerbatim1(e.target.value)}
                      placeholder="Sem verbatim 1 na base..."
                      className={cn(
                        "mt-1 w-full resize-none rounded-lg border border-border bg-surface-deep p-2 text-[11px] text-foreground/90",
                        baseNpsBloqueada && "cursor-not-allowed text-muted-foreground",
                      )}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-muted-foreground">
                      Verbatim 2 (BASE NPS)
                    </span>
                    <textarea
                      rows={2}
                      readOnly={baseNpsBloqueada}
                      value={verbatim2}
                      onChange={(e) => setVerbatim2(e.target.value)}
                      placeholder="Sem verbatim 2 na base..."
                      className={cn(
                        "mt-1 w-full resize-none rounded-lg border border-border bg-surface-deep p-2 text-[11px] text-foreground/90",
                        baseNpsBloqueada && "cursor-not-allowed text-muted-foreground",
                      )}
                    />
                  </div>
                </div>
              </section>

              <section className="glass-panel flex flex-col gap-3.5 p-5 text-xs">
                <div className="border-b border-border pb-2.5">
                  <span className="eyebrow">Etapa 2 · Preenchimento da Análise</span>
                  <h2 className="mt-0.5 text-sm font-bold text-foreground">
                    Motivo, Glossário e Avaliação
                  </h2>
                </div>

                <div>
                  <label htmlFor="motivo_contato" className="field-label">
                    Motivo do contato *
                  </label>
                  <select
                    id="motivo_contato"
                    required
                    value={motivoContato}
                    onChange={(e) => setMotivoContato(e.target.value)}
                    className="field-input"
                  >
                    <option value="" disabled>
                      Selecione o motivo do contato...
                    </option>
                    {MOTIVOS_CONTATO_OPCOES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="submotivo_contato" className="field-label">
                    Submotivo do contato *
                  </label>
                  <input
                    id="submotivo_contato"
                    type="text"
                    required
                    value={submotivoContato}
                    onChange={(e) => setSubmotivoContato(e.target.value)}
                    placeholder="Detalhe / abertura do motivo do contato..."
                    className="field-input"
                  />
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
                  <div className="rounded-xl border border-border/80 bg-surface-deep/70 p-2.5 text-[11px] text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      Exemplo de cenário (Glossário):
                    </span>{" "}
                    <em>&ldquo;{exemploGlossarioAtual}&rdquo;</em>
                  </div>
                )}

                <div>
                  <label htmlFor="qtd_jornada" className="field-label">
                    Quantidade de atendimentos na jornada do passageiro *
                  </label>
                  <select
                    id="qtd_jornada"
                    required
                    value={qtdAtendimentosJornada}
                    onChange={(e) => setQtdAtendimentosJornada(e.target.value)}
                    className="field-input"
                  >
                    <option value="" disabled>
                      Selecione a quantidade...
                    </option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                    <option value="5+">5 ou mais</option>
                  </select>
                </div>

                {mostrarCampoBot && (
                  <div>
                    <span className="field-label">Agente considerou o Bot? (No Voz) *</span>
                    <div className="grid grid-cols-2 gap-2">
                      {(["Sim", "Não"] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAgenteConsiderouBot(opt)}
                          className={cn(
                            "rounded-lg border p-2 text-xs font-bold transition-all",
                            agenteConsiderouBot === opt
                              ? "border-brand-indigo bg-accent text-primary-soft"
                              : "border-border bg-surface-deep text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <span className="field-label">AGENTE FOMENTOU A PESQUISA DE NPS? *</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(["Sim", "Não"] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAgenteFomentouNps(opt)}
                        className={cn(
                          "rounded-lg border p-2 text-xs font-bold transition-all",
                          agenteFomentouNps === opt
                            ? "border-brand-indigo bg-accent text-primary-soft"
                            : "border-border bg-surface-deep text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="field-label">
                    TEM POSSIBILIDADE DE RECHAMADA NESSE CONTATO? *
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(["Sim", "Não"] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setPossibilidadeRechamada(opt)}
                        className={cn(
                          "rounded-lg border p-2 text-xs font-bold transition-all",
                          possibilidadeRechamada === opt
                            ? "border-brand-indigo bg-accent text-primary-soft"
                            : "border-border bg-surface-deep text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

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
              </section>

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
                      <UserCheck className="h-3.5 w-3.5 text-primary-soft" />
                      <span>Analista Responsável (Logado)</span>
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={analystSignature}
                      className={lockedInputCls}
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
                      className={cn(lockedInputCls, "font-mono")}
                    />
                  </div>

                  <div>
                    <label htmlFor="resumo" className="field-label">
                      Resumo do Atendimento *
                    </label>
                    <textarea
                      id="resumo"
                      rows={8}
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
                  <span>{saving ? "Salvando..." : "Salvar Análise e Enfileirar Report"}</span>
                </button>
              </section>
            </div>

            <ReportDesvioCard
              data={reportData}
              onChange={(patch) => setReportData((prev) => ({ ...prev, ...patch }))}
              supervisorEmail={supervisorEmailAtual}
            />
          </form>
        )}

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
                    <th>RK (BASE NPS)</th>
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
                      <td colSpan={9} className="p-8 text-center text-muted-foreground">
                        Carregando Base de Detratores...
                      </td>
                    </tr>
                  ) : detratoresFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-muted-foreground">
                        Nenhum contato detrator encontrado.
                      </td>
                    </tr>
                  ) : (
                    detratoresFiltrados.map((d) => {
                      const idAlvo =
                        d.id_chamada && d.id_chamada !== "-" ? d.id_chamada : d.row_key;
                      return (
                        <tr key={d.row_key}>
                          <td className="font-mono font-bold">{idAlvo}</td>
                          <td className="font-mono text-xs">{d.data}</td>
                          <td className="font-mono">{d.bp_agente}</td>
                          <td className="font-mono">
                            {d.rk && d.rk !== "-"
                              ? d.rk
                              : formatRkFromBp(d.bp_agente, d.row_key) || "-"}
                          </td>
                          <td>{d.agente}</td>
                          <td>{d.supervisor}</td>
                          <td>{d.sag}</td>
                          <td className="max-w-xs truncate">{d.motivo}</td>
                          <td>
                            <button
                              type="button"
                              onClick={() => {
                                setIdChamada(idAlvo);
                                void buscarDadosBaseNps(idAlvo);
                                void navigate({ to: "/analises", search: { view: "incluir" } });
                              }}
                              className="text-xs font-bold text-primary-soft hover:underline"
                            >
                              Analisar ID
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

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
                    <th>ORIGEM</th>
                    <th>DATA DA ANÁLISE</th>
                    <th>ID (BASE NPS)</th>
                    <th>BP (BASE NPS)</th>
                    <th>OPERADOR</th>
                    <th>SUPERVISÃO (BASE NPS)</th>
                    <th>CANAL</th>
                    <th>MOTIVO CONTATO</th>
                    <th>PILAR</th>
                    <th>SUBMOTIVO 1</th>
                    <th>SUBMOTIVO 2</th>
                    <th>FOMENTOU NPS</th>
                    <th>RECHAMADA</th>
                    <th className="text-center">INADMISSÍVEL</th>
                    <th>AVALIADOR (NOME E E-MAIL)</th>
                    <th>RESUMO DO ATENDIMENTO</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={16} className="p-8 text-center text-muted-foreground">
                        Carregando registros...
                      </td>
                    </tr>
                  ) : registrosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={16} className="p-8 text-center text-muted-foreground">
                        Nenhum registro encontrado.
                      </td>
                    </tr>
                  ) : (
                    registrosFiltrados.map((item) => (
                      <tr key={item.id}>
                        <td className="font-mono text-[11px] font-bold">{item.origem}</td>
                        <td className="font-mono text-[11px] text-muted-foreground">
                          {item.data_registro}
                        </td>
                        <td className="font-mono font-bold">{item.id_chamada}</td>
                        <td className="font-mono">{item.bp_agente}</td>
                        <td>{item.nome_operador}</td>
                        <td>{item.supervisor}</td>
                        <td>{item.canal}</td>
                        <td>{item.motivo_contato}</td>
                        <td className="font-semibold text-primary-soft">{item.pilar_nps}</td>
                        <td>{item.sub_motivo_1}</td>
                        <td>{item.sub_motivo_2}</td>
                        <td>{item.agente_fomentou_nps}</td>
                        <td>{item.possibilidade_rechamada}</td>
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