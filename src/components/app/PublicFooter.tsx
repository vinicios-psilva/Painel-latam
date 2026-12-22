import { Link } from "@tanstack/react-router";

export function PublicFooter() {
  return (
    <footer className="w-full border-t border-border/70 bg-surface-deep/70 px-3 py-3 text-xs text-muted-foreground">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
        <span>Qualidade LATAM · Operação Interna</span>
        <nav aria-label="Links institucionais" className="flex items-center gap-4">
          <Link to="/privacidade" className="underline hover:text-foreground">
            Política de Privacidade
          </Link>
        </nav>
      </div>
    </footer>
  );
}
