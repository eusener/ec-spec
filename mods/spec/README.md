# claude-spec

Painel lateral para o OpenSpec, nas cores comuns aos mods e com teclado modal no estilo vim, e uma extensão das skills `openspec-*`: toda change nasce com um `INTENT.md` e passa por uma revisão elephant-goldfish antes da implementação.

O nome técnico é `spec`, porque o Claude Code reserva o prefixo `claude-` para plugins da Anthropic. O cabeçalho do painel mostra `claude-spec` e a versão do `plugin.json`.

<p>
  <img src="../../docs/screenshots/spec-normal.png" alt="NORMAL, aba Changes: a change em execução, a barra de tarefas e as ações" width="420">
  <img src="../../docs/screenshots/spec-code-detail.png" alt="CODE, aba Detalhe: objetivo, tarefas e artefatos, com as teclas da aba no rodapé" width="420">
</p>

## Cores

O painel e a linha de status pintam só com os nomes de cor do tema do Claude Code (`claude`, `subtle`, `text`, `success`, `warning`, `error`) e os três acentos comuns aos mods (roxo para git, azul para dependências e links, âmbar para revisão e avisos), definidos em `hooks/ui-kit.ts`. Esse arquivo é uma cópia idêntica do que está em `claude-project-glance/mods/project-glance/hooks/ui-kit.ts`, e o `scripts/release.sh` confere a cópia antes de publicar: por isso o clone desse repositório fica ao lado do claude-spec, mesmo com o plugin project-glance desinstalado. Trocar o tema do Claude Code repinta o painel na hora.

O mod continua levando o tema do Omarchy ao Claude Code inteiro (`$.theme.set`), conferindo `theme.generation` a cada 2 segundos. Isso muda o tema global, não as cores fixas do painel.

## Painel

`/spec` abre ou fecha o painel. O `[-]` no canto do cabeçalho (ou `-` no CODE) recolhe o painel: a doca fecha, a conversa fica com a largura toda, e uma linha `── claude-spec [+] ctrl+x 9 abre` acima do prompt traz o painel de volta, com um clique ou `ctrl+x 9`, na mesma aba e com o mesmo cursor. Ele abre sozinho quando a pasta da sessão tem `openspec/` e o terminal tem 144 colunas ou mais. Atualiza a cada 8 segundos e logo depois de cada chamada de ferramenta que mexe numa change.

A primeira linha é a régua `── claude-spec v<versão> ───`, com a etiqueta `CODE` (ou `INSERT`) quando o painel tem o teclado e o botão de atualizar na ponta. Embaixo vêm as abas numeradas (`1 Changes  2 Detalhe  3 Arquivos  4 Deps`). O rodapé, preso ao fim do painel, tem uma linha só com as teclas que valem ali: em NORMAL, `ctrl+x 9 entrar · ctrl+x 5-7 abas`; em CODE, as teclas da aba, depois as comuns, e `0 ajuda` na ponta.

Quando o `openspec` falha, o painel diz o que aconteceu e o que fazer: CLI não encontrado (com o comando de instalação), `openspec list` com erro (com a primeira linha do erro) ou pasta sem OpenSpec (aí sim, `openspec init`). Listas vazias dizem por que estão vazias e mostram a tecla do próximo passo (`n nova change`).

- **Changes**: as changes ativas, a que está em execução primeiro (`●` verde e o que está sendo feito: `implementando`, `editando tasks.md`…). Cada linha mostra:
  - a barra de tarefas;
  - os chips dos artefatos (`I` de intent, `P` proposal, `S` specs, `D` design e `T` tasks: verde pronto, amarelo pronto para escrever, vermelho bloqueado);
  - o estado da revisão (`?2` são duas perguntas abertas, `?✓` revisada);
  - um cadeado quando depende de uma change ainda não concluída.

  Embaixo ficam as ações da change selecionada e o campo para propor uma nova. `f` filtra a lista pelo nome; o filtro aparece no topo (`filtro: add ×`) e sai com o `×`, gravando vazio ou trocando de aba.
- **Detalhe**: o objetivo do INTENT.md, as dependências, a barra de progresso, os artefatos com suas dependências (`tasks ⇐ specs, design`), a revisão com as perguntas abertas e as tarefas (seções concluídas ficam recolhidas). Tocar numa linha de artefato que já tem arquivo (intent, proposal, specs, design, tasks, review) abre o arquivo na aba Arquivos; `specs` com mais de uma capability abre a lista.
- **Arquivos**: os arquivos de planejamento da change selecionada, na ordem do fluxo: `INTENT.md`, `proposal.md`, cada `specs/<capability>/spec.md` (aparece como `spec · <capability>`), `design.md`, `tasks.md` e `REVIEW.md`. Só entram os que existem; links simbólicos e capabilities com nome fora de `[a-z0-9][a-z0-9._-]*` ficam de fora. Tocar num arquivo mostra o Markdown renderizado, relido do disco a cada atualização do painel. Acima de 90 000 caracteres o texto aparece cortado, com aviso, e só pode ser editado no Helix. No arquivo aberto:
  - **helix** abre o arquivo no Helix. Dentro do herdr, num pane em zoom que fecha quando o Helix sai; fora dele, no terminal padrão (`xdg-terminal-exec`). Ao sair, o painel relê o arquivo. O mesmo arquivo não abre duas vezes.
  - **editar aqui** troca a leitura por um campo com o texto. **Enter grava**: é a regra do campo de texto do Claude Code. Quebre linha como no prompt do Claude Code (`\` seguido de Enter, ou shift+Enter onde o terminal o envia). Gravar um texto igual ao do disco não grava nada; o fim de linha (CRLF só quando o arquivo inteiro usava CRLF) e a quebra final do arquivo são mantidos. Enquanto a edição está aberta, trocar de change, de arquivo ou de aba é recusado com aviso (venha de uma tecla, de um `ctrl+x` ou de um clique), e as teclas de letra vão para o campo. `esc` devolve o teclado ao prompt sem fechar a edição, e `ctrl+x 9` volta a ela com o texto. **cancelar** sai sem gravar.
  - Se o arquivo mudou no disco depois que a edição começou (o Claude escreveu nele, por exemplo), uma linha avisa, e Enter não grava: o campo fica com o seu texto e aparecem **sobrescrever** (grava o seu texto), **recarregar** (troca pelo texto do disco) e **cancelar**.
  - **reconciliar (n)** aparece, na aba Arquivos e no Detalhe, depois que um arquivo da change muda por uma edição feita pelo painel (edição rápida gravada ou Helix fechado com o texto diferente). Só quando tocado ele pede ao Claude a skill `openspec-update-change`, citando os arquivos editados, para os outros artefatos e o INTENT.md acompanharem. Cada change guarda as suas pendências.
- **Deps**: para cada change, o que ela espera (`⇐`, com o estado: arquivada, em andamento, não encontrada) e o que ela bloqueia (`⇒`). Também mostra a ordem sugerida de execução (com aviso de ciclo), as capabilities tocadas por mais de uma change (risco de conflito) e o grafo de artefatos da change selecionada.

Ações (sempre sobre a change selecionada), pelo clique ou pela tecla em CODE:

| Ação | Tecla | O que faz |
| --- | --- | --- |
| executar | `x` | pede ao Claude a skill `openspec-apply-change`; se a change depende de outra não concluída, o rótulo vira `executar? x de novo` e só o segundo `x` executa |
| revisar | `v` | pede a skill `spec:review` (revisão elephant-goldfish) |
| validar | `y` | roda `openspec validate` e mostra o resultado num aviso |
| arquivar | `z` | o rótulo vira `arquivar? z de novo`; o segundo `z` pede a skill `openspec-archive-change` |
| reconciliar | `s` | depois de editar arquivos da change pelo painel, pede a skill `openspec-update-change` citando esses arquivos |
| nova change | `n` ou `i` | vai ao campo; o texto vai para a skill `openspec-propose`, que agora começa pelo INTENT.md |

A aba Deps mostra as dependências entre changes, a ordem sugerida e os artefatos da change escolhida:

<img src="../../docs/screenshots/spec-code-deps.png" alt="Aba Deps em CODE" width="420">

Recolhido, o painel vira uma linha acima do prompt:

<img src="../../docs/screenshots/band-collapsed.png" alt="Painel recolhido numa linha acima do prompt" width="760">

## Teclado: NORMAL, CODE e INSERT

O painel funciona como o vim:

- **NORMAL**: o teclado é do prompt. As letras vão para o texto, e o painel só ouve os `ctrl+x <dígito>` abaixo.
- **CODE**: o painel tem o teclado. As teclas soltas agem nele e não vão para o prompt. `esc` volta ao NORMAL.
- **INSERT**: um campo do painel tem o teclado (nova change, filtro, edição rápida). Nenhuma tecla do mapa age. Enter confirma e volta ao CODE; `esc` vai ao prompt sem perder o texto.

O modo aparece na régua do painel, na linha de status (`CODE · spec`, `INSERT · spec`). Além disso, o painel grava o modo em `$XDG_RUNTIME_DIR/claude-mods/<sessão>/spec.mode`.

### Pelo prompt (NORMAL)

| Tecla | Faz |
| --- | --- |
| `ctrl+x 9` | abre o painel, se fechado, e entra no CODE |
| `ctrl+x 5` / `ctrl+x 6` / `ctrl+x 7` | abas Changes / Detalhe / Deps. A aba escondida troca e continua em NORMAL; a aba já à mostra entra no CODE. Com o painel numa aba escondida da doca, ele vem à frente nessa aba, em CODE |

A aba Arquivos não tem `ctrl+x`: abra pelo `3` em CODE, pelo clique na aba ou pelas linhas do Detalhe.

### No CODE

| Tecla | Faz |
| --- | --- |
| `j` / `k` | desce / sobe o cursor (dá a volta nas pontas); na aba Changes, muda a change selecionada |
| `l` | aciona a linha do cursor: abre a change no Detalhe, o artefato ou o arquivo na aba Arquivos |
| `h` | volta um nível: sai do arquivo aberto para a lista |
| `g` | vai à primeira linha; na primeira, vai à última |
| `1`–`4` | Changes, Detalhe, Arquivos, Deps (`5`–`9` não fazem nada) |
| `0` | abre e fecha a ajuda com todas as teclas, no lugar da aba |
| `-` | recolhe o painel, como o `[-]` do cabeçalho |
| `r` | atualiza |
| `f` | filtro (Changes) |
| `n` / `i` | campo de nova change (Changes; `n` também no Detalhe) |
| `i` | editar aqui (arquivo aberto) |
| `e` | abre no Helix (arquivo aberto) |
| `x` `v` `y` `z` `s` | executar, revisar, validar, arquivar, reconciliar (veja as Ações) |

O rodapé mostra só as teclas que agem na aba e na linha atuais.

A ajuda (`0`) junta as teclas comuns, as da aba e as do prompt:

<img src="../../docs/screenshots/spec-help.png" alt="Ajuda do claude-spec" width="420">

## Atalhos

Rode `scripts/install-keybindings.sh` na raiz do repositório. Ele junta os quatro `ctrl+x` de `keybindings.example.json` (`ctrl+x 5`, `ctrl+x 6`, `ctrl+x 7` e `ctrl+x 9`) ao `~/.claude/keybindings.json` sem apagar os que já existem, e avisa sem sobrescrever se uma dessas teclas já faz outra coisa.

**Por que `ctrl+x` e não `alt+<dígito>`** (desde a 0.6.0 do spec e a 0.5.0 do ide): apps que envolvem o terminal, como o herdr-app, usam `alt+<dígito>` para trocar de espaço e capturam a tecla antes do Claude Code. Quem tinha os `alt+` antigos tira com `scripts/install-keybindings.sh --prune` e roda o script de novo para juntar os `ctrl+x`.

**Mudança desde a 0.4.0**: as ações deixaram de ter `alt+` próprio e as letras mudaram para o mapa do CODE (`x` executar, `v` revisar, `z` arquivar, `j`/`k` no lugar de `i`/`k`, `r` atualizar, `n` nova change, `3` Arquivos). Os atalhos antigos ficam sem efeito. Para tirá-los do seu `keybindings.json`, rode:

```bash
scripts/install-keybindings.sh spec --prune
```

O script lista os pares que vão sair (só os que ainda apontam para a ação de antes), pergunta `s/N` (ou não pergunta, com `--yes`) e guarda uma cópia em `keybindings.json.bak`. Com o arquivo ausente, não faz nada; com JSON inválido ou só de leitura, para sem gravar.

Um mod não tem tecla própria. Por isso cada `ctrl+x <dígito>` usa uma ação do Claude Code que só faz efeito dentro de um diálogo dele: `/usage` e o seletor de modelo. Com um desses diálogos aberto, a tecla volta a fazer o papel original. Nenhum atalho ocupa um padrão do Claude Code nem os do claude-ide (`ctrl+x 0`–`4`), então os dois painéis podem ficar abertos juntos.

## Extensão das skills do OpenSpec

O mod acrescenta instruções ao texto das skills no momento em que o Claude as carrega. Os arquivos das skills não são alterados.

- **openspec-propose**: escreve o `INTENT.md` logo depois de `openspec new change`, antes de qualquer artefato. Depois de terminar os artefatos, roda `spec:review` antes de mostrar o status final.
- **openspec-apply-change**: lê o INTENT.md, avisa de perguntas bloqueantes abertas no REVIEW.md e de `depends_on` ainda não concluídos.
- **openspec-update-change**: mantém o INTENT.md coerente e registra o motivo no REVIEW.md.
- **openspec-archive-change**: leva INTENT.md e REVIEW.md junto e avisa de perguntas abertas.

Skills e agente novos:

- `/spec:intent`: cria ou atualiza `<change>/INTENT.md` com o pedido original (literal), problema, objetivo, fora de escopo, critérios de sucesso, premissas e `depends_on`.
- `/spec:review`: a revisão elephant-goldfish.
  1. Três agentes `spec:goldfish` rodam em paralelo, cada um com uma lente: intenção, lacunas e riscos, executabilidade. Começam sem contexto nenhum e só podem ler os arquivos da change.
  2. Cada goldfish devolve perguntas com severidade.
  3. A sessão principal (o elephant, que conhece a conversa e o código) responde cada pergunta, corrige os artefatos para que a resposta fique escrita e pergunta ao usuário só o que ninguém mais pode decidir.
  4. Tudo fica registrado em `<change>/REVIEW.md` como caixas `- [x]` (respondida) e `- [ ]` (aberta).
  5. Se houve pergunta bloqueante, um goldfish novo confere as respostas numa segunda rodada.

`depends_on` no INTENT.md aceita `[a, b]` ou uma lista YAML, com os nomes das changes como aparecem em `openspec list`. Uma dependência arquivada conta como satisfeita.

Requisitos: o CLI `openspec` no PATH e uma Nerd Font no terminal. Para a ação helix da aba Arquivos, o `hx` (Helix) e, para o modal em zoom, o `herdr`; sem eles, a leitura e a edição rápida continuam funcionando.
