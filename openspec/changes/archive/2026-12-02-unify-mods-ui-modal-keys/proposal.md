# Proposal

## Why

O claude-ide e o claude-spec cresceram cada um com a sua paleta (ciano e rosa do Omarchy), cabeçalhos com prefixos de tecla (`5:` `a:` `7:`) e legendas fixas de três linhas com mais de 25 atalhos `alt+`. As letras mudam de um mod para outro (`j`/`k` num, `i`/`k` no outro), e a faixa do project-glance, que já tem o visual que o usuário quer, repete a branch e o estado do git que o ide também mostra. O pedido (INTENT.md) é uma UI profissional na linguagem do glance e um teclado modal no estilo vim, sem perder nenhum recurso.

## What Changes

- **Linguagem visual única.** Os painéis passam a pintar só com os tokens semânticos do tema do Claude Code (`claude`, `subtle`, `text`, `inverseText`, `success`, `warning`, `error`), como o glance faz, e com os três acentos dele (roxo `#c084fc`, azul `#60a5fa`, âmbar `#f59e0b`). Os tokens e os ícones moram num arquivo comum que nasce no glance e é copiado, igual, para ide e spec. O tema global do Claude Code continua seguindo o Omarchy (`$.theme.set`), à parte dos painéis.
- **Cabeçalho e abas limpos.** O cabeçalho vira uma régua `── claude-spec v0.3.0 ──` no estilo da do glance, com a etiqueta de modo e o refresh discreto. As abas mostram o número da posição (`1 Changes  2 Detalhe  3 Arquivos  4 Deps`), sem prefixos misturados.
- **Teclado modal.** NORMAL é o prompt. CODE é o painel com o foco, e nele as teclas soltas ficam presas no mod até `esc`. O mesmo mapa vale nos dois painéis: `j`/`k` movem, `h` volta, `l` abre, `g` alterna entre topo e fim, `1`–`9` trocam de aba, `0` abre e fecha a ajuda, `f` filtra a lista, `r` atualiza, `i` vai ao campo de texto da aba, `n` cria um item novo, `e` abre no Helix e `z` é a ação destrutiva com dois toques. As ações de cada mod ficam em letras próprias.
- **BREAKING (atalhos):** os `alt+` caem para o mínimo. No ide ficam `alt+0` (entra no CODE) e `alt+1`–`alt+4` (abas). No spec ficam `alt+9` (entra no CODE) e `alt+5`–`alt+7` (abas). Os demais (`alt+l` `alt+h` `alt+r` `alt+e` `alt+n` `alt+a` `alt+u` `alt+m` `alt+g` `alt+c` `alt+s` no ide; `alt+i` `alt+k` `alt+x` `alt+v` `alt+z` `alt+q` `alt+8` no spec) saem dos `keybindings.example.json` e dos botões. As ações deles passam a viver no CODE.
- **BREAKING (letras):** algumas letras do CODE mudam para caber no mapa comum. No ide: gerar mensagem `g`→`m`, ir ao campo da mensagem `m`→`i`, fetch `f`→`t`, abortar `x`→`z`. No spec: subir e descer `i`/`k`→`k`/`j`, aba Arquivos `a`→`3`, atualizar `q`→`r`.
- **Legenda contextual.** O rodapé de uma linha mostra só as teclas válidas no modo e na aba atuais. Em NORMAL, mostra como entrar no CODE. `0` abre a lista completa.
- **Indicador de modo.** O cabeçalho do painel mostra `CODE` quando ele tem o foco. A status line mostra o mod em CODE, e a faixa do glance ganha um chip com o mesmo dado.
- **Estados vazios e de erro úteis.** As mensagens dizem a causa provável e a ação: `openspec` ausente ou saindo com erro (com o stderr resumido), pasta sem `openspec/`, sem git, sem changes. O "Rode `openspec init`" só aparece quando o motivo é mesmo a falta da raiz.
- **Sem duplicação.** Branch, à frente/atrás e limpo/sujo ficam só na faixa do glance. O cabeçalho e a status line do ide deixam de repetir esses dados. A status line de cada mod mostra só o que é dele: o modo e, no spec, a change em execução e as perguntas abertas.
- **Filtro (`f`).** Um campo filtra a lista da aba atual pelo nome: arquivos e diffs no ide; changes no spec. É o único recurso novo e só melhora o uso.

## Capabilities

### New Capabilities

- `mod-modal-keyboard`: os modos NORMAL e CODE dos painéis, o mapa de teclas comum, os `alt+` mínimos, a ajuda (`0`), o filtro (`f`) e o indicador de modo no painel e na status line.
- `mod-pane-layout`: a linguagem visual dos painéis (tokens do glance, régua do cabeçalho, abas numeradas, legenda contextual de uma linha) e os estados vazios e de erro com causa e ação.
- `project-glance-band`: a faixa do glance como fonte dos tokens e ícones comuns, o chip do mod em CODE e o lugar único do estado do git.

### Modified Capabilities

- `change-artifact-files` (já em `openspec/specs/change-artifact-files/`, vinda da change arquivada `2026-12-02-edit-change-artifacts`): "Alcançar a aba Arquivos" passa a valer pela tecla `3` no CODE (era `a`), e a regra "os atalhos existentes MUST continuar iguais" sai. "Edição em curso protege a navegação" troca o cenário de `alt+k` pelo de `j`/`k` e `1`–`9` no CODE e passa a usar o modo de inserção (`i` / `esc`) como fronteira.

## Impact

- **claude-spec** (`mods/spec/`): `hooks/register.tsx` (cabeçalho, abas, legenda, `KEYS`, status line, estados de erro, filtro, modo), `keybindings.example.json`, `scripts/install-keybindings.sh` (passa a remover os bindings antigos que o mod pôs), um arquivo novo de tokens e ícones comuns, `types/index.d.ts` (View ganha filtro e ajuda), os testes em `tests/` e o `README.md`.
- **claude-ide** (`mods/ide/`): `hooks/register.tsx` (o mesmo conjunto, mais a remoção do git na status line e no cabeçalho), `keybindings.example.json`, o arquivo de tokens comum, `types/index.d.ts`, `tests/pane.test.tsx` e o `README.md`. Fica fora da raiz OpenSpec desta change (`allowedEditRoots` cobre só claude-spec): a implementação edita esse repositório à parte.
- **claude-project-glance** (`hooks/`): `register.tsx` (chip de modo, hook em `ui.focus`), o arquivo de tokens comum (a origem), `types/index.d.ts`, `glance.test.tsx` e o `README.md`. Também é outro repositório.
- **Usuário:** quem copiou os `alt+` antigos para `~/.claude/keybindings.json` fica com bindings órfãos, que não quebram nada mas sobram. O README e o script de instalação explicam a limpeza.
- **Entregas de apoio, consequência do BREAKING e da fonte comum de tokens:** `install-keybindings.sh --prune` nos dois mods (limpa os bindings órfãos) e a verificação da cópia do `ui-kit.ts` no `release.sh` (garante que a "fonte comum" continua comum).
- **Sem dependências novas.** A API de mods já tem tudo: `hotkey`, `action`, `ui.focus`, `isFocused`, os nomes de cor do tema.
