# Inventário de recursos: antes e depois

Levantado de `claude-ide/mods/ide/hooks/register.tsx`, `claude-spec/mods/spec/hooks/register.tsx`, dos dois `keybindings.example.json` e das status lines, antes de qualquer mudança (2026-12-02). Colunas: o que o clique faz, a tecla com o foco no painel e o `alt+` do prompt hoje, e onde o recurso fica depois desta change.

## claude-ide

| Recurso | Chave (`key=`) | Clique | Tecla com foco | `alt+` (ação) | Depois |
| --- | --- | --- | --- | --- | --- |
| Marca e versão | `brand` | — | — | — | régua do cabeçalho (`── claude-ide vX ───`); o nome vira o Button `brand` com a ação de `alt+0` |
| Atualizar | `refresh` | sim | `r` | `alt+r` (`help:dismiss`) | botão ↻ na ponta da régua; `r` em CODE; `alt+r` removido |
| Abas Arquivos/Diffs/Trees/Git | `tab-${tab}` | sim | `1`–`4` | `alt+1` (`app:toggleDiffNoiseFilter`), `alt+2` (`app:toggleDiffPreSession`), `alt+3` (`app:cycleDiffBase`), `alt+4` (`app:toggleReplTab`) | `1 Arquivos  2 Diffs  3 Trees  4 Git`; `1`–`4` em CODE; `alt+1`–`4` mantidos (regra do `alt+<aba>`) |
| Linha de pasta e branch (↑↓) no cabeçalho | — | — | — | — | removida (a faixa do glance mostra pasta e branch) |
| Linhas da legenda | `keys-${index}` | — | — | — | rodapé de uma linha (`keys`), contextual; em NORMAL `alt+0 entrar · alt+1-4 abas`; `0` abre a ajuda |
| Cursor desce / sobe | `nav-down`, `nav-up` | sim | `j` / `k` | `alt+↓` / `alt+↑` (`app:diffFileListDown` / `app:diffFileListUp`, padrão do engine) | `j` / `k` em CODE; as ações `app:diffFileList*` saem do painel |
| Acionar linha do cursor | `nav-open` | sim | `l` | `alt+l` (`diff:nextSource`) | `l` em CODE; `alt+l` removido (`--prune`) |
| Voltar (pasta acima, sair do diff) | `nav-back` | sim | `h` | `alt+h` (`diff:back`) | `h` em CODE; `alt+h` removido |
| Dar foco ao painel | `nav-focus` | sim | — | `alt+0` (`diff:previousSource`) | `alt+0` (Button `brand`); a legenda de NORMAL mostra `alt+0 entrar` |
| Arquivos: pasta acima | `dir-up` | sim | `h` | — | igual pelo clique; cursor + `l` ou `h` em CODE |
| Arquivos: entrar na pasta | `dir:${entry.name}` | sim | cursor + `l` | — | igual (limpa o filtro) |
| Arquivos: abrir arquivo no Helix | `file:${entry.name}` | sim | cursor + `l` | — | igual; também `e` com o cursor no arquivo |
| Diffs: abrir diff | `diff:${change.path}` | sim | cursor + `l` | — | igual |
| Diffs: voltar à lista | `diff-back` | sim | `h` | — | igual pelo clique; `h` em CODE |
| Diffs: abrir no Helix | `diff-edit` | sim | `e` | `alt+e` (`diff:nextFile`) | igual pelo clique; `e` em CODE; `alt+e` removido |
| Trees: linha da worktree | `tree:${tree.path}` | — | — | — | igual |
| Trees: remover worktree (2 toques) | `rm:${tree.path}` | sim | cursor + `l` | — | igual pelo clique (dois toques, `remover? z de novo`); `z`,`z` com o cursor na linha |
| Trees: ir ao campo nova worktree | `tree-focus` | sim | `n` | `alt+n` (`diff:previousFile`) | igual pelo clique; `n` ou `i` em CODE; `alt+n` removido |
| Trees: campo nova worktree | `tree-new` | campo | — | — | igual; INSERT; Enter cria e volta ao CODE |
| Git: linha de conflito | `conflict:${change.path}` | — | — | — | igual |
| Git: conflito → helix | `c-edit:${change.path}` | sim | cursor + `l` | — | igual |
| Git: conflito → nosso | `c-ours:${change.path}` | sim | cursor + `l` | — | dois toques (`nosso? l de novo`), pelo clique ou cursor + `l`,`l` |
| Git: conflito → deles | `c-theirs:${change.path}` | sim | cursor + `l` | — | dois toques (`deles? l de novo`), pelo clique ou cursor + `l`,`l` |
| Git: conflito → resolvido | `c-done:${change.path}` | sim | cursor + `l` | — | igual |
| Git: continuar operação | `op-continue` | sim | `o` | — | igual pelo clique; `o` em CODE, só com operação interrompida |
| Git: abortar operação (2 toques) | `op-abort` | sim | `x` | — | igual pelo clique; `z`,`z` em CODE (era `x`), só com operação interrompida |
| Git: fetch | `fetch` | sim | `f` | — | igual pelo clique; `t` em CODE (era `f`) |
| Git: pull | `pull` | sim | `p` | — | igual pelo clique; `p` em CODE |
| Git: merge de branch (2 toques) | `merge:${branch}` | sim | cursor + `l` | — | igual pelo clique; cursor + `l`,`l` (`merge? l de novo`) |
| Git: stage / unstage de um arquivo | `staged:…` / `tree:…` | sim | cursor + `l` | — | igual |
| Git: stage de tudo | `stage-all` | sim | `a` | `alt+a` (`historySearch:next`) | igual pelo clique; `a` em CODE; `alt+a` removido |
| Git: tirar tudo do stage | `unstage-all` | sim | `u` | `alt+u` (`diff:dismiss`) | igual pelo clique; `u` em CODE; `alt+u` removido |
| Git: ir ao campo da mensagem | `message-focus` | sim | `m` | `alt+m` (`theme:editCustom`) | igual pelo clique; `i` em CODE (era `m`); `alt+m` removido |
| Git: campo da mensagem (Enter commita) | `message` | campo | — | — | igual; INSERT; Enter commita e volta ao CODE |
| Git: gerar mensagem | `generate` | sim | `g` | `alt+g` (`transcript:toggleShowAll`) | igual pelo clique; `m` em CODE (era `g`); `alt+g` removido |
| Git: commit | `commit` | sim | `c` | `alt+c` (`historySearch:cycleScope`) | igual pelo clique; `c` em CODE; `alt+c` removido |
| Git: push | `push` | sim | `s` | `alt+s` (`theme:toggleSyntaxHighlighting`) | igual pelo clique; `s` em CODE; `alt+s` removido |
| Status line: branch, limpo/alterados, staged, ↑↓ | — | — | — | — | só o chip `CODE · ide` / `INSERT · ide`; branch e limpo ficam na faixa do glance |
| `/sidebar` abre e fecha | — | comando | — | — | igual |
| Abre sozinho com 144+ colunas | — | — | — | — | igual |
| Segue o tema Omarchy (`$.theme.set`) | — | — | — | — | igual (tema global); a coluna pinta com `TONE` |

## claude-spec

| Recurso | Chave (`key=`) | Clique | Tecla com foco | `alt+` (ação) | Depois |
| --- | --- | --- | --- | --- | --- |
| Marca e versão | `brand` | — | — | — | régua do cabeçalho (`── claude-spec vX ───`); o nome vira o Button `brand` com a ação de `alt+9` |
| Atualizar | `refresh`, `key-refresh` | sim | `q` | `alt+q` (`modelPicker:thisSessionOnly`) | botão ↻ na ponta da régua; `r` em CODE; `alt+q` removido |
| Linha de pasta e contagem de changes no cabeçalho | — | — | — | — | removida (a pasta já está na faixa do glance; a contagem fica na status line) |
| Aba Changes | `tab-changes` | sim | `5` | `alt+5` (`settings:periodDay`) | `1 Changes`; `1` em CODE; `alt+5` |
| Aba Detalhe | `tab-detail` | sim | `6` | `alt+6` (`settings:periodWeek`) | `2 Detalhe`; `2` em CODE; `alt+6` |
| Aba Arquivos | `tab-files` | sim | `a` | — | `3 Arquivos`; `3` em CODE (o `a` sai); sem `alt+` |
| Aba Deps | `tab-deps` | sim | `7` | `alt+7` (`settings:sortByTokens`) | `4 Deps`; `4` em CODE; `alt+7` |
| Linhas da legenda | `keys-${index}`, `key-${name}`, `key-tabs` | — | — | — | rodapé de uma linha (`keys`), contextual; em NORMAL `alt+9 entrar · alt+5-7 abas`; `0` abre a ajuda completa |
| Sobe / desce change | `key-up`, `key-down` | sim | `i` / `k` | `alt+i` (`settings:search`) / `alt+k` (`settings:retry`) | `k` / `j` em CODE (cursor; na aba Changes muda a selecionada); `alt+i`/`alt+k` removidos (`--prune`) |
| Dar foco ao painel | `key-focus` | sim | — | `alt+9` (`modelPicker:increaseEffort`) | `alt+9` (Button `brand`); a legenda de NORMAL mostra `alt+9 entrar` |
| Changes: linha da change (seleciona e abre Detalhe) | `row:${change.name}`, `change:${change.name}` | sim | — | — | igual pelo clique; cursor + `l` em CODE |
| Executar (2 toques com dependência pendente) | `act-apply`, `key-apply` | sim | `x` | `alt+x` (`plugin:install`) | `act-apply` pelo clique; `x` em CODE (`executar? x de novo`); `alt+x` removido |
| Revisar | `act-review`, `key-review` | sim | `v` | `alt+v` (`plugin:favorite`) | `act-review` pelo clique; `v` em CODE; `alt+v` removido |
| Validar | `act-validate` | sim | — | — | `act-validate` pelo clique; `y` em CODE (novo) |
| Arquivar (2 toques) | `act-archive`, `key-archive` | sim | `z` | `alt+z` (`plugin:toggle`) | `act-archive` pelo clique; `z`,`z` em CODE na aba Changes (`arquivar? z de novo`); `alt+z` removido |
| Reconciliar | `act-reconcile` | sim | — | — | `act-reconcile` pelo clique; `s` em CODE com pendência |
| Ir ao campo nova change | `new-focus`, `key-create` | sim | `n` | `alt+8` (`modelPicker:decreaseEffort`) | `new-focus` pelo clique; `n` (Changes, Detalhe) e `i` (Changes) em CODE; `alt+8` removido |
| Campo nova change | `new-change` | campo | — | — | igual; INSERT enquanto tem o foco; Enter propõe e volta ao CODE |
| Detalhe: linha do objetivo do INTENT | `intent-line` | — | — | — | igual |
| Detalhe: abrir artefato na aba Arquivos | `artifact:${id}`, `artifact-line:${artifact.id}` | sim | — | — | igual pelo clique; cursor + `l` em CODE |
| Detalhe: perguntas abertas | `q${index}` | — | — | — | igual |
| Arquivos: abrir arquivo | `file:${file}` | sim | — | — | igual pelo clique; cursor + `l` em CODE |
| Arquivos: voltar à lista | `file-back` | sim | — | — | igual pelo clique; `h` em CODE |
| Arquivos: nome do arquivo | `file-name` | — | — | — | igual |
| Arquivos: corpo em Markdown | `file-body` | — | — | — | igual |
| Arquivos: aviso de arquivo grande | `file-long` | — | — | — | igual |
| Arquivos: helix | `act-helix` | sim | — | — | igual pelo clique; `e` em CODE |
| Arquivos: editar aqui | `act-edit` | sim | — | — | igual pelo clique; `i` em CODE |
| Edição: campo | `edit-file` | campo | — | — | igual; INSERT; `esc` vai ao prompt sem fechar a edição |
| Edição: aviso de mudança no disco | `edit-stale` | — | — | — | igual |
| Edição: sobrescrever | `edit-overwrite` | sim | — | — | igual |
| Edição: recarregar | `edit-reload` | sim | — | — | igual |
| Edição: cancelar | `edit-cancel` | sim | — | — | igual; volta ao CODE |
| Deps: dependências por change | `dep:${change.name}`, `${change.name}<${dep}` | — | — | — | igual |
| Deps: ordem sugerida | `order:${name}` | — | — | — | igual |
| Deps: capabilities em comum | `cap:${capability}` | — | — | — | igual |
| Deps: grafo de artefatos | `dag:${artifact.id}` | — | — | — | igual |
| Status line: logo, nº de changes, change em execução, perguntas abertas | — | — | — | — | igual, em `TONE`, mais o chip `CODE · spec` / `INSERT · spec` |
| `/spec` abre e fecha; abre sozinho com `openspec/` e 144+ colunas | — | comando | — | — | igual |
| Extensões das skills `openspec-*` | — | — | — | — | igual |
| Segue o tema Omarchy (`$.theme.set`) | — | — | — | — | igual (tema global); o painel pinta com `TONE` |

## Verificação em sessão real (tarefa 6.1, 2026-12-02)

Sessão `claude --plugin-dir` com os três mods em `claude-spec/`, painel a 32 colunas, capturas por `tmux capture-pane`.

| Conferido | Resultado |
| --- | --- |
| `alt+9` no prompt | spec entra no CODE: chip `CODE` no cabeçalho, `CODE · spec` na faixa do glance e na status line, legenda `x: executar  v: revisar … 0: ajuda` |
| `j` no CODE | move o cursor do spec; nada vai para o prompt |
| `esc` | volta ao NORMAL; os três indicadores somem em até ~3 s; legenda `alt+9 entrar · alt+5-7 abas` |
| `alt+0` | entra no CODE do ide quando ele está desenhado (`CODE · ide` nos três lugares). Com o ide numa aba escondida da doca, não faz nada: o Button da ação não está montado (limitação da API, igual à de antes) |
| `4` no CODE do ide | mostra a aba Git |
| tecla sem uso na aba (`z` no Git sem operação, `q`, `5`) | antes, ia para o prompt e tirava o painel do CODE, porque o engine só segura as teclas que algum Button arma. Corrigido com as armadilhas (decisão do usuário): conferido de novo, `q` e `5` não fazem nada e o painel continua em CODE |
| `n` no CODE do spec | vai ao campo: cabeçalho, faixa e status line mostram `INSERT · spec`; `esc` limpa os três |
| branch só na faixa | sim: o cabeçalho do ide não tem mais pasta nem branch, e a status line do ide só mostra o modo |
| achados corrigidos na sessão | a tecla aparecia duplicada (`x: x executar`, `1:  1 Changes`), porque o engine desenha `<tecla>: ` antes de todo Button com hotkey: agora as hotkeys só ficam armadas no CODE e o texto do botão omite a tecla. O chip `CODE` do cabeçalho era cortado em painel estreito: a régua agora encolhe e o chip e o ↻ ficam presos à direita |
| tema claro e escuro do Claude Code | `/theme` de Dark para Light com a sessão aberta: o painel repinta na hora, e o `subtle` passa de 239/246 para 248/241, os mesmos códigos da régua do glance, enquanto `claude` (174) fica igual. O tema foi restaurado para Dark, e o `settings.json` ficou igual ao original |
