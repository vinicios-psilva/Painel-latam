import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SagBreakdownTable, isTechnicalSag, type SagRow } from "@/components/painel/SagBreakdownTable";

const SAMPLE_ROWS: SagRow[] = [
  { sag: "HVC", detratores: 10, neutros: 10, promotores: 80, total: 100, scoreNps: 70 },
  { sag: "CHAT ERROR", detratores: 5, neutros: 5, promotores: 0, total: 10, scoreNps: -50 },
  { sag: "NO INFORMADO", detratores: 2, neutros: 3, promotores: 5, total: 10, scoreNps: 30 },
  { sag: "SIP:TESTE@LOCALHOST", detratores: 1, neutros: 0, promotores: 0, total: 1, scoreNps: -100 },
];

describe("SagBreakdownTable", () => {
  it("identifica categorias técnicas reais do dataset", () => {
    expect(isTechnicalSag("HVC")).toBe(false);
    expect(isTechnicalSag("CHAT ERROR")).toBe(true);
    expect(isTechnicalSag("ERRO")).toBe(true);
    expect(isTechnicalSag("NO INFORMADO")).toBe(true);
    expect(isTechnicalSag("INVALIDO")).toBe(true);
    expect(isTechnicalSag("DUMMY")).toBe(true);
    expect(isTechnicalSag("SIP:USER@LOCALHOST")).toBe(true);
  });

  it("exibe badge Técnico, oculta técnicos via toggle e recalcula TOTAL GERAL", () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <SagBreakdownTable
        rows={SAMPLE_ROWS}
        hideTechnical={false}
        onToggleHideTechnical={onToggle}
      />,
    );

    expect(screen.getAllByText("Técnico")).toHaveLength(3);
    expect(screen.getByText("121")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: /ocultar técnicos/i }));
    expect(onToggle).toHaveBeenCalledWith(true);

    rerender(
      <SagBreakdownTable
        rows={SAMPLE_ROWS}
        hideTechnical
        onToggleHideTechnical={onToggle}
      />,
    );

    expect(screen.queryByText("CHAT ERROR")).toBeNull();
    expect(screen.getAllByText("100").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("70 pts").length).toBeGreaterThanOrEqual(1);
  });

  it("dispara onRowClick ao clicar ou pressionar Enter na linha do SAG", () => {
    const onRowClick = vi.fn();
    render(<SagBreakdownTable rows={SAMPLE_ROWS} onRowClick={onRowClick} />);

    const hvcCell = screen.getByText("HVC");
    fireEvent.click(hvcCell);
    expect(onRowClick).toHaveBeenCalledWith("HVC");

    const row = hvcCell.closest("tr");
    expect(row).not.toBeNull();
    if (row) {
      fireEvent.keyDown(row, { key: "Enter" });
    }
    expect(onRowClick).toHaveBeenCalledTimes(2);
  });
});
