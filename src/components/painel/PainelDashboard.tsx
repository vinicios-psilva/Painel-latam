import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";

import shellHtml from "@/legacy/painel-shell.html?raw";
import engineCode from "@/legacy/painel-engine.js?raw";
import { loadPainelData } from "@/lib/painel-data";
import { isPainelTab, type PainelTab } from "@/lib/painel-tabs";

type LegacyWindow = Window & {
  __PAINEL_DATA__?: unknown;
  __PAINEL_ENGINE_LOADED__?: boolean;
  __enhancedInit?: () => void;
  init?: () => void;
  changeTab?: (tab: string) => void;
  closeAllDropdowns?: (e: MouseEvent) => void;
  Chart?: unknown;
  ChartDataLabels?: unknown;
  XLSX?: unknown;
};

let bootPromise: Promise<"fresh" | "reused"> | null = null;

// Keep this object stable: React 19 rewrites innerHTML whenever the
// dangerouslySetInnerHTML object identity changes, which would wipe the engine's DOM.
const SHELL_MARKUP = { __html: shellHtml };

async function bootEngine(): Promise<"fresh" | "reused"> {
  const w = window as LegacyWindow;
  if (w.__PAINEL_ENGINE_LOADED__) return "reused";

  const [data, chartMod, labelsMod, xlsxMod] = await Promise.all([
    loadPainelData(),
    import("chart.js/auto"),
    import("chartjs-plugin-datalabels"),
    import("xlsx"),
  ]);

  w.__PAINEL_DATA__ = data;
  w.Chart = chartMod.default;
  w.ChartDataLabels = labelsMod.default;
  w.XLSX = xlsxMod;

  // The original dashboard is a classic script built on global functions and inline
  // onclick handlers, so it is executed as a classic <script> rather than a module.
  const script = document.createElement("script");
  script.id = "painel-engine";
  script.text = engineCode;
  document.body.appendChild(script);
  w.__PAINEL_ENGINE_LOADED__ = true;
  return "fresh";
}

export function selectPainelTab(tab: PainelTab) {
  (window as LegacyWindow).changeTab?.(tab);
}

type Props = {
  initialTab?: PainelTab | undefined;
  onTabChange?: (tab: PainelTab) => void;
};

export function PainelDashboard({ initialTab, onTabChange }: Props) {
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "forbidden">("loading");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const onTab = (e: Event) => {
      const tab = (e as CustomEvent<unknown>).detail;
      if (isPainelTab(tab)) onTabChange?.(tab);
    };
    window.addEventListener("painel:tab", onTab);
    return () => window.removeEventListener("painel:tab", onTab);
  }, [onTabChange]);

  useEffect(() => {
    let cancelled = false;
    bootPromise ??= bootEngine();
    bootPromise
      .then((mode) => {
        if (cancelled) return;
        const w = window as LegacyWindow;
        // The markup may have been (re)mounted after the script first ran: attach the
        // enhancement layer to the current elements, then draw the dashboard into them.
        if (mode === "reused" || !document.getElementById("enhanced-export-button")) {
          w.__enhancedInit?.();
        }
        w.init?.();
        if (initialTab && initialTab !== "NPS") w.changeTab?.(initialTab);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        bootPromise = null;
        if (cancelled) return;
        const message = err instanceof Error ? err.message : String(err);
        if (message.includes("FORBIDDEN_EMAIL_DOMAIN")) {
          setStatus("forbidden");
          return;
        }
        console.error(err);
        setErrorMsg(message);
        setStatus("error");
      });

    const onDocClick = (e: MouseEvent) => (window as LegacyWindow).closeAllDropdowns?.(e);
    document.addEventListener("click", onDocClick);
    return () => {
      cancelled = true;
      document.removeEventListener("click", onDocClick);
    };
    // initialTab is only applied on first draw; later changes go through selectPainelTab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (status === "forbidden") {
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <div className="glass-panel max-w-md p-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/15 text-primary-soft">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-foreground">Acesso restrito</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Os dados do painel estão disponíveis apenas para e-mails corporativos @konecta.com. Entre com
            sua conta Konecta para continuar.
          </p>
          <Link to="/conta" className="btn-ghost-glass mt-6 px-4 py-2 text-xs">
            Ir para minha conta
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div suppressHydrationWarning dangerouslySetInnerHTML={SHELL_MARKUP} />
      {status !== "ready" && (
        <div
          className="glass-strong fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          {status === "loading" ? (
            <>
              <div className="painel-spinner" />
              <span>Carregando indicadores…</span>
            </>
          ) : (
            <>
              <span className="text-destructive">Não foi possível carregar os dados.</span>
              <span className="normal-case tracking-normal font-normal">{errorMsg}</span>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-brand px-4 py-2 text-xs normal-case tracking-normal"
              >
                Tentar novamente
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
