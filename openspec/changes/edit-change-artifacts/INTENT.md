---
change: edit-change-artifacts
created: 2026-12-02
depends_on: []
---

# Intent: ler e editar os artefatos da change pelo painel

## Pedido original

> uma maneira de ler e editar os arquivos de intent, proposta, specs, design etc diretamente pelo mod claude-spec

Respostas do usuário às perguntas de esclarecimento:

> Edição: "Helix + edição rápida" — botão abre o arquivo no Helix como modal do herdr (mesmo padrão do claude-ide, xdg-terminal-exec fora do herdr) e, para ajustes curtos, um campo multilinha no painel que grava direto.
>
> Reconciliar: "Sim, botão opcional" — aparece um "reconciliar" quando um arquivo foi editado pelo painel; nada é enviado ao Claude sem o toque.

## Problema

O painel `/spec` mostra o estado de cada change (chips I/P/S/D/T, objetivo, revisão, tarefas), mas não mostra o conteúdo dos artefatos. Para ler ou corrigir um INTENT.md, proposal.md, spec, design.md, tasks.md ou REVIEW.md é preciso sair do painel, achar o caminho em `openspec/changes/<nome>/` e abrir num editor à parte, ou pedir ao Claude. Isso quebra o fluxo justamente na etapa de revisar o plano antes do `executar`.

## Objetivo

Do próprio painel do claude-spec, abrir qualquer arquivo de planejamento da change selecionada, lê-lo renderizado e editá-lo (no Helix ou num campo rápido), com a opção de pedir ao Claude que reconcilie os outros artefatos depois.

## Fora de escopo

- Criar artefatos que ainda não existem pelo painel (isso continua sendo do `openspec-propose` e do Claude).
- Editar specs principais (`openspec/specs/`) ou changes arquivadas.
- Editar código do projeto ou qualquer arquivo fora da pasta da change.
- Um editor de texto completo dentro do painel (seleção, desfazer, busca): para isso existe o Helix.
- Corrigir o ambiente onde o `openspec` não está no PATH da sessão.

## Critérios de sucesso

- Na change selecionada, o painel lista os arquivos existentes: INTENT.md, proposal.md, cada `specs/<capability>/spec.md`, design.md, tasks.md e REVIEW.md.
- Escolher um arquivo mostra seu conteúdo renderizado como Markdown dentro do painel, com rolagem.
- Uma ação abre o arquivo no Helix (modal do herdr; fora do herdr, terminal padrão) e, ao fechar o Helix, o painel volta a mostrar o conteúdo atualizado.
- Uma ação de edição rápida mostra o texto num campo multilinha do painel; confirmar grava o arquivo, e o painel se atualiza.
- Depois de uma edição feita pelo painel, aparece "reconciliar", que, só quando tocado, pede ao Claude a skill `openspec-update-change` para aquela change e aquele arquivo.
- Os atalhos e abas existentes continuam funcionando, e os testes do mod passam (`claude plugin test mods/spec`).

## Premissas e restrições

- `hx` e, opcionalmente, `herdr` estão instalados (já são requisitos do claude-ide); sem `hx`, a ação do Helix avisa e a edição rápida continua disponível.
- O painel tem ~46 colunas: a leitura usa o elemento `Markdown` do engine e a edição rápida serve para ajustes curtos.
- O mod usa só a API de plugin do Claude Code (`$.fs`, `$.process`, `$.ui`), sem dependências novas.
- Complementos de navegação que não foram pedidos literalmente, mas servem ao objetivo: as linhas de artefatos do Detalhe abrem o arquivo, e "reconciliar" também aparece no Detalhe.
- Mínimo de acesso à aba: clique, tecla `a` com foco no painel e linhas do Detalhe. Um chord `alt+<tecla>` novo fica fora desta change.
- No campo multilinha do engine, Enter grava. Essa regra é do engine e não pode ser trocada; a quebra de linha é digitada como no prompt do Claude Code.
