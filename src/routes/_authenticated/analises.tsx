import { ReportDesvioCard, type ReportDesvioData } from "@/routes/_authenticated/-ReportDesvioCard";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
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
type QualitativaLeaDbRow = Database["public"]["Tables"]["qualitativa_detratores_lea"]["Row"];

type QualitativaLeaRow = Omit<QualitativaLeaDbRow, "row_key" | "row_hash" | "origem_aba"> & {
  status_cruzamento?: string | null;
  aba_fcr_origem?: string | null;
};

const VALID_VIEWS: AnalisesView[] = ["incluir", "detratores", "analises", "inadmissiveis"];
const DETRATORES_PAGE_SIZE = 20;
const TRATATIVAS_PAGE_SIZE = 50;

const TRATATIVAS_LIST_COLS = [
  "id",
  "row_key",
  "row_hash",
  "origem",
  "inadmissivel",
  "id_pesquisa",
  "id_chamada",
  "data_contato",
  "canal",
  "canal_detalhado",
  "ultima_habilidade",
  "operador",
  "bp",
  "turno",
  "senioridade",
  "site",
  "supervisor",
  "nota_nps",
  "classe",
  "motivo_do_contato_assunto",
  "detalhe_do_motivo",
  "cliente_insatisfacao_marcada",
  "cliente_comentario_nps",
  "cliente_comentario_adicional",
  "cliente_n_de_ligacoes",
  "cliente_resolvido_medallia",
  "lea_fcr",
  "lea_x_medallia",
  "lea_motivo_nao_fcr",
  "lea_nota_precisao",
  "lea_motivo_do_contato",
  "lea_resolucao",
  "lea_acao_do_operador",
  "lea_comportamento_incomum",
  "causa_principal_do_fcr",
  "causa_secundaria_fcr",
  "causa_principal_do_nps",
  "causa_secundaria_nps",
  "motivo_de_contato_avaliado",
  "avaliacao_agente_considerou_bot",
  "controlavel_pela_konecta",
  "o_lea_avaliou_certo",
  "acao_de_melhoria",
  "responsavel_pela_acao",
  "agente_fomentou_nps",
  "observacao_do_analista",
  "analista",
  "data_da_analise",
  "updated_at",
].join(",");

const DETRATORES_LIST_COLS = [
  "id_pesquisa",
  "id_chamada",
  "data_contato",
  "canal",
  "celula",
  "canal_contato",
  "operador",
  "bp",
  "supervisor",
  "turno",
  "senioridade",
  "site",
  "nota_nps",
  "classe",
  "motivo_contato_assunto",
  "detalhe_motivo",
  "cliente_resolvido",
  "cliente_insatisfacao_marcada",
  "cliente_qtd_ligacoes",
  "lea_fcr",
  "lea_motivo_nao_fcr",
  "lea_nota",
  "cliente_comentario_nps",
  "cliente_comentario_adicional",
  "lea_motivo_contato",
  "lea_resolucao",
  "lea_acao_operador",
  "lea_comportamento_incomum",
  "status_cruzamento",
  "aba_fcr_origem",
  "updated_at",
].join(",");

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
    celula: "",
    supervisor: "",
    data: "",
    duracao: "00:00:00",
    hora: "",
    idChamada: "",
    notaNps: "",
    resumo: "",
    oportunidade: "",
    acao: "",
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

  const [detratoresPage, setDetratoresPage] = useState(1);
  const [detratoresTotalCount, setDetratoresTotalCount] = useState(0);
  const [detratoresCountLoaded, setDetratoresCountLoaded] = useState(false);

  const [tratativasPage, setTratativasPage] = useState(1);
  const [tratativasTotalCount, setTratativasTotalCount] = useState(0);
  const [tratativasCountLoaded, setTratativasCountLoaded] = useState(false);

  const [dataAnaliseFmt] = useState(() => new Date().toLocaleString("pt-BR"));

  const detratoresCacheRef = useRef(new Map<number, QualitativaLeaRow[]>());
  const tratativasCacheRef = useRef(new Map<string, TratativaRow[]>());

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
  const [detalheSelecionado, setDetalheSelecionado] = useState<QualitativaLeaRow | null>(null);
  const [emailsMap, setEmailsMap] = useState<Record<string, { email: string; cargo: string }>>({});
  const [loading, setLoading] = useState(true);
  const [loadingDetratores, setLoadingDetratores] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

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

  // Botões rápidos mantidos
  const [agenteConsiderouBot, setAgenteConsiderouBot] = useState<"Sim" | "Não" | "">("");
  const [agenteFomentouNps, setAgenteFomentouNps] = useState<"Sim" | "Não" | "">("");
  const [possibilidadeRechamada, setPossibilidadeRechamada] = useState<"Sim" | "Não" | "">("");
  const [inadmissivel, setInadmissivel] = useState<"SIM" | "NÃO" | "">("");

  // Colunas explícitas da tabela tratativas (Etapa 2)
  const [causaPrincipalFcr, setCausaPrincipalFcr] = useState("");
  const [causaSecundariaFcr, setCausaSecundariaFcr] = useState("");
  const [pilarImpacto, setPilarImpacto] = useState(""); // causa_principal_do_nps
  const [subMotivo1, setSubMotivo1] = useState(""); // causa_secundaria_nps
  const [subMotivo2, setSubMotivo2] = useState(""); // motivo_de_contato_avaliado
  const [avaliacaoBotDetalhe, setAvaliacaoBotDetalhe] = useState(""); // avaliacao_agente_considerou_bot
  const [controlavelKonecta, setControlavelKonecta] = useState<"" | "SIM" | "NÃO">("");
  const [leaAvaliouCerto, setLeaAvaliouCerto] = useState<"" | "SIM" | "NÃO">("");
  const [acaoMelhoria, setAcaoMelhoria] = useState("");
  const [responsavelAcao, setResponsavelAcao] = useState("");
  const [agenteFomentouPesquisaNps, setAgenteFomentouPesquisaNps] = useState<"" | "SIM" | "NÃO">("");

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
      .select("nome,cargo,e_mail")
      .then(({ data, error }) => {
        if (error || !data) return;
        const map: Record<string, { email: string; cargo: string }> = {};
        for (const item of data) {
          map[item.nome.trim().toUpperCase()] = {
            email: item.e_mail,
            cargo: item.cargo,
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
      responsavel: responsavelAcao || supervisor || prev.responsavel,
      data: dataParte || prev.data,
      hora: horaParte ? horaParte.slice(0, 5) : prev.hora,
      idChamada: idChamada || prev.idChamada,
      notaNps: notaNps || prev.notaNps,
      resumo: resumo || prev.resumo,
      oportunidade: acaoMelhoria || prev.oportunidade,
    }));
  }, [
    inadmissivel,
    nomeOperador,
    rkAgente,
    bpAgente,
    sagSkill,
    sagAgente,
    supervisor,
    responsavelAcao,
    dataContato,
    idChamada,
    notaNps,
    resumo,
    acaoMelhoria,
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

  const detratoresTotalPages = Math.max(
    1,
    Math.ceil(detratoresTotalCount / DETRATORES_PAGE_SIZE),
  );
  const detratoresRangeStart =
    detratoresTotalCount === 0 ? 0 : (detratoresPage - 1) * DETRATORES_PAGE_SIZE + 1;
  const detratoresRangeEnd = Math.min(
    detratoresTotalCount,
    detratoresPage * DETRATORES_PAGE_SIZE,
  );

  const tratativasTotalPages = Math.max(
    1,
    Math.ceil(tratativasTotalCount / TRATATIVAS_PAGE_SIZE),
  );
  const tratativasRangeStart =
    tratativasTotalCount === 0 ? 0 : (tratativasPage - 1) * TRATATIVAS_PAGE_SIZE + 1;
  const tratativasRangeEnd = Math.min(
    tratativasTotalCount,
    tratativasPage * TRATATIVAS_PAGE_SIZE,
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
    const cargoFromEmailBase = emailsMap[supUpper]?.cargo;

    setNpsInfo(data);
    setBaseNpsBloqueada(true);
    setDataContato(data.data ?? "");
    setBpAgente(bpVal);
    setRkAgente(rkVal);
    setNomeOperador(data.agente ?? "");
    setSupervisor(data.supervisor ?? "");
    if (cargoFromEmailBase && cargoFromEmailBase !== "-") {
      setCoordenador(cargoFromEmailBase);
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

  const carregarTratativas = async (
    targetPage = tratativasPage,
    options?: { forceRefresh?: boolean; forceCount?: boolean; viewMode?: AnalisesView },
  ) => {
    const mode = options?.viewMode ?? effectiveView;
    const onlyInadmissiveis = mode === "inadmissiveis";
    const safePage = Math.max(1, targetPage);
    const forceRefresh = options?.forceRefresh ?? false;
    const shouldCount = options?.forceCount ?? !tratativasCountLoaded;
    const cacheKey = `${onlyInadmissiveis ? "inad" : "all"}:${safePage}`;

    if (forceRefresh) {
      tratativasCacheRef.current.clear();
      setTratativasCountLoaded(false);
    }

    const cachedRows = tratativasCacheRef.current.get(cacheKey);
    if (cachedRows && !forceRefresh) {
      setRegistros(cachedRows);
      setTratativasPage(safePage);
      return;
    }

    const from = (safePage - 1) * TRATATIVAS_PAGE_SIZE;
    const to = from + TRATATIVAS_PAGE_SIZE - 1;

    setLoading(true);
    let query = supabase
      .from("tratativas")
      .select(TRATATIVAS_LIST_COLS, shouldCount ? { count: "exact" } : undefined);

    if (onlyInadmissiveis) {
      query = query.eq("inadmissivel", "SIM");
    }

    const { data, error, count } = await query
      .order("updated_at", { ascending: false })
      .range(from, to);

    if (error) {
      console.error("Erro ao carregar tratativas:", error);
      toast.error(`Erro ao carregar análises: ${error.message}`);
    } else {
      const rows = (data ?? []) as unknown as TratativaRow[];
      tratativasCacheRef.current.set(cacheKey, rows);
      setRegistros(rows);
      setTratativasPage(safePage);
      if (shouldCount) {
        setTratativasCountLoaded(true);
        setTratativasTotalCount(count ?? rows.length);
      }
    }
    setLoading(false);
  };

  const carregarBaseDetratores = async (
    targetPage = detratoresPage,
    options?: { forceRefresh?: boolean; forceCount?: boolean },
  ) => {
    const safePage = Math.max(1, targetPage);
    const forceRefresh = options?.forceRefresh ?? false;
    const shouldCount = options?.forceCount ?? !detratoresCountLoaded;

    if (forceRefresh) {
      detratoresCacheRef.current.clear();
      setDetratoresCountLoaded(false);
    }

    const cachedRows = detratoresCacheRef.current.get(safePage);
    if (cachedRows && !forceRefresh) {
      setDetratores(cachedRows);
      setDetratoresPage(safePage);
      return;
    }

    const from = (safePage - 1) * DETRATORES_PAGE_SIZE;
    const to = from + DETRATORES_PAGE_SIZE - 1;

    setLoadingDetratores(true);
    const query = supabase
      .from("qualitativa_detratores_lea")
      .select(DETRATORES_LIST_COLS, shouldCount ? { count: "exact" } : undefined)
      .eq("classe", "DETRATORES")
      .eq("status_cruzamento", "MATCH FCR")
      .order("data_contato", { ascending: false })
      .range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error("Erro ao carregar qualitativa_detratores_lea:", error);
      toast.error(`Erro ao carregar base qualitativa: ${error.message}`);
    } else {
      const rows = (data ?? []) as unknown as QualitativaLeaRow[];
      detratoresCacheRef.current.set(safePage, rows);
      setDetratores(rows);
      setDetratoresPage(safePage);
      if (shouldCount) {
        setDetratoresCountLoaded(true);
        setDetratoresTotalCount(count ?? rows.length);
      }
    }
    setLoadingDetratores(false);
  };

  useEffect(() => {
    const precisaTratativas =
      effectiveView === "analises" || effectiveView === "inadmissiveis";

    if (precisaTratativas) {
      tratativasCacheRef.current.clear();
      setTratativasCountLoaded(false);
      void carregarTratativas(1, { forceRefresh: true, forceCount: true, viewMode: effectiveView });
    } else {
      setLoading(false);
    }

    if (effectiveView === "detratores") {
      setDetalheSelecionado(null);
      void carregarBaseDetratores(1, { forceCount: !detratoresCountLoaded });
    }

    if (!precisaTratativas) return;

    let debounceTimer: number | undefined;
    const channel = supabase
      .channel("tratativas-realtime-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tratativas" },
        (payload) => {
          tratativasCacheRef.current.clear();
          if (payload.eventType === "INSERT" && payload.new) {
            const novo = payload.new as TratativaRow;
            if (effectiveView === "inadmissiveis" && novo.inadmissivel !== "SIM") return;
            setTratativasTotalCount((prev) => prev + 1);
            if (tratativasPage === 1) {
              setRegistros((prev) => {
                if (prev.some((r) => r.row_key === novo.row_key)) return prev;
                return [novo, ...prev].slice(0, TRATATIVAS_PAGE_SIZE);
              });
            }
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
              setTratativasTotalCount((prev) => Math.max(0, prev - 1));
              return;
            }
          }
          window.clearTimeout(debounceTimer);
          debounceTimer = window.setTimeout(() => {
            void carregarTratativas(tratativasPage, {
              forceRefresh: true,
              forceCount: true,
              viewMode: effectiveView,
            });
          }, 1500);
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
    const dataFmt = now.toISOString().slice(0, 10);
    const cleanId = idChamada.trim();
    const cleanBp = bpAgente.trim().toUpperCase();
    const cleanSup = supervisor.trim().toUpperCase();

    const rowKey = `WEB_${Date.now()}_${cleanId.slice(0, 16)}`;
    const rowHash = `${cleanSup}|${pilarImpacto}|${subMotivo1}|${inadmissivel}|${analystEmail}`.slice(0, 24);

    const fomentoFinal =
      agenteFomentouPesquisaNps || (agenteFomentouNps ? agenteFomentouNps.toUpperCase() : "-");

    const payloadTratativa = {
      row_key: rowKey,
      row_hash: rowHash,
      origem: "WEB",
      created_by: user.id,
      inadmissivel,
      id_pesquisa: numeroPnr.trim() || "-",
      id_chamada: cleanId || "-",
      data_contato: dataContato || "-",
      canal: canal || "-",
      canal_detalhado: canal || "-",
      ultima_habilidade: sagSkill || "-",
      operador: nomeOperador || "-",
      bp: cleanBp || "-",
      turno: turno || "-",
      senioridade: senioridade || "-",
      site: estadoAtuacao || "-",
      supervisor: cleanSup || "-",
      nota_nps: notaNps || "-",
      classe: "DETRATOR",
      motivo_do_contato_assunto: motivoContato || "-",
      detalhe_do_motivo: submotivoContato || "-",
      cliente_insatisfacao_marcada: motivoInsatisfacao || "-",
      cliente_comentario_nps: verbatim1 || "-",
      cliente_comentario_adicional: verbatim2 || "-",
      cliente_n_de_ligacoes: qtdAtendimentosJornada || "-",
      cliente_resolvido_medallia: possibilidadeRechamada || "-",
      lea_fcr: "-",
      lea_x_medallia: "-",
      lea_motivo_nao_fcr: "-",
      lea_nota_precisao: "-",
      lea_motivo_do_contato: "-",
      lea_resolucao: "-",
      lea_acao_do_operador: "-",
      lea_comportamento_incomum: "-",
      causa_principal_do_fcr: causaPrincipalFcr.trim() || "-",
      causa_secundaria_fcr: causaSecundariaFcr.trim() || "-",
      causa_principal_do_nps: pilarImpacto,
      causa_secundaria_nps: subMotivo1,
      motivo_de_contato_avaliado: subMotivo2 || "-",
      avaliacao_agente_considerou_bot:
        avaliacaoBotDetalhe.trim() ||
        (mostrarCampoBot && agenteConsiderouBot ? agenteConsiderouBot : "-"),
      controlavel_pela_konecta: controlavelKonecta || "-",
      o_lea_avaliou_certo: leaAvaliouCerto || "-",
      acao_de_melhoria: acaoMelhoria.trim() || reportData.oportunidade.trim() || "-",
      responsavel_pela_acao: responsavelAcao.trim().toUpperCase() || cleanSup || "-",
      agente_fomentou_nps: fomentoFinal,
      observacao_do_analista: resumo.trim() || "-",
      analista: analystSignature,
      data_da_analise: dataFmt,
    };

    const { error } = await supabase.from("tratativas").insert(payloadTratativa);

    if (error) {
      setSaving(false);
      console.error("Erro ao registrar análise:", error);
      toast.error(`Erro ao salvar análise: ${error.message}`);
      return;
    }

    if (inadmissivel === "SIM") {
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
        oportunidade: acaoMelhoria.trim() || reportData.oportunidade.trim() || "-",
        acao: reportData.acao || "Feedback individual",
        retorno: reportData.retorno || "24 horas",
        responsavel: responsavelAcao.trim() || reportData.responsavel || cleanSup || "-",
        avaliador: analystSignature,
        status: supervisorEmailAtual ? "PENDENTE" : "SEM_EMAIL",
      });
    }

    tratativasCacheRef.current.clear();
    setTratativasCountLoaded(false);
    setRegistros((prev) => {
      if (prev.some((r) => r.row_key === rowKey)) return prev;
      const otimista = {
        ...payloadTratativa,
        id: rowKey,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      } as unknown as TratativaRow;
      return [otimista, ...prev].slice(0, TRATATIVAS_PAGE_SIZE);
    });

    setSaving(false);
    toast.success(
      inadmissivel === "SIM"
        ? "Análise e Report de Desvio salvos com sucesso!"
        : "Análise salva com sucesso na Base!",
    );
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
    setCausaPrincipalFcr("");
    setCausaSecundariaFcr("");
    setPilarImpacto("");
    setSubMotivo1("");
    setSubMotivo2("");
    setAvaliacaoBotDetalhe("");
    setControlavelKonecta("");
    setLeaAvaliouCerto("");
    setAcaoMelhoria("");
    setResponsavelAcao("");
    setAgenteFomentouPesquisaNps("");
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
    return base.filter((item) => {
      const campos = [
        item.id_pesquisa,
        item.id_chamada,
        item.bp,
        item.operador,
        item.supervisor,
        item.causa_principal_do_nps,
        item.causa_secundaria_nps,
        item.analista,
        item.observacao_do_analista,
      ];
      return campos.some((val) => (val ?? "").toLowerCase().includes(q));
    });
  }, [registros, search, effectiveView]);

  const detratoresFiltrados = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return detratores;
    return detratores.filter((d) => {
      const campos = [
        d.id_pesquisa,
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
        d.classe,
        d.motivo_contato_assunto,
        d.detalhe_motivo,
        d.cliente_insatisfacao_marcada,
        d.cliente_comentario_nps,
        d.cliente_comentario_adicional,
        d.cliente_resolvido,
        d.cliente_qtd_ligacoes,
        d.lea_fcr,
        d.lea_motivo_nao_fcr,
        d.lea_nota,
        d.lea_motivo_contato,
        d.lea_resolucao,
        d.lea_acao_operador,
        d.lea_comportamento_incomum,
        d.status_cruzamento,
        d.aba_fcr_origem,
      ];
      return campos.some((val) => (val ?? "").toLowerCase().includes(q));
    });
  }, [detratores, search]);

  const handleExportarExcel = async () => {
    setExporting(true);
    try {
      const batchSize = 1000;
      let offset = 0;
      const allRows: TratativaRow[] = [];

      while (true) {
        let query = supabase.from("tratativas").select(TRATATIVAS_LIST_COLS);

        if (effectiveView === "inadmissiveis") {
          query = query.eq("inadmissivel", "SIM");
        }

        const { data, error } = await query
          .order("updated_at", { ascending: false })
          .range(offset, offset + batchSize - 1);

        if (error) {
          toast.error(`Erro ao exportar: ${error.message}`);
          return;
        }

        const chunk = (data ?? []) as unknown as TratativaRow[];
        allRows.push(...chunk);
        if (chunk.length < batchSize) break;
        offset += batchSize;
      }

      const q = search.toLowerCase().trim();
      const filtered = q
        ? allRows.filter((item) =>
            [
              item.id_pesquisa,
              item.id_chamada,
              item.bp,
              item.operador,
              item.supervisor,
              item.causa_principal_do_nps,
              item.causa_secundaria_nps,
              item.analista,
              item.observacao_do_analista,
            ].some((val) => (val ?? "").toLowerCase().includes(q)),
          )
        : allRows;

      if (filtered.length === 0) {
        toast.warning("Nenhum registro para exportar.");
        return;
      }

      const rows = filtered.map((r) => ({
        "ID PESQUISA": r.id_pesquisa,
        "ID CHAMADA": r.id_chamada,
        "DATA DO CONTATO": r.data_contato,
        CANAL: r.canal,
        "CANAL DETALHADO": r.canal_detalhado,
        "ULTIMA HABILIDADE": r.ultima_habilidade,
        OPERADOR: r.operador,
        BP: r.bp,
        TURNO: r.turno,
        SENIORIDADE: r.senioridade,
        SITE: r.site,
        SUPERVISOR: r.supervisor,
        "NOTA NPS": r.nota_nps,
        CLASSE: r.classe,
        "MOTIVO DO CONTATO (ASSUNTO)": r.motivo_do_contato_assunto,
        "DETALHE DO MOTIVO": r.detalhe_do_motivo,
        "LEA: FCR": r.lea_fcr,
        "CAUSA PRINCIPAL DO FCR": r.causa_principal_do_fcr,
        "CAUSA SECUNDÁRIA FCR": r.causa_secundaria_fcr,
        "CAUSA PRINCIPAL DO NPS": r.causa_principal_do_nps,
        "CAUSA SECUNDÁRIA NPS": r.causa_secundaria_nps,
        "MOTIVO DE CONTATO AVALIADO": r.motivo_de_contato_avaliado,
        "AVALIAÇÃO - AGENTE CONSIDEROU O BOT?": r.avaliacao_agente_considerou_bot,
        "CONTROLÁVEL PELA KONECTA?": r.controlavel_pela_konecta,
        "O LEA AVALIOU CERTO?": r.o_lea_avaliou_certo,
        "AÇÃO DE MELHORIA": r.acao_de_melhoria,
        "RESPONSÁVEL PELA AÇÃO": r.responsavel_pela_acao,
        "AGENTE FOMENTOU A PESQUISA DE NPS?": r.agente_fomentou_nps,
        INADMISSÍVEL: r.inadmissivel,
        "OBSERVAÇÃO DO ANALISTA": r.observacao_do_analista,
        ANALISTA: r.analista,
        "DATA DA ANÁLISE": r.data_da_analise,
      }));

      await exportRowsToXlsx(rows, "Base_Monitorias_e_Qualidade_LATAM", "Análises", {
        exportedBy: analystSignature,
        exportedAt: new Date().toISOString(),
        sourceName: effectiveView === "inadmissiveis" ? "tratativas_inadmissiveis" : "tratativas",
      });
    } finally {
      setExporting(false);
    }
  };

  const lockedInputCls =
    "field-input bg-surface-deep/75 font-medium text-muted-foreground cursor-not-allowed";

  const hasSearch = Boolean(search.trim());
  const detratoresHeaderCount = hasSearch ? detratoresFiltrados.length : detratoresTotalCount;
  const tratativasHeaderCount = hasSearch ? registrosFiltrados.length : tratativasTotalCount;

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
                {effectiveView === "detratores" && "Base de Detratores (NPS x FCR)"}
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
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-primary-soft" />
                  <span>Atualizar Glossário (.xlsx)</span>
                </button>
              </>
            )}

            {(effectiveView === "analises" || effectiveView === "inadmissiveis") && (
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExportarExcel()}
                className="btn-ghost-glass px-3.5 py-2.5 text-xs disabled:opacity-50"
              >
                <Download className={cn("h-3.5 w-3.5", exporting && "animate-spin")} />
                <span>{exporting ? "Exportando..." : "Exportar Excel"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                void (effectiveView === "detratores"
                  ? carregarBaseDetratores(detratoresPage, {
                      forceRefresh: true,
                      forceCount: true,
                    })
                  : carregarTratativas(tratativasPage, {
                      forceRefresh: true,
                      forceCount: true,
                      viewMode: effectiveView,
                    }))
              }
              className="btn-ghost-glass px-3.5 py-2.5 text-xs"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", (loading || loadingDetratores) && "animate-spin")}
              />
              <span>Atualizar</span>
            </button>
          </div>
        </header>

        {effectiveView === "incluir" && (
          <form onSubmit={(e) => void handleSalvar(e)} className="flex flex-col gap-5">
            {/* ETAPA 1 — Faixa horizontal responsiva */}
            <section className="glass-panel module-gradient-card subtle-bg-blur flex flex-col gap-4 p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 module-gradient-strip rounded-xl px-4 py-2.5">
                <div>
                  <span className="eyebrow">Etapa 1 · Consulta Automática</span>
                  <h2 className="mt-0.5 text-sm font-bold text-foreground">
                    Dados do Contato (BASE NPS)
                  </h2>
                </div>
                {npsInfo && (
                  <div className="flex items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/10 px-3 py-1.5 text-[11px] font-bold text-primary-soft">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>Base NPS vinculada — campos bloqueados para edição.</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
                <div className="sm:col-span-2 lg:col-span-2">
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
                    >
                      <Search className={cn("h-4 w-4", buscandoId && "animate-spin")} />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="field-label">ID PESQUISA / PNR</label>
                  <input
                    type="text"
                    value={numeroPnr}
                    onChange={(e) => setNumeroPnr(e.target.value.toUpperCase())}
                    className="field-input font-mono"
                  />
                </div>

                <div>
                  <label className="field-label flex items-center gap-1">
                    {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                    <span>DATA DO CONTATO</span>
                  </label>
                  <input
                    type="text"
                    readOnly={baseNpsBloqueada}
                    value={dataContato}
                    onChange={(e) => setDataContato(e.target.value)}
                    className={cn(baseNpsBloqueada ? lockedInputCls : "field-input", "font-mono")}
                  />
                </div>

                <div>
                  <label className="field-label flex items-center gap-1">
                    {baseNpsBloqueada && <Lock className="h-3 w-3 text-muted-foreground" />}
                    <span>BP *</span>
                  </label>
                  <input
                    type="text"
                    required
                    readOnly={baseNpsBloqueada}
                    value={bpAgente}
                    onChange={(e) => {
                      const v = e.target.value;
                      setBpAgente(v);
                      if (!baseNpsBloqueada) setRkAgente(formatRkFromBp(v));
                    }}
                    className={cn(baseNpsBloqueada ? lockedInputCls : "field-input", "font-mono")}
                  />
                </div>

                <div>
                  <label className="field-label">RK</label>
                  <input
                    type="text"
                    readOnly={baseNpsBloqueada}
                    value={rkAgente}
                    onChange={(e) => setRkAgente(e.target.value)}
                    className={cn(baseNpsBloqueada ? lockedInputCls : "field-input", "font-mono")}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="field-label">OPERADOR *</label>
                  <input
                    type="text"
                    required
                    readOnly={baseNpsBloqueada}
                    value={nomeOperador}
                    onChange={(e) => setNomeOperador(e.target.value)}
                    className={baseNpsBloqueada ? lockedInputCls : "field-input"}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="field-label">SUPERVISOR *</label>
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
                  <label className="field-label">CANAL</label>
                  <input
                    type="text"
                    readOnly={baseNpsBloqueada}
                    value={canal}
                    onChange={(e) => setCanal(e.target.value)}
                    className={baseNpsBloqueada ? lockedInputCls : "field-input"}
                  />
                </div>

                <div>
                  <label className="field-label">NOTA NPS</label>
                  <input
                    type="text"
                    readOnly={baseNpsBloqueada}
                    value={notaNps}
                    onChange={(e) => setNotaNps(e.target.value)}
                    className={cn(baseNpsBloqueada ? lockedInputCls : "field-input", "font-mono")}
                  />
                </div>

                <div>
                  <label className="field-label">CATEGORIA</label>
                  <input
                    type="text"
                    readOnly={baseNpsBloqueada}
                    value={categoriaCliente}
                    onChange={(e) => setCategoriaCliente(e.target.value)}
                    className={baseNpsBloqueada ? lockedInputCls : "field-input"}
                  />
                </div>

                <div>
                  <label className="field-label">INSATISFAÇÃO</label>
                  <input
                    type="text"
                    readOnly={baseNpsBloqueada}
                    value={motivoInsatisfacao}
                    onChange={(e) => setMotivoInsatisfacao(e.target.value)}
                    className={baseNpsBloqueada ? lockedInputCls : "field-input"}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="field-label">CARGO / COORDENAÇÃO</label>
                  <input
                    type="text"
                    value={coordenador}
                    onChange={(e) => setCoordenador(e.target.value)}
                    className="field-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-surface-deep/75 p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                    <MessageSquareQuote className="h-3.5 w-3.5 text-primary" />
                    <span>Verbatim 1 do Cliente</span>
                  </div>
                  <textarea
                    rows={2}
                    readOnly={baseNpsBloqueada}
                    value={verbatim1}
                    onChange={(e) => setVerbatim1(e.target.value)}
                    className={cn(
                      "w-full resize-none rounded-lg border border-border bg-surface-deep p-2 text-[11px]",
                      baseNpsBloqueada && "cursor-not-allowed text-muted-foreground",
                    )}
                  />
                </div>
                <div className="rounded-xl border border-border bg-surface-deep/75 p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                    <MessageSquareQuote className="h-3.5 w-3.5 text-primary" />
                    <span>Verbatim 2 do Cliente</span>
                  </div>
                  <textarea
                    rows={2}
                    readOnly={baseNpsBloqueada}
                    value={verbatim2}
                    onChange={(e) => setVerbatim2(e.target.value)}
                    className={cn(
                      "w-full resize-none rounded-lg border border-border bg-surface-deep p-2 text-[11px]",
                      baseNpsBloqueada && "cursor-not-allowed text-muted-foreground",
                    )}
                  />
                </div>
              </div>
            </section>

            {/* ETAPA 2 + ETAPA 3 — Ocupando 100% da largura responsiva */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <section className="glass-panel module-gradient-card subtle-bg-blur flex flex-col gap-4 p-5 text-xs xl:col-span-8">
                <div className="border-b border-border pb-2.5 module-gradient-strip rounded-xl px-3 py-2">
                  <span className="eyebrow">Etapa 2 · Preenchimento da Análise</span>
                  <h2 className="mt-0.5 text-sm font-bold text-foreground">
                    Diagnóstico FCR / NPS e Avaliação (Colunas tratativas)
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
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
                        Selecione...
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
                      Detalhe do motivo *
                    </label>
                    <input
                      id="submotivo_contato"
                      type="text"
                      required
                      value={submotivoContato}
                      onChange={(e) => setSubmotivoContato(e.target.value)}
                      className="field-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="causa_principal_fcr" className="field-label">
                      CAUSA PRINCIPAL DO FCR
                    </label>
                    <input
                      id="causa_principal_fcr"
                      type="text"
                      value={causaPrincipalFcr}
                      onChange={(e) => setCausaPrincipalFcr(e.target.value)}
                      placeholder="Ex.: Falta de autonomia / Sistema"
                      className="field-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="causa_secundaria_fcr" className="field-label">
                      CAUSA SECUNDÁRIA FCR
                    </label>
                    <input
                      id="causa_secundaria_fcr"
                      type="text"
                      value={causaSecundariaFcr}
                      onChange={(e) => setCausaSecundariaFcr(e.target.value)}
                      placeholder="Ex.: Procedimento não aplicado"
                      className="field-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="pilar_impacto" className="field-label">
                      CAUSA PRINCIPAL DO NPS *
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
                        Selecione...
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
                      CAUSA SECUNDÁRIA NPS *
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
                        {pilarImpacto ? "Selecione..." : "Escolha a causa principal"}
                      </option>
                      {submotivos1Disponiveis.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label htmlFor="submotivo_2" className="field-label">
                      MOTIVO DE CONTATO AVALIADO *
                    </label>
                    {submotivos2Disponiveis.some((item) => item.submotivo2) ? (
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
                    ) : (
                      <input
                        id="submotivo_2"
                        type="text"
                        value={subMotivo2}
                        onChange={(e) => setSubMotivo2(e.target.value)}
                        className="field-input"
                      />
                    )}
                  </div>

                  {exemploGlossarioAtual && (
                    <div className="md:col-span-2 rounded-xl border border-border/80 bg-surface-deep/70 p-2.5 text-[11px] text-muted-foreground">
                      <span className="font-semibold text-foreground">Exemplo:</span>{" "}
                      <em>&ldquo;{exemploGlossarioAtual}&rdquo;</em>
                    </div>
                  )}

                  <div className="md:col-span-2">
                    <label htmlFor="avaliacao_bot_detalhe" className="field-label">
                      AVALIAÇÃO - AGENTE CONSIDEROU O BOT? VALIDOU O QUE O PASSAGEIRO MENCIONOU NO
                      BOT E NÃO QUESTIONOU NOVAMENTO NO QUE PODE AJUDA?
                    </label>
                    <textarea
                      id="avaliacao_bot_detalhe"
                      rows={2}
                      value={avaliacaoBotDetalhe}
                      onChange={(e) => setAvaliacaoBotDetalhe(e.target.value)}
                      className="field-input resize-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="controlavel_konecta" className="field-label">
                      CONTROLÁVEL PELA KONECTA?
                    </label>
                    <select
                      id="controlavel_konecta"
                      value={controlavelKonecta}
                      onChange={(e) =>
                        setControlavelKonecta(e.target.value as "" | "SIM" | "NÃO")
                      }
                      className="field-input"
                    >
                      <option value="">Selecione...</option>
                      <option value="SIM">SIM</option>
                      <option value="NÃO">NÃO</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="lea_avaliou_certo" className="field-label">
                      O LEA AVALIOU CERTO?
                    </label>
                    <select
                      id="lea_avaliou_certo"
                      value={leaAvaliouCerto}
                      onChange={(e) => setLeaAvaliouCerto(e.target.value as "" | "SIM" | "NÃO")}
                      className="field-input"
                    >
                      <option value="">Selecione...</option>
                      <option value="SIM">SIM</option>
                      <option value="NÃO">NÃO</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="acao_melhoria" className="field-label">
                      AÇÃO DE MELHORIA
                    </label>
                    <input
                      id="acao_melhoria"
                      type="text"
                      value={acaoMelhoria}
                      onChange={(e) => setAcaoMelhoria(e.target.value)}
                      placeholder="Ex.: Reciclagem / Feedback individual"
                      className="field-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="responsavel_acao" className="field-label">
                      RESPONSÁVEL PELA AÇÃO
                    </label>
                    <input
                      id="responsavel_acao"
                      type="text"
                      value={responsavelAcao}
                      onChange={(e) => setResponsavelAcao(e.target.value)}
                      placeholder={supervisor || "Supervisor responsável"}
                      className="field-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="fomento_pesquisa_nps" className="field-label">
                      AGENTE FOMENTOU A PESQUISA DE NPS?
                    </label>
                    <select
                      id="fomento_pesquisa_nps"
                      value={agenteFomentouPesquisaNps}
                      onChange={(e) =>
                        setAgenteFomentouPesquisaNps(e.target.value as "" | "SIM" | "NÃO")
                      }
                      className="field-input"
                    >
                      <option value="">Selecione...</option>
                      <option value="SIM">SIM</option>
                      <option value="NÃO">NÃO</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="qtd_jornada" className="field-label">
                      Qtd. ligações *
                    </label>
                    <select
                      id="qtd_jornada"
                      required
                      value={qtdAtendimentosJornada}
                      onChange={(e) => setQtdAtendimentosJornada(e.target.value)}
                      className="field-input"
                    >
                      <option value="" disabled>
                        Selecione...
                      </option>
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                      <option value="5+">5 ou mais</option>
                    </select>
                  </div>
                </div>

                {/* Botões rápidos obrigatórios */}
                <div className="grid grid-cols-1 gap-3.5 border-t border-border pt-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  {mostrarCampoBot && (
                    <div>
                      <span className="field-label">Agente considerou o Bot? *</span>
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
                                : "border-border bg-surface-deep text-muted-foreground",
                            )}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="field-label">Fomentou NPS? *</span>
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
                              : "border-border bg-surface-deep text-muted-foreground",
                          )}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="field-label">Resolvido (Medallia)? *</span>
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
                              : "border-border bg-surface-deep text-muted-foreground",
                          )}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="field-label">É Inadmissível? *</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectInadmissivel("SIM")}
                        className={cn(
                          "flex items-center justify-center gap-1.5 rounded-lg border p-2 text-xs font-extrabold",
                          inadmissivel === "SIM"
                            ? "border-destructive bg-destructive/20 text-destructive"
                            : "border-border bg-surface-deep text-muted-foreground",
                        )}
                      >
                        <ShieldAlert className="h-3.5 w-3.5" /> SIM
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectInadmissivel("NÃO")}
                        className={cn(
                          "flex items-center justify-center gap-1.5 rounded-lg border p-2 text-xs font-extrabold",
                          inadmissivel === "NÃO"
                            ? "border-success bg-success/20 text-success"
                            : "border-border bg-surface-deep text-muted-foreground",
                        )}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> NÃO
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <section className="glass-panel module-gradient-card subtle-bg-blur flex flex-col justify-between gap-3.5 p-5 text-xs xl:col-span-4">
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
                      <span>ANALISTA</span>
                    </label>
                    <input type="text" readOnly value={analystSignature} className={lockedInputCls} />
                  </div>

                  <div>
                    <label className="field-label flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>DATA DA ANÁLISE</span>
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={dataAnaliseFmt}
                      className={cn(lockedInputCls, "font-mono")}
                    />
                  </div>

                  <div>
                    <label htmlFor="resumo" className="field-label">
                      OBSERVAÇÃO DO ANALISTA *
                    </label>
                    <textarea
                      id="resumo"
                      rows={10}
                      required
                      value={resumo}
                      onChange={(e) => setResumo(e.target.value)}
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
                  <span>
                    {saving
                      ? "Salvando..."
                      : inadmissivel === "SIM"
                        ? "Salvar Análise e Enfileirar Report"
                        : "Salvar Análise na Base"}
                  </span>
                </button>
              </section>
            </div>

            {inadmissivel === "SIM" && (
              <ReportDesvioCard
                data={reportData}
                onChange={(patch) => setReportData((prev) => ({ ...prev, ...patch }))}
                supervisorEmail={supervisorEmailAtual}
              />
            )}
          </form>
        )}

        {effectiveView === "detratores" && (
          <section className="glass-panel module-gradient-card subtle-bg-blur flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 module-gradient-strip rounded-xl px-4 py-3">
              <h2 className="text-sm font-bold text-foreground">
                Base de Detratores — Cruzamento NPS x FCR ({detratoresHeaderCount})
              </h2>
              <div className="relative min-w-72">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar ID, operador, BP, motivo, LEA..."
                  className="field-input pl-9!"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-surface-deep/90 shadow-inner">
              {loadingDetratores ? (
                <TableRowsSkeleton rows={6} cols={10} />
              ) : (
                <table className="enhanced-table text-xs">
                  <thead>
                    <tr className="bg-surface-deep/95 text-[11px] font-bold text-muted-foreground">
                      <th>ID PESQUISA</th>
                      <th>ID CHAMADA</th>
                      <th>DATA CONTATO</th>
                      <th>CANAL</th>
                      <th>CÉLULA / SAG</th>
                      <th>OPERADOR</th>
                      <th>BP</th>
                      <th>SUPERVISOR</th>
                      <th className="text-center">NOTA NPS</th>
                      <th className="text-center">CLASSE</th>
                      <th>MOTIVO ASSUNTO</th>
                      <th>DETALHE MOTIVO</th>
                      <th className="text-center">LEA FCR</th>
                      <th className="text-center">STATUS</th>
                      <th className="text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {detratoresFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan={15} className="p-8 text-center text-muted-foreground">
                          Nenhum registro encontrado em qualitativa_detratores_lea.
                        </td>
                      </tr>
                    ) : (
                      detratoresFiltrados.map((d, idx) => {
                        const idAlvo =
                          d.id_chamada && d.id_chamada !== "-" ? d.id_chamada : d.id_pesquisa || "-";
                        return (
                          <tr key={`${idAlvo}-${idx}`} className="hover:bg-surface-hover/50">
                            <td className="font-mono text-[11px]">{d.id_pesquisa || "-"}</td>
                            <td className="font-mono text-[11px] font-bold">{d.id_chamada || "-"}</td>
                            <td className="font-mono text-[11px]">{d.data_contato || "-"}</td>
                            <td>{d.canal || "-"}</td>
                            <td>{d.celula || "-"}</td>
                            <td className="font-semibold">{d.operador || "-"}</td>
                            <td className="font-mono">{d.bp || "-"}</td>
                            <td>{d.supervisor || "-"}</td>
                            <td className="text-center font-mono font-bold">{d.nota_nps || "-"}</td>
                            <td className="text-center font-bold">{d.classe || "-"}</td>
                            <td className="max-w-52 truncate">{d.motivo_contato_assunto || "-"}</td>
                            <td className="max-w-56 truncate">{d.detalhe_motivo || "-"}</td>
                            <td className="text-center font-bold">{d.lea_fcr || "-"}</td>
                            <td className="text-center">{d.status_cruzamento || "-"}</td>
                            <td className="text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setDetalheSelecionado(d)}
                                  className="rounded-lg border border-border bg-surface-hover px-2.5 py-1 text-[11px]"
                                >
                                  Detalhes
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (idAlvo !== "-") {
                                      setIdChamada(idAlvo);
                                      void buscarDadosBaseNps(idAlvo);
                                    }
                                    void navigate({ to: "/analises", search: { view: "incluir" } });
                                  }}
                                  className="rounded-lg border border-primary/35 bg-primary/15 px-2.5 py-1 text-[11px] font-bold text-primary"
                                >
                                  Analisar ID
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
              <span>
                Mostrando{" "}
                <strong className="text-foreground">
                  {hasSearch ? detratoresFiltrados.length : detratoresRangeStart}
                </strong>
                {!hasSearch && (
                  <>
                    –<strong className="text-foreground">{detratoresRangeEnd}</strong> de{" "}
                    <strong className="text-foreground">{detratoresTotalCount}</strong> registros
                  </>
                )}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loadingDetratores || detratoresPage <= 1 || hasSearch}
                  onClick={() => void carregarBaseDetratores(detratoresPage - 1)}
                  className="btn-ghost-glass px-3 py-1.5 text-xs disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="px-2 font-mono text-foreground">
                  Página {detratoresPage} de {detratoresTotalPages}
                </span>
                <button
                  type="button"
                  disabled={
                    loadingDetratores || detratoresPage >= detratoresTotalPages || hasSearch
                  }
                  onClick={() => void carregarBaseDetratores(detratoresPage + 1)}
                  className="btn-ghost-glass px-3 py-1.5 text-xs disabled:opacity-40"
                >
                  Próxima
                </button>
              </div>
            </div>

            {detalheSelecionado && (
              <div className="rounded-xl border border-border bg-surface-deep/95 p-4 text-xs flex flex-col gap-2">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <strong>
                    Detalhes — {detalheSelecionado.id_chamada || detalheSelecionado.id_pesquisa}
                  </strong>
                  <button
                    type="button"
                    onClick={() => setDetalheSelecionado(null)}
                    className="rounded-md border border-border px-2.5 py-1 text-[11px]"
                  >
                    Fechar
                  </button>
                </div>
                <p>
                  <strong>Comentário NPS:</strong> {detalheSelecionado.cliente_comentario_nps || "-"}
                </p>
                <p>
                  <strong>Resolução LEA:</strong> {detalheSelecionado.lea_resolucao || "-"}
                </p>
              </div>
            )}
          </section>
        )}

        {(effectiveView === "analises" || effectiveView === "inadmissiveis") && (
          <section className="glass-panel module-gradient-card subtle-bg-blur flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 module-gradient-strip rounded-xl px-3 py-2.5">
              <h2 className="text-sm font-bold text-foreground">
                {effectiveView === "inadmissiveis"
                  ? `Inadmissíveis (${tratativasHeaderCount})`
                  : `Histórico de Análises (${tratativasHeaderCount})`}
              </h2>
              <div className="relative min-w-62.5">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar ID, BP, operador, supervisor, analista..."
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
                      <th>DATA DA ANÁLISE</th>
                      <th>ID PESQUISA</th>
                      <th>ID CHAMADA</th>
                      <th>DATA DO CONTATO</th>
                      <th>CANAL</th>
                      <th>ULTIMA HABILIDADE</th>
                      <th>OPERADOR</th>
                      <th>BP</th>
                      <th>SUPERVISOR</th>
                      <th>NOTA NPS</th>
                      <th>CLASSE</th>
                      <th>LEA: FCR</th>
                      <th>CAUSA PRINCIPAL NPS</th>
                      <th>INADMISSÍVEL</th>
                      <th>ANALISTA</th>
                      <th>OBSERVAÇÃO DO ANALISTA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {registrosFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan={16} className="p-8 text-center text-muted-foreground">
                          Nenhum registro encontrado.
                        </td>
                      </tr>
                    ) : (
                      registrosFiltrados.map((r) => (
                        <tr key={r.id || r.row_key} className="hover:bg-surface-hover/50">
                          <td className="font-mono text-[11px]">{r.data_da_analise || "-"}</td>
                          <td className="font-mono text-[11px]">{r.id_pesquisa || "-"}</td>
                          <td className="font-mono text-[11px] font-bold">{r.id_chamada || "-"}</td>
                          <td className="font-mono text-[11px]">{r.data_contato || "-"}</td>
                          <td>{r.canal || "-"}</td>
                          <td>{r.ultima_habilidade || "-"}</td>
                          <td>{r.operador || "-"}</td>
                          <td className="font-mono">{r.bp || "-"}</td>
                          <td>{r.supervisor || "-"}</td>
                          <td className="font-mono">{r.nota_nps || "-"}</td>
                          <td>{r.classe || "-"}</td>
                          <td>{r.lea_fcr || "-"}</td>
                          <td className="max-w-52 truncate">{r.causa_principal_do_nps || "-"}</td>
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
                          <td className="max-w-44 truncate">{r.analista || "-"}</td>
                          <td className="max-w-72 truncate" title={r.observacao_do_analista || "-"}>
                            {r.observacao_do_analista || "-"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
              <span>
                Mostrando{" "}
                <strong className="text-foreground">
                  {hasSearch ? registrosFiltrados.length : tratativasRangeStart}
                </strong>
                {!hasSearch && (
                  <>
                    –<strong className="text-foreground">{tratativasRangeEnd}</strong> de{" "}
                    <strong className="text-foreground">{tratativasTotalCount}</strong> registros
                  </>
                )}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loading || tratativasPage <= 1 || hasSearch}
                  onClick={() =>
                    void carregarTratativas(tratativasPage - 1, { viewMode: effectiveView })
                  }
                  className="btn-ghost-glass px-3 py-1.5 text-xs disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="px-2 font-mono text-foreground">
                  Página {tratativasPage} de {tratativasTotalPages}
                </span>
                <button
                  type="button"
                  disabled={loading || tratativasPage >= tratativasTotalPages || hasSearch}
                  onClick={() =>
                    void carregarTratativas(tratativasPage + 1, { viewMode: effectiveView })
                  }
                  className="btn-ghost-glass px-3 py-1.5 text-xs disabled:opacity-40"
                >
                  Próxima
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}