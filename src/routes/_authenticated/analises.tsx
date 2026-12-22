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
import { sanitizeSearchId } from "@/lib/security";

import { AppShell } from "@/components/app/AppShell";
import type { AnalisesView } from "@/lib/analises-views";
import { TableRowsSkeleton } from "@/components/ui/skeleton";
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
import { exportRowsToXlsx } from "@/lib/export-spreadsheet";
import { cn } from "@/lib/utils";

type TratativaRow = Database["public"]["Tables"]["tratativas"]["Row"];
type NpsRecordRow = Database["public"]["Tables"]["nps_records"]["Row"];
type QualitativaLeaRow = Database["public"]["Tables"]["qualitativa_detratores_lea"]["Row"];

const VALID_VIEWS: AnalisesView[] = ["incluir", "detratores", "analises", "inadmissiveis"];

const TRATATIVAS_LIST_COLS =
  "id,row_key,row_hash,origem,created_by,created_at,updated_at,analista_responsavel,data_registro,id_chamada,bp_agente,supervisor,pilar_impacto,inadmissivel,resumo,numero_pnr,sag_skill,data_contato,rk,nome_operador,coordenador,sag_agente,estado_atuacao,canal,turno,senioridade,motivo_base_nps,motivo_contato,abertura_motivo_contato,kpi_analisado,data_resposta_nps,nota_nps,sag_pesquisa,categoria_cliente,motivo_insatisfacao,verbatim_1,verbatim_2,qtd_atendimentos_jornada,agente_considerou_bot,pilar_nps,sub_motivo_1,sub_motivo_2,agente_fomentou_nps,oportunidades_processo,mencoes_odc,possibilidade_rechamada,cordialidade_empatia,esgotou_possibilidades,diferencial_atendimento";

const DETRATORES_LIST_COLS =
  "row_key,row_hash,origem_aba,id_pesquisa,id_chamada,data_contato,canal,celula,canal_contato,operador,bp,supervisor,turno,senioridade,site,nota_nps,classe,motivo_contato_assunto,detalhe_motivo,cliente_resolvido,cliente_insatisfacao_marcada,cliente_qtd_ligacoes,lea_fcr,lea_x_cliente,lea_motivo_nao_fcr,lea_grupo_motivo,lea_nota,cliente_comentario_nps,cliente_comentario_adicional,lea_motivo_contato,lea_resolucao,lea_acao_operador,lea_comportamento_incomum,causa_principal_fcr,causa_secundaria_fcr,causa_principal_nps,causa_secundaria_nps,motivo_contato_avaliado,agente_considerou_bot,controlavel_konecta,lea_avaliou_certo,acao_melhoria,responsavel_acao,agente_fomentou_nps,observacao_analista,analista,data_analise,updated_at";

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

function LiveClock() {
  const [agora, setAgora] = useState(() => new Date().toLocaleString("pt-BR"));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setAgora(new Date().toLocaleString("pt-BR"));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return <span className="font-mono">{agora}</span>;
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
  const [detratores, setDetratores] = useState<QualitativaLeaRow[]>([]);
  const [emailsMap, setEmailsMap] = useState<Record<string, { email: string; coordenador: string }>>({});
  const [loading, setLoading] = useState(true);
  const [loadingDetratores, setLoadingDetratores] = useState(false);
  const [saving, setSaving] = useState(false);

  const [idChamada, setIdChamada] = useState("");
  const [buscandoId, setBuscandoId] = useState(false);
  const [npsInfo, setNpsInfo] = useState<Pick<NpsRecordRow, "canal"> | null>(null);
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
  const clean = sanitizeSearchId(idBusca);
  if (!clean) {
    if (idBusca.trim()) {
      toast.warning("ID inválido. Use apenas letras, números, '-' ou '_'.");
    }
    return;
  }

  setBuscandoId(true);
  const { data, error } = await supabase
    .from("nps_records")
    .select(
      "row_key,bp_agente,rk,nota_nps,d,p,n,categoria_cliente,tipo,motivo_insatisfacao,q_nps_m,supervisor,data,agente,sag,estado,canal,turno,safra,motivo,data_resposta,verbatim_1,verbatim_2,duracao_ultima_chamada",
    )
    .or(`id_chamada.eq.${clean},id_busca.eq.${clean},row_key.eq.${clean}`)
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
      .select(TRATATIVAS_LIST_COLS)
      .order("data_registro", { ascending: false })
      .limit(500);

    if (error) {
      console.error("Erro ao carregar tratativas:", error);
      toast.error("Não foi possível carregar o histórico de análises.");
    } else {
      setRegistros((data ?? []) as unknown as TratativaRow[]);
    }
    setLoading(false);
  };

  const carregarBaseDetratores = async () => {
    setLoadingDetratores(true);
    const { data, error } = await supabase
      .from("qualitativa_detratores_lea")
      .select(DETRATORES_LIST_COLS)
      .order("data_contato", { ascending: false })
      .limit(300);

    if (error) {
      console.error("Erro ao carregar qualitativa_detratores_lea:", error);
      toast.error("Não foi possível carregar a base qualitativa NPS x LEA.");
    } else {
      setDetratores((data ?? []) as unknown as QualitativaLeaRow[]);
    }
    setLoadingDetratores(false);
  };

  useEffect(() => {
    const precisaTratativas =
      effectiveView === "analises" || effectiveView === "inadmissiveis";

    if (precisaTratativas) {
      void carregarTratativas();
    } else {
      setLoading(false);
    }

    if (effectiveView === "detratores") {
      void carregarBaseDetratores();
    }

    if (!precisaTratativas) return;

    let debounceTimer: number | undefined;
    const channel = supabase
      .channel("tratativas-realtime-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tratativas" },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            const novo = payload.new as TratativaRow;
            setRegistros((prev) => {
              if (prev.some((r) => r.row_key === novo.row_key)) return prev;
              return [novo, ...prev].slice(0, 500);
            });
            return;
          }
          if (payload.eventType === "UPDATE" && payload.new) {
            const atualizado = payload.new as TratativaRow;
            setRegistros((prev) =>
              prev.map((r) => (r.row_key === atualizado.row_key ? atualizado : r)),
            );
            return;
          }
          if (payload.eventType === "DELETE" && payload.old) {
            const removido = payload.old as Partial<TratativaRow>;
            if (removido.row_key) {
              setRegistros((prev) => prev.filter((r) => r.row_key !== removido.row_key));
              return;
            }
          }
          window.clearTimeout(debounceTimer);
          debounceTimer = window.setTimeout(() => {
            void carregarTratativas();
          }, 1200);
        },
      )
      .subscribe();

    return () => {
      window.clearTimeout(debounceTimer);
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
      numero_pnr: numeroPnr.trim(),
      sag_skill: sagSkill || "-",
      data_contato: dataContato || "-",
      rk: rkAgente || "-",
      nome_operador: nomeOperador || "-",
      coordenador: coordenador || "-",
      sag_agente: sagAgente || "-",
      estado_atuacao: estadoAtuacao || "-",
      canal: canal || "-",
      turno: turno || "-",
      senioridade: senioridade || "-",
      motivo_base_nps: motivoBaseNps || "-",
      motivo_contato: motivoContato || "-",
      abertura_motivo_contato: submotivoContato || "-",
      kpi_analisado: "NPS",
      data_resposta_nps: dataRespostaNps || "-",
      nota_nps: notaNps || "-",
      sag_pesquisa: sagPesquisa || "-",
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
    return detratores.filter((d) => {
      const campos = [
        d.id_chamada,
        d.data_contato,
        d.canal,
        d.canal_contato,
        d.celula,
        d.operador,
        d.bp,
        d.turno,
        d.senioridade,
        d.site,
        d.supervisor,
        d.nota_nps,
        d.motivo_contato_assunto,
        d.detalhe_motivo,
        d.cliente_insatisfacao_marcada,
        d.cliente_comentario_nps,
        d.cliente_comentario_adicional,
        d.cliente_resolvido,
        d.lea_fcr,
        d.lea_x_cliente,
        d.lea_motivo_nao_fcr,
        d.lea_nota,
        d.lea_motivo_contato,
        d.lea_resolucao,
        d.lea_acao_operador,
        d.lea_comportamento_incomum,
      ];
      return campos.some((val) => (val ?? "").toLowerCase().includes(q));
    });
  }, [detratores, search]);

  const handleExportarExcel = async () => {
    if (registrosFiltrados.length === 0) {
      toast.warning("Nenhum registro para exportar.");
      return;
    }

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
      "RESUMO DO ATENDIMENTO": r.resumo,
    }));

    await exportRowsToXlsx(
      rows,
      "Base_Monitorias_e_Qualidade_LATAM",
      "Análises",
      {
        exportedBy: analystSignature,
        exportedAt: new Date().toISOString(),
        sourceName: effectiveView === "inadmissiveis" ? "tratativas_inadmissiveis" : "tratativas",
      },
    );
  };

  const lockedInputCls =
    "field-input bg-surface-deep/75 font-medium text-muted-foreground cursor-not-allowed";

  return (
    <AppShell email={analystEmail} activeAnalisesView={effectiveView}>
      <div className="flex flex-col gap-5 min-w-0">
        <header className="glass-panel module-gradient-banner subtle-bg-blur flex flex-col justify-between gap-4 p-5 md:p-6 xl:flex-row xl:items-center">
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
              <LiveClock />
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

        {effectiveView === "incluir" && (
          <form onSubmit={(e) => void handleSalvar(e)} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <section className="glass-panel module-gradient-card subtle-bg-blur flex flex-col gap-3.5 p-5 text-xs">
                <div className="border-b border-border pb-2.5 module-gradient-strip rounded-xl px-3 py-2">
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
                  <div className="flex items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/10 p-2.5 text-[11px] font-bold text-primary-soft">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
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

              <section className="glass-panel module-gradient-card subtle-bg-blur flex flex-col gap-3.5 p-5 text-xs">
                <div className="border-b border-border pb-2.5 module-gradient-strip rounded-xl px-3 py-2">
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
                              ? "border-primary bg-primary/20 text-primary-soft"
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
                            ? "border-primary bg-primary/20 text-primary-soft"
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
                            ? "border-primary bg-primary/20 text-primary-soft"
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

              <section className="glass-panel module-gradient-card subtle-bg-blur flex flex-col justify-between gap-3.5 p-5 text-xs">
                <div className="flex flex-col gap-3.5">
                  <div className="border-b border-border pb-2.5 module-gradient-strip rounded-xl px-3 py-2">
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
                      value={new Date().toLocaleString("pt-BR")}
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
          <section className="glass-panel module-gradient-card subtle-bg-blur flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 module-gradient-strip rounded-xl px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-sm font-bold text-foreground">
                  Base de Detratores — NPS x LEA / CASOS 2 ({detratoresFiltrados.length})
                </h2>
                <div className="hidden md:flex items-center gap-1.5 text-[10px] font-bold">
                  <span className="rounded-md border border-brand-indigo/40 bg-accent/70 px-2 py-0.5 text-primary-soft">
                    B–M · Contato &amp; Operação
                  </span>
                  <span className="rounded-md border border-border bg-surface-deep/90 px-2 py-0.5 text-foreground">
                    O–S · Motivo &amp; Cliente
                  </span>
                  <span className="rounded-md border border-primary/35 bg-primary/15 px-2 py-0.5 text-primary">
                    U–AC · Resolução &amp; LEA
                  </span>
                </div>
              </div>
              <div className="relative min-w-62.5">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar ID, operador, BP, motivo, LEA..."
                  className="field-input pl-8!"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-surface-deep/85 shadow-inner">
              {loadingDetratores ? (
                <TableRowsSkeleton rows={6} cols={10} />
              ) : (
                <table className="enhanced-table whitespace-nowrap text-xs">
                  <thead>
                    <tr className="bg-surface-deep text-[10px] uppercase tracking-wider">
                      <th colSpan={12} className="border-b border-r border-border/70 bg-accent/50 px-3 py-1.5 text-left font-extrabold text-primary-soft">
                        B–M · Dados do Contato &amp; Operação
                      </th>
                      <th colSpan={5} className="border-b border-r border-border/70 bg-surface-hover/70 px-3 py-1.5 text-left font-extrabold text-foreground">
                        O–S · Motivo &amp; Voz do Cliente
                      </th>
                      <th colSpan={9} className="border-b border-r border-border/70 bg-primary/10 px-3 py-1.5 text-left font-extrabold text-primary">
                        U–AC · Resolução &amp; Avaliação LEA
                      </th>
                      <th className="border-b border-border/70 bg-surface-deep px-3 py-1.5 text-center font-extrabold text-muted-foreground">
                        Ação
                      </th>
                    </tr>
                    <tr>
                      <th>ID CHAMADA</th>
                      <th>DATA DO CONTATO</th>
                      <th>CANAL</th>
                      <th>CANAL DETALHADO</th>
                      <th>ULTIMA HABILIDADE</th>
                      <th>OPERADOR</th>
                      <th>BP</th>
                      <th>TURNO</th>
                      <th>SENIORIDADE</th>
                      <th>SITE</th>
                      <th>SUPERVISOR</th>
                      <th className="border-r border-border/70 text-center">NOTA NPS</th>

                      <th>MOTIVO DO CONTATO (ASSUNTO)</th>
                      <th>DETALHE DO MOTIVO</th>
                      <th>CLIENTE: INSATISFAÇÃO MARCADA</th>
                      <th>CLIENTE: COMENTÁRIO NPS</th>
                      <th className="border-r border-border/70">CLIENTE: COMENTÁRIO ADICIONAL</th>

                      <th>CLIENTE: RESOLVIDO? (Medallia)</th>
                      <th>LEA: FCR</th>
                      <th>LEA x MEDALLIA</th>
                      <th>LEA: MOTIVO NÃO FCR</th>
                      <th>LEA: NOTA PRECISÃO</th>
                      <th>LEA: MOTIVO DO CONTATO</th>
                      <th>LEA: RESOLUÇÃO</th>
                      <th>LEA: AÇÃO DO OPERADOR</th>
                      <th className="border-r border-border/70">LEA: COMPORTAMENTO INCOMUM</th>

                      <th className="text-center">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {detratoresFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan={27} className="p-8 text-center text-muted-foreground">
                          Nenhum registro encontrado na base qualitativa NPS x LEA (CASOS 2).
                        </td>
                      </tr>
                    ) : (
                      detratoresFiltrados.map((d) => {
                        const idAlvo =
                          d.id_chamada && d.id_chamada !== "-" ? d.id_chamada : d.row_key;
                        const notaNum = Number(d.nota_nps);
                        const notaCritica = Number.isFinite(notaNum) && notaNum <= 6;

                        return (
                          <tr key={d.row_key} className="hover:bg-surface-hover/50 transition-colors">
                            <td className="font-mono text-[11px] font-bold text-foreground">{idAlvo}</td>
                            <td className="font-mono text-[11px] text-muted-foreground">{d.data_contato || "-"}</td>
                            <td>{d.canal || "-"}</td>
                            <td>{d.canal_contato || "-"}</td>
                            <td className="font-semibold text-primary-soft">{d.celula || "-"}</td>
                            <td className="font-semibold text-foreground">{d.operador || "-"}</td>
                            <td className="font-mono">{d.bp || "-"}</td>
                            <td>{d.turno || "-"}</td>
                            <td>{d.senioridade || "-"}</td>
                            <td>{d.site || "-"}</td>
                            <td>{d.supervisor || "-"}</td>
                            <td className="border-r border-border/60 text-center">
                              <span
                                className={cn(
                                  "rounded-md border px-2 py-0.5 font-mono text-[11px] font-black",
                                  notaCritica
                                    ? "border-destructive/40 bg-destructive/15 text-destructive"
                                    : "border-border bg-surface-deep text-foreground",
                                )}
                              >
                                {d.nota_nps || "-"}
                              </span>
                            </td>

                            <td className="max-w-52 truncate font-medium" title={d.motivo_contato_assunto || "-"}>
                              {d.motivo_contato_assunto || "-"}
                            </td>
                            <td className="max-w-52 truncate text-muted-foreground" title={d.detalhe_motivo || "-"}>
                              {d.detalhe_motivo || "-"}
                            </td>
                            <td className="max-w-48 truncate" title={d.cliente_insatisfacao_marcada || "-"}>
                              {d.cliente_insatisfacao_marcada || "-"}
                            </td>
                            <td className="max-w-64 truncate" title={d.cliente_comentario_nps || "-"}>
                              {d.cliente_comentario_nps || "-"}
                            </td>
                            <td className="max-w-64 truncate border-r border-border/60" title={d.cliente_comentario_adicional || "-"}>
                              {d.cliente_comentario_adicional || "-"}
                            </td>

                            <td className="text-center font-bold">{d.cliente_resolvido || "-"}</td>
                            <td className="text-center font-bold">{d.lea_fcr || "-"}</td>
                            <td>
                              <span className="rounded-md border border-border bg-accent/60 px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                                {d.lea_x_cliente || "-"}
                              </span>
                            </td>
                            <td className="max-w-44 truncate" title={d.lea_motivo_nao_fcr || "-"}>
                              {d.lea_motivo_nao_fcr || "-"}
                            </td>
                            <td className="font-mono text-center">{d.lea_nota || "-"}</td>
                            <td className="max-w-44 truncate" title={d.lea_motivo_contato || "-"}>
                              {d.lea_motivo_contato || "-"}
                            </td>
                            <td className="max-w-72 truncate" title={d.lea_resolucao || "-"}>
                              {d.lea_resolucao || "-"}
                            </td>
                            <td className="max-w-72 truncate" title={d.lea_acao_operador || "-"}>
                              {d.lea_acao_operador || "-"}
                            </td>
                            <td className="max-w-72 truncate border-r border-border/60" title={d.lea_comportamento_incomum || "-"}>
                              {d.lea_comportamento_incomum || "-"}
                            </td>

                            <td className="text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setIdChamada(idAlvo);
                                  void buscarDadosBaseNps(idAlvo);
                                  void navigate({ to: "/analises", search: { view: "incluir" } });
                                }}
                                className="rounded-lg border border-primary/35 bg-primary/15 px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary/25 transition-colors cursor-pointer"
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
              )}
            </div>
          </section>
        )}

        {(effectiveView === "analises" || effectiveView === "inadmissiveis") && (
          <section className="glass-panel module-gradient-card subtle-bg-blur flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 module-gradient-strip rounded-xl px-3 py-2.5">
              <h2 className="text-sm font-bold text-foreground">
                {effectiveView === "inadmissiveis"
                  ? `Inadmissíveis (${registrosFiltrados.length})`
                  : `Histórico de Análises (${registrosFiltrados.length})`}
              </h2>
              <div className="relative min-w-62.5">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar ID, BP, operador, supervisor, pilar..."
                  className="field-input pl-8!"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-surface-deep/85 shadow-inner">
              {loading ? (
                <TableRowsSkeleton rows={6} cols={8} />
              ) : (
                <table className="enhanced-table whitespace-nowrap text-xs">
                  <thead>
                    <tr>
                      <th>DATA ANÁLISE</th>
                      <th>ID CHAMADA</th>
                      <th>BP</th>
                      <th>OPERADOR</th>
                      <th>SUPERVISOR</th>
                      <th>PILAR / IMPACTO</th>
                      <th>INADMISSÍVEL</th>
                      <th>ANALISTA</th>
                      <th>RESUMO</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {registrosFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-muted-foreground">
                          Nenhum registro encontrado.
                        </td>
                      </tr>
                    ) : (
                      registrosFiltrados.map((r) => (
                        <tr key={r.row_key} className="hover:bg-surface-hover/50 transition-colors">
                          <td className="font-mono text-[11px]">{r.data_registro || "-"}</td>
                          <td className="font-mono text-[11px] font-bold">{r.id_chamada || "-"}</td>
                          <td className="font-mono">{r.bp_agente || "-"}</td>
                          <td>{r.nome_operador || "-"}</td>
                          <td>{r.supervisor || "-"}</td>
                          <td className="max-w-64 truncate" title={r.pilar_impacto || "-"}>
                            {r.pilar_impacto || "-"}
                          </td>
                          <td>
                            <span
                              className={cn(
                                "rounded-md border px-2 py-0.5 text-[10px] font-black",
                                r.inadmissivel === "SIM"
                                  ? "border-destructive/40 bg-destructive/15 text-destructive"
                                  : "border-success/40 bg-success/15 text-success",
                              )}
                            >
                              {r.inadmissivel || "-"}
                            </span>
                          </td>
                          <td className="max-w-48 truncate" title={r.analista_responsavel || "-"}>
                            {r.analista_responsavel || "-"}
                          </td>
                          <td className="max-w-72 truncate" title={r.resumo || "-"}>
                            {r.resumo || "-"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}