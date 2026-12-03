# mod-modal-keyboard Specification

## Purpose

Define como a pessoa usa os painéis dos mods claude-ide e claude-spec só pelo teclado, num modelo modal no estilo vim: NORMAL no prompt, CODE no painel, com um mapa de teclas comum aos dois.

## Requirements

### Requirement: Modos NORMAL e CODE
Cada painel SHALL ter dois modos. Em NORMAL, o teclado pertence ao prompt e as teclas soltas não chegam ao painel. Em CODE, o painel tem o foco e as teclas soltas do mapa agem nele. `esc` em CODE MUST devolver o foco ao prompt (NORMAL). Só um painel fica em CODE por vez.

#### Scenario: Letras não vazam no NORMAL
- **WHEN** o painel está em NORMAL e a pessoa digita `j` no prompt
- **THEN** `j` entra no texto do prompt e o cursor do painel não se move

#### Scenario: Letras presas no CODE
- **WHEN** o painel do spec está em CODE e a pessoa pressiona `j`
- **THEN** a seleção desce uma linha e nada é digitado no prompt

#### Scenario: Sair com esc
- **WHEN** o painel está em CODE, sem campo de texto aberto, e a pessoa pressiona `esc`
- **THEN** o foco volta ao prompt e o painel mostra o modo NORMAL

### Requirement: Entrar no CODE pelo prompt
Cada mod SHALL ter um único atalho `ctrl+x <dígito>` que, do prompt, abre o painel (se fechado ou recolhido) e o põe em CODE: `ctrl+x 0` no claude-ide e `ctrl+x 9` no claude-spec. O atalho de uma aba que já está à mostra MUST pôr o painel em CODE; o de uma aba escondida troca de aba e mantém o modo. Com o painel numa aba escondida da doca, o atalho de entrar e os de aba MUST trazê-lo à frente, em CODE. O cursor, o filtro e o texto dos campos sobrevivem à ida e volta entre NORMAL e CODE.

#### Scenario: ctrl+x 9 com o painel fechado
- **WHEN** o painel do spec está fechado e a pessoa pressiona `ctrl+x 9` no prompt
- **THEN** o painel abre em CODE na última aba usada

#### Scenario: Atalho da aba já aberta
- **WHEN** o ide mostra a aba Git em NORMAL e a pessoa pressiona `ctrl+x 4`
- **THEN** o painel do ide entra em CODE na aba Git

#### Scenario: Volta ao CODE preserva o estado
- **WHEN** o cursor do spec está na terceira change em CODE, a pessoa pressiona `esc`, digita no prompt e pressiona `ctrl+x 9`
- **THEN** o painel volta ao CODE com o cursor na terceira change

#### Scenario: Painel numa aba escondida da doca
- **WHEN** o ide e o spec estão abertos na mesma doca, o ide à mostra, e a pessoa pressiona `ctrl+x 9` (ou `ctrl+x 7`)
- **THEN** o spec vem à frente em CODE (na aba Deps, no segundo caso)

### Requirement: Atalhos do prompt mínimos
Os atalhos de cada mod no prompt SHALL ser acordes `ctrl+x <dígito>` e se limitar ao de entrar no CODE e aos de trocar de aba. No ide: `ctrl+x 0` e `ctrl+x 1` Arquivos, `ctrl+x 2` Diffs, `ctrl+x 3` Trees, `ctrl+x 4` Git. No spec: `ctrl+x 9` e `ctrl+x 5` Changes, `ctrl+x 6` Detalhe, `ctrl+x 7` Deps (Arquivos não tem atalho). Nenhuma outra ação do painel MUST responder a um atalho do prompt.

#### Scenario: Atalho antigo sem efeito
- **WHEN** a pessoa pressiona `alt+x` no prompt com o painel do spec aberto
- **THEN** nenhuma change é executada pelo painel

#### Scenario: Troca de aba pelo prompt
- **WHEN** a pessoa pressiona `ctrl+x 6` no prompt
- **THEN** o painel do spec mostra a aba Detalhe e continua em NORMAL

### Requirement: Sem alt mais dígito
Os mods MUST NOT usar `alt+<dígito>` como atalho do prompt, porque apps que envolvem o terminal (como o herdr-app) capturam essas teclas antes do Claude Code.

#### Scenario: Exemplo de atalhos
- **WHEN** a pessoa lê `keybindings.example.json` de um dos mods
- **THEN** todos os atalhos são `ctrl+x <dígito>` e nenhum é `alt+<dígito>`

### Requirement: Mapa de teclas comum no CODE
Em CODE, os dois painéis SHALL dar o mesmo sentido a estas teclas: `j`/`k` descem/sobem o cursor (com volta nas pontas), `l` aciona a linha, `h` volta um nível, `g` alterna entre a primeira e a última linha, `1`–`4` mostram a aba daquela posição (`5`–`9` não fazem nada), `0` abre ou fecha a ajuda, `f` abre o filtro, `r` atualiza, `i` vai ao campo de texto da aba, `n` cria um item novo, `e` abre no Helix e `z` pede a ação destrutiva da aba.

#### Scenario: g alterna topo e fim
- **WHEN** o cursor está numa linha do meio e a pessoa pressiona `g` duas vezes
- **THEN** o primeiro `g` leva o cursor à primeira linha e o segundo, à última

#### Scenario: Aba por posição
- **WHEN** o painel do spec está em CODE e a pessoa pressiona `3`
- **THEN** o painel mostra a aba Arquivos

#### Scenario: Tecla sem sentido na aba
- **WHEN** a aba atual não tem item novo e a pessoa pressiona `n`
- **THEN** nada muda, nada é digitado no prompt, o painel continua em CODE e a legenda não mostra `n`

### Requirement: Teclas fora do mapa ficam no painel
Em CODE, uma letra ou dígito que não age na aba atual SHALL não fazer nada, e MUST NOT ir para o prompt nem tirar o painel do CODE.

#### Scenario: Dígito sem aba
- **WHEN** o painel do spec está em CODE e a pessoa pressiona `5`
- **THEN** nada muda, nada é digitado no prompt e o painel continua em CODE

### Requirement: Ação destrutiva pede dois toques
Estas ações SHALL exigir um segundo toque da mesma tecla: arquivar (`z`), abortar operação git (`z`), remover worktree (`z`), executar change com dependência pendente (`x`) e, pelo cursor, merge e `nosso`/`deles` (`l`). O primeiro toque MUST trocar o rótulo para `<ação>? <tecla> de novo`. Mover o cursor, trocar de aba ou sair do CODE cancela o pedido.

#### Scenario: Arquivar com z
- **WHEN** a pessoa pressiona `z` na aba Changes do spec
- **THEN** o rótulo vira "arquivar? z de novo" e nada é arquivado até o segundo `z`

#### Scenario: Merge pede l duas vezes
- **WHEN** o cursor está num branch da lista de merge e a pessoa pressiona `l`
- **THEN** a linha mostra `merge? l de novo` e nada é mesclado até o segundo `l`

#### Scenario: Pedido cancelado ao mover
- **WHEN** a pessoa pressiona `z` e depois `j`
- **THEN** o pedido de confirmação some e um novo `z` volta a pedir confirmação

### Requirement: Ações próprias de cada mod
As ações que só um mod tem SHALL ter letras próprias, válidas só na aba onde fazem sentido. No ide, aba Git: `a` stage de tudo, `u` tira tudo do stage, `m` gera a mensagem, `c` commita, `s` faz push, `t` fetch, `p` pull, `o` continua a operação interrompida. No spec: `x` executa, `v` revisa, `y` valida, `s` reconcilia.

#### Scenario: Letra fora da aba
- **WHEN** o ide está na aba Arquivos em CODE e a pessoa pressiona `c`
- **THEN** nenhum commit é feito

#### Scenario: Gerar mensagem
- **WHEN** o ide está na aba Git em CODE, com arquivos em stage, e a pessoa pressiona `m`
- **THEN** o campo da mensagem recebe a mensagem gerada a partir do diff em stage

### Requirement: Modo de inserção nos campos de texto
Quando um campo de texto do painel tem o foco (mensagem de commit, nova worktree, nova change, filtro, edição rápida), as teclas SHALL ir para o campo e nenhuma tecla do mapa MUST agir. `esc` no campo devolve o teclado ao prompt (NORMAL) sem descartar o texto; o atalho de entrada volta ao CODE com o texto no campo.

#### Scenario: Digitar j na mensagem
- **WHEN** o campo da mensagem de commit tem o foco e a pessoa digita `j`
- **THEN** `j` entra no campo e o cursor das linhas não se move

#### Scenario: esc no campo
- **WHEN** o campo da nova change tem o foco com texto digitado e a pessoa pressiona `esc`
- **THEN** o teclado volta ao prompt, o campo continua com o texto e um `ctrl+x 9` seguido de `i` volta a ele

### Requirement: Ajuda completa
A tecla `0` em CODE SHALL abrir, no próprio painel, a lista de todas as teclas do mod (comuns, da aba atual e de entrada pelo prompt), agrupadas. `0` de novo ou `esc` MUST fechar a ajuda e voltar ao estado anterior.

#### Scenario: Abrir e fechar a ajuda
- **WHEN** a pessoa pressiona `0` em CODE e depois `0` de novo
- **THEN** a ajuda aparece com as teclas agrupadas e depois some, com a aba e o cursor como estavam

### Requirement: Filtro da lista
A tecla `f` em CODE SHALL abrir um campo que filtra, sem diferenciar maiúsculas, a lista da aba: entradas da pasta atual e caminhos dos diffs no ide, nomes das changes no spec. Enter fecha o campo e mantém o filtro em CODE; `esc` vai ao prompt e mantém o filtro. Aplicado, o filtro MUST aparecer no topo da lista. `f` reabre o campo para editar, e gravar vazio, o `×` ou trocar de aba o limpam.

#### Scenario: Filtrar changes
- **WHEN** há as changes `add-auth`, `fix-ui` e `add-log` e a pessoa filtra por `add`
- **THEN** a aba Changes mostra só `add-auth` e `add-log` e o cabeçalho da lista mostra o filtro

#### Scenario: Limpar com f
- **WHEN** o filtro `add` está aplicado, o campo fechado, e a pessoa pressiona `f`
- **THEN** o campo abre com `add` e, ao gravar vazio, a lista volta a mostrar as três changes

#### Scenario: Nada encontrado
- **WHEN** a pessoa filtra por `zzz`
- **THEN** a lista diz "nada com «zzz»", não há cursor e `l` não faz nada

#### Scenario: Aba sem lista filtrável
- **WHEN** a aba atual é Detalhe e a pessoa pressiona `f`
- **THEN** nenhum campo abre e a legenda não mostra `f`

### Requirement: Indicador de modo
O cabeçalho do painel SHALL mostrar a etiqueta `CODE` enquanto ele tem o foco e nenhuma etiqueta em NORMAL. A status line SHALL mostrar o mod em CODE (`CODE · spec`) e, num campo de texto, `INSERT · spec`. Em NORMAL a status line MUST NOT mostrar etiqueta de modo.

#### Scenario: Entrar e sair do CODE
- **WHEN** a pessoa pressiona `ctrl+x 0` e depois `esc`
- **THEN** cabeçalho e status line mostram `CODE · ide` e, depois do `esc`, nenhuma etiqueta

#### Scenario: Campo de texto
- **WHEN** a pessoa pressiona `i` na aba Git do ide em CODE
- **THEN** a status line mostra `INSERT · ide` enquanto o campo da mensagem tem o foco
