---
change: edit-change-artifacts
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-02

Três goldfish (intenção, lacunas e riscos, executabilidade). As perguntas repetidas entre lentes foram juntadas, com a severidade mais alta.

- [x] **[bloqueante]** (tasks.md 6.1, design.md decisão 8) A tarefa do atalho podia terminar sem tecla nenhuma e dependia de doc externa. Qual é o mínimo que satisfaz o critério, e como se sabe que terminou?
  - Elephant: o pedido não exige atalho novo. O mínimo é clique na aba, tecla `a` com foco e linhas do Detalhe; o chord `alt+` saiu desta change e virou follow-up. Artefatos atualizados: `spec.md` (requisito "Alcançar a aba Arquivos"), `design.md` (decisão 8, Open Questions removida), `tasks.md` (6.1 trocada por validate+test; follow-up), `INTENT.md` (premissa), `proposal.md` (Impact).
- [x] **[importante]** (spec.md, design.md 5) No campo, Enter grava. Qual é a tecla de nova linha? Isso é o que o usuário queria?
  - Elephant: Enter grava por regra do `Input` do engine, que não dá para trocar; a quebra segue o prompt do Claude Code. As teclas exatas são conferidas na 6.2(c) e escritas no README (3.4). Artefatos atualizados: `INTENT.md` (premissa), `design.md` (decisão 5), `tasks.md` (3.4, 6.2c).
- [x] **[importante]** (spec.md "Ler", design.md 2) O corte de ~90 000 caracteres não estava na spec. E a edição rápida podia gravar o texto cortado?
  - Elephant: `doc.text` guarda o texto inteiro, e o corte é só no desenho. Acima do limite, "editar aqui" não aparece. Artefatos atualizados: `spec.md` (requisito "Arquivo grande demais"), `design.md` (decisão 2), `tasks.md` (2.2 com teste), `proposal.md`.
- [x] **[importante]** (spec.md "Ler") "Relido a cada atualização do painel" era vago. Qual é a latência aceitável?
  - Elephant: a spec agora lista os gatilhos (8 s, tool call na change, abertura, gravação, fim do Helix) e o cenário diz "em até uma atualização periódica". Artefato atualizado: `spec.md`.
- [x] **[importante]** (spec.md, tasks.md 3.2) Depois da recusa, o texto digitado continua no campo? `editing` segue verdadeiro? Como a pessoa decide? E se o `refresh` mudar o `doc` durante a edição?
  - Elephant: o `Input` desenha sempre `draft`, que é congelado no início e recebe o texto digitado na recusa; `editing` segue verdadeiro. A pessoa escolhe entre "sobrescrever", "recarregar" e "cancelar". Um `refresh` no meio da edição só mostra um aviso, sem tocar no campo. A janela de milissegundos entre reler e gravar foi aceita e está escrita. Artefatos atualizados: `spec.md` ("Edição rápida", "Não sobrescrever"), `design.md` (decisões 3 e 5), `tasks.md` (3.1–3.3).
- [x] **[importante]** (spec.md "Restringir", design.md 6) O nome do arquivo entra num comando de shell do herdr. E symlinks ou capabilities com nome estranho?
  - Elephant: a lista descarta links simbólicos e capabilities fora de `^[a-z0-9][a-z0-9._-]*$`, e o caminho passa sempre por `shellQuote`. Artefatos atualizados: `spec.md` (cenário "Link simbólico ou nome estranho"; requisito "Restringir"), `design.md` (decisões 4 e 6, Riscos), `tasks.md` (1.3, 4.1).
- [x] **[importante]** (design.md 6, tasks.md 4.x) Fora do herdr, quando a abertura no Helix deixa de estar pendente? O fallback por hash não confunde o Helix com o Claude? E se o poll do herdr nunca terminar?
  - Elephant: o fallback por hash saiu, porque daria "reconciliar" falso quando o Claude edita. Só o `onClosed` marca `reconcile`. O poll termina quando `pane get` falha (Helix saiu ou o pane foi fechado à mão) ou no teto de 12 h. Fora do herdr, se o terminal não esperar o Helix, o "reconciliar" automático pode não aparecer; esse risco foi aceito e escrito. Artefatos atualizados: `design.md` (decisão 6, Riscos), `tasks.md` (4.1, 4.2).
- [x] **[importante]** (tasks.md 4.1) "Mesma lógica do claude-ide" não diz os comandos nem o parse.
  - Elephant: a decisão 6 agora lista os comandos exatos, a regex do `pane_id` e o caminho do arquivo de origem; os testes da 4.1 dizem os argumentos esperados. Artefatos atualizados: `design.md`, `tasks.md`.
- [x] **[importante]** (spec.md) Gravar um texto igual ao do disco conta como edição?
  - Elephant: não. Nada é gravado e "reconciliar" não aparece. Artefatos atualizados: `spec.md` (cenário "Gravação sem diferença"), `design.md` (decisão 5), `tasks.md` (3.2).
- [x] **[importante]** (spec.md) A regravação preserva CRLF e a quebra de linha final?
  - Elephant: sim, normaliza conforme o original. Artefatos atualizados: `spec.md` (cenário), `design.md` (decisão 5), `tasks.md` (3.2).
- [x] **[importante]** (design.md 8, tasks.md 2.1) A tecla `a` colide com alguma? Tecla de letra captura o que se digita no campo?
  - Elephant: `a` está livre (as hotkeys atuais são `5 6 7 i k x v z q n`). Durante a edição os botões são desenhados sem `hotkey`. Artefatos atualizados: `spec.md` (requisito "Edição em curso protege a navegação"), `design.md` (decisões 3 e 8), `tasks.md` (3.1; a hotkey é conferida na 6.2a).
- [x] **[menor]** (spec.md, design.md 3) Trocar de change ou de arquivo com a edição aberta perde ou vaza o rascunho?
  - Elephant: durante a edição, trocar de change, arquivo ou aba é recusado com aviso. Artefatos atualizados: `spec.md`, `design.md` (decisão 3), `tasks.md` (3.1).
- [x] **[menor]** (spec.md "Reconciliar") Várias edições e várias changes: o `reconcile` de uma change se perde ao editar outra?
  - Elephant: agora `reconcile` é um mapa por change e o prompt cita todos os arquivos editados. Artefatos atualizados: `spec.md` (dois cenários), `design.md` (decisões 3 e 7), `tasks.md` (5.1).
- [x] **[menor]** (tasks.md 6.2) A verificação manual não tinha critério de aprovação.
  - Elephant: a 6.2 agora lista o resultado esperado de cada passo (a–f). Os testes automatizados ficam na 6.1. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (proposal.md x INTENT.md) As linhas clicáveis no Detalhe e o "reconciliar" no Detalhe são escopo extra?
  - Elephant: são complementos de navegação que servem ao objetivo, agora declarados como premissa. Artefato atualizado: `INTENT.md`.
- [x] **[menor]** (design.md Migration) Subir as formas dos átomos perde um "reconciliar" pendente?
  - Elephant: não procede. O `reconcile` nasce nesta versão, então não há pendência anterior a perder. Escrito nos Riscos do `design.md`.

## Rodada 2 · 2026-12-02

Um goldfish novo com a lente de verificação. As respostas da rodada 1 estavam refletidas nos artefatos, e ele achou lacunas novas, todas respondidas aqui.

- [x] **[importante]** (design.md 3, spec.md) Como sair da edição sem gravar se a navegação está bloqueada e os botões ficam sem hotkey?
  - Elephant: os botões da própria edição não são bloqueados e são acionáveis por clique e pelo anel de foco. Artefatos atualizados: `design.md` (decisão 3), `spec.md` (cenário "Cancelar com a navegação bloqueada"), `tasks.md` (3.1).
- [x] **[importante]** (design.md 5) CRLF misto, quebra final apagada de propósito e `\r` no campo.
  - Elephant: o campo nunca recebe `\r`. A gravação é em CRLF só se todas as quebras do original forem CRLF; senão, em LF. Apagar a quebra final não é suportado pela edição rápida (use o Helix). Artefatos atualizados: `design.md` (decisão 5), `spec.md`, `tasks.md` (3.2).
- [x] **[importante]** (design.md 5) "Igual ao disco" compara por hash ou por string?
  - Elephant: por string. O hash só detecta mudança, e o risco de colisão foi aceito. Artefato atualizado: `design.md`.
- [x] **[importante]** (design.md 6) Helix duas vezes, ou navegação com o Helix aberto: o `reconcile` vai para a change certa?
  - Elephant: change, arquivo, caminho e hash são capturados ao abrir. O mesmo arquivo não abre duas vezes; arquivos diferentes podem. Artefatos atualizados: `design.md` (decisão 6), `spec.md` (cenário "Navegar com o Helix aberto"), `tasks.md` (4.2).
- [x] **[importante]** (tasks.md 6.2a) O chord `alt+9` existe?
  - Elephant: existe, é o `KEYS.focus` atual (chord `9`, sem hotkey, por isso não estava na lista de hotkeys). Deixei isso explícito na 6.2(a).
- [x] **[menor]** (design.md 1 x 4) Qual é a fonte da lista de specs?
  - Elephant: só `$.fs.list` (dá `isLink`); `existingOutputPaths` continua alimentando apenas `capabilities`. Artefatos atualizados: `design.md` (decisão 1), `tasks.md` (1.3).
- [x] **[menor]** (design.md 7) Chaves órfãs e arquivos repetidos em `reconcile`.
  - Elephant: os arquivos não se repetem, e o `refresh` apaga as chaves de changes inativas. Artefatos atualizados: `design.md` (decisão 3), `tasks.md` (1.3, 5.1).
- [x] **[menor]** (tasks.md 3.2) Sobrescrever e recarregar marcam `reconcile`?
  - Elephant: sobrescrever normaliza, ignora se for igual e marca quando grava. Recarregar não grava nem marca. Artefatos atualizados: `design.md` (decisão 5), `tasks.md` (3.2).
