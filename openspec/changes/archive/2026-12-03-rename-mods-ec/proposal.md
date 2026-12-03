# Proposal

## Why

Os mods têm nomes técnicos genéricos (`ide`, `spec`), títulos com o prefixo `claude-` e repositórios que não batem com eles (`claude-mods` guarda o ide). A pessoa quer a identidade `ec-` em tudo o que vê e instala. Ver `INTENT.md`.

## What Changes

- **BREAKING**: os plugins passam de `ide@claude-mods` e `spec@claude-spec` para `ec-ide@ec-ide` e `ec-spec@ec-spec`. Os repositórios `eusener/claude-mods` e `eusener/claude-spec` são renomeados no GitHub para `eusener/ec-ide` e `eusener/ec-spec`, e os marketplaces para `ec-ide` e `ec-spec`. Quem tem os nomes antigos instalados precisa reinstalar.
- As pastas dos mods passam de `mods/ide` e `mods/spec` para `mods/ec-ide` e `mods/ec-spec`, e as tags de release para `ec-ide-v*` e `ec-spec-v*`. As versões seguem a numeração: ec-ide 0.8.0 e ec-spec 0.7.0.
- Os títulos dos painéis passam de `claude-ide` e `claude-spec` para `ec-ide` e `ec-spec`.
- **BREAKING**: os comandos passam a `/ec-spec`, `/ec-sidebar` e `/ec-projeto`; `/spec`, `/sidebar` e `/projeto` deixam de existir.
- **BREAKING**: as skills e o agente do spec passam a `ec-spec:intent`, `ec-spec:review` e `ec-spec:goldfish`, e as extensões das skills `openspec-*` passam a citá-los.
- As chaves do `$.state`, os arquivos de modo (`ec-ide.mode`, `ec-spec.mode`), os scripts (`release.sh`, `update.sh`, `install-keybindings.sh`, `check-ui-kit.sh`) e o cabeçalho do `ui-kit.ts` usam os nomes novos.
- O `release.sh` passa a publicar também um mod já commitado sem tag própria (ou com commits desde a última tag) e deixa de falhar quando o marketplace ainda não está adicionado; o `update.sh` passa a fazer a passagem dos nomes antigos. Essas mudanças só servem para publicar e instalar a troca e são verificadas pelas tasks, não por specs (são scripts de desenvolvimento, não comportamento dos mods).
- Os clones locais passam de `~/Projects/claude-mods/claude-ide` e `claude-spec` para `~/Projects/claude-mods/ec-ide` e `ec-spec`.

## Capabilities

### New Capabilities

- `mod-naming`: os nomes dos mods (plugin, marketplace, repositório, título, comandos, skills e agente) e a passagem de uma instalação com os nomes antigos.

### Modified Capabilities

- `mod-pane-layout`: o cabeçalho e a linha recolhida mostram `ec-spec` e `ec-ide`, e os comandos de recolher são `/ec-spec` e `/ec-sidebar`.
- `mod-modal-keyboard`: o requisito de entrar no CODE cita os mods pelos nomes novos.
- `project-overview`: o comando passa a `/ec-projeto` (requisito renomeado) e os requisitos citam o ec-ide.
- `shared-ui-kit`: a origem passa a `ec-ide/mods/ec-ide/hooks/ui-kit.ts`, e a conferência cita o ec-ide e o ec-spec.

## Impact

- Repositório do ide (`claude-mods` → `ec-ide`): `.claude-plugin/marketplace.json`, `mods/ide` → `mods/ec-ide` (plugin.json, register, tipos, testes, README, keybindings de exemplo), `scripts/*`, `README.md`.
- Repositório do spec (`claude-spec` → `ec-spec`): o mesmo, mais `skills/`, `agents/`, os textos injetados nas skills `openspec-*` e `openspec/specs/`.
- GitHub: dois repositórios renomeados (o GitHub redireciona os endereços antigos).
- Esta máquina: plugins, marketplaces e `enabledPlugins` do `~/.claude/settings.json`; clones locais renomeados.
