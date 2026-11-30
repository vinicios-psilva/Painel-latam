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