<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- The dashboard UI and logic live in `src/legacy/painel-shell.html` and `src/legacy/painel-engine.js`, ported verbatim from the original static page and run as a classic script by `src/components/painel/PainelDashboard.tsx`; keep its global functions and inline handlers intact because the engine and its enhancement layer call each other through `window`.
- Dashboard records are dictionary-encoded column files in `src/server/painel-data/*.json`, bundled server-side and returned only by the authenticated `getPainelDataset` server function (email-domain check in `src/lib/access.ts`); never move them to `public/`, and regenerate the files when source data changes.
- App structure: public `/` landing, `/auth`, `/reset-password`; signed-in pages live under `src/routes/_authenticated/` (`/painel`, `/conta`) and share `src/components/app/AppShell.tsx`.
- The engine announces tab changes with a `painel:tab` window event so the React sidebar stays in sync; keep it when editing `renderTabs`.
- Colors in the legacy engine and app use semantic Tailwind tokens and glass utilities from `src/styles.css` (primary, success, highlight, card, border, surface-*, glass-panel, btn-brand), never raw hex classes.
