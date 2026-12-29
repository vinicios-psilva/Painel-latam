import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChartCard } from "@/components/painel/ChartCard";

describe("ChartCard", () => {
  it("renderiza título, período, unidade, n formatado em pt-BR, ação e slot do gráfico", () => {
    render(
      <ChartCard
        title="Evolução semanal de NPS"
        subtitle="Comparativo por semana do ano"
        periodLabel="OUT vs NOV"
        unit="pts"
        sampleCount={81065}
        action={<button type="button">Exportar</button>}
        footerNote="Fonte: npsData"
      >
        <div data-testid="chart-slot">Gráfico</div>
      </ChartCard>,
    );

    expect(screen.getByRole("heading", { name: "Evolução semanal de NPS" })).toBeInTheDocument();
    expect(screen.getByText("Comparativo por semana do ano")).toBeInTheDocument();
    expect(screen.getByText("OUT vs NOV")).toBeInTheDocument();
    expect(screen.getByText("pts")).toBeInTheDocument();
    expect(screen.getByText("n = 81.065")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exportar" })).toBeInTheDocument();
    expect(screen.getByTestId("chart-slot")).toBeInTheDocument();
    expect(screen.getByText("Fonte: npsData")).toBeInTheDocument();
  });
});
