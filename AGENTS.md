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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- AI calls go straight from the browser to the chosen provider in `src/lib/ai/client.ts`; add no server functions, API routes or gateway calls. Why: the owner requires a frontend-only app with user-supplied keys.
- Each AI tool keeps its prompt, input validation, result schema and copy formatter together in `src/lib/ai/tasks.ts`; pages only render. Why: prompts and rules stay testable without UI.
- AI results are parsed as JSON through a zod schema before rendering. Why: outputs are shown as editable structured fields.
- The app is dark-only: `:root` in `src/styles.css` holds the palette and `<html>` carries `dark`. Why: one theme, no toggle.
- Provider overloads (5xx) are retried in `src/lib/ai/client.ts`, then other fast Gemini models are tried; every HTTP error message includes the provider's own text. Why: Gemini returns 503 often, and the owner wants the real API error shown.
