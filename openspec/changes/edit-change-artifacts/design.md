# Design

## Context

Tudo do mod está em `mods/spec/hooks/register.tsx`: um `refresh()` que roda `openspec list/status --json` a cada 8 s (e depois de cada tool call que toca uma change) e grava no átomo `project`; um handler `ui.render` do `Pane` que desenha as abas a partir dos átomos `view`, `project`, `activity` e `theme`. O desenho só refaz quando um átomo muda, então qualquer conteúdo que precise acompanhar o disco tem de passar por um átomo.

O engine oferece o que a mudança precisa: `Markdown` (até 100 000 caracteres por desenho), `Input` com `rows` ≥ 2 e `value` inicial, `$.fs.read/write/stat`, `$.process.run/spawn` e `$.env.get`. O mod irmão claude-ide já abre arquivos no Helix como modal do herdr (`openHelix`), com `xdg-terminal-exec` de reserva. Requisitos: ver `specs/change-artifact-files/spec.md`.

## Goals / Non-Goals

**Goals:**
- Reaproveitar o padrão do claude-ide para o Helix, sem criar dependência entre os dois plugins.
- Manter o conteúdo exibido coerente com o disco sem leitura a cada desenho.
- Nunca gravar fora da pasta da change selecionada.

**Non-Goals:**
- Compartilhar código entre claude-ide e claude-spec (pacote comum): fica para depois, se um terceiro mod precisar.
- Diff ou histórico de edições; o git já cobre.

## Decisions

### 1. Lista de arquivos calculada no `refresh`
`Change` ganha `files: string[]`, caminhos relativos à pasta da change (`INTENT.md`, `proposal.md`, `specs/<cap>/spec.md`…), na ordem da spec. A fonte é uma só: `$.fs.list(<changeRoot>)` e `$.fs.list(<changeRoot>/specs)`, que dão nome, tipo e `isLink`, passados à função pura `planningFiles`. O campo `capabilities` (usado pela aba Deps) continua vindo de `existingOutputPaths`, sem mudança. A forma do átomo `project` sobe para `project-2`.
*Alternativa*: listar a pasta no desenho. Rejeitada: o desenho não refaz sozinho quando o disco muda.

### 2. Átomo novo `doc` para o arquivo aberto
`doc = { change, file, text, hash, missing }`. É preenchido ao abrir um arquivo e relido em cada `refresh()`, gravando só quando `hash` muda (mesma regra do `project`). O hash é um djb2 do texto, barato e suficiente para detectar mudança. `doc.text` guarda sempre o texto **inteiro**; só o desenho corta em 90 000 caracteres (limite do `Markdown` é 100 000), com aviso "abra no helix". Acima do limite, o botão "editar aqui" não é desenhado, então nunca se grava um texto cortado.
*Alternativa*: guardar o texto no `view`. Rejeitada: misturar conteúdo grande com o estado de navegação faz cada troca de seleção regravar o texto.

### 3. Estado de navegação no `view` (forma `view-2`)
`Tab` ganha `files`. `View` ganha:
- `file`: arquivo aberto (`''` = lista);
- `editing`: edição rápida em curso;
- `editBase`: hash do disco quando a edição começou;
- `editConflict`: a última gravação foi recusada (desenha "sobrescrever"/"recarregar");
- `draft`: o texto que o campo mostra. Ao começar a edição recebe `doc.text`, e na recusa recebe o texto digitado. O `Input` desenha sempre `value = draft`, nunca `doc.text`, para que um `refresh` no meio da edição não troque o texto debaixo dos dedos da pessoa. O `onInput` não grava no átomo, o que evita redesenho a cada tecla;
- `reconcile`: `Record<change, string[]>`, os arquivos editados de cada change ainda não reconciliados, sem repetição (editar o mesmo arquivo duas vezes o cita uma vez). O `refresh` apaga as chaves de changes que deixaram de estar ativas.

A aba Arquivos aparece entre Detalhe e Deps. `alt+5/6/7` continuam como estão.

Enquanto `editing` for verdadeiro, `select`, `setTab` e a abertura de outro arquivo são recusados com toast ("grave ou cancele a edição"), e os `Button`s do painel são desenhados sem `hotkey`, para que letras como `a`, `i` e `k` cheguem ao campo. Os chords `alt+…` continuam chegando e esbarram na mesma recusa. Os botões da própria edição (`edit-cancel`, `edit-overwrite`, `edit-reload`) não são bloqueados: são acionáveis por clique e pelo anel de foco (↓ a partir da última linha do campo leva a eles, e Enter os aciona).

### 4. Guarda de caminho
Toda leitura, gravação e abertura no Helix passa por uma função que só aceita `file` contido em `current.files` e monta o caminho absoluto a partir de `current.root`. Qualquer outro valor (estado velho depois de arquivar, por exemplo) volta para a lista. Assim, `../` ou caminhos de `openspec/specs/` nunca chegam a `$.fs.write`. Na montagem de `files`, capabilities com nome fora de `^[a-z0-9][a-z0-9._-]*$` e entradas com `isLink` (via `$.fs.list` da pasta `specs/` e da raiz da change) ficam de fora: um link simbólico não leva a gravação para fora da pasta.

### 5. Edição rápida com verificação otimista
"editar aqui" grava `editing = true`, `editBase = doc.hash` e `draft = doc.text`, e desenha um `Input` (`key="edit-file"`) com `rows` igual às linhas livres do pane (mínimo 6) e `value = draft`. Enter grava. Isso é regra do `Input` do engine e não dá para trocar; a quebra de linha é digitada como no prompt do Claude Code (o README diz quais teclas, conferidas na verificação 6.2). No `onSubmit(value)`:
1. Normaliza: o `draft` entregue ao campo nunca tem `\r`. Se **toda** quebra do original era CRLF, troca `\n` por `\r\n` na gravação; um original misto ou só LF é gravado em LF. Se o original terminava em quebra de linha e o novo não, acrescenta uma; apagar de propósito a quebra final não é suportado pela edição rápida (use o Helix).
2. Relê o arquivo. Se o hash mudou desde `editBase`, recusa: toast "mudou no disco", `draft = value`, `editConflict = true`, nada gravado.
3. Se o texto normalizado é igual, como string, ao do disco, não grava, sai da edição e não marca `reconcile`. O hash serve só para detectar mudança (passo 2 e `refresh`); uma colisão do djb2 é improvável e foi aceita.
4. Senão, `$.fs.write`, `refresh()`, sai da edição e acrescenta o arquivo a `reconcile[change]`.

Com `editConflict`: "sobrescrever" roda os passos 1, 3 e 4 sem o 2, ou seja, normaliza, ignora se for igual e marca `reconcile` quando grava (gesto explícito); "recarregar" faz `draft = doc.text`, `editBase = doc.hash` e `editConflict = false`. "cancelar" sai sempre sem gravar e limpa `draft`. Enquanto edita, se o `refresh` vir `doc.hash ≠ editBase`, uma linha laranja avisa que o arquivo mudou no disco, antes do Enter.

Fica uma janela de milissegundos entre reler e `$.fs.write` em que uma gravação do Claude seria perdida. Ela é aceita: fechá-la pediria lock, que o Claude não respeitaria.
*Alternativa*: lock de arquivo. Rejeitada pelo mesmo motivo.

### 6. Helix copiado do claude-ide
Uma função `openHelix(path, onClosed)`, copiada de `openHelix` em `claude-ide/mods/ide/hooks/register.tsx` (junto com seu `shellQuote`). Os comandos são estes:
1. `sh -c 'command -v hx'` via `$.process.run`; com código ≠ 0, toast "Helix não encontrado" e para.
2. `$.env.get('HERDR_PANE_ID')` vazio → `$.process.spawn({ argv: ['xdg-terminal-exec', 'hx', path] })`, consumindo o stream até o fim; o fim chama `onClosed`. Erro → toast.
3. Com herdr: `herdr pane split <HERDR_PANE_ID> --direction right --cwd <changeRoot> --focus`. O id sai do stdout por `/"pane_id":"([^"]+)"/`; sem id, toast. Depois `herdr pane zoom <id> --on` e `herdr pane run <id> "hx <shellQuote(path)>; exit"`. Se o `run` falhar: `herdr pane close <id>` e toast.
4. Poll a cada 1,5 s com `herdr pane get <id>`: código ≠ 0 (pane fechado pelo Helix ou à mão) cancela o poll e chama `onClosed`. Um teto de 12 h cancela o poll sem chamar `onClosed`, para nenhuma abertura ficar pendente para sempre.

Antes de abrir, captura change, arquivo, caminho absoluto e hash do disco; o `onClosed` usa esses valores capturados, não a seleção atual, então o `reconcile` vai para a change certa mesmo que a pessoa tenha navegado enquanto o Helix estava aberto (a navegação não é bloqueada durante o Helix). Ele roda `refresh()` e, se o hash do arquivo mudou, acrescenta o arquivo a `reconcile[change]`. Um conjunto de caminhos abertos impede abrir o mesmo arquivo duas vezes (toast "já aberto no Helix"); arquivos diferentes podem ficar abertos ao mesmo tempo, cada um com seu poll. Não há outro caminho para marcar `reconcile` por causa do Helix: um hash novo visto pelo `refresh` periódico **não** marca nada, porque pode ser o Claude editando.

### 7. Reconciliar via prompt
O botão "reconciliar" (`act-reconcile`) aparece na aba Arquivos e no Detalhe quando `reconcile[selecionada]` não está vazio. Ele chama o `ask()` existente com:
`Use a skill openspec-update-change na change "<nome>": editei à mão <arquivos, separados por vírgula>. Reconcilie os outros artefatos e o INTENT.md com essa edição.`
e apaga `reconcile[nome]`. As pendências de outras changes ficam onde estão. A extensão `UPDATE_EXTENSION` já cuida do INTENT.md e do REVIEW.md.

### 8. Atalhos
Com o foco no painel, `a` abre a aba Arquivos (`a` não está entre as hotkeys atuais: `5 6 7 i k x v z q n`); na lista, os arquivos são botões e o cursor do foco anda por eles. **Esta change não acrescenta chord `alt+<tecla>`.** Cada chord toma emprestada uma ação de diálogo do Claude Code, e escolher uma livre exige pesquisa fora do código. A aba já é alcançável por clique, por `a` e pelas linhas do Detalhe. Um chord fica como follow-up.

## Risks / Trade-offs

- [`xdg-terminal-exec` pode retornar antes de o Helix fechar, dependendo do terminal] → o `refresh` periódico relê o `doc` de qualquer forma, então a leitura fica certa; só o "reconciliar" automático pode não aparecer fora do herdr. Aceito: marcar `reconcile` por qualquer hash novo daria falso positivo quando o Claude edita. A pessoa ainda pode pedir a reconciliação ao Claude direto.
- [Nome de arquivo no comando de shell do herdr] → só nomes da lista filtrada (decisão 4) e sempre `shellQuote`.
- [O campo de 46 colunas é apertado para textos longos] → a edição rápida é para ajustes curtos, e o Helix fica a um toque.
- [Arquivo grande demais para o `Markdown`] → corte com aviso (decisão 2).
- [O Claude edita o arquivo durante a edição rápida] → verificação otimista (decisão 5).
- [Mudar a forma dos átomos descarta o estado salvo] → só se perde a aba e a seleção; o painel volta ao padrão. Não existe `reconcile` anterior a perder, porque ele nasce nesta versão.

## Migration Plan

Nada a migrar: o estado guardado com as formas antigas é descartado e substituído pelos valores vazios. Sai numa versão minor (`scripts/release.sh spec minor`). Para voltar atrás, basta reinstalar a versão anterior do plugin.

