import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  ActionButton,
  ChartFrame,
  DataTableShell,
  FilterChip,
  StatusBadge,
  SurfaceCard,
} from "@/components/ui/ds";

describe("DS primitives", () => {
  it("renderiza SurfaceCard com título, período e freshness", () => {
    render(
      <SurfaceCard
        variant="kpi"
        title="NPS Geral"
        periodLabel="NOV vs DEZ"
        freshness="Atualizado há 2 min"
      >
        <p>19 pts</p>
      </SurfaceCard>,
    );

    expect(screen.getByRole("heading", { name: "NPS Geral" })).toBeInTheDocument();
    expect(screen.getByText("NOV vs DEZ")).toBeInTheDocument();
    expect(screen.getByText("Atualizado há 2 min")).toBeInTheDocument();
    expect(screen.getByText("19 pts")).toBeInTheDocument();
  });

  it("ActionButton expõe aria-disabled, aria-busy e disabledReason", () => {
    const { rerender } = render(
      <ActionButton variant="primary" disabled disabledReason="Preencha os campos obrigatórios">
        Salvar
      </ActionButton>,
    );

    const btn = screen.getByRole("button", { name: "Salvar" });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-disabled", "true");
    expect(btn).toHaveAttribute("title", "Preencha os campos obrigatórios");

    rerender(
      <ActionButton variant="primary" loading>
        Salvando
      </ActionButton>,
    );
    expect(screen.getByRole("button", { name: "Salvando" })).toHaveAttribute("aria-busy", "true");
  });

  it("DataTableShell exibe estado de erro com retry e empty state acionável", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <DataTableShell error="Timeout ao consultar Supabase" onRetry={onRetry}>
        <div>tabela</div>
      </DataTableShell>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Timeout ao consultar Supabase");
    fireEvent.click(screen.getByRole("button", { name: /tentar novamente/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <DataTableShell
        empty
        emptyTitle="Nenhum item"
        emptyAction={<button type="button">Limpar busca</button>}
      >
        <div>tabela</div>
      </DataTableShell>,
    );
    expect(screen.getByText("Nenhum item")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Limpar busca" })).toBeInTheDocument();
  });

  it("ChartFrame trata loading, empty e error", () => {
    const { rerender } = render(<ChartFrame title="Série NPS" loading />);
    expect(screen.getByLabelText("Carregando gráfico")).toHaveAttribute("aria-busy", "true");

    rerender(<ChartFrame title="Série NPS" empty emptyMessage="Sem registros" />);
    expect(screen.getByText("Sem registros")).toBeInTheDocument();

    const onRetry = vi.fn();
    rerender(<ChartFrame title="Série NPS" error="Erro de leitura" onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Erro de leitura");
    fireEvent.click(screen.getByRole("button", { name: /tentar novamente/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("StatusBadge e FilterChip combinam rótulo textual e interação acessível", () => {
    const onRemove = vi.fn();
    render(
      <>
        <StatusBadge tone="danger" label="SIM" />
        <FilterChip label="SAG: HVC" onRemove={onRemove} />
      </>,
    );

    expect(screen.getByText("SIM")).toBeInTheDocument();
    const chip = screen.getByRole("button", { name: /remover filtro sag: hvc/i });
    fireEvent.click(chip);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
