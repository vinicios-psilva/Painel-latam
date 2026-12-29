import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { FilterBarAndDrawer } from "@/components/painel/FilterBarAndDrawer";

describe("FilterBarAndDrawer integration", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/painel");
  });

  it("mantém alterações do Drawer em rascunho até clicar em Aplicar filtros", () => {
    render(<FilterBarAndDrawer />);

    fireEvent.click(screen.getByRole("button", { name: /filtros/i }));
    screen.getByRole("dialog", { name: /filtros avançados/i });

    fireEvent.click(screen.getByRole("button", { name: "SP" }));
    fireEvent.click(
      screen.getByRole("checkbox", { name: /ocultar registros técnicos/i }),
    );

    expect(window.location.search).toBe("");

    fireEvent.click(screen.getByRole("button", { name: /aplicar filtros/i }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: /site: sp/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sem inválidos\/n\/a/i })).toBeInTheDocument();
    expect(window.location.search).toContain("site=SP");
    expect(window.location.search).toContain("clean=1");
  });

  it("restaura rascunho descartando alterações não aplicadas e fecha com Escape", () => {
    window.history.replaceState(null, "", "/painel?site=SP");
    render(<FilterBarAndDrawer />);

    fireEvent.click(screen.getByRole("button", { name: /filtros/i }));
    fireEvent.click(screen.getByRole("button", { name: "SSA" }));
    fireEvent.click(screen.getByRole("button", { name: /restaurar rascunho/i }));
    fireEvent.click(screen.getByRole("button", { name: /aplicar filtros/i }));
    expect(window.location.search).not.toContain("SSA");
    expect(window.location.search).toContain("site=SP");

    fireEvent.click(screen.getByRole("button", { name: /filtros/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("remove um chip individualmente e atualiza a query string", () => {
    window.history.replaceState(null, "", "/painel?sag=HVC&clean=1");
    render(<FilterBarAndDrawer />);

    fireEvent.click(screen.getByRole("button", { name: /sag: hvc/i }));

    expect(screen.queryByRole("button", { name: /sag: hvc/i })).toBeNull();
    expect(screen.getByRole("button", { name: /sem inválidos\/n\/a/i })).toBeInTheDocument();
    expect(window.location.search).not.toContain("sag=HVC");
    expect(window.location.search).toContain("clean=1");
  });

  it("limpa todos os filtros ativos e reseta a URL ao clicar em Limpar", () => {
    window.history.replaceState(null, "", "/painel?sag=PV&site=SSA&clean=1");
    render(<FilterBarAndDrawer />);

    fireEvent.click(screen.getByRole("button", { name: /limpar/i }));

    expect(screen.queryByRole("button", { name: /sag: pv/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /site: ssa/i })).toBeNull();
    expect(window.location.search).toBe("");
  });
});
