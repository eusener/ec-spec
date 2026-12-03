# Design

## Context

A motivação está em proposal.md e os requisitos nas specs (`mod-modal-keyboard`, `mod-pane-layout`, `project-glance-band`, `change-artifact-files`). O que importa para o como:

- **Três repositórios.** `claude-project-glance/` (faixa `AbovePrompt`, ~400 linhas), `claude-ide/mods/ide/` (painel `Pane` id `PANE`, ~1500 linhas em `hooks/register.tsx`) e `claude-spec/mods/spec/` (painel, ~1850 linhas, mais as extensões de skill). A raiz OpenSpec desta change é a do claude-spec, que é também o único `allowedEditRoots`. Os outros dois repositórios são editados na implementação, cada um com o seu commit e o seu release.
- **Cores hoje.** ide e spec compartilham `hooks/omarchy-theme.ts` (cópia idêntica, "keep them equal"). Ele lê `colors.toml` do Omarchy, monta uma `Palette` (cyan, pink, green…) e chama `$.theme.set(lookOf(theme))`, que pinta o tema do Claude Code. Os painéis pintam com os hex dessa paleta (`PINK`, `CYAN`…). O glance pinta com os nomes do tema (`claude`, `subtle`, `success`, `warning`, `error`) e com três hex fixos.
- **Teclado na API de mods** (de `claude-code/index.d.ts`):
  - `Button.hotkey` aceita um dígito ou uma letra minúscula e só age com o site focado. Shift+w chega como `w`, e dois Buttons do mesmo plugin com a mesma hotkey fazem o último ganhar.
  - `Button.action` liga o Button à tecla que a pessoa associou a uma ação do engine e vale do prompt quando nenhum diálogo está aberto.
  - `Pane.isFocused` diz se o painel tem o teclado, e `$.ui.open({ focus: true })` dá o foco a ele.
  - `esc` devolve o teclado ao prompt, inclusive de dentro de um `Input`.
  - `$.ui.focus` move o anel só para Button, Input ou Select. O `ui.focus` pode ser ouvido com `{ plugin: '*' }`.
  - O `Client` com `onKey` só ganha o foco por clique.
- **Navegação hoje.** O ide já tem um cursor genérico: cada linha acionável se registra em `acts` com uma chave, e `move(±1)` e `open()` andam por elas. O spec só tem "change selecionada" (`select(±1)`) e trata as outras linhas pelo clique.

## Goals / Non-Goals

**Goals:**

- Um registro único de teclas por mod, do qual saem as hotkeys, a legenda e a ajuda, para que os três nunca divirjam.
- Um mesmo modelo de cursor nos dois painéis, para `j`/`k`/`l`/`g` valerem em qualquer aba.
- Derivar o modo do estado que o engine já sabe (`isFocused`, `ui.focus`), sem inventar estado paralelo que possa ficar errado.

**Non-Goals:**

- Abstrair os painéis numa biblioteca comum além do arquivo de tokens. O código dos painéis continua em cada repositório.
- Mudar o `omarchy-theme.ts` além de deixar de exportar os hex para os painéis. O `lookOf` e o `$.theme.set` ficam como estão.
- Suporte a teclas com shift, símbolos ou sequências (`gg`, `dd`): a API não entrega.

## Decisions

### 1. Arquivo comum `ui-kit.ts`, origem no glance

O `hooks/ui-kit.ts` exporta:

- `TONE`: os papéis com os seus nomes de cor (`brand: 'claude'`, `dim: 'subtle'`, `ok: 'success'`, `warn: 'warning'`, `bad: 'error'`, `git: '#c084fc'`, `link: '#60a5fa'`, `note: '#f59e0b'`, `fg: 'text'`, `onBrand: 'inverseText'`);
- `ICON`: os glifos Nerd Font usados por mais de um mod: `refresh`, `check`, `dot`, `warn`, `spin`, `folder`, `file`, `git`, `plus`, `back`, `edit`, `cross`, `lock`, `link`, mais os do glance (`◆ ± ◈ ◔ ⌂`). Os específicos de cada mod (`logo`, que é a marca de cada um, `archive`, `review`, `intent`, `trees`, `diff`…) ficam no `register.tsx` dele;
- helpers de desenho puros, que devolvem pedaços de texto com estilo (`Seg`) para cada mod desenhar com o seu `Text`: `rule(label, version, width, reserve)`, `chip(text)`, `tabLabel(n, label, isActive)` e `segWidth`.

O arquivo nasce em `claude-project-glance/hooks/ui-kit.ts` e é copiado, byte a byte, para `mods/ide/hooks/` e `mods/spec/hooks/`, com o cabeçalho "origem: claude-project-glance; não edite aqui". `scripts/release.sh` do ide e do spec compara a cópia com `../claude-project-glance/hooks/ui-kit.ts` (o caminho irmão em `~/Projects/claude-mods/`). Se o arquivo de origem não existir, o release só avisa.

- *Alternativa:* um pacote npm comum. Recusada: os mods são carregados como pasta, sem build nem dependências, e o padrão da cópia idêntica já existe (`omarchy-theme.ts`, `make-colors.js`).
- *Alternativa:* nomes de cor só do tema, sem os hex. Recusada: o glance usa os três hex, e o tema não tem roxo, azul e âmbar com esses papéis (`merged` existe, mas muda por tema).

### 2. Painéis pintam com `TONE`; o tema global fica com `omarchy-theme.ts`

Os painéis deixam de chamar `seatPalette` para pintar e usam `TONE`. O `followTheme` continua a cada 2 s, chamando `$.theme.set` como hoje. Assim o tema do Claude Code ainda segue o Omarchy, e os nomes de cor do painel acompanham por tabela. `usePalette`/`Palette` saem dos `register.tsx`. `FILE_ICONS` do ide passa a apontar para os papéis de `TONE` em vez de `PaletteName`.

### 3. Registro de teclas por mod (`keymap`)

Cada `register.tsx` declara uma tabela única:

```ts
type KeyDef = {
  id: string              // 'down', 'commit', ...
  hotkey?: string         // letra ou dígito no CODE
  chord?: string          // só os alt+ mínimos: '0'..'9'
  action?: string         // ação do engine ligada ao chord
  label: string           // 'commit'
  group: 'comum' | 'aba' | 'entrada'
  when: (ctx) => boolean  // vale na aba/linha/estado atuais?
  press: (ctx) => unknown
}
```

A partir dela:

- a legenda desenha só as entradas com `when(ctx)` verdadeiro, as `aba` antes das `comum`, numa linha só;
- a ajuda (`0`) desenha todas, agrupadas;
- as hotkeys moram nos próprios Buttons da legenda, e só ficam armadas no CODE. Armado, um Button ganha do engine o prefixo `<tecla>: ` (é o `5:` do print original), então o texto do botão omite a tecla. Nas abas, o número aparece como `1 Changes` em NORMAL e como `1: Changes` (desenhado pelo engine) em CODE;
- em CODE, toda letra e dígito que nem a legenda, nem o cabeçalho (`r`, `1`–`4`), nem a ajuda (`0`) arma ganha um Button sem ação numa caixa de largura 0 no rodapé (as "armadilhas"). A 6.1 mostrou que o engine entrega ao prompt uma tecla que nenhum Button do painel arma e devolve o teclado ao prompt. Com as armadilhas, uma tecla sem sentido na aba (ou `5`–`9`) não faz nada e o painel continua em CODE. É a única exceção à regra de não ter Buttons invisíveis, decidida pelo usuário em 2026-12-02. Cada tecla é armada uma vez só, porque com duas hotkeys iguais no mesmo plugin vale a última desenhada. A tarefa 1.2 confirmou que um Button cortado pelo `overflow="hidden"` continua armando a sua hotkey, então uma entrada que não coube na largura continua funcionando. As entradas que valem mas não cabem continuam desenhadas na linha, cortadas.

As teclas que tocam numa linha específica (merge, conflito, artefato do Detalhe) continuam sem letra: chega-se a elas pelo cursor e por `l`.

**Quando cada tecla vale (`when`), por aba.** Fora da célula marcada a tecla não age e não aparece na legenda. `j k l h g 1-4 0 r` valem em todas as abas e não estão repetidas abaixo.

| Aba | `f` | `i` | `n` | `e` | `z` | próprias |
| --- | --- | --- | --- | --- | --- | --- |
| ide · Arquivos | filtra entradas da pasta atual (não recursivo) | — | — | Helix no arquivo do cursor | — | — |
| ide · Diffs (lista) | filtra pelo caminho | — | — | Helix no arquivo do cursor | — | — |
| ide · Diffs (diff aberto) | — | — | — | Helix no arquivo do diff | — | — |
| ide · Trees | — | campo nova worktree | campo nova worktree | — | remover a worktree do cursor (não a principal) | — |
| ide · Git | — | campo da mensagem | — | — | abortar, só com operação interrompida | `a u m c s t p`; `o` só com operação interrompida |
| spec · Changes | filtra changes pelo nome | campo nova change | campo nova change | — | arquivar a selecionada | `x v y`; `s` só com reconciliação pendente |
| spec · Detalhe | — | — | campo nova change | — | — | `x v y`; `s` só com reconciliação pendente |
| spec · Arquivos (lista) | — | — | — | — | — | `s` só com reconciliação pendente |
| spec · Arquivos (arquivo aberto) | — | editar aqui | — | Helix | — | `s` só com reconciliação pendente |
| spec · Deps | — | — | — | — | — | — |

`n` e `i` apontam o mesmo campo onde os dois aparecem. Isso é intencional: `n` é "criar" e `i` é "ir ao campo", e quem vem do vim tenta os dois.

**Ações de dois toques (lista fechada).** O primeiro toque troca o rótulo da linha ou do botão para `<ação>? <tecla> de novo`; o segundo, com a mesma tecla, confirma. Mover o cursor, trocar de aba ou sair do CODE cancela.

| Ação | Tecla | Onde |
| --- | --- | --- |
| arquivar change | `z`, `z` | spec |
| executar change com dependência pendente | `x`, `x` | spec (sem dependência pendente, `x` executa de primeira) |
| abortar operação git | `z`, `z` | ide · Git |
| remover worktree | `z`, `z` | ide · Trees |
| merge de um branch | `l`, `l` na linha do branch | ide · Git |
| `nosso` / `deles` num conflito | `l`, `l` na linha do botão | ide · Git |

Pelo clique, valem os mesmos dois toques, como hoje (`armed`).

**Mapa final** (CODE):

| Tecla | Comum | ide | spec |
| --- | --- | --- | --- |
| `j` / `k` | desce / sobe o cursor | | |
| `l` | aciona a linha | | |
| `h` | volta um nível | pasta acima, sai do diff | sai do arquivo aberto, volta para a lista |
| `g` | topo ↔ fim | | |
| `1`–`4` | aba da posição | Arquivos, Diffs, Trees, Git | Changes, Detalhe, Arquivos, Deps |
| `0` | ajuda | | |
| `f` | filtro | Arquivos, Diffs | Changes |
| `r` | atualiza | | |
| `i` | campo de texto da aba | Git: mensagem; Trees: nova worktree | Changes: nova change; Arquivos: editar aqui |
| `n` | item novo | Trees: nova worktree | nova change |
| `e` | Helix | Diffs: arquivo do diff; Arquivos: arquivo do cursor | Arquivos: arquivo aberto |
| `z` | destrutiva, dois toques | Git: abortar operação; Trees: remover a worktree do cursor | arquivar |
| | | Git: `a` stage tudo · `u` unstage tudo · `m` gera mensagem · `c` commit · `s` push · `t` fetch · `p` pull · `o` continuar | `x` executar · `v` revisar · `y` validar · `s` reconciliar |

Prompt (`alt+`), mapeamento fixo:

| Mod | Entrar no CODE | Abas |
| --- | --- | --- |
| ide | `alt+0` (`diff:previousSource`) | `alt+1` Arquivos · `alt+2` Diffs · `alt+3` Trees · `alt+4` Git |
| spec | `alt+9` (`modelPicker:increaseEffort`) | `alt+5` Changes · `alt+6` Detalhe · `alt+7` Deps (Arquivos não tem `alt+`, como hoje) |

As ações do engine continuam as de hoje: ide `alt+1`–`4` → `app:toggleDiffNoiseFilter`, `app:toggleDiffPreSession`, `app:cycleDiffBase`, `app:toggleReplTab`; spec `alt+5`–`7` → `settings:periodDay`, `settings:periodWeek`, `settings:sortByTokens`. São esses os pares que os `keybindings.example.json` mantêm. As teclas `5`–`9` no CODE não fazem nada nos dois painéis, que têm quatro abas.

Regra do `alt+<aba>`: se a aba **não** está à mostra, troca para ela e mantém o modo atual (em NORMAL, continua em NORMAL); se a aba **já** está à mostra, põe o painel em CODE. É o comportamento de hoje. As ações do engine que cada um usa continuam as mesmas de hoje (`diff:previousSource`, `app:toggleDiffNoiseFilter`… e `modelPicker:increaseEffort`, `settings:periodDay`…), para não mexer em bindings que as pessoas já têm.

- *Alternativa:* manter as letras atuais. Recusada na entrevista ("Vim padrão unificado").
- *Por que `i` e `n` coexistem:* `n` cria (vai ao campo de criação e, no spec, também é a tecla da nova change); `i` vai ao campo da aba, que pode ser de edição. Nas abas em que os dois apontam o mesmo campo, os dois funcionam.

### 4. Cursor genérico nos dois painéis

O modelo `acts` do ide é generalizado e copiado para o spec: cada linha acionável se registra com uma chave e um `press`, e `View.cursor` guarda a chave. Na aba Changes do spec, a chave da linha é a change, e mover o cursor também muda `selected`, mantendo o comportamento atual de "change selecionada". `g` olha se o cursor está no primeiro item: se estiver, vai ao último; senão, vai ao primeiro. Depois de mover, `$.ui.scroll({ to: { key } })`, como o ide já faz.

### 5. Modo derivado do engine

- **CODE ou NORMAL**: o render do Pane desenha a partir de `e.props.isFocused`, mas não grava nada: a API recusa `state.set` durante um `ui.render` ("drawing is pure", visto na implementação). Quem grava o átomo `mode` (`'normal' | 'code' | 'insert'`) é `syncMode`, que lê `$.ui.panes()` (campo `isFocused`). Ela roda num relógio de 1 s (o `esc` não gera evento), logo depois de cada ação do próprio painel que mexe no foco (entrar, ir a um campo, voltar dele) e no hook `ui.focus`. A status line lê o átomo. Ao sair do CODE, `syncMode` também cancela o segundo toque pendente, fecha a ajuda e fecha o campo do filtro.
- **INSERT**: o `$.ui.focus` do próprio plugin não gera evento `ui.focus` (verificado na 1.2). Por isso, o mod grava `insert` quando ele mesmo põe o anel num campo (`i`, `n`, `f`) e `code` quando sai dele pelo Enter (submit seguido de `$.ui.focus` num Button). O hook `ui.focus` do próprio mod cobre só os movimentos da pessoa (Tab, clique): `element` igual à chave de um campo conhecido grava `insert`, e qualquer outro grava `code`. Quando o render tem `isFocused` falso, grava `normal`.
- **Chip do glance**: o glance não vê os panes de outros plugins, então cada mod publica o seu modo num arquivo pequeno, e o glance o lê.
  - Caminho: `${XDG_RUNTIME_DIR:-/tmp}/claude-mods/<session-id>/<mod>.mode`, com `<session-id>` vindo de `$.session.id()`. Os três mods estão na mesma sessão, então chegam ao mesmo diretório.
  - Conteúdo: uma linha JSON `{"mode":"normal|code|insert","at":<epoch ms>}`.
  - Escrita: o mod grava a cada mudança de modo, grava `normal` no `session.start` e grava `normal` no `session.end`. A API de `fs` não tem remoção, e `normal` é lido como "sem chip", o mesmo efeito de apagar. Em `code` ou `insert`, também regrava `at` a cada 20 s (`$.clock.every`), como sinal de vida. Um crash deixa o arquivo parar de ser renovado e, em 60 s, ele deixa de contar. Um `/reload-plugins` reroda o `session.start` (verificado na 1.3), que regrava `normal`, e o relógio de 1 s corrige o modo em seguida.
  - Leitura: o glance lê os dois arquivos da sua sessão a cada 2 s (um relógio próprio, separado da coleta de 20 s; são dois arquivos minúsculos, como o `theme.generation` que ide e spec já leem a cada 2 s), a cada `ui.focus` de outro plugin (hook com `{ plugin: '*' }`, como gatilho extra) e no `turn.complete`. Ele só reescreve o átomo quando o resultado muda. Arquivo ou diretório ausente, JSON inválido ou `at` de mais de 60 s conta como `normal`. Com mais de um mod fora de `normal`, vale o de `at` mais recente. O chip mostra o modo como está no arquivo: `CODE · spec` ou `INSERT · spec`.
  - O arquivo é o caminho principal, e não uma reserva. A tarefa 1.2 confirmou que nem o `esc` nem o `open({ focus })` geram `ui.focus`, só os movimentos da pessoa (Tab, clique) geram. O chip acompanha a entrada e a saída do CODE em até 2 s.
  - *Alternativa:* só `ui.focus`. Recusada: o comportamento no `esc` não é garantido pela API.

### 6. Cabeçalho, abas e rodapé

- **Cabeçalho**, uma linha: `rule(TITLE, version, width - extras)` + `chip('CODE')` quando focado + o Button de atualizar (`r`). A linha de pasta e branch do ide sai; o glance já mostra.
- **Abas**, uma linha: `tabLabel(n, label)`. A ativa usa `TONE.onBrand` sobre `TONE.brand`.
- **Rodapé**: régua `subtle` + uma linha de teclas, presa ao fim como hoje (`position="absolute"` com `offset + bodyRows - footerRows`). `footerRows` passa a ser sempre 2.
- **Ajuda**: substitui o corpo da aba enquanto `View.help` é verdadeiro. Não é um diálogo.

### 7. Filtro

`View.filter: string` e `View.isFiltering: boolean`.

- `f` abre um `Input` no topo da lista com o filtro atual e põe o foco nele (INSERT). Cada edição filtra por `includes`, sem diferenciar maiúsculas, no nome. Em Arquivos, só as entradas da pasta atual; em Diffs, o caminho; em Changes, o nome da change.
- **Enter** fecha o campo, mantém o filtro e devolve o anel ao painel (`$.ui.focus` na primeira linha filtrada): continua em CODE.
- **esc** devolve o teclado ao prompt (comportamento do engine). O filtro digitado continua aplicado e o campo fecha no próximo render.
- Com o filtro aplicado e o campo fechado, a lista mostra `filtro: add ×` no topo. `f` reabre o campo com o filtro atual para editar. Gravar texto vazio limpa o filtro, e o `×` limpa pelo clique.
- Trocar de aba ou de pasta limpa o filtro.
- Só as linhas filtradas se registram no cursor. Se o cursor estava numa linha que sumiu, ele vai para a primeira visível. Lista vazia: "nada com «add»", sem cursor, e `l` não faz nada.

### 8. Erros classificados

`run()` passa a devolver `{ ok, code, stdout, stderr, missing }`, e `missing` é verdadeiro quando o executável não existe. O spec classifica:

- `missing` → "CLI `openspec` não encontrado" + "instale com `npm i -g @fission-ai/openspec` ou confira o PATH";
- código diferente de zero → "`openspec list` falhou" + a primeira linha não vazia do stderr (cortada em 200 caracteres) + "confira a instalação do CLI";
- `root: null` → "esta pasta não usa OpenSpec" + "`openspec init`".

O ide faz o mesmo para `git` (ausente, ou fora de um repositório). Os textos são do painel e seguem a skill `design:ux-copy`.

### 9. Status line e duplicação

- **ide**: a status line perde branch, limpo, staged e ↑↓ e passa a mostrar só `CODE · ide` / `INSERT · ide` quando for o caso. Fora isso, não desenha nada.
- **spec**: mantém a change em execução e as perguntas abertas (dados que só ele tem), em `TONE`, e acrescenta o modo.
- **glance**: não muda o que mostra, só ganha o chip.

### 10. Atalhos antigos

Os `keybindings.example.json` ficam só com os `alt+` mínimos. O `install-keybindings.sh` do spec ganha `--prune`, e um script igual é criado no ide, que hoje não tem um. Esse script é necessário por causa do BREAKING: sem ele, a pessoa fica com bindings órfãos.

Pares que o `--prune` remove (contexto `Global`, tecla e ação exatas de hoje):

| Mod | Tecla → ação |
| --- | --- |
| spec | `alt+i` → `settings:search` · `alt+k` → `settings:retry` · `alt+x` → `plugin:install` · `alt+v` → `plugin:favorite` · `alt+z` → `plugin:toggle` · `alt+q` → `modelPicker:thisSessionOnly` · `alt+8` → `modelPicker:decreaseEffort` |
| ide | `alt+l` → `diff:nextSource` · `alt+h` → `diff:back` · `alt+r` → `help:dismiss` · `alt+e` → `diff:nextFile` · `alt+n` → `diff:previousFile` · `alt+a` → `historySearch:next` · `alt+u` → `diff:dismiss` · `alt+m` → `theme:editCustom` · `alt+g` → `transcript:toggleShowAll` · `alt+c` → `historySearch:cycleScope` · `alt+s` → `theme:toggleSyntaxHighlighting` |

Regras do script:

- Só remove um par se a tecla ainda aponta para aquela ação.
- Não dá para saber se foi o mod ou a pessoa que pôs um par idêntico, então o script lista o que vai remover e pede `s/N` antes de gravar. Com `--yes`, não pergunta.
- Antes de gravar, copia o arquivo para `keybindings.json.bak`.
- Sem `keybindings.json`: não faz nada. JSON inválido ou arquivo só de leitura: para sem gravar, com mensagem.
- Na instalação (sem `--prune`), avisa sem sobrescrever quando uma tecla mínima (`alt+0`–`9`) já aponta para outra ação.

## Risks / Trade-offs

- [O `esc` num `Input` devolve o teclado ao prompt, e não ao painel; o vim volta ao normal] → A spec assume esse comportamento. Para voltar ao campo, basta o `alt+` de entrada e depois `i`. O texto pendente continua visível no campo, no painel. A legenda em NORMAL não muda: é sempre o texto exato da spec.
- [Verificado na 1.2: `esc` e `open({ focus })` não geram `ui.focus`] → O chip lê o arquivo de modo a cada 2 s (decisão 5). O painel e a status line mostram a mudança na hora, pelo `isFocused` do render.
- [A hotkey de um Button cortado pelo `overflow`] → Verificado na 1.2: continua armada. Os Buttons invisíveis saíram do plano.
- [Dois mods com a mesma hotkey] → Verificado na 1.2: com dois painéis de plugins diferentes abertos, ambos com `j`, a tecla age só no painel focado. As letras repetidas entre ide e spec não colidem.
- [Quem usava os `alt+` antigos perde o atalho de repente] → Está marcado como BREAKING no proposal, a mudança de letras aparece numa linha do README e no `--prune`, e as letras novas aparecem na legenda contextual, então dá para descobrir sem a documentação.
- [As cópias do `ui-kit.ts` divergem] → Verificação no release (decisão 1).
- [`inverseText` sobre `claude` pode ter pouco contraste em algum tema] → Os temas do Claude Code já garantem esse par (é o que o engine usa nos seus próprios destaques). A verificação manual roda em um tema claro e em um escuro.

## Migration Plan

1. glance: cria o `ui-kit.ts`, o hook de `ui.focus` e o chip; faz o release.
2. spec (0.3.0 → 0.4.0): copia o `ui-kit.ts`, troca as cores, o cabeçalho, as abas, o rodapé, o keymap, o cursor, o modo, o filtro, os erros e a status line; atualiza `keybindings.example.json`, `install-keybindings.sh`, o README e os testes; faz o release (minor, com BREAKING no corpo).
3. ide (0.2.0 → 0.3.0): o mesmo conjunto, mais a remoção do git da status line e do cabeçalho e o novo `install-keybindings.sh`; faz o release (minor).
4. Na máquina: `install-keybindings.sh --prune` nos dois e `/reload-plugins`.

Rollback: cada mod volta à tag anterior (`spec-v0.3.0`, `ide-v0.2.0`, glance `0.1.0`) com `claude plugin update`. Os bindings antigos que saíram com `--prune` voltam rodando o `install-keybindings.sh` da versão anterior.

### Repositórios fora da raiz OpenSpec

A change mora em claude-spec, mas as tarefas 2.x e 5.x editam `claude-project-glance/` e `claude-ide/`, que o usuário incluiu no escopo (INTENT.md). A implementação roda a partir de `~/Projects/claude-mods/`, ou com os dois diretórios irmãos adicionados à sessão (`/add-dir`), e cada repositório recebe o seu próprio commit. Se a edição de um deles for recusada, a tarefa fica aberta e o usuário é avisado: o trabalho não segue com o mod pela metade.

Ordem segura de release: glance primeiro. Sem os parceiros publicando arquivos de modo, o chip simplesmente não aparece, então um glance novo com spec e ide antigos fica igual ao de hoje.

## Verificações da API (tarefas 1.2 e 1.3, 2026-12-02)

Feitas com dois mods de sonda (`probea`, `probeb`), numa sessão real do Claude Code 2.1.334 dentro do tmux:

- **(a)** `esc` no painel ou num `Input` devolve o teclado ao prompt e **não** gera `ui.focus`. O `open({ focus: true })` e o `$.ui.focus` do próprio plugin também não. Só os movimentos da pessoa geram o evento, com `origin.kind: 'person'`: Tab para uma parada do engine dá um `element` ausente. O render seguinte traz `isFocused` atualizado.
- **(b)** Depois do `esc` num `Input` com texto, o `open({ focus: true })` volta ao painel com o texto no campo e o átomo intacto.
- **(c)** Enter no `Input` (submit) seguido de `$.ui.focus` num Button mantém o painel focado, e as hotkeys continuam agindo. O campo se esvazia depois do submit.
- **(d)** `$.session.id()` devolve o mesmo id nos dois plugins. `session.end` é emitido no `/exit`. O `/reload-plugins` executa o `session.start` de novo.
- **1.3** Um Button dentro de uma `Box` com `width={1}` e `overflow="hidden"` continua armando a sua hotkey. Dois painéis de plugins diferentes com a mesma hotkey (`j`) não se anulam: age o painel focado.

## Mudanças depois da implementação (2026-12-02)

- **Atalhos `ctrl+x <dígito>` no lugar de `alt+<dígito>`**: o herdr-app captura `alt+1`–`9` para trocar de espaço antes de a tecla chegar ao Claude Code. Os pares viraram `ctrl+x 0`–`4` (ide) e `ctrl+x 5`–`7`, `ctrl+x 9` (spec); `install-keybindings.sh --prune` tira os `alt+` antigos.
- **Aba escondida da doca**: um painel escondido não desenha Button, então o atalho não chegava a ele. Cada mod desenha na faixa acima do prompt um Button invisível com as mesmas ações; o do painel à mostra tem prioridade. O atalho traz o painel à frente em CODE (só um open com foco mostra uma aba escondida).
- **Recolher (`[-]` / `-`)**: o Claude Code não estreita a doca a pedido do mod (uma largura guardada vence o `columns`), e a status line não aceita Button. Por isso recolher fecha o painel e deixa na faixa acima do prompt uma linha `── <mod> [+] ctrl+x <dígito> abre`, que reabre o painel no mesmo estado.
- **Legenda**: uma tecla que não cabe some inteira (`flexWrap` numa linha de altura 1).
