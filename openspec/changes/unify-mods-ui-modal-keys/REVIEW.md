---
change: unify-mods-ui-modal-keys
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-02

Três goldfish (intenção, lacunas e riscos, executabilidade). Perguntas repetidas entre as lentes foram juntadas, mantendo a severidade mais alta.

- [x] **[bloqueante]** (design.md decisão 5; tasks 1.2, 2.2, 4.4, 5.6) O arquivo `<mod>.mode` era condicional ("conforme a 1.2"), sem formato, sem origem do `<sessão>`, sem tratamento de arquivo velho e sem leitura definida no glance.
  - Elephant: o arquivo passa a ser o caminho principal, não reserva. Caminho `${XDG_RUNTIME_DIR:-/tmp}/claude-mods/<session-id>/<mod>.mode`, com `<session-id>` de `$.session.id()`. Conteúdo: uma linha JSON `{mode, at}`. Os mods gravam `normal` no `session.start`, o que sobrescreve sobra de crash, e apagam no `session.end`. O glance lê no relógio de 20 s, no `turn.complete` e a cada `ui.focus` alheio. Ausente ou inválido conta como `normal`. O `ui.focus` só antecipa a releitura. Artefatos atualizados: `design.md` (decisão 5, Risks, Open Questions removida), `tasks.md` (2.2, 4.4, 5.6 sem condicional e com testes) e `project-glance-band/spec.md` (cenários "Sessão anterior caiu em CODE" e o limite de 20 s para o chip sumir).
- [x] **[bloqueante]** (mod-modal-keyboard; design Risks) A volta ao campo com `alt+9` e `i` depois de `esc` num `Input` (texto, cursor e filtro preservados) era só uma premissa, sem verificação.
  - Elephant: virou requisito explícito ("O cursor, o filtro e o texto dos campos sobrevivem à ida e volta"), com o cenário "Volta ao CODE preserva o estado". A tarefa 1.2 agora verifica isso na API antes do grupo 4 e para, revisando o design com o usuário, se falhar. A 4.7 testa o caso na edição rápida. Artefatos atualizados: `mod-modal-keyboard/spec.md` e `tasks.md` (1.2, 4.7).
- [x] **[importante]** (mod-modal-keyboard "Entrar no CODE" e "alt+ mínimos") Faltava saber qual `alt+` abre cada aba do spec (3 atalhos para 4 abas) e a regra do `alt+` da aba já aberta, que parecia contradizer o cenário de `alt+6`.
  - Elephant: mapeamento fixo: `alt+5` Changes, `alt+6` Detalhe, `alt+7` Deps; Arquivos sem `alt+`, como hoje. Regra: aba escondida troca e mantém o modo; aba à mostra entra em CODE. Não há contradição, o cenário de `alt+6` é com outra aba à mostra. Artefatos atualizados: `design.md` (tabela de prompt), `mod-modal-keyboard/spec.md` e `tasks.md` (4.1).
- [x] **[importante]** (design decisão 3) Faltava a tabela tecla × aba (`when`): o que `n`/`i` fazem em Trees, o que `z` faz em Diffs, quando `e` e `s` valem.
  - Elephant: acrescentada a tabela por aba nos dois mods. `n` e `i` apontam o mesmo campo quando os dois existem, e isso é intencional. Os testes 4.1 e 5.4 conferem cada célula. Artefatos atualizados: `design.md` (decisão 3) e `tasks.md` (4.1, 5.4).
- [x] **[importante]** (mod-modal-keyboard "Ação destrutiva"; tasks 4.3, 5.5) A lista de ações de dois toques divergia entre spec e tasks (merge), e faltava a tecla de `nosso`/`deles` e de executar com dependência pendente.
  - Elephant: lista fechada com a tecla de cada uma: `z`,`z` (arquivar, abortar, remover worktree); `x`,`x` (executar com dependência pendente); `l`,`l` na linha (merge, `nosso`/`deles`). Rótulo `<ação>? <tecla> de novo`. Artefatos atualizados: `design.md`, `mod-modal-keyboard/spec.md` (requisito e o cenário "Merge pede l duas vezes") e `tasks.md` (4.3, 5.5, com testes de cada uma).
- [x] **[importante]** (filtro: spec × design; tasks 4.6, 5.7) O filtro tinha regras contraditórias para `esc`, Enter e `f`, e faltavam casos de borda (lista vazia, cursor, escopo em Arquivos e Diffs).
  - Elephant: regras únicas. Enter aplica e continua em CODE. `esc` vai ao prompt e mantém o filtro. `f`, texto vazio ou troca de aba e de pasta limpam. Arquivos filtra só a pasta atual e Diffs filtra pelo caminho. Com a lista vazia, aparece "nada com «x»", sem cursor. O cursor numa linha que some vai para a primeira visível. Artefatos atualizados: `design.md` (decisão 7), `mod-modal-keyboard/spec.md` (requisito e cenários "Limpar com f" e "Nada encontrado") e `tasks.md` (4.6, 5.7).
- [x] **[importante]** (design decisão 10; tasks 4.8, 5.8) O `--prune` não listava as ações dos pares, podia apagar um binding legítimo idêntico e não tinha comportamento de falha.
  - Elephant: tabela completa de pares tecla → ação dos dois mods. O script pede confirmação `s/N` (ou `--yes`), faz `.bak`, não faz nada sem o arquivo, para sem gravar com JSON inválido ou arquivo só de leitura e avisa quando `alt+0`–`9` já está em uso. Artefatos atualizados: `design.md` (decisão 10) e `tasks.md` (4.8, 5.8, com quatro casos de teste).
- [x] **[importante]** (proposal Impact; tasks 2 e 5) A change edita claude-ide e claude-project-glance, que ficam fora do `allowedEditRoots`. Faltava saber como, e o que acontece se um release sair antes dos outros.
  - Elephant: o usuário pôs os três mods no escopo. A implementação roda a partir de `~/Projects/claude-mods/` ou com `/add-dir`. A nova tarefa 1.0 confirma o acesso e para se faltar. A ordem glance → spec → ide é segura porque, sem parceiros publicando modo, o chip não aparece. Artefatos atualizados: `INTENT.md` (premissa), `design.md` ("Repositórios fora da raiz OpenSpec") e `tasks.md` (1.0).
- [x] **[importante]** (critério "só tokens"; tasks 3.2, 5.2) O grep de nomes de paleta não pega hex literal.
  - Elephant: acrescentado `grep -nE "#[0-9a-fA-F]{6}"` vazio em `register.tsx` do ide e do spec. No glance, só as cores de linguagem podem sobrar. Artefato atualizado: `tasks.md` (2.1, 3.2, 5.2).
- [x] **[importante]** (change-artifact-files; INTENT depends_on) De onde vêm os requisitos que o MODIFIED altera, e falta `depends_on`?
  - Elephant: já estão em `openspec/specs/change-artifact-files/`, vindos da change arquivada `2026-12-02-edit-change-artifacts`, então não há dependência ativa. O `openspec validate --strict` passa. Artefato atualizado: `proposal.md` (Modified Capabilities cita a origem).
- [x] **[menor]** (tasks 3.4, 5.3; mod-pane-layout "Legenda") O texto exato da legenda e o cenário de 30 colunas não tinham teste, e o `footerRows` 2 não era verificado.
  - Elephant: os textos exatos ficaram `alt+9 entrar · alt+5-7 abas` e `alt+0 entrar · alt+1-4 abas`. As tarefas testam o rodapé, o cabeçalho e as abas em 30 colunas. Artefatos atualizados: `mod-pane-layout/spec.md` e `tasks.md` (3.3, 3.4, 5.3).
- [x] **[menor]** (tasks 1.1; INTENT critério 1) O inventário feito só com `grep key=` perde hotkeys, ações, `alt+` e status line, e faltava como registrar os recursos removidos.
  - Elephant: o inventário passa a usar `key=`, `hotkey=`, `action=`, os pares do `keybindings.example.json` e as status lines, com o destino de cada recurso trocado (`alt+8` → `n`). Artefato atualizado: `tasks.md` (1.1).
- [x] **[menor]** (mod-pane-layout "Cabeçalho do spec") O cenário fixava `v0.3.0`, que esta change vai mudar.
  - Elephant: o cenário agora diz "versão do plugin.json", e a 3.3 lê dali. Artefatos atualizados: `mod-pane-layout/spec.md` e `tasks.md` (3.3).
- [x] **[menor]** (proposal; design decisões 1, 10) Entregas não pedidas no INTENT (`--prune`, verificação de cópia, script novo no ide) e a lista de glifos de `ICON` indefinida.
  - Elephant: são consequência direta do BREAKING (bindings órfãos) e da "fonte comum" pedida (sem verificação, ela deixa de ser comum). O proposal agora diz isso. A lista de glifos comuns entrou na decisão 1. Artefatos atualizados: `proposal.md` (Impact) e `design.md` (decisão 1).
- [x] **[menor]** (contraste `inverseText` sobre `claude`) Só tinha verificação manual.
  - Elephant: não procede como lacuna. O par é o que o próprio engine usa nos seus destaques, e o contraste é garantido pelo tema. A conferência num tema claro e num escuro na 6.1 basta.

## Rodada 2 · 2026-12-02

Um goldfish novo verificou as respostas da rodada 1. Os pontos principais foram confirmados nos artefatos; os abaixo sobraram ou nasceram das correções.

- [x] **[importante]** (design decisão 7 × spec "Filtro da lista") O que faz `f` com o filtro aplicado e o campo fechado: limpa ou reabre?
  - Elephant: reabre o campo com o filtro atual para editar. Gravar vazio ou o `×` limpam. O design e a spec agora dizem o mesmo. Artefatos atualizados: `design.md` (decisão 7), `mod-modal-keyboard/spec.md` (requisito e o cenário "Limpar com f") e `tasks.md` (4.6, caso "f com o filtro aplicado").
- [x] **[importante]** (design decisão 3) Faltavam as ações do engine de `alt+0` e `alt+9`.
  - Elephant: continuam as de hoje: `alt+0` → `diff:previousSource` e `alt+9` → `modelPicker:increaseEffort`. Também ficaram explícitas as ações das abas (`alt+1`–`4` e `alt+5`–`7`) que os `keybindings.example.json` mantêm. Artefato atualizado: `design.md` (decisão 3).
- [x] **[importante]** (design decisão 5; task 1.2) As premissas de `$.session.id()` (mesmo id nos três mods) e de `session.end` não eram verificadas.
  - Elephant: os dois existem na API (`session.id(): Promise<string>`, evento `session.end`). A 1.2 ganhou o item (d), que verifica o mesmo id em dois plugins e a emissão de `session.end`, e o trabalho para se falhar. Artefato atualizado: `tasks.md` (1.2).
- [x] **[importante]** (design decisão 5) Um mod que cai ou recarrega no meio da sessão deixaria o chip preso em CODE, e faltava saber se `insert` conta.
  - Elephant: fora de `normal`, o mod renova `at` a cada 20 s, e o glance ignora `at` com mais de 60 s. Ao recarregar, o primeiro render regrava o modo. O chip mostra `CODE · <mod>` ou `INSERT · <mod>`. Artefatos atualizados: `design.md` (decisão 5), `project-glance-band/spec.md` (requisito do chip e o cenário "Mod recarregado no meio da sessão") e `tasks.md` (2.2, 4.4).
- [x] **[importante]** (design Risks × spec "Legenda em NORMAL") A mitigação "a legenda lembra o `alt+` com texto pendente" contradizia o texto exato da legenda.
  - Elephant: a mitigação saiu. A legenda em NORMAL é sempre o texto exato, e o texto pendente continua visível no próprio campo. Artefato atualizado: `design.md` (Risks).
- [x] **[menor]** (tasks 4.10, 5.10) Nenhuma tarefa subia a versão do spec e do ide.
  - Elephant: spec 0.3.0 → 0.4.0 e ide 0.2.0 → 0.3.0, nas tarefas 4.10 e 5.10 e no Migration Plan; o rollback cita `ide-v0.2.0` e o glance `0.1.0`. Artefatos atualizados: `tasks.md` e `design.md`.
- [x] **[menor]** (spec "Mapa de teclas comum") Faltava dizer o que fazem `5`–`9` com só 4 abas.
  - Elephant: `1`–`4` mostram a aba e `5`–`9` não fazem nada. A 4.1 testa isso. Artefatos atualizados: `mod-modal-keyboard/spec.md`, `design.md` e `tasks.md`.
- [x] **[menor]** (tasks 1.0, 3.2) O `git status` não prova que dá para escrever, e o grep de `RED` casava com outras palavras.
  - Elephant: a 1.0 cria e apaga um arquivo de teste em cada repositório, e o grep agora usa `-w` (palavra inteira). Artefato atualizado: `tasks.md` (1.0, 3.2).
