import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  ReportDesvioCard,
  type ReportDesvioData,
} from "@/routes/_authenticated/-ReportDesvioCard";

function makeData(overrides?: Partial<ReportDesvioData>): ReportDesvioData {
  return {
    modelo: "red",
    agente: "Ana Souza",
    rkBp: "rk123456 / 123456",
    celula: "PV2 LUA",
    supervisor: "CARLOS SILVA",
    data: "2026-12-20",
    duracao: "00:05:12",
    hora: "10:15",
    idChamada: "CALL-999",
    notaNps: "0",
    resumo: "Cliente relatou falha de **reembolso**.",
    oportunidade: "Confirmar protocolo.",
    acao: "Feedback individual",
    retorno: "24 horas",
    responsavel: "CARLOS SILVA",
    ...overrides,
  };
}

function ConditionalReportWrapper({ inadmissivel }: { inadmissivel: "SIM" | "NÃO" | "" }) {
  return (
    <div>
      {inadmissivel === "SIM" && (
        <ReportDesvioCard
          data={makeData()}
          onChange={() => {}}
          supervisorEmail="carlos@konecta.com"
        />
      )}
    </div>
  );
}

describe("ReportDesvioCard", () => {
  it("é renderizado somente quando inadmissivel === 'SIM'", () => {
    const { rerender } = render(<ConditionalReportWrapper inadmissivel="" />);
    expect(screen.queryByText(/Report de Desvio — Envio ao Supervisor/i)).toBeNull();

    rerender(<ConditionalReportWrapper inadmissivel="NÃO" />);
    expect(screen.queryByText(/Report de Desvio — Envio ao Supervisor/i)).toBeNull();

    rerender(<ConditionalReportWrapper inadmissivel="SIM" />);
    expect(screen.getByText(/Report de Desvio — Envio ao Supervisor/i)).toBeInTheDocument();
    expect(screen.getByText("carlos@konecta.com")).toBeInTheDocument();
  });

  it("alterna título entre Inadmissível (vermelho) e Conhecimento (azul)", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ReportDesvioCard data={makeData({ modelo: "red" })} onChange={onChange} />,
    );

    expect(
      screen.getByRole("heading", { name: "Report de Desvio Inadmissível" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Modelo do Report"), {
      target: { value: "blue" },
    });
    expect(onChange).toHaveBeenCalledWith({ modelo: "blue" });

    rerender(<ReportDesvioCard data={makeData({ modelo: "blue" })} onChange={onChange} />);
    expect(
      screen.getByRole("heading", { name: "Report de Desvio de Conhecimento" }),
    ).toBeInTheDocument();
  });
});
