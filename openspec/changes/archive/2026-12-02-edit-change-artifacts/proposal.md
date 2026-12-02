# Proposal

## Why

O painel `/spec` mostra o estado dos artefatos de cada change (chips, objetivo, revisão, tarefas), mas não o conteúdo deles. Para ler ou corrigir INTENT.md, proposal, specs, design, tasks ou REVIEW.md é preciso sair do painel e abrir um editor à parte. Isso pesa justo na hora de revisar o plano, antes do `executar`.

## What Changes

- Nova aba **Arquivos** no painel: lista os arquivos de planejamento que existem na pasta da change selecionada (INTENT.md, proposal.md, cada `specs/<capability>/spec.md`, design.md, tasks.md, REVIEW.md), na ordem do fluxo.
- Escolher um arquivo mostra o conteúdo renderizado como Markdown dentro do painel, com rolagem pela rolagem do próprio pane.
- Ação **helix**: abre o arquivo no Helix como modal do herdr (pane em zoom, que se fecha quando o Helix sai); fora do herdr, no terminal padrão via `xdg-terminal-exec`. Mesmo padrão do claude-ide. Ao fechar, o painel relê o arquivo.
- Ação **editar aqui**: troca a leitura por um campo multilinha com o texto atual; Enter grava o arquivo, "cancelar" descarta. Se o arquivo mudou no disco desde que a edição começou, a gravação é recusada com aviso, para não apagar o trabalho do Claude ou do Helix; a pessoa escolhe sobrescrever, recarregar ou cancelar. Arquivos acima de 90 000 caracteres só podem ser lidos (cortados) e editados no Helix.
- Depois de uma edição pelo painel (rápida ou Helix), aparece **reconciliar**: só quando tocado, envia ao Claude o pedido da skill `openspec-update-change` para aquela change, citando os arquivos editados desde a última reconciliação.
- Na aba Detalhe, as linhas de artefatos passam a ser botões que abrem o arquivo na aba Arquivos.
- README do mod e legenda de atalhos atualizados.

Nenhuma mudança quebra o que existe: abas, atalhos e ações atuais continuam iguais.

## Capabilities

### New Capabilities

- `change-artifact-files`: leitura e edição, pelo painel do mod, dos arquivos de planejamento de uma change ativa (listar, ler renderizado, abrir no Helix, editar rápido com proteção contra sobrescrita, pedir reconciliação ao Claude).

### Modified Capabilities

Nenhuma: o projeto ainda não tem specs principais em `openspec/specs/`.

## Impact

- `mods/spec/hooks/register.tsx`: nova aba e estado de visualização, leitura/gravação via `$.fs`, abertura do Helix via `$.process` e `herdr`, novo prompt de reconciliação.
- `mods/spec/types/index.d.ts`: `Tab` ganha `files`; `View` ganha arquivo aberto e estado de edição (com nova `shape` do átomo `view`).
- `mods/spec/tests/pane.test.tsx`: casos novos para a aba Arquivos.
- `mods/spec/README.md`. Nenhum atalho `alt+` novo: a aba é alcançada por clique, pela tecla `a` com foco e pelo Detalhe.
- Dependências de execução opcionais: `hx` e `herdr` (já usados pelo claude-ide). Nenhuma dependência de build nova.
