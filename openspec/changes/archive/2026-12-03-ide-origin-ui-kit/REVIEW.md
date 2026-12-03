---
change: ide-origin-ui-kit
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-03

- [x] **[importante]** (spec "Cópias iguais"; tasks 2.1, 5.1) Quem confere que o cabeçalho diz que a origem é o ide? "Aponta" é subjetivo.
  - Elephant: a 2.1 agora dá a linha exata do cabeçalho e confere com `grep -c` igual a 1; a 5.1 confere a linha nos dois arquivos. O cenário passou a citar o começo da linha. Artefatos atualizados: `tasks.md` (2.1 e 5.1) e `shared-ui-kit`.
- [x] **[importante]** (tasks 2.1, 3.1) Como garantir que nenhum valor ou função do `ui-kit.ts` mudou?
  - Elephant: a 2.1 lista as quatro edições permitidas e confere com um `git diff -U0` filtrado, em que só pode sobrar a linha removida de `GLANCE_FILE` fora de comentários. A 3.1 copia byte a byte. Artefato atualizado: `tasks.md` (2.1).
- [x] **[importante]** (INTENT fora de escopo; task 2.1) Os comentários da seção de modo citam o glance, mas o INTENT proíbe mexer nessas funções. A 2.1 é possível?
  - Elephant: é. O INTENT exclui o código dessas funções, não o comentário da seção, que passa a dizer que hoje nenhum mod lê os arquivos. Artefatos atualizados: `INTENT.md` (fora de escopo) e `tasks.md` (2.1, item c).
- [x] **[importante]** (tasks 2.4, 3.5; design 2) Em que ordem vão o script e o release? A tag publicada fica com o script antigo? E se o release falhar no meio?
  - Elephant: o script e os READMEs são commitados antes do release, que depois commita o mod, cria a tag e faz o push dos dois commits; a tag já tem o script novo. Se o release falhar, o commit do script é local e válido, e basta rodar de novo. Artefatos atualizados: `design.md` (decisão 2) e `tasks.md` (2.4 e 3.5).
- [x] **[importante]** (spec "Conferência da cópia no release"; tasks 3.2) O que prova que o release do spec para antes de mexer na versão? A 3.2 só testava o script isolado.
  - Elephant: o `release.sh` roda o check na linha 37 e mexe na versão na 55 (conferido). A 3.2 agora roda o `release.sh spec patch` de verdade num clone em `mktemp -d`, com a cópia divergente, e confere que sai com 1, que a versão continua 0.6.4 e que não houve commit. Artefatos atualizados: `design.md` (decisão 2) e `tasks.md` (3.2).
- [x] **[importante]** (design Riscos; tasks) O check do ide compara a origem consigo mesma: quem pega uma cópia do spec que ficou velha?
  - Elephant: o release do spec, que é quem tem a cópia, a cada publicação. A 3.x só começa depois da 2.4, e a 3.2 prova o caso divergente. Artefatos atualizados: `design.md` (decisão 2 e Riscos) e `tasks.md` (título do grupo 3).
- [x] **[importante]** (tasks 1.1, 3.4) Quais são os totais do spec e qual é o formato do baseline? E se a linha de base já falhar?
  - Elephant: medido hoje, ide 26 e spec 28 testes, todos passando. A 1.1 fixa o formato (`<mod> <n> pass <n> fail` e os `sha1sum`) e manda parar e avisar se algo já falhar. O `baseline.txt` vai para o arquivo com a change, como na anterior. Artefato atualizado: `tasks.md` (1.1, 3.4 e follow-up).
- [x] **[importante]** (spec "Release sem o glance"; INTENT critério 3) Nada prova que o release funciona sem o clone do glance.
  - Elephant: o clone da 3.2 não tem `claude-project-glance` ao lado, e a 5.1 confere que nenhum script cita o glance. Não é preciso mexer no clone real da pessoa. Artefato atualizado: `tasks.md` (3.2 e 5.1).
- [x] **[importante]** (spec "Release sem o glance") O `check-ui-kit.sh` não tem teste automatizado. Isso é aceito?
  - Elephant: é: um script de 20 linhas rodado a cada release, coberto pelos três casos da 3.2. Registrado como trade-off. Artefato atualizado: `design.md` (Riscos).
- [x] **[menor]** (tasks 2.3, 3.3, 4.1) Os critérios dos READMEs eram assimétricos, e "menção histórica" era subjetiva.
  - Elephant: os três passaram a usar o mesmo grep, que procura linhas que citam o glance junto com ui-kit, origem, check, clone ou publicar. A 2.3 lista as duas linhas históricas que podem ficar, e a 4.1 confere o README do glance com `grep -c check-ui-kit`. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (tasks 3.2) O caminho do scratchpad era desta sessão.
  - Elephant: trocado por uma pasta de `mktemp -d`, apagada no fim. Artefato atualizado: `tasks.md` (3.2).
- [x] **[menor]** (proposal; spec `project-glance-band`) Onde está o `retire_capabilities: true`?
  - Elephant: no `.openspec.yaml` da change, já declarado. A proposta e o follow-up passaram a dizer isso, e o follow-up mantém o plano B se o arquivamento não apagar a spec. Artefatos atualizados: `proposal.md` e `tasks.md`.
- [x] **[menor]** (tasks 5.1) A conferência final não cobria os READMEs nem a validação da change.
  - Elephant: a 5.1 agora repete os greps das 2.3, 3.3 e 4.1 e roda `openspec validate --strict`. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (design Rollback) As versões publicadas ficam no marketplace; voltar às tags não basta.
  - Elephant: certo. O rollback agora é publicar 0.7.2 e 0.6.6 com `git revert`. Artefato atualizado: `design.md` (Rollback).
