# Installing presentation-king

Until the package is published to npm, everything runs from this repository.
(Once published, every `node packages/cli/dist/bin.js …` below becomes `npx presentation-king …`.)

## 1. Build once

```sh
git clone <this-repo> && cd presenation-king
pnpm install
pnpm build
```

Requirements: Node 20+, pnpm. PDF export and MCP screenshots use Playwright's
Chromium — install it once if you don't have it:

```sh
pnpm exec playwright install chromium
```

## 2. (Optional) shell alias

```sh
alias pk="node /path/to/presenation-king/packages/cli/dist/bin.js"
```

The rest of this guide uses `pk`; substitute the full command if you skip the alias.

## 3. Create and open a deck

```sh
pk init ~/decks/my-talk          # pick one of 3 design sets interactively
pk serve ~/decks/my-talk         # local editor, opens the browser
```

## 4. Connect your agent (MCP)

The MCP server binds to one deck folder. Register it with Claude Code:

```sh
claude mcp add presentation-king -- node /path/to/presenation-king/packages/cli/dist/bin.js mcp ~/decks/my-talk
```

- Run inside the deck folder and you can omit the path argument.
- Connection state shows live in the editor's bottom bar (`● MCP connected`).
- Tools: `get_deck`, `get_selection`, `apply_ops`, `get_screenshot`,
  `get_guidelines`, `get_user_changes`, `ack_user_changes`, `wait_for_prompt`,
  `get_deck_info`.

## 5. (Optional) Claude Code skill

A ready-made skill teaches Claude Code how to drive the deck well (tokens,
layouts, blast radius, waiting mode). Install it by copying:

```sh
mkdir -p ~/.claude/skills/presentation-king
cp /path/to/presenation-king/agent/SKILL.md ~/.claude/skills/presentation-king/SKILL.md
```

New Claude Code sessions will then auto-trigger the skill whenever you ask for
slide work on a presentation-king deck.

## 6. (Optional) session-start hook

Injects a summary of your unconsumed manual edits at the start of each Claude
Code session, so the agent never bulldozes your hand-polish. In your project's
`.claude/settings.json`:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node /path/to/presenation-king/packages/cli/hooks/inject-digest.mjs ~/decks/my-talk"
          }
        ]
      }
    ]
  }
}
```

The script is standalone and silent when there is nothing to report.

## 7. Export

```sh
pk export ~/decks/my-talk                 # static bundle + PDF into <deck>/export/
pk export ~/decks/my-talk --format pdf --out talk.pdf
```

The bundle is fully offline (zero external requests); the PDF is one page per
slide, printed from the same renderer the editor uses.

## Troubleshooting

- **Editor shows "○ MCP not connected"** — the MCP server isn't running for
  this deck. It starts when your agent session starts (e.g. `claude` in a
  project with the MCP registered) and disappears ~30s after it exits.
- **`editor build not found` when serving** — run `pnpm --filter @presentation-king/editor build`.
- **Broken elements shown in red** — a direct file edit violated the schema;
  the editor quarantines them (they're kept on save). Fix the JSON or delete
  them via your agent.
