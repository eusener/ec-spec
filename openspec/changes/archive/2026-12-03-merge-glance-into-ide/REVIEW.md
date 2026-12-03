---
change: merge-glance-into-ide
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-03

- [x] **[importante]** (project-overview "Lugar único do estado do git"; tasks 3.2) A status line e o cabeçalho do ide já omitem o branch, ou falta uma task de implementação?
  - Elephant: já omitem. Conferido no código da 0.6.0: a `StatusLine` mostra só o modo e o cabeçalho não tem branch. O requisito muda de capability sem pedir código novo. Artefatos atualizados: `INTENT.md` (premissa) e `project-overview` (texto do requisito).
- [x] **[importante]** (spec "Quando os dados são atualizados"; design 3) Um pedido durante uma leitura é descartado. Isso deixa o `/projeto` e a troca de diretório com dado velho?
  - Elephant: deixaria. A fila passa a ser a do `refresh` do ide: um pedido durante a leitura agenda mais uma, e quem pediu espera por ela. Artefatos atualizados: `project-overview` (requisito e cenário "Troca de diretório durante uma leitura"), `design.md` (decisão 3) e `tasks.md` (2.1 e 2.2).
- [x] **[importante]** (spec "Comando /projeto") O que o `/projeto` imprime antes da primeira leitura terminar, ou sem dado?
  - Elephant: ele espera a leitura que pediu e, sem nenhum dado, imprime `Não consegui ler o projeto.` (o mesmo texto do glance). Artefatos atualizados: `project-overview` (requisito e cenário "/projeto logo no início") e `tasks.md` (3.2).
- [x] **[importante]** (design Riscos; tasks 5.1 e 5.2) O `/projeto` duplicado depende de uma suposição sobre o engine.
  - Elephant: a ordem da 5.2 (release, desinstalação e só então `/reload-plugins`) faz com que nenhuma sessão carregue os dois plugins nesta máquina, e a 5.2 confere no menu `/` que existe um único `/projeto`. Para outras máquinas, o `update.sh` desinstala o glance (task 4.0 nova). Na 5.1, o `--settings` desliga o glance e o `/plugin` confirma. Artefatos atualizados: `design.md` (Riscos) e `tasks.md` (4.0, 5.2).
- [x] **[importante]** (design Rollback) O que acontece com o estado no rollback?
  - Elephant: o ide 0.6.0 lê a chave `project` e ignora a `overview`, e o glance volta a gravar o `project.json` na primeira coleta. A verificação é a aba mostrar os dados depois do `/reload-plugins`. Artefato atualizado: `design.md` (Rollback).
- [x] **[importante]** (proposal BREAKING) "Deixa de ser publicado" não tem task que o execute.
  - Elephant: não existe outro registro. O repositório do GitHub é o próprio marketplace, e ele fica com `mods/` e `marketplace.json` para o rollback. O texto passou a dizer "deixa de ser mantido". Artefato atualizado: `proposal.md`.
- [x] **[importante]** (INTENT Premissas) Que entrega concreta é "o ide passa a guardar a origem do `ui-kit.ts`"?
  - Elephant: nenhuma. A premissa estava errada e foi reescrita: o `ui-kit.ts` não muda, e o check do spec continua apontando para o repositório do glance, cujo clone e `mods/` MUST continuar existindo. Artefato atualizado: `INTENT.md`.
- [x] **[importante]** (tasks follow-up) Mover "Origem dos tokens comuns" para `mod-pane-layout` mexe no spec?
  - Elephant: mexe, e a pessoa disse para não mexer. O passo saiu: a spec `project-glance-band` fica só com esse requisito, que continua verdadeiro. Artefatos atualizados: `tasks.md` (follow-up) e `INTENT.md` (o que "não mexer no spec" cobre).
- [x] **[importante]** (project-overview "Fontes…") As regras da stack apontavam para o glance, que sai.
  - Elephant: as regras agora estão escritas num requisito próprio, "Detecção da stack", com a lista e a ordem tiradas do código do glance 0.4.0, e a task 2.2 testa a ordem. Artefatos atualizados: `project-overview` e `tasks.md` (2.2).
- [x] **[importante]** (tasks 2.2 e 3.2) Como os cenários viram teste automático?
  - Elephant: com o arcabouço que o ide e o glance já usam (`claude-code/testing`, simulando `process.run`, `fs.*` e `clock.now` e disparando `turn.complete` e `command.run` pelo `$` do teste). As tasks agora dizem como simular cada cenário. Artefato atualizado: `tasks.md` (2.2 e 3.2).
- [x] **[importante]** (tasks 3.2) O botão `r` passa a chamar a coleta? E os 20 s?
  - Elephant: hoje o `r` só chama o `refresh` do repo e passa a chamar os dois. A 3.2 testa as duas coisas (contando as chamadas a `git ls-files`) e confere que o `clock.every` de 20 s é registrado. Artefatos atualizados: `design.md` (decisão 3) e `tasks.md` (3.2).
- [x] **[menor]** (tasks 1.1 e 3.3) A linha de base de 18 + 1 é fixa e um dos 18 testes será reescrito.
  - Elephant: a 1.1 grava os nomes em `baseline.txt`, valendo o que for medido. A 3.3 anota ao lado do nome o teste adaptado e confere nome por nome. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (tasks 3.4) "Menor que antes" é vago, e nada verifica que o spec ficou intocado.
  - Elephant: o limite agora é menos de 2.062 linhas no `register.tsx` e menos de 400 em cada módulo novo. A 5.4 nova confere com `git status` e com o histórico que nada mudou em `claude-spec/mods` e `scripts`. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (INTENT; check-ui-kit) A dependência do spec no repositório do glance estava escondida no design.
  - Elephant: agora é uma premissa explícita no INTENT (clone e `mods/` precisam continuar existindo), e a 5.3 confere que o check do spec continua passando.
- [x] **[menor]** (project-glance-band) A remoção do chip é perda de funcionalidade?
  - Elephant: não. O chip e a faixa já saíram na 0.4.0, publicada hoje. A change só alinha a spec com o que já está publicado. Artefato atualizado: `INTENT.md` (premissa).
