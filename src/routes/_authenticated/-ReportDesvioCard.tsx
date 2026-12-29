import { useRef, useState } from "react";
import { Check, Clipboard, ImageDown, Mail, Plane, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export type ReportModelType = "blue" | "red";

export type ReportDesvioData = {
  modelo: ReportModelType;
  agente: string;
  rkBp: string;
  celula: string;
  supervisor: string;
  data: string;
  duracao: string;
  hora: string;
  idChamada: string;
  notaNps: string;
  resumo: string;
  oportunidade: string;
  acao: string;
  retorno: string;
  responsavel: string;
};

type Props = {
  data: ReportDesvioData;
  onChange: (patch: Partial<ReportDesvioData>) => void;
  supervisorEmail?: string | null;
};

function renderFormattedText(text: string) {
  const value = text || "—";
  const parts = value.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <span key={idx}>{part}</span>;
  });
}

export function ReportDesvioCard({ data, onChange, supervisorEmail }: Props) {
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  const isRed = data.modelo === "red";
  const reportTitle = isRed
    ? "Report de Desvio Inadmissível"
    : "Report de Desvio de Conhecimento";

  const handleCopyText = async () => {
    const plain = [
      reportTitle,
      `Agente: ${data.agente || "—"} | RK: ${data.rkBp || "—"} | Célula: ${data.celula || "—"}`,
      `Supervisor: ${data.responsavel || data.supervisor || "—"}`,
      `Data: ${data.data || "—"} | Duração: ${data.duracao || "—"} | Hora: ${data.hora || "—"}`,
      `ID: ${data.idChamada || "—"} | NOTA NPS: ${data.notaNps || "—"}`,
      "",
      `Resumo do atendimento: ${data.resumo || "—"}`,
      "",
      `Oportunidade: ${data.oportunidade || "—"}`,
      "",
      `Ação: ${data.acao || "—"} | Retorno: ${data.retorno || "—"}`,
      `Responsável / supervisor: ${data.responsavel || data.supervisor || "—"}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      toast.success("Texto do report copiado para a área de transferência!");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Não foi possível copiar o texto.");
    }
  };

  const handleSaveJpg = async () => {
    setExporting(true);
    try {
      const canvas = document.createElement("canvas");
      const width = 1280;
      const height = 860;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas indisponível");

      const accent = isRed ? "#990000" : "#426c9e";
      const titleColor = isRed ? "#b00000" : "#2685a3";

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = isRed ? "#bd7777" : "#888888";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, width - 2, height - 2);

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(65, 0);
      ctx.quadraticCurveTo(135, height / 2, 65, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 34px Arial";
      ctx.fillText("✦", 18, 48);

      ctx.fillStyle = titleColor;
      ctx.font = "bold 36px Arial";
      ctx.textAlign = "center";
      ctx.fillText(reportTitle, width / 2 + 30, 68);

      ctx.textAlign = "left";
      ctx.fillStyle = "#182330";
      ctx.font = "18px Arial";
      const leftX = 165;
      ctx.fillText(`Agente: ${data.agente || "—"}`, leftX, 130);
      ctx.fillText(`RK: ${data.rkBp || "—"}`, 740, 130);
      ctx.fillText(`Célula: ${data.celula || "—"}`, 980, 130);
      ctx.fillText(`Supervisor: ${data.responsavel || data.supervisor || "—"}`, leftX, 165);
      ctx.fillText(
        `Data: ${data.data || "—"}   |   Duração: ${data.duracao || "—"}   |   Hora: ${data.hora || "—"}`,
        leftX,
        200,
      );
      ctx.fillText(`ID: ${data.idChamada || "—"}   |   NOTA NPS: ${data.notaNps || "—"}`, leftX, 240);

      const boxX = leftX;
      const boxY = 270;
      const boxW = width - leftX - 55;
      const boxH = 510;
      ctx.strokeStyle = "#aaaaaa";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      ctx.font = "bold 20px Arial";
      ctx.textAlign = "center";
      ctx.fillText("Descrição do desvio:", boxX + boxW / 2, boxY + 34);

      ctx.textAlign = "left";
      const wrapLines = (label: string, content: string, startY: number, maxLines: number) => {
        ctx.font = "bold 16px Arial";
        ctx.fillText(label, boxX + 20, startY);
        ctx.font = "15px Arial";
        const words = (content || "—").replace(/\*\*/g, "").split(/\s+/);
        let line = "";
        let y = startY + 24;
        let count = 0;
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > boxW - 44) {
            ctx.fillText(line, boxX + 20, y);
            line = w;
            y += 22;
            count++;
            if (count >= maxLines) break;
          } else {
            line = test;
          }
        }
        if (line && count < maxLines) {
          ctx.fillText(line, boxX + 20, y);
          y += 22;
        }
        return y + 12;
      };

      let nextY = wrapLines("Resumo do atendimento:", data.resumo, boxY + 70, 9);
      nextY = wrapLines("Oportunidade:", data.oportunidade, Math.max(nextY, boxY + 310), 4);

      ctx.font = "bold 15px Arial";
      ctx.fillText(
        `Ação: ${data.acao || "—"}     |     Retorno: ${data.retorno || "—"}     |     Responsável: ${data.responsavel || data.supervisor || "—"}`,
        boxX + 20,
        boxY + boxH - 22,
      );

      ctx.fillStyle = "#777777";
      ctx.font = "14px Arial";
      ctx.textAlign = "right";
      ctx.fillText("Qualidade · Uso interno", width - 55, height - 24);

      const today = new Date().toISOString().slice(0, 10);
      const safeName = (data.agente || "agente").trim().replace(/[\\/:?"<>|]/g, "");
      const link = document.createElement("a");
      link.download = `${safeName}_${today}.jpg`;
      link.href = canvas.toDataURL("image/jpeg", 0.95);
      link.click();
      toast.success("Imagem JPG do report gerada!");
    } catch (err) {
      toast.error("Falha ao gerar imagem JPG.");
      console.error(err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="glass-panel mt-5 flex flex-col gap-5 border-border/90 p-5 md:p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-border pb-4 lg:flex-row lg:items-center">
        <div>
          <span className="eyebrow flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-primary" /> Gerador Automático de Report
          </span>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight text-foreground">
            Report de Desvio — Envio ao Supervisor
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Preenchido automaticamente com os dados da análise. Ao salvar, entra na fila de envio
            para o e-mail do supervisor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface-deep/85 px-3 py-2 text-xs">
            <Mail className="h-3.5 w-3.5 text-brand-indigo dark:text-primary-soft" />
            <span className="text-muted-foreground">Destino:</span>
            <strong className="font-mono text-foreground">
              {supervisorEmail || "Aguardando base de e-mails na planilha"}
            </strong>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="btn-ghost-glass px-3.5 py-2 text-xs"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-success" />
            ) : (
              <Clipboard className="h-3.5 w-3.5 text-primary-soft" />
            )}
            <span>{copied ? "Copiado" : "Copiar texto"}</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleSaveJpg()}
            className="btn-ghost-glass px-3.5 py-2 text-xs disabled:opacity-60"
          >
            <ImageDown className="h-3.5 w-3.5 text-primary-soft" />
            <span>{exporting ? "A gerar..." : "Salvar JPG"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="flex flex-col gap-3 text-xs xl:col-span-5">
          <div>
            <label htmlFor="report-modelo" className="field-label">
              Modelo do Report
            </label>
            <select
              id="report-modelo"
              value={data.modelo}
              onChange={(e) => onChange({ modelo: e.target.value as ReportModelType })}
              className="field-input select-dark-input bg-surface-deep text-foreground [&>option]:bg-[#0e0a24] [&>option]:text-slate-100"
            >
              <option value="red">Report de Desvio Inadmissível (Vermelho)</option>
              <option value="blue">Report de Desvio de Conhecimento (Azul)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="field-label">Agente</label>
              <input
                type="text"
                value={data.agente}
                onChange={(e) => onChange({ agente: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">RK / BP</label>
              <input
                type="text"
                value={data.rkBp}
                onChange={(e) => onChange({ rkBp: e.target.value })}
                className="field-input font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="field-label">Célula</label>
              <input
                type="text"
                value={data.celula}
                onChange={(e) => onChange({ celula: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Duração</label>
              <input
                type="text"
                value={data.duracao}
                onChange={(e) => onChange({ duracao: e.target.value })}
                placeholder="00:00:00"
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">Hora</label>
              <input
                type="text"
                value={data.hora}
                onChange={(e) => onChange({ hora: e.target.value })}
                placeholder="00:00"
                className="field-input font-mono"
              />
            </div>
          </div>

          <div>
            <label className="field-label">Oportunidade (Feedback)</label>
            <textarea
              rows={3}
              value={data.oportunidade}
              onChange={(e) => onChange({ oportunidade: e.target.value })}
              placeholder="Descreva a oportunidade identificada..."
              className="field-input resize-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="field-label">Ação</label>
              <input
                type="text"
                value={data.acao}
                onChange={(e) => onChange({ acao: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Retorno</label>
              <input
                type="text"
                value={data.retorno}
                onChange={(e) => onChange({ retorno: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Responsável</label>
              <input
                type="text"
                value={data.responsavel}
                onChange={(e) => onChange({ responsavel: e.target.value })}
                className="field-input"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border bg-surface-deep/60 p-4 xl:col-span-7">
          <div
            ref={reportRef}
            className={cn(
              "relative min-h-125 min-w-155 overflow-hidden rounded-xl bg-white py-6 pr-8 pl-27.5 text-[#182330] shadow-md",
              isRed ? "border border-[#bd7777]" : "border border-[#888888]",
            )}
            style={{ fontFamily: "Arial, sans-serif" }}
          >
            <div
              className={cn(
                "absolute inset-y-0 left-0 z-0 w-20.5 rounded-r-[100px]",
                isRed ? "bg-[#990000]" : "bg-[#426c9e]",
              )}
            />

            <div className="absolute top-3 left-3 z-10 text-2xl text-white/95">✦</div>

            <Plane
              className={cn(
                "absolute right-4 bottom-5 z-0 h-11 w-11 -rotate-30 opacity-90",
                isRed ? "text-[#990000]" : "text-[#426c9e]",
              )}
            />

            <div className="relative z-10">
              <h3
                className={cn(
                  "my-2 text-center text-[26px] font-bold tracking-tight",
                  isRed ? "text-[#b00000]" : "text-[#2685a3]",
                )}
              >
                {reportTitle}
              </h3>

              <div className="mt-4 grid grid-cols-12 gap-x-3 gap-y-1.5 text-[13px] leading-relaxed">
                <div className="col-span-6">
                  <b>Agente:</b> {data.agente || "—"}
                </div>
                <div className="col-span-3">
                  <b>RK:</b> {data.rkBp || "—"}
                </div>
                <div className="col-span-3">
                  <b>Célula:</b> {data.celula || "PV2 LUA"}
                </div>
                <div className="col-span-12">
                  <b>Supervisor:</b> {data.responsavel || data.supervisor || "—"}
                </div>
                <div className="col-span-12">
                  <b>Data:</b> {data.data || "—"} | <b>Duração:</b> {data.duracao || "—"} |{" "}
                  <b>Hora:</b> {data.hora || "—"}
                </div>
              </div>

              <div className="my-3 text-[13px]">
                <b>ID:</b> {data.idChamada || "—"} | <b>NOTA NPS:</b> {data.notaNps || "—"}
              </div>

              <div className="mt-3 border border-[#aaaaaa] p-3 text-[12px] leading-[1.45]">
                <h4 className="mb-3 text-center text-[14px] font-bold">Descrição do desvio:</h4>

                <p className="my-2 whitespace-pre-wrap">
                  <b>Resumo do atendimento:</b> {renderFormattedText(data.resumo)}
                </p>

                <p className="my-2 whitespace-pre-wrap">
                  <b>Oportunidade:</b> {renderFormattedText(data.oportunidade)}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
                  <p className="my-1">
                    <b>Ação:</b> {data.acao || "—"}
                  </p>
                  <p className="my-1">
                    <b>Retorno:</b> {data.retorno || "24 horas"}
                  </p>
                  <p className="my-1">
                    <b>Responsável / supervisor:</b> {data.responsavel || data.supervisor || "—"}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 text-right text-[11px] text-[#777777]">
                Qualidade · Uso interno
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}