# tree-sitter-holo

A [tree-sitter](https://tree-sitter.github.io) grammar for the **HOLO** template
language of the [Hologram](https://hologram.page) Elixir framework.

HOLO is HTML-like, with:

- `{…}` expressions containing Elixir
- `{%if …}` / `{%else}` / `{/if}`, `{%for … <- …}` / `{/for}`, and `{%raw}` /
  `{/raw}` block directives
- capitalized, dot-namespaced component tags (`<Foo.Bar>`)
- `$event` attributes (`$click`, `$change`, …)
- embedded `<script>` (JS) and `<style>` (CSS)
- `\{`, `\}`, `\#`, `\$` escapes

The grammar is intentionally **flat** — it doesn't require start and end tags to
match — so it stays robust while a template is being edited. Elixir / JS / CSS
are surfaced via tree-sitter injections (see `queries/injections.scm`).

## Develop

```sh
npm install
npx tree-sitter generate
npx tree-sitter test
npx tree-sitter parse path/to/file.holo
```

## Editors

- **Zed**: see the companion extension `zed-holo`.
- **Neovim / Helix**: point your tree-sitter config at this repo and use the
  queries in `queries/`.

## License

MIT
