# claude-spec

Painel lateral para o OpenSpec, nas cores do tema do Omarchy, e uma extensão das skills `openspec-*`: toda change nasce com um `INTENT.md` e passa por uma revisão elephant-goldfish antes da implementação.

O nome técnico é `spec`, porque o Claude Code reserva o prefixo `claude-` para plugins da Anthropic. O cabeçalho do painel mostra `claude-spec` e a versão do `plugin.json`.

## Cores

As cores seguem o tema do Omarchy em uso, lidas de `~/.local/state/omarchy/current/theme/colors.toml`. O mod confere `theme.generation` a cada 2 segundos, então trocar de tema repinta o painel e a linha de status sem reiniciar a sessão. Fora do Omarchy (ou com um tema sem `background` e `foreground`), fica a paleta neon.

## Painel

`/spec` abre ou fecha o painel. Ele abre sozinho quando a pasta da sessão tem `openspec/` e o terminal tem 144 colunas ou mais. Atualiza a cada 8 segundos e logo depois de cada chamada de ferramenta que mexe numa change.

- **Changes**: as changes ativas, a que está em execução primeiro (`●` verde e o que está sendo feito: `implementando`, `editando tasks.md`…). Cada linha mostra:
  - a barra de tarefas;
  - os chips dos artefatos (`I` de intent, `P` proposal, `S` specs, `D` design e `T` tasks: verde pronto, amarelo pronto para escrever, vermelho bloqueado);
  - o estado da revisão (`?2` são duas perguntas abertas, `?✓` revisada);
  - um cadeado quando depende de uma change ainda não concluída.

  Embaixo ficam as ações da change selecionada e o campo para propor uma nova.
- **Detalhe**: o objetivo do INTENT.md, as dependências, a barra de progresso, os artefatos com suas dependências (`tasks ⇐ specs, design`), a revisão com as perguntas abertas e as tarefas (seções concluídas ficam recolhidas). Tocar numa linha de artefato que já tem arquivo (intent, proposal, specs, design, tasks, review) abre o arquivo na aba Arquivos; `specs` com mais de uma capability abre a lista.
- **Arquivos**: os arquivos de planejamento da change selecionada, na ordem do fluxo: `INTENT.md`, `proposal.md`, cada `specs/<capability>/spec.md` (aparece como `spec · <capability>`), `design.md`, `tasks.md` e `REVIEW.md`. Só entram os que existem; links simbólicos e capabilities com nome fora de `[a-z0-9][a-z0-9._-]*` ficam de fora. Tocar num arquivo mostra o Markdown renderizado, relido do disco a cada atualização do painel. Acima de 90 000 caracteres o texto aparece cortado, com aviso, e só pode ser editado no Helix. No arquivo aberto:
  - **helix** abre o arquivo no Helix. Dentro do herdr, num pane em zoom que fecha quando o Helix sai; fora dele, no terminal padrão (`xdg-terminal-exec`). Ao sair, o painel relê o arquivo. O mesmo arquivo não abre duas vezes.
  - **editar aqui** troca a leitura por um campo com o texto. **Enter grava**: é a regra do campo de texto do Claude Code. Quebre linha como no prompt do Claude Code (`\` seguido de Enter, ou shift+Enter onde o terminal o envia). Gravar um texto igual ao do disco não grava nada; o fim de linha (CRLF só quando o arquivo inteiro usava CRLF) e a quebra final do arquivo são mantidos. Enquanto a edição está aberta, trocar de change, de arquivo ou de aba é recusado com aviso, e as teclas de letra vão para o campo; **cancelar** sai sem gravar.
  - Se o arquivo mudou no disco depois que a edição começou (o Claude escreveu nele, por exemplo), uma linha avisa, e Enter não grava: o campo fica com o seu texto e aparecem **sobrescrever** (grava o seu texto), **recarregar** (troca pelo texto do disco) e **cancelar**.
  - **reconciliar (n)** aparece, na aba Arquivos e no Detalhe, depois que um arquivo da change muda por uma edição feita pelo painel (edição rápida gravada ou Helix fechado com o texto diferente). Só quando tocado ele pede ao Claude a skill `openspec-update-change`, citando os arquivos editados, para os outros artefatos e o INTENT.md acompanharem. Cada change guarda as suas pendências.
- **Deps**: para cada change, o que ela espera (`⇐`, com o estado: arquivada, em andamento, não encontrada) e o que ela bloqueia (`⇒`). Também mostra a ordem sugerida de execução (com aviso de ciclo), as capabilities tocadas por mais de uma change (risco de conflito) e o grafo de artefatos da change selecionada.

Ações (sempre sobre a change selecionada):

| Ação | O que faz |
| --- | --- |
| executar | pede ao Claude a skill `openspec-apply-change`; se a change depende de outra não concluída, pede um segundo toque |
| revisar | pede a skill `spec:review` (revisão elephant-goldfish) |
| validar | roda `openspec validate` e mostra o resultado num aviso |
| arquivar | pede um segundo toque e então a skill `openspec-archive-change` |
| reconciliar | depois de editar arquivos da change pelo painel, pede a skill `openspec-update-change` citando esses arquivos |
| nova change | o texto do campo vai para a skill `openspec-propose`, que agora começa pelo INTENT.md |

## Atalhos

Rode `scripts/install-keybindings.sh` na raiz do repositório. Ele junta os bindings de `keybindings.example.json` ao `~/.claude/keybindings.json` sem apagar os que já existem. Os atalhos valem direto do prompt:

| Tecla | Faz |
| --- | --- |
| `alt+5` / `alt+6` / `alt+7` | abas Changes / Detalhe / Deps (de novo na aba aberta: dá o foco ao painel) |
| `a` (com o foco no painel) | aba Arquivos; ela não tem `alt+` próprio, e também abre pelo clique na aba ou pelas linhas do Detalhe |
| `alt+i` / `alt+k` | sobe / desce a change selecionada |
| `alt+x` | executar |
| `alt+v` | revisar (elephant-goldfish) |
| `alt+z` | arquivar (duas vezes) |
| `alt+8` | vai ao campo de nova change |
| `alt+q` | atualiza |
| `alt+9` | dá o foco do teclado ao painel; `esc` devolve |

Com o foco no painel, as mesmas teclas funcionam sem o alt (`5` `6` `7` `i` `k` `x` `v` `z` `q`, `n` para nova change e `a` para Arquivos). Durante a edição rápida de um arquivo essas teclas ficam desligadas, para irem ao campo.

Um mod não tem tecla própria. Por isso cada atalho usa uma ação do Claude Code que só faz efeito dentro de um diálogo dele: `/usage`, `/plugin` e o seletor de modelo. Com um desses diálogos aberto, a tecla volta a fazer o papel original. Nenhum atalho ocupa um padrão do Claude Code (`alt+j`, `alt+o`, `alt+p`, `alt+t` e `alt+w` continuam iguais) nem os do claude-ide, então os dois painéis podem ficar abertos juntos.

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
