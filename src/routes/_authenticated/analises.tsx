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
    const { data, error } = await supabase
      .from("nps_records")
      .select("*")
      .or(`id_chamada.ilike.%${clean}%,row_key.ilike.%${clean}%`)
      .limit(1)
      .maybeSingle();

    setBuscandoId(false);

    if (error || !data) {
      setNpsInfo(null);
      setBaseNpsBloqueada(false);
      toast.info("ID não encontrado automaticamente na BASE NPS. Preencha os campos manualmente.");
      return;
    }

    const bpVal = data.bp_agente ?? "";
    const rkVal =
      data.rk && data.rk !== "-" ? data.rk.trim() : formatRkFromBp(bpVal, data.row_key);

    const notaVal =
      data.nota_nps && data.nota_nps !== "-"
        ? data.nota_nps
        : data.d > 0
          ? "0"
          : data.p > 0
            ? "10"
            : data.n > 0
              ? "8"
              : "-";

    const categoriaVal =
      data.categoria_cliente && data.categoria_cliente !== "-"
        ? data.categoria_cliente
        : data.tipo && data.tipo !== "-"
          ? data.tipo
          : "LATAM";

    const motivoInsatVal =
      data.motivo_insatisfacao && data.motivo_insatisfacao !== "-"
        ? data.motivo_insatisfacao
        : data.q_nps_m && data.q_nps_m !== "-"
          ? data.q_nps_m
          : "-";

    const supUpper = (data.supervisor ?? "").trim().toUpperCase();
    const coordFromEmailBase = emailsMap[supUpper]?.coordenador;

    setNpsInfo(data);
    setBaseNpsBloqueada(true);
    setDataContato(data.data ?? "");
    setBpAgente(bpVal);
    setRkAgente(rkVal);
    setNomeOperador(data.agente ?? "");
    setSupervisor(data.supervisor ?? "");
    if (coordFromEmailBase && coordFromEmailBase !== "-") {
      setCoordenador(coordFromEmailBase);
    }
    setSagSkill(data.sag ?? "");
    setSagAgente(data.sag ?? "");
    setEstadoAtuacao(data.estado ?? "");
    setCanal(data.canal ?? "");
    setTurno(data.turno ?? "");
    setSenioridade(data.safra ?? "");
    setMotivoBaseNps(data.motivo ?? "");
    setDataRespostaNps(data.data_resposta ?? "-");
    setSagPesquisa(data.sag ?? "-");
    setNotaNps(notaVal);
    setCategoriaCliente(categoriaVal);
    setMotivoInsatisfacao(motivoInsatVal);
    setVerbatim1(data.verbatim_1 || "-");
    setVerbatim2(data.verbatim_2 || "-");

    if (data.duracao_ultima_chamada && data.duracao_ultima_chamada !== "-") {
      setReportData((prev) => ({ ...prev, duracao: data.duracao_ultima_chamada }));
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
      data_registro: dataFmt,
      id_chamada: cleanId || "-",
      numero_pnr: numeroPnr.trim().toUpperCase(),
      sag_skill: sagSkill || "-",
      data_contato: dataContato || "-",
      bp_agente: cleanBp || "-",
      rk: rkAgente || "-",
      nome_operador: nomeOperador.trim().toUpperCase() || "-",
      supervisor: cleanSup || "-",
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
      nota_nps: notaNps || "-",
      sag_pesquisa: sagSkill || sagPesquisa || "-",
      categoria_cliente: categoriaCliente || "-",
      motivo_insatisfacao: motivoInsatisfacao || "-",
      verbatim_1: verbatim1 || "-",
      verbatim_2: verbatim2 || "-",
      qtd_atendimentos_jornada: qtdAtendimentosJornada || "-",
      agente_considerou_bot: mostrarCampoBot ? agenteConsiderouBot || "-" : "-",
      pilar_impacto: pilarCompleto,
      pilar_nps: pilarImpacto,
      sub_motivo_1: subMotivo1,
      sub_motivo_2: subMotivo2 || "-",
      agente_fomentou_nps: agenteFomentouNps || "-",
      oportunidades_processo: reportData.oportunidade.trim() || "-",
      possibilidade_rechamada: possibilidadeRechamada || "-",
      inadmissivel,
      analista_responsavel: analystSignature,
      resumo: resumo.trim() || "-",
      origem: "WEB",
      created_by: user.id,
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
    void navigate({ to: "/analises", search: { view: "analises" } });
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
      ORIGEM: r.origem,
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
              Qualidade <span className="text-latam-gradient">LATAM</span> ·{" "}
              <span className="font-normal normal-case tracking-normal text-muted-foreground">
                konecta · feel the pulse
              </span>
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
                  className="btn-ghost-glass px-3.5 py-2 text-xs font-bold"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-primary-soft" />
                  <span>Atualizar Glossário (Excel)</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => void carregarTratativas()}
              className="btn-ghost-glass px-3.5 py-2 text-xs font-bold"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
              <span>Atualizar</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportarExcel()}
              className="btn-brand px-4 py-2 text-xs font-bold"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar Excel</span>
            </button>
          </div>
        </header>

        {effectiveView === "incluir" && (
          <form onSubmit={(e) => void handleSalvar(e)} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <section className="glass-panel flex flex-col gap-4 p-5">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h2 className="text-sm font-bold text-foreground">
                    1. Identificação &amp; Dados da BASE NPS
                  </h2>
                  {baseNpsBloqueada && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-[10px] font-bold text-success">
                      <Lock className="h-3 w-3" /> Bloqueado pela BASE NPS
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="field-label">ID DO CONTATO (BASE NPS) *</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={idChamada}
                        onChange={(e) => {
                          setIdChamada(e.target.value);
                          if (baseNpsBloqueada) setBaseNpsBloqueada(false);
                        }}
                        onBlur={() => void buscarDadosBaseNps(idChamada)}
                        placeholder="Ex: 123456789"
                        className="field-input font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => void buscarDadosBaseNps(idChamada)}
                        disabled={buscandoId}
                        className="btn-ghost-glass shrink-0 px-3 text-xs font-bold"
                      >
                        {buscandoId ? "..." : "Buscar"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="field-label">NÚMERO DA PNR *</label>
                    <input
                      type="text"
                      required
                      value={numeroPnr}
                      onChange={(e) => setNumeroPnr(e.target.value)}
                      placeholder="Ex: ABCDEF"
                      className="field-input font-mono uppercase"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                      className={baseNpsBloqueada ? lockedInputCls : "field-input"}
                    />
                  </div>
                  <div>
                    <label className="field-label flex items-center gap-1">
                      {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <span>SAG / SKILL (BASE NPS)</span>
                    </label>
                    <input
                      type="text"
                      readOnly={baseNpsBloqueada}
                      value={sagSkill}
                      onChange={(e) => setSagSkill(e.target.value)}
                      className={baseNpsBloqueada ? lockedInputCls : "field-input"}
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

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  <div>
                    <label className="field-label">COORDENADOR</label>
                    <input
                      type="text"
                      value={coordenador}
                      onChange={(e) => setCoordenador(e.target.value)}
                      className="field-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div>
                    <label className="field-label">SAG AGENTE</label>
                    <input
                      type="text"
                      value={sagAgente}
                      onChange={(e) => setSagAgente(e.target.value)}
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label className="field-label">ESTADO</label>
                    <input
                      type="text"
                      value={estadoAtuacao}
                      onChange={(e) => setEstadoAtuacao(e.target.value)}
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label className="field-label">CANAL</label>
                    <input
                      type="text"
                      value={canal}
                      onChange={(e) => setCanal(e.target.value)}
                      placeholder="VOZ ou CHAT"
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label className="field-label">TURNO</label>
                    <input
                      type="text"
                      value={turno}
                      onChange={(e) => setTurno(e.target.value)}
                      className="field-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="field-label">SENIORIDADE / SAFRA</label>
                    <input
                      type="text"
                      value={senioridade}
                      onChange={(e) => setSenioridade(e.target.value)}
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label className="field-label">MOTIVO BASE NPS</label>
                    <input
                      type="text"
                      value={motivoBaseNps}
                      onChange={(e) => setMotivoBaseNps(e.target.value)}
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label className="field-label">DATA RESPOSTA NPS</label>
                    <input
                      type="text"
                      value={dataRespostaNps}
                      onChange={(e) => setDataRespostaNps(e.target.value)}
                      className="field-input"
                    />
                  </div>
                </div>
              </section>

              <section className="glass-panel flex flex-col gap-4 p-5">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span>2. Pesquisa NPS, Glossário &amp; Avaliação</span>
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="field-label">NOTA NPS</label>
                    <input
                      type="text"