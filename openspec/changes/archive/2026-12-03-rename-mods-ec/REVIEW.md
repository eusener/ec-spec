---
change: rename-mods-ec
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-03

- [x] **[bloqueante]** (tasks 5.2, 5.4, 5.5; design 3) O `release.sh` exige mudança não commitada em `mods/<mod>/`, mas o `git mv` e o merge deixam tudo commitado. Como o release publica?
  - Elephant: o fluxo não fechava. Agora tudo é commitado na branch e o `release.sh` ganha uma regra nova: publica também quando não existe tag `<mod>-v*` ou quando há commit em `mods/<mod>/` desde a última tag, e nesse caso o commit do release leva só o `plugin.json`. A task 2.5 prova a regra num clone descartável. Artefatos atualizados: `design.md` (decisões 3 e 4) e `tasks.md` (2.4, 2.5, 2.7, 3.7, 5.2).
- [x] **[bloqueante]** (tasks 4.1, 5.3; design Riscos) O que acontece com a sessão do Claude Code depois do `mv` dos clones? É preciso reiniciar?
  - Elephant: a sessão começou em `~/Projects/claude-mods/` (a pasta da memória dela confirma), que não muda. Depois do `mv` o shell volta para a pasta-mãe e os comandos usam os caminhos novos absolutos. Os plugins carregados vêm do cache de instalação, então não é preciso reiniciar. A sessão de teste da 4.1, que usa os caminhos antigos, é fechada antes da 5.3. Artefatos atualizados: `design.md` (decisão 3, passo 5, e Riscos), `INTENT.md` (premissa) e `tasks.md` (4.1 e 5.3).
- [x] **[bloqueante]** (tasks 2.x, 3.3, 3.5; INTENT critério do check) O check do `ui-kit.ts` aponta para `../ec-ide`, que só existe depois da 5.3. O que conta como "passa" antes?
  - Elephant: até a 5.3, o aviso de origem ausente é esperado e está escrito na 3.3; a cópia é conferida com `cmp` direto entre os dois clones. O check real, sem aviso, é verificado na 5.3 e na 5.7. Artefatos atualizados: `design.md` (decisão 3, passo 1) e `tasks.md` (3.3, 5.3, 5.7).
- [x] **[importante]** (design Rollback; tasks 5.x) Se um passo falhar depois de desinstalar os antigos, a máquina fica sem os mods. Qual é o rollback e quando ele vale?
  - Elephant: a ordem mudou: o plugin novo é instalado antes de o antigo sair, sem `/reload-plugins` no meio. Se a instalação nova falhar, o antigo continua. O rollback agora vale a partir de qualquer passo da fase 5, em dois casos, e as tags `ec-*` ficam sem uso. Artefatos atualizados: `design.md` (decisão 3, passo 7, Riscos e Rollback), `mod-naming` (requisito de passagem) e `tasks.md` (5.4 e 5.5).
- [x] **[importante]** (tasks 5.x) Onde exatamente entra a aprovação da pessoa?
  - Elephant: uma aprovação para a fase 5 inteira, e qualquer falha para a sequência. Artefatos atualizados: `design.md` (decisão 3, passo 3) e `tasks.md` (título da fase 5).
- [x] **[importante]** (tasks 1.1, 2.3, 3.5) O formato do baseline e a comparação estão ambíguos: o `validate` entra na conta? Os totais mudam?
  - Elephant: o formato é `<mod> <n> pass <n> fail validate-ok`, com os números das linhas `N pass` e `N fail` do `claude plugin test`. Os totais não mudam, porque nenhum teste é criado ou apagado. Artefato atualizado: `tasks.md` (1.1).
- [x] **[importante]** (INTENT critérios; tasks) Nenhuma task roda testes, `validate` e o check depois do merge e do `mv`.
  - Elephant: a 5.7 nova faz isso nos caminhos novos, e também roda o `update.sh` dos dois. Artefato atualizado: `tasks.md` (5.7).
- [x] **[importante]** (tasks 5.6) Quem cuida do `enabledPlugins` do `settings.json`?
  - Elephant: o `claude plugin install` e o `uninstall`, que editam o `enabledPlugins` sozinhos (foi o que aconteceu com o project-glance na change anterior). A 5.6 só confere. Artefato atualizado: `tasks.md` (5.6).
- [x] **[importante]** (design Contexto) A lista de lugares com os nomes é manual. E o `hooks.json`, os arquivos de modo antigos e o `keybindings.json` do usuário?
  - Elephant: conferido: o `keybindings.json` não cita `ide` nem `spec` (só liga `ctrl+x` a ações do engine), e o `hooks.json` só cita `./register.tsx`. Os arquivos de modo antigos ninguém lê e somem com a sessão. O `install-keybindings.sh` aceita os nomes novos e os antigos. As varreduras 2.7 e 3.7 passam o grep no mod inteiro. Artefatos atualizados: `design.md` (Riscos) e `tasks.md` (2.4, 2.7, 3.7).
- [x] **[importante]** (spec `mod-naming`) Falta o cenário do marketplace antigo ainda adicionado e atualizado depois do rename.
  - Elephant: cenário "Marketplace antigo já atualizado" acrescentado; a passagem funciona porque instala pelo marketplace novo e só depois remove o antigo. Artefato atualizado: `mod-naming`.
- [x] **[importante]** (tasks 2.2, 3.2; spec `mod-naming`) Os greps não cobrem testes, READMEs, aspas duplas e crases, nem a "ajuda"; nada confere que os comandos antigos não são registrados.
  - Elephant: as varreduras 2.7 e 3.7 cobrem o mod inteiro, com aspas simples, duplas e crases. Os testes passam a afirmar que `projeto`, `sidebar` e `spec` não são registrados. "A ajuda" foi definida como a tela da tecla `0`. Artefatos atualizados: `tasks.md` (2.2, 2.3, 2.7, 3.2, 3.5, 3.7) e `mod-naming` (requisito das skills e cenário "Comando antigo").
- [x] **[importante]** (tasks 2.4, 3.6) O código novo do `release.sh` e do `update.sh` não tem verificação de comportamento, e a 3.6 remetia ao grep de README.
  - Elephant: a 2.5 prova a regra nova do release num clone. A tolerância ao marketplace ausente roda de verdade na 5.4, cuja saída esperada está escrita. O `update.sh` roda na 5.7. A 3.6 agora traz os seus próprios greps de scripts e de README. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (proposal; INTENT) O salto de versão, a mudança no `release.sh` e a seção de passagem são escopo que ninguém pediu.
  - Elephant: sem eles a troca não se publica nem se instala. Ficaram registrados como premissa no INTENT. Artefato atualizado: `INTENT.md`.
- [x] **[menor]** (spec `mod-naming`) O README "MUST trazer" os comandos sem cenário, e "valores antigos MUST NOT ser lidos" não é testável.
  - Elephant: cenário "README com a passagem" acrescentado. A regra virou o requisito "Chaves de estado com os nomes novos", verificado pelo `claude plugin validate`, que lista as chaves de estado (cenário "Chaves de estado"). Artefato atualizado: `mod-naming`.
- [x] **[menor]** (spec `shared-ui-kit`) O cenário "Release sem o glance" cita o projeto que o INTENT deixou fora de escopo.
  - Elephant: o cenário já existe na spec atual e só teve os nomes trocados. O INTENT exclui mexer no repositório do glance, não esse cenário. A 5.7 o verifica com um grep nos scripts de check. Artefato atualizado: `tasks.md` (5.7).
- [x] **[menor]** (tasks 5.6, follow-up) A 5.6 repetia "o mesmo da 4.1", e o fechamento não tinha grep nem dizia se o arquivamento vem antes ou depois do `mv`.
  - Elephant: a 5.6 lista o que vale sem `--plugin-dir`. O follow-up arquiva depois da 5.7, em `ec-spec/openspec/`, com um grep que exclui o título de cenário mantido de propósito. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (spec "Comando antigo"; "Lista de plugins") O resultado esperado é subjetivo.
  - Elephant: o "Comando antigo" agora diz o que se vê (o menu não oferece os nomes) e se apoia nos testes. A "Lista de plugins" já nomeia os ids exatos. Artefato atualizado: `mod-naming`.

## Rodada 2 · 2026-12-03

- [x] **[importante]** (tasks, follow-up) O grep final em `openspec/specs` falharia por construção, porque a spec `mod-naming` cita os nomes antigos ao definir a passagem.
  - Elephant: o grep agora exclui `openspec/specs/mod-naming/`. Artefato atualizado: `tasks.md` (follow-up).
- [x] **[importante]** (tasks 2.6, 2.7, 3.6, 3.7) A seção de passagem no README do mod contradizia as varreduras do mod inteiro.
  - Elephant: a seção "Vindo dos nomes antigos" fica só no README da raiz, e o README do mod não cita nenhum nome antigo. Artefato atualizado: `tasks.md` (2.6 e 3.6).
- [x] **[menor]** (design Riscos) Duas referências ficaram velhas depois da reordenação (passo 5 e task 3.4).
  - Elephant: agora apontam para o passo 7 e para as varreduras 2.7 e 3.7. Artefato atualizado: `design.md`.
- [x] **[menor]** (tasks 5.4, 5.5) Nada provava a remoção dos marketplaces antigos.
  - Elephant: as duas tasks conferem com `claude plugin marketplace list`. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (proposal; tasks 3.6) A regra nova do `release.sh` e o `update.sh` não estavam no proposal, e o spec não tinha prova própria.
  - Elephant: o proposal agora os descreve, verificados pelas tasks e não por specs, por serem scripts de desenvolvimento. A 3.6 ganhou a prova num clone, como a 2.5. Artefatos atualizados: `proposal.md` e `tasks.md`.
- [x] **[menor]** (design Rollback) O passo 1 não dizia o que fica com os repositórios e os clones.
  - Elephant: o passo 1 agora é para falha na instalação nova: repositórios, clones e `main` já estão no destino, então basta corrigir a causa e repetir. Desistir da troca é o passo 2. Artefato atualizado: `design.md`.
- [x] **[menor]** (tasks 2.4) O grep por `claude-mods` daria falso positivo com a pasta-mãe ou a de runtime?
  - Elephant: não. Conferido: nenhum script cita esses caminhos; `claude-mods` só aparece no `MARKETPLACE=`, que muda. Não precisou mudar nada.
