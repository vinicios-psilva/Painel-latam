import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { SideNav, type SideNavProps } from "@/components/app/SideNav";

function makeProps(overrides?: Partial<SideNavProps>): SideNavProps {
  return {
    displayName: "Ana Souza",
    email: "ana.souza@konecta.com",
    role: "admin",
    allowed: true,
    canViewPainel: true,
    canViewAnalises: true,
    onPainelRoute: true,
    onAnalisesRoute: false,
    activeTab: "NPS",
    activeAnalisesView: "incluir",
    onSelectTab: vi.fn(),
    onSelectAnalisesView: vi.fn(),
    onNavigateRootPainel: vi.fn(),
    onAvatarClick: vi.fn(),
    onSignOut: vi.fn(),
    pinned: false,
    onPinnedChange: vi.fn(),
    mobileOpen: false,
    onMobileOpenChange: vi.fn(),
    ...overrides,
  };
}

function StatefulSideNav(initial: Partial<SideNavProps>) {
  const [pinned, setPinned] = useState(Boolean(initial.pinned));
  const [mobileOpen, setMobileOpen] = useState(Boolean(initial.mobileOpen));
  return (
    <SideNav
      {...makeProps({
        ...initial,
        pinned,
        onPinnedChange: (next) => {
          setPinned(next);
          initial.onPinnedChange?.(next);
        },
        mobileOpen,
        onMobileOpenChange: (next) => {
          setMobileOpen(next);
          initial.onMobileOpenChange?.(next);
        },
      })}
    />
  );
}

describe("SideNav", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("inicia recolhido mostrando apenas ícones/avatar e expande no hover com debounce", () => {
    vi.useFakeTimers();
    render(<SideNav {...makeProps()} />);

    const rail = screen.getByLabelText("Menu lateral");
    expect(rail).toHaveAttribute("data-expanded", "false");
    expect(screen.queryByText("ana.souza@konecta.com")).toBeNull();

    fireEvent.mouseEnter(rail);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(rail).toHaveAttribute("data-expanded", "true");
    expect(screen.getByText("ana.souza@konecta.com")).toBeInTheDocument();

    fireEvent.mouseLeave(rail);
    act(() => {
      vi.advanceTimersByTime(160);
    });
    expect(rail).toHaveAttribute("data-expanded", "false");
  });

  it("mantém o rail expandido no mouseLeave quando fixado pelo botão de toggle", () => {
    vi.useFakeTimers();
    render(<StatefulSideNav />);

    const rail = screen.getByLabelText("Menu lateral");
    const toggle = screen.getByRole("button", { name: /fixar menu lateral expandido/i });
    fireEvent.click(toggle);

    expect(rail).toHaveAttribute("data-pinned", "true");
    expect(rail).toHaveAttribute("data-expanded", "true");
    expect(toggle).toHaveAttribute("aria-pressed", "true");

    fireEvent.mouseLeave(rail);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(rail).toHaveAttribute("data-expanded", "true");

    fireEvent.click(screen.getByRole("button", { name: /desafixar e recolher menu lateral/i }));
    expect(rail).toHaveAttribute("data-pinned", "false");
    expect(rail).toHaveAttribute("data-expanded", "false");
  });

  it("abre flyout lateral no estado recolhido e navega para o submódulo selecionado", () => {
    const onSelectAnalisesView = vi.fn();
    render(<SideNav {...makeProps({ onSelectAnalisesView })} />);

    const analisesTrigger = screen.getByRole("button", { name: "Análises" });
    fireEvent.focus(analisesTrigger);

    expect(screen.getByRole("menu", { name: "Submódulos de Análises" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Inadmissíveis" }));
    expect(onSelectAnalisesView).toHaveBeenCalledWith("inadmissiveis");
  });

  it("abre drawer modal no mobile e fecha com Escape ou clique no backdrop", () => {
    render(<StatefulSideNav />);

    fireEvent.click(screen.getByRole("button", { name: "Abrir menu de navegação" }));
    const dialog = screen.getByRole("dialog", { name: "Menu de navegação" });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Menu de navegação" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Abrir menu de navegação" }));
    fireEvent.click(screen.getByRole("dialog", { name: "Menu de navegação" }));
    expect(screen.queryByRole("dialog", { name: "Menu de navegação" })).toBeNull();
  });

  it("respeita RBAC ocultando módulos não permitidos", () => {
    render(<SideNav {...makeProps({ canViewPainel: false, canViewAnalises: true })} />);
    expect(screen.queryByRole("button", { name: "Indicadores" })).toBeNull();
    expect(screen.getByRole("button", { name: "Análises" })).toBeInTheDocument();
  });
});
