# Tasks

Verificação padrão de cada grupo: `claude plugin validate mods/spec` sem erros e `claude plugin test mods/spec` passando (testes em `mods/spec/tests/pane.test.tsx`, que simula o engine com hooks `on('fs.read')`, `on('process.run')` etc.; acrescente `on('fs.write')`, `on('fs.list')` e `on('env.get')` onde o grupo precisar).

## 1. Estado e lista de arquivos

- [x] 1.1 Em `mods/spec/types/index.d.ts`, acrescentar `'files'` a `Tab` e `files: string[]` a `Change`. Em `View`, acrescentar `file`, `editing`, `editBase`, `editConflict`, `draft` e `reconcile: Record<string, string[]>`. Criar o tipo `Doc` (`change`, `file`, `text`, `hash`; arquivo sumido zera o `doc` em vez de um campo `missing`) e registrá-lo no `PluginState`. Verificar: `claude plugin validate mods/spec` passa
- [x] 1.2 Em `register.tsx`, subir as formas para `view-2` e `project-2`, criar o átomo `doc` (`doc-1`) e os valores vazios. Verificar: o teste existente continua passando
- [x] 1.3 Escrever e exportar a função pura `planningFiles(rootEntries, specEntries)`: recebe as entradas de `$.fs.list(<changeRoot>)` e de `$.fs.list(<changeRoot>/specs)` (nome, tipo, `isLink`) e devolve os caminhos relativos na ordem da spec (INTENT, proposal, specs por capability em ordem alfabética, design, tasks, REVIEW). Ela descarta links simbólicos e capabilities fora de `^[a-z0-9][a-z0-9._-]*$`. Usá-la no `refresh()` para preencher `Change.files`, a única fonte da lista (`capabilities` segue como está). O `refresh` também apaga de `reconcile` as chaves de changes que não estão mais ativas. Testes unitários: change completa; só INTENT+proposal; capability `a b` e design.md como link são descartados
- [x] 1.4 Escrever e exportar a guarda `resolveFile(change, file)` (devolve o caminho absoluto só se `file ∈ change.files`) e o `hash` djb2. Teste unitário: `../x`, `openspec/specs/a/spec.md` e um nome fora da lista dão `undefined`; um nome da lista dá `<root>/<file>`

## 2. Aba Arquivos: lista e leitura

- [x] 2.1 Incluir o botão `tab-files` (rótulo Arquivos, hotkey `a`) no cabeçalho, entre Detalhe e Deps. Desenhar a lista da change selecionada com botões `file:<caminho>` e, sem change, o texto "Nenhuma change ativa.". Teste: pressionar `tab-files` em add-billing (com `specs/accounts/spec.md` nos FILES) lista INTENT.md, `accounts` e REVIEW.md nessa ordem; sem changes, aparece o vazio. A hotkey `a` é conferida na 6.2
- [x] 2.2 Abrir um arquivo: gravar `view.file`, ler o texto inteiro para `doc` e desenhar o nome mais o `Markdown`. Acima de 90 000 caracteres, cortar só no desenho e mostrar o aviso "abra no helix", sem botão `act-edit`. O botão "voltar" (`file-back`) retorna à lista. Testes: `file:INTENT.md` mostra "Cobrar assinaturas mensais"; um arquivo de 120 000 caracteres mostra o aviso e `act-edit` não existe
- [x] 2.3 No `refresh()`, reler o arquivo aberto e gravar `doc` só quando o hash mudar. Se o arquivo sumiu ou saiu de `current.files`, voltar à lista com toast. Teste: trocar o conteúdo em FILES e pressionar `refresh` mostra o texto novo; apagar a entrada volta à lista e gera o toast
- [x] 2.4 Na aba Detalhe, tornar acionáveis (`artifact:<id>`) as linhas intent, proposal, specs, design, tasks e review que têm arquivo: elas abrem o arquivo na aba Arquivos, e `specs` com mais de uma capability abre só a lista. Teste: `artifact:intent` em add-billing abre INTENT.md
- [x] 2.5 No `mods/spec/README.md`, descrever a aba Arquivos (seção Painel), a tecla `a` (tabela de atalhos) e o vínculo com o Detalhe. Verificar: o README cita a aba, `a`, o corte de 90 000 caracteres e que não há chord novo

## 3. Edição rápida

- [x] 3.1 Botão `act-edit` ("editar aqui"): grava `editing = true`, `editBase = doc.hash` e `draft = doc.text`, e desenha o `Input` `edit-file` (`rows` = linhas livres do pane, mínimo 6, `value = draft`) e o botão `edit-cancel`. Enquanto edita, `select`, `setTab` e `file:*` são recusados com toast, e os botões são desenhados sem `hotkey`. Testes: `act-edit` mostra o campo com o texto do arquivo; `key-down` durante a edição não muda a seleção e gera toast; `edit-cancel` continua funcionando durante a edição e volta à leitura
- [x] 3.2 `onSubmit` conforme a decisão 5 do design: normalizar CRLF e quebra final; recusar se o hash mudou (`draft = texto digitado`, `editConflict = true`, botões `edit-overwrite` e `edit-reload`); não gravar se o texto for igual; senão `$.fs.write`, `refresh()`, sair da edição e marcar `reconcile[change]`. Testes, com o hook `fs.write` registrando as gravações:
  - gravação normal;
  - texto igual, que não grava nem marca;
  - original todo em CRLF com quebra final, preservado; original misto, gravado em LF;
  - FILES mudado no meio, que recusa sem gravar e deixa o campo com o texto digitado;
  - `edit-overwrite` grava o digitado e marca `reconcile`;
  - `edit-reload` põe o texto do disco no campo e não grava nem marca;
  - `edit-cancel` não grava.
- [x] 3.3 Durante a edição, mostrar uma linha de aviso quando `doc.hash ≠ editBase`. Teste: mudar FILES e pressionar `refresh` com `editing` faz o aviso aparecer e não altera o `value` do campo
- [x] 3.4 Documentar no README a edição rápida: Enter grava, as teclas de nova linha (conferidas na 6.2), o aviso de conflito com sobrescrever/recarregar/cancelar e o bloqueio da navegação durante a edição

## 4. Helix

- [x] 4.1 Portar `openHelix` e `shellQuote` de `claude-ide/mods/ide/hooks/register.tsx` com os comandos exatos da decisão 6 do design, o callback `onClosed` e o teto de 12 h no poll. Testes com `process.run`, `process.spawn` e `env.get` simulados:
  - `command -v hx` com código 1 gera toast e não roda mais nada;
  - sem `HERDR_PANE_ID`, roda `xdg-terminal-exec hx <changeRoot>/design.md`;
  - com `HERDR_PANE_ID=p1`, roda `herdr pane split p1 --direction right --cwd <changeRoot> --focus`, depois `pane zoom <id> --on` e `pane run <id> "hx '<caminho>'; exit"`;
  - `pane run` com código 1 roda `pane close <id>` e gera toast;
  - `pane get` com código 1 no poll (disparado pelo callback do `clock.every` simulado) chama `onClosed`.
- [x] 4.2 Botão `act-helix` no arquivo aberto: guarda o hash antes de abrir; em `onClosed` roda `refresh()` e, se o hash mudou, acrescenta o arquivo a `reconcile[change]`. Testes: hash igual após o fechamento não mostra `act-reconcile`; hash diferente mostra. Um hash novo visto só pelo `refresh` periódico não mostra. Se a seleção muda para add-auth antes do `onClosed` de um arquivo de add-billing, o `reconcile` fica em add-billing. Um segundo `act-helix` no mesmo arquivo aberto gera toast e não roda outro `herdr pane split`
- [x] 4.3 Documentar no README a ação helix, o comportamento dentro e fora do herdr e os requisitos opcionais `hx` e `herdr`

## 5. Reconciliar

- [x] 5.1 Botão `act-reconcile` na aba Arquivos e no Detalhe quando `reconcile[selecionada]` não está vazio: chama `ask()` com o prompt da decisão 7 do design e apaga `reconcile[nome]`. Testes:
  - depois de gravar design.md, `act-reconcile` envia um prompt com `openspec-update-change`, `"add-billing"` e `design.md`, e o botão some;
  - com duas edições (design.md e tasks.md), o prompt cita as duas; editar design.md duas vezes o cita uma vez;
  - uma edição em add-billing não faz o botão aparecer em add-auth;
  - sem pressionar, nenhum prompt novo.
- [x] 5.2 Documentar o reconciliar no README (tabela de ações)

## 6. Verificação integrada

- [x] 6.1 Rodar `claude plugin validate mods/spec` e `claude plugin test mods/spec` com todos os testes novos e antigos passando
- [ ] 6.2 Numa sessão `claude --plugin-dir mods/spec` neste repositório, que tem `openspec/` e a própria change `edit-change-artifacts`, conferir cada resultado:
  - (a) com o foco no painel (pelo `alt+9`, o chord de foco que já existe em `KEYS.focus`), `a` abre a aba Arquivos com os seis arquivos da change;
  - (b) proposal.md aparece renderizado;
  - (c) na edição rápida de tasks.md, as teclas de nova linha quebram linha e Enter grava; `git diff` mostra só a linha mudada; anote no README as teclas confirmadas;
  - (d) "reconciliar" aparece e envia o prompt;
  - (e) "helix" abre o arquivo no herdr em zoom e, ao sair com `:wq` depois de mudar algo, o painel mostra o texto novo e "reconciliar"; ao sair com `:q` sem mudar, não mostra;
  - (f) `alt+5/6/7`, `alt+i/k`, `alt+x/v/z`, `alt+q`, `alt+8` e `alt+9` fazem o mesmo que antes.
  
  Desfazer as edições de teste com `git checkout` antes de fechar.

## Workflow follow-up

- Escolher uma ação de diálogo livre do Claude Code para um chord `alt+<tecla>` da aba Arquivos (change própria).
- Publicar com `scripts/release.sh spec minor -m "feat(spec): ler e editar os artefatos da change pelo painel"`.
- Arquivar a change depois da publicação.
