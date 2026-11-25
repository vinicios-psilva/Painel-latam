import { supabase } from "@/integrations/supabase/client";

export type GlossarioItem = {
  submotivo1: string;
  submotivo2: string;
  exemplo: string;
};

export type GlossarioMap = Record<string, GlossarioItem[]>;

const STORAGE_KEY = "latam-painel-glossario-v2";

/**
 * Lê diretamente a aba "Glossário" de um arquivo Excel (.xlsx) enviado pelo usuário,
 * seguindo o layout da planilha Base_Monitorias_e_Qualidade_LATAM:
 * - Linha acima dos cabeçalhos: Nome do Pilar (ex: FALHA OPERACIONAL, PASSAGEIRO, etc.)
 * - Linha de cabeçalhos: "Descrição" (apenas exemplo) | "SUB MOTIVO 1" | "SUBMOTIVO 2"
 * - Linhas seguintes: Itens vinculados ao Pilar
 */
export async function parseGlossarioFromExcelFile(file: File): Promise<GlossarioMap> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheetName =
    workbook.SheetNames.find(
      (name) =>
        name.trim().toLowerCase() === "glossário" ||
        name.trim().toLowerCase() === "glossario",
    ) ?? workbook.SheetNames[0];

  if (!sheetName) {
    throw new Error("Nenhuma aba encontrada na planilha.");
  }

  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error("Aba Glossário inválida.");
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
  });

  if (rows.length < 4) {
    throw new Error("A aba Glossário não possui linhas suficientes.");
  }

  // Localiza a linha de cabeçalho procurando "SUB MOTIVO 1" ou "Descrição"
  let headerRowIdx = 2;
  for (let r = 0; r < Math.min(rows.length, 6); r++) {
    const row = rows[r] ?? [];
    const found = row.some((cell) => {
      const val = String(cell ?? "").trim().toLowerCase();
      return (
        val === "sub motivo 1" ||
        val === "submotivo 1" ||
        val === "descrição" ||
        val === "descricao"
      );
    });
    if (found) {
      headerRowIdx = r;
      break;
    }
  }

  const pilarRowIdx = Math.max(0, headerRowIdx - 1);
  const pilarRow = rows[pilarRowIdx] ?? [];
  const headerRow = rows[headerRowIdx] ?? [];
  const parsed: GlossarioMap = {};

  const maxCols = Math.max(pilarRow.length, headerRow.length);

  for (let col = 0; col < maxCols; col++) {
    const rawPilar = String(pilarRow[col] ?? "").trim();
    if (!rawPilar) continue;

    // Identifica as colunas relativas do bloco do Pilar (Descrição [exemplo], SUB MOTIVO 1, SUBMOTIVO 2)
    let descCol = col;
    let sub1Col = col + 1;
    let sub2Col = col + 2;

    const h0 = String(headerRow[col] ?? "").trim().toLowerCase();
    if (h0 === "sub motivo 1" || h0 === "submotivo 1") {
      // Caso o usuário crie um bloco sem a coluna de exemplo antes
      descCol = -1;
      sub1Col = col;
      sub2Col = col + 1;
    }

    const pilarKey = rawPilar.toUpperCase();
    const items: GlossarioItem[] = [];

    for (let r = headerRowIdx + 1; r < rows.length; r++) {
      const currentRow = rows[r] ?? [];
      const exemplo = descCol >= 0 ? String(currentRow[descCol] ?? "").trim() : "";
      const submotivo1 = String(currentRow[sub1Col] ?? "").trim();
      const submotivo2 = String(currentRow[sub2Col] ?? "").trim();

      if (!submotivo1) continue;

      items.push({
        submotivo1,
        submotivo2,
        exemplo,
      });
    }

    if (items.length > 0) {
      parsed[pilarKey] = items;
    }
  }

  if (Object.keys(parsed).length === 0) {
    throw new Error(
      "Não foi possível identificar pilares na aba Glossário. Verifique o layout padrão da planilha.",
    );
  }

  return parsed;
}

export function loadSavedGlossario(): GlossarioMap {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GlossarioMap;
        if (parsed && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignora erro de parse e usa padrão extraído da planilha teste
    }
  }
  return DEFAULT_GLOSSARIO_PLANILHA;
}

export async function saveGlossarioEverywhere(glossario: GlossarioMap): Promise<void> {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(glossario));
  }

  try {
    await supabase.from("painel_filter_options").upsert({
      id: 2,
      options: glossario as unknown as Record<string, never>,
      options_hash: `GLOSSARIO_${Date.now()}`,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // Mantém salvo localmente caso RLS bloqueie escrita em painel_filter_options
  }
}

export async function fetchRemoteGlossario(): Promise<GlossarioMap | null> {
  try {
    const { data, error } = await supabase
      .from("painel_filter_options")
      .select("options")
      .eq("id", 2)
      .maybeSingle();

    if (!error && data?.options && typeof data.options === "object") {
      const remote = data.options as unknown as GlossarioMap;
      if (Object.keys(remote).length > 0) {
        if (typeof window !== "undefined") {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remote));
        }
        return remote;
      }
    }
  } catch {
    // fallback silencioso
  }
  return null;
}

export function getPilares(glossario: GlossarioMap): string[] {
  return Object.keys(glossario);
}

export function getSubmotivos1ByPilar(glossario: GlossarioMap, pilar: string): string[] {
  const items = glossario[pilar] ?? [];
  return Array.from(new Set(items.map((i) => i.submotivo1)));
}

export function getSubmotivos2ByPilarAndSub1(
  glossario: GlossarioMap,
  pilar: string,
  submotivo1: string,
): GlossarioItem[] {
  const items = glossario[pilar] ?? [];
  return items.filter((i) => i.submotivo1 === submotivo1);
}

// Espelho exato da aba "Glossário" da planilha Base_Monitorias_e_Qualidade_LATAM Teste.xlsx
export const DEFAULT_GLOSSARIO_PLANILHA: GlossarioMap = {
  "FALHA OPERACIONAL": [
    {
      submotivo1: "Conhecimento - Mau acordo de espera",
      submotivo2: "",
      exemplo: "Executivo se ausentou sem posicionar o pax a cada 2 minutos",
    },
    {
      submotivo1: "Conhecimento - Gestão incompleta",
      submotivo2: "Não realizou call-bak",
      exemplo: "Executivo não fez call-back tendo possibilidade de execução após a queda",
    },
    {
      submotivo1: "Conhecimento - Gestão incompleta",
      submotivo2: "Abertura de caso com informações incompletas",
      exemplo: "Executivo não fez call-back tendo possibilidade de execução após a queda",
    },
    {
      submotivo1: "Conhecimento - Gestão incompleta",
      submotivo2: "Falta de Sonsagem",
      exemplo: "Executivo não faz perguntas abertas afim de entender o requerimento do pax",
    },
    {
      submotivo1: "Conhecimento - Informação Incorreta",
      submotivo2: "Descreva qual processo ou orientação foi passada diferente do que está no PIC",
      exemplo: "Executivo informa um procedimento ou dá uma orientação errônea",
    },
    {
      submotivo1: "Conhecimento - Não cumpriu o acordo",
      submotivo2: "Descreva qual acordo não foi cumprido",
      exemplo:
        "Executivo informou que abriria caso e não abriu , informou que acrescentaria nota e não o fez ou informou que retornaria em caso de queda e não o fez",
    },
    {
      submotivo1: "Comportamental - Abandono",
      submotivo2: "Não se disponibilizou para atendimento",
      exemplo: "Executivo não rececpcionou o contato",
    },
    {
      submotivo1: "Comportamental - Corte de contato",
      submotivo2: "",
      exemplo:
        "Executivo encerrou a ligaçãoe sem o consentimento do pax ou transferiu para outra SAG durante fala do pax",
    },
    {
      submotivo1: "Comportamental- Falta de cordialidade/empatia",
      submotivo2: "",
      exemplo:
        "Executivo sobrepôs a voz, do pax, alterou o tom de voz , usou palavras de baixo calão, irônia, se recusou a abrir caso e informar protocolo",
    },
    {
      submotivo1: "Comportamental - Derivação incorreta para EPA",
      submotivo2: "",
      exemplo: "Executivo transferiu indevidamente para EPA sem o consentimento do pax",
    },
    {
      submotivo1: "Conhecimento - Não assume a responsabilidade",
      submotivo2: "",
      exemplo: "Executivo não aplicou FCR em processo que está dentro da sua alçada",
    },
    {
      submotivo1: "Comportamental - Escuta Ativa",
      submotivo2: "Não presta atenção a solicitação do pax",
      exemplo: "Executivo não se atenta ao que o pax diz, fazendo o mesmo se repertir ou desligar",
    },
  ],
  "PASSAGEIRO": [
    {
      submotivo1: "Passageiro - Ligação muda",
      submotivo2: "Pax desistiu do contato",
      exemplo:
        'Pax não respondeu o executivo e ligação foi encerrada com fraseologia " por falta de interação encerro o contato"',
    },
    {
      submotivo1: "Passageiro - Corte Cliente",
      submotivo2: "Sem possibilidade de call-back",
      exemplo: "Pax desligou após executivo solicitar um momento e não foi possível call-back",
    },
    {
      submotivo1: "Passageiro- Pendente envio de documentos",
      submotivo2: "",
      exemplo: "Pax não enviou documentos necessários para tratativa da solicitação",
    },
    {
      submotivo1: "Passageiro - Desistência",
      submotivo2: "Pax irá retornar",
      exemplo: "Pax decidiu pensar e depois retornar, para dar continuidade a solicitação",
    },
    {
      submotivo1: "Passageiro - Pendente informações para busca",
      submotivo2: "Pax sem informações suficientes para busca",
      exemplo: "Pax não soube informar dados necessários para que a solicitação fosse atendida",
    },
    {
      submotivo1: "URA - Demora para ser atendido",
      submotivo2: "Tempo de espera longo",
      exemplo: "Pax reclama do tempo que fiou em espera até ter sua solicitação atendida",
    },
  ],
  "REGRA DE NEGÓCIO": [
    {
      submotivo1: "Regra de negócio - Insatisfação com a regra",
      submotivo2: "Remarcação WKSC",
      exemplo:
        "Pax não concordou com a cobrança de multa e diferença tarifária e nem com o reembolso das taxas de acordo com a tarifa",
    },
    {
      submotivo1: "Regra de negócio - Insatisfação com a regra",
      submotivo2: "Remarcação WKSC",
      exemplo: "Pax teve seu voo alterado e não concordou com as opções de remarcação /reembolso",
    },
    {
      submotivo1: "Regra de negócio - Insatisfação com a regra",
      submotivo2: "SLA de tratativa caso PNAE",
      exemplo: "Pax reclamou da demora na tratativa do caso de Desconto PNAE",
    },
    {
      submotivo1: "Regra de negócio - Insatisfação com a regra",
      submotivo2: "SLA confirmação AVIH",
      exemplo: "Pax reclamou da demora na confirmação de embarque de pet no porão",
    },
    {
      submotivo1: "Regra de negócio - Insatisfação com a regra",
      submotivo2: "Gastos Incorridos",
      exemplo: "Pax insatisfeito devido gastos extras em decorrência de alteração de voo",
    },
    {
      submotivo1: "Regra de negócio - Insatisfação com a regra",
      submotivo2: "Passagem INF/CHD",
      exemplo: "Passagem para menores só pode ser emitida via call-center",
    },
    {
      submotivo1: "Regra de negócio - Insatisfação com a regra",
      submotivo2: "Serviço UMNR",
      exemplo: "Serviço de menor desacompanhado só pode ser solicitado via call- center",
    },
    {
      submotivo1: "Regra de negócio - Insatisfação com a regra",
      submotivo2: "AVIH/PETC( Transporte de Animais)",
      exemplo: "Serviço AVIH/PETC só pode ser solicitado via call- center",
    },
  ],
  "PROCESSO": [
    {
      submotivo1: "Processo - indisponibilidade",
      submotivo2: "Descreva qual serviço estava indisponível",
      exemplo: "Voo ou serviço apresentado no site e indisponível via ferramenta regular",
    },
  ],
  "INFRAESTRUTURA": [
    {
      submotivo1: "Infraestrutura- Ligação com interferência",
      submotivo2: "",
      exemplo: "Ligação cortando, com ruídos ou interferência que não permitem a comunicação",
    },
  ],
};