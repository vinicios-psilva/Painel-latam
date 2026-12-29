import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { KpiAndZonesSection, type ZoneMetric } from "@/components/painel/KpiAndZonesSection";

const ZONES_FIXTURE: ZoneMetric[] = [
  { id: "excelencia", label: "Excelência", range: "76–100", dezCount: 169, novCount: 137 },
  { id: "qualidade", label: "Qualidade", range: "51–75", dezCount: 1, novCount: 116 },
  { id: "aperfeicoamento", label: "Aperfeiçoamento", range: "1–50", dezCount: 7, novCount: 367 },
  { id: "critica", label: "Crítica", range: "-100 a 0", dezCount: 128, novCount: 380 },
];

describe("KpiAndZonesSection", () => {
  it("formata percentuais com 1 casa decimal pt-BR cuja soma fecha 100,0%", () => {
    render(
      <KpiAndZonesSection
        npsScore={19}
        sampleCount={81065}
        periodLabel="Recorte ativo · NOV vs DEZ"
        deltaVsQuarter={7}
        recordMonthLabel="ABRIL"
        recordScore={29}
        zones={ZONES_FIXTURE}
      />,
    );

    expect(screen.getByText("19 pts")).toBeInTheDocument();
    expect(screen.getByText("n = 81.065")).toBeInTheDocument();
    expect(screen.getByText("ABRIL · 29 pts")).toBeInTheDocument();

    // DEZ base = 305: 55,4% + 0,3% + 2,3% + 42,0% = 100,0%
    expect(screen.getByText("(55,4%)")).toBeInTheDocument();
    expect(screen.getByText("(0,3%)")).toBeInTheDocument();
    expect(screen.getByText("(2,3%)")).toBeInTheDocument();
    expect(screen.getByText("(42,0%)")).toBeInTheDocument();

    // NOV base = 1.000: 13,7% + 11,6% + 36,7% + 38,0% = 100,0%
    expect(screen.getByText("(13,7%)")).toBeInTheDocument();
    expect(screen.getByText("(11,6%)")).toBeInTheDocument();
    expect(screen.getByText("(36,7%)")).toBeInTheDocument();
    expect(screen.getByText("(38,0%)")).toBeInTheDocument();

    expect(screen.getByText(/DEZ: 305 · NOV: 1\.000/)).toBeInTheDocument();
  });
});
