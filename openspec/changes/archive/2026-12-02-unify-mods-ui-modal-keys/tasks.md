# Tasks

Repositórios: `claude-project-glance/` (glance), `claude-spec/mods/spec/` (spec) e `claude-ide/mods/ide/` (ide), todos em `~/Projects/claude-mods/`. Os testes rodam com `claude plugin test <pasta do mod>` e a validação com `claude plugin validate <pasta do mod>`.

## 1. Preparação e verificações da API

- [x] 1.0 Confirmar que a sessão consegue editar `claude-project-glance/` e `claude-ide/` (sessão aberta em `~/Projects/claude-mods/` ou `/add-dir`). Verificar criando e apagando um arquivo temporário (`.unify-write-test`) na raiz de cada repositório, e com `git -C <repo> status` limpo depois. Se não der, parar e avisar o usuário.
- [x] 1.1 Gravar em `openspec/changes/unify-mods-ui-modal-keys/inventory.md` o inventário dos recursos dos dois painéis, com as colunas recurso, clique, tecla com foco, `alt+` e "depois" (vazia). Fontes: as chaves `key=`, os `hotkey=` e os `action=` de `register.tsx`, os pares de `keybindings.example.json` e o que cada status line mostra. Um recurso removido ou trocado de tecla registra o destino (por exemplo `alt+8` → `n` no CODE). Verificar se cada `hotkey=`, `action=` e `key=` dos dois `register.tsx` e cada par dos dois `keybindings.example.json` aparecem no arquivo.
- [x] 1.2 Num mod de teste temporário (`claude --plugin-dir`), confirmar três comportamentos da API e registrar no design.md (decisão 5 e Risks): (a) se um `esc` no painel gera `ui.focus` com `{ plugin: '*' }`, e com que campos; (b) se, depois de `esc` num `Input` com texto, um `open({ focus: true })` volta com o texto, o cursor e o átomo da View intactos; (c) se Enter num `Input` seguido de `$.ui.focus` num Button mantém o painel focado; (d) se `$.session.id()` devolve o mesmo id em dois plugins da mesma sessão e se `session.end` é emitido ao sair. Verificar pelo log de debug da sessão. Se (b), (c) ou (d) falhar, parar e revisar o design com o usuário antes do grupo 4.
- [x] 1.3 No mesmo mod de teste, confirmar que a hotkey de um Button cortado pelo `overflow="hidden"` de uma linha de 1 coluna ainda age, e que dois painéis de plugins diferentes com a mesma hotkey não se anulam. Registrar o resultado no design.md (Risks). Se a hotkey cortada não agir, manter os Buttons invisíveis da decisão 3; senão, retirá-los do plano.

## 2. glance: tokens comuns e chip de modo

- [x] 2.1 Criar `claude-project-glance/hooks/ui-kit.ts` com `TONE`, a lista de `ICON` da decisão 1, `rule`, `chip` e `tabLabel`, e passar a faixa a usá-los no lugar dos literais (`'claude'`, `'subtle'`, `'#c084fc'`…). Verificar se `glance.test.tsx` continua passando sem mudar a saída esperada e se `grep -nE "'#[0-9a-fA-F]{6}'" hooks/register.tsx` só acha as cores de linguagem (`LANGS`, `OTHER_COLOR`).
- [x] 2.2 Ler `${XDG_RUNTIME_DIR:-/tmp}/claude-mods/<session-id>/{ide,spec}.mode` (decisão 5) num relógio próprio de 2 s, no `turn.complete` e a cada `ui.focus` com `{ plugin: '*' }` vindo de `ide` ou `spec`, guardando num átomo o mod em CODE (o de `at` mais recente). Verificar com testes que simulam os arquivos (spec `code`; spec `insert`; ide e spec `code` com `at` diferentes; `at` com mais de 60 s → nenhum; JSON inválido; diretório ausente → nenhum).
- [x] 2.3 Desenhar o chip `CODE · <mod>` na ponta direita da primeira linha da faixa (`inverseText` sobre `claude`). Ele some sem painel em CODE e não aparece sem os mods parceiros. Verificar com testes: com spec em CODE, com troca para ide e sem nenhum parceiro, este com a saída idêntica à de hoje.
- [x] 2.4 Atualizar o `README.md` do glance (chip, origem do `ui-kit.ts`), subir a versão em `.claude-plugin/plugin.json` para `0.2.0` e rodar `claude plugin validate .` e `claude plugin test .`, os dois sem erro.

## 3. spec: cores, cabeçalho, abas e rodapé

- [x] 3.1 Copiar `ui-kit.ts` do glance para `mods/spec/hooks/` e acrescentar a `scripts/release.sh` a comparação com `../claude-project-glance/hooks/ui-kit.ts`: falha se diferente, aviso se ausente. Verificar alterando um byte da cópia: o release para antes de subir a versão.
- [x] 3.2 Trocar todas as cores do painel e da status line por `TONE` e remover `usePalette`/`seatPalette` do desenho, mantendo `followTheme` e `$.theme.set`. Verificar com dois greps em `hooks/register.tsx`, ambos vazios: `grep -nwE 'PINK|CYAN|GREEN|YELLOW|ORANGE|PURPLE|RED|MUTED'` e `grep -nE "#[0-9a-fA-F]{6}"` (hex literal fora do `ui-kit.ts`). Os testes atuais devem passar, adaptados às cores novas.
- [x] 3.3 Cabeçalho em régua de uma linha (nome, versão lida do `plugin.json`, chip `CODE` quando `isFocused`, botão atualizar) e abas `1 Changes  2 Detalhe  3 Arquivos  4 Deps`, sem prefixos. Verificar com testes de render: em NORMAL a primeira linha não tem `CODE`; com `isFocused: true`, tem; as abas não contêm `:`; com `bodyColumns: 30`, cabeçalho e abas ocupam uma linha cada.
- [x] 3.4 Rodapé de duas linhas (régua e teclas) preso ao fim, com a legenda tirada do keymap (a tabela entra na 4.1; aqui só a estrutura, com as entradas de NORMAL). Verificar com testes de render: em NORMAL, a linha de teclas é exatamente `alt+9 entrar · alt+5-7 abas`; com `bodyColumns: 30`, o rodapé continua com 2 linhas.
- [x] 3.5 Classificar os erros do `openspec` (decisão 8): `run()` devolve `missing`, `code` e `stderr`, e o painel mostra os três casos com a ação certa. Verificar com testes nos três casos, incluindo o stderr do mise do print, e que "`openspec init`" só aparece com `root: null`.
- [x] 3.6 Estados vazios com o próximo passo (sem change: `n nova change`). Verificar com um teste de render sem changes ativas.

## 4. spec: teclado modal

- [x] 4.1 Criar o keymap do spec (decisão 3), com a coluna `when` igual às linhas `spec ·` da tabela por aba, e passar legenda, ajuda e hotkeys a sair dele. Os `alt+` ficam só em `alt+9` e `alt+5` Changes, `alt+6` Detalhe e `alt+7` Deps, com a regra do `alt+<aba>`. Verificar com testes:
  - cada célula da tabela: tecla válida age, tecla marcada `—` não age e não aparece na legenda;
  - `alt+x` (ação `plugin:install`) não executa nada;
  - `5`–`9` em CODE não fazem nada;
  - `alt+6` com Changes à mostra troca de aba e continua em NORMAL;
  - `alt+5` com Changes à mostra entra em CODE.
- [x] 4.2 Generalizar o cursor (`acts`, `View.cursor`) para todas as abas do spec, com `j`/`k`/`l`/`h`/`g`. Na aba Changes, o cursor também muda `selected`. Verificar com testes: `g` duas vezes vai ao topo e ao fim; `l` numa linha de artefato do Detalhe abre o arquivo na aba Arquivos; `h` num arquivo aberto volta para a lista.
- [x] 4.3 Ações de dois toques do spec, conforme a lista fechada da decisão 3: arquivar (`z`,`z`) e executar com dependência pendente (`x`,`x`). O rótulo fica `<ação>? <tecla> de novo`, e mover, trocar de aba ou sair do CODE cancela. Verificar com os testes "z, z arquiva", "z, j, z não arquiva", "x com dependência pendente mostra o rótulo e x de novo executa" e "x sem dependência executa de primeira".
- [x] 4.4 Modo: gravar `normal`/`code`/`insert` num átomo a partir do `isFocused` de `$.ui.panes()` (relógio de 1 s e ações do painel; o render não grava) e do hook `ui.focus` próprio, e publicar o arquivo `spec.mode` (decisão 5: grava em cada mudança, `normal` no `session.start`, renova `at` a cada 20 s fora de `normal`, `normal` no `session.end`, porque a API não remove arquivos). A status line mostra `CODE · spec` / `INSERT · spec`, junto da change em execução e das perguntas abertas. Verificar com testes de render da status line nos três modos e com um teste que confere o conteúdo do arquivo depois de entrar e sair do CODE.
- [x] 4.5 Ajuda (`0`) no lugar do corpo, agrupada em comum, aba e entrada; `0` ou `esc` fecham e devolvem a aba e o cursor. Verificar com um teste que abre, confere os grupos e fecha.
- [x] 4.6 Filtro (`f`) na aba Changes, conforme a decisão 7. Verificar com testes sobre as changes `add-auth`, `fix-ui` e `add-log`:
  - filtrar por `add` e confirmar com Enter: duas linhas, `filtro: add ×` e o painel ainda focado;
  - `f` e gravar vazio: limpa;
  - trocar de aba: limpa;
  - `zzz`: "nada com «zzz»", sem cursor;
  - `f` com o filtro aplicado: o campo reabre com o texto do filtro;
  - cursor numa linha que some: vai para a primeira visível;
  - `f` no Detalhe: não age.
- [x] 4.7 Edição rápida no novo modelo (delta de `change-artifact-files`): `i` com arquivo aberto abre "editar aqui"; `3` abre Arquivos e `a` não; `j`/`k`/`1`–`4` e `alt+5`–`7` recusam com aviso enquanto a edição estiver aberta; `esc` mantém o texto e a edição, e `alt+9` volta com eles. Ajustar `tests/files-pane.test.tsx` (o cenário `alt+k` passa a ser "alt+k sem efeito", mais `1` em CODE e `alt+5`) e verificar se toda a suíte passa.
- [x] 4.8 Atualizar `keybindings.example.json` (só `alt+5`–`7` e `alt+9`) e `scripts/install-keybindings.sh` com `--prune` para os pares `spec` da tabela da decisão 10, seguindo as regras dela (confirmação `s/N` ou `--yes`, `.bak`, falha segura). Verificar rodando com `HOME` temporário:
  - um arquivo com os sete pares e um `alt+x` → `foo:bar` alheio: remove os sete e preserva o alheio, com `.bak` criado;
  - arquivo ausente: não faz nada;
  - JSON inválido: sai com erro sem gravar;
  - instalação com `alt+9` já ligado a outra ação: avisa sem sobrescrever.
- [x] 4.9 Reescrever as seções Painel, Ações e Atalhos de `mods/spec/README.md`: mapa do CODE, `alt+` mínimos, aviso de mudança das letras e `--prune`. Verificar se cada tecla do keymap aparece no README e se nenhum `alt+` removido aparece.
- [x] 4.10 Subir `mods/spec/.claude-plugin/plugin.json` para `0.4.0` e rodar `claude plugin validate mods/spec` e `claude plugin test mods/spec`, os dois sem erro. Preencher a coluna "depois" do `inventory.md` para o spec, sem nenhuma linha vazia.

## 5. ide: cores, layout e teclado modal

- [x] 5.1 Copiar `ui-kit.ts` para `mods/ide/hooks/` e acrescentar a mesma verificação a `claude-ide/scripts/release.sh`. Verificar como na 3.1.
- [x] 5.2 Trocar as cores por `TONE` (painel, status line, `FILE_ICONS`) e remover a linha de pasta e branch do cabeçalho. Verificar com os mesmos dois greps da 3.2 e com `tests/pane.test.tsx` adaptado.
- [x] 5.3 Cabeçalho em régua, abas `1 Arquivos  2 Diffs  3 Trees  4 Git` e rodapé de duas linhas com a legenda do keymap. Verificar com testes de render: em NORMAL, a linha de teclas é exatamente `alt+0 entrar · alt+1-4 abas`; em CODE na aba Git, as teclas da aba vêm antes das comuns e a linha termina em `0 ajuda`; com `bodyColumns: 30`, cabeçalho, abas e rodapé não quebram linha.
- [x] 5.4 Keymap do ide (decisão 3), com a coluna `when` igual às linhas `ide ·` da tabela por aba. Os `alt+` ficam só em `alt+0` e `alt+1`–`4`. Verificar com testes:
  - cada célula da tabela: tecla válida age, tecla marcada `—` não age e não aparece na legenda;
  - `alt+c` (ação `historySearch:cycleScope`) não commita;
  - `z` na worktree principal não pede confirmação.
- [x] 5.5 Ações de dois toques do ide, conforme a lista fechada da decisão 3: abortar e remover worktree (`z`,`z`), merge e `nosso`/`deles` (`l`,`l` na linha), com o rótulo `<ação>? <tecla> de novo`, limpas ao mover, trocar de aba e sair do CODE. Verificar com testes: abortar (`z`,`z`), cancelar (`z`,`j`), remover worktree (`z`,`z`), merge (`l`,`l` mescla; `l`,`k` não) e `nosso` (`l`,`l`).
- [x] 5.6 Status line do ide sem branch, limpo, staged e ↑↓, só com o modo (`CODE · ide` / `INSERT · ide`); nada em NORMAL. Publicar `ide.mode` como na 4.4. Verificar com testes de render da status line nos três modos e com o teste do arquivo.
- [x] 5.7 Ajuda (`0`), filtro (`f`) em Arquivos (pasta atual) e Diffs (caminho) com os mesmos casos da 4.6 e limpeza ao trocar de pasta, estados vazios com o próximo passo (sem worktree: `n nova worktree`) e erros do `git` classificados (ausente; fora de repositório). Verificar com testes de cada caso.
- [x] 5.8 Atualizar `keybindings.example.json` (só `alt+0`–`4`) e criar `claude-ide/scripts/install-keybindings.sh` no modelo do spec, com `--prune` para os onze pares `ide` da tabela da decisão 10. Verificar com os mesmos quatro casos da 4.8, usando os pares do ide.
- [x] 5.9 Reescrever as seções de atalhos e da aba Git de `mods/ide/README.md` e o README da raiz do claude-ide (instalação dos atalhos). Verificar como na 4.9.
- [x] 5.10 Subir `mods/ide/.claude-plugin/plugin.json` para `0.3.0` e rodar `claude plugin validate mods/ide` e `claude plugin test mods/ide`, os dois sem erro. Preencher a coluna "depois" do `inventory.md` para o ide, sem nenhuma linha vazia.

## 6. Integração

- [x] 6.1 Sessão real com os três mods (`claude --plugin-dir` nos três) num repositório com OpenSpec. Conferir:
  - `alt+9`, `j`, `esc` e `alt+0` com o chip do glance acompanhando;
  - letras repetidas (`s`, `z`) agindo só no painel focado;
  - branch aparecendo só na faixa;
  - um tema claro e um escuro do Claude Code.

  Registrar o resultado com captura no `inventory.md`.
- [x] 6.2 Conferir que as três cópias de `ui-kit.ts` são idênticas (`sha256sum` nos três caminhos, os hashes iguais) e rodar `openspec validate unify-mods-ui-modal-keys --strict` sem erro.

## Workflow follow-up

- Release de cada mod na ordem do Migration Plan: glance, spec (minor, com BREAKING no corpo) e ide (minor). Na máquina, `install-keybindings.sh --prune` nos dois e `/reload-plugins`.
- Arquivar a change com `openspec-archive-change` depois dos releases.
