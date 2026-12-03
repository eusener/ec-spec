# Design

## Context

- O ide mora no repositório `eusener/claude-mods` (clone `~/Projects/claude-mods/claude-ide`, marketplace `claude-mods`, plugin `ide`, pasta `mods/ide`, versão 0.7.1). O spec mora em `eusener/claude-spec` (clone `~/Projects/claude-mods/claude-spec`, marketplace `claude-spec`, plugin `spec`, pasta `mods/spec`, versão 0.6.5). Os dois repositórios são privados.
- O nome do plugin aparece em: `marketplace.json`, `plugin.json`, `const PLUGIN`, `const PANE`, `const TITLE`, cada `atom({ plugin: ... })`, a chave de `interface PluginState` no `types/index.d.ts` (o `claude plugin validate` confere as duas), os testes (que montam o painel com `plugin` e `requestId`), `MODE_MODS` e o cabeçalho do `ui-kit.ts`, os scripts (`MARKETPLACE=` no `release.sh` e no `update.sh`, o padrão e o `case` do `install-keybindings.sh`, a origem do `check-ui-kit.sh`) e os READMEs.
- O spec registra as skills `intent` e `review` e o agente `goldfish`, que o Claude Code expõe com o prefixo do plugin (`spec:`). O `register.tsx` do spec acrescenta às skills `openspec-*` textos que citam `spec:intent` e `spec:review`, o painel sugere `/spec:intent` e `Use a skill spec:review`, e a skill `review` manda usar `spec:goldfish`.
- O `release.sh` só publica da `main`, quando há mudança não commitada em `mods/<mod>/`, roda o check do `ui-kit.ts` antes de mexer na versão e, no fim, roda `claude plugin marketplace update` e `claude plugin update <mod>@<marketplace>`, que falham se o marketplace novo ainda não estiver adicionado.
- `.claude-plugin/types/` é gerado pelo engine e está no `.gitignore`.

## Goals / Non-Goals

**Goals:**
- Trocar os nomes sem mudar nenhum comportamento.
- Passar esta máquina para os nomes novos numa sessão só, com um ponto de verificação antes de mexer no GitHub.

**Non-Goals:**
- Manter aliases para os nomes antigos (`/spec`, `spec:review`…): a pessoa pediu a troca completa.
- Refazer os prints dos READMEs. Eles mostram os títulos antigos (`claude-ide`, `claude-spec`) e ficam até uma change de documentação; o texto alternativo das imagens passa a usar os nomes novos.

## Decisions

### 1. Nome do plugin igual ao do marketplace e ao do repositório

`ec-ide@ec-ide` e `ec-spec@ec-spec`. Um nome só por mod evita a confusão de hoje (`ide@claude-mods`). O plugin, a pasta `mods/<nome>`, a chave do `$.state`, o id do painel (`PANE`) e o título (`TITLE`) passam todos a ser o nome completo.

*Alternativa considerada:* plugin `ec-ide` num marketplace comum `ec-mods`. Foi descartada porque a pessoa escolheu renomear os repositórios para os nomes dos mods, e cada repositório já é o seu marketplace.

### 2. Renomear os repositórios no GitHub, não recriar

`gh repo rename` mantém histórico, tags e issues, e o GitHub redireciona os endereços antigos. Depois do rename, o `origin` de cada clone passa para o endereço novo com `git remote set-url`.

### 3. Ordem

1. Trabalho nas branches `rename-ec` dos dois repositórios, com os clones ainda nos caminhos antigos. Tudo é commitado na branch, inclusive o `git mv` das pastas dos mods. O `check-ui-kit.sh` novo aponta para `../ec-ide/mods/ec-ide/hooks/ui-kit.ts`: até a 5.3, o aviso "não achei … a cópia não foi conferida" é esperado, e a cópia é conferida com `cmp` direto entre os dois clones.
2. Teste real com `--plugin-dir` nas duas pastas novas de mods e os plugins antigos desligados por `--settings`.
3. Uma aprovação só da pessoa cobre a fase 5 inteira. Qualquer passo que falhar para a sequência, e o passo seguinte só roda depois de a falha ser entendida.
4. Rename dos repositórios no GitHub, `git remote set-url` e merge fast-forward das branches na `main`, com push.
5. Renomear os clones locais com `mv` a partir da pasta-mãe. Esta sessão começou em `~/Projects/claude-mods/` (a pasta-mãe, que não muda), então depois do `mv` o shell volta para ela, e os comandos seguintes usam os caminhos novos absolutos. Os plugins carregados vêm do cache de instalação, não dos clones, e não quebram com o `mv`. Não é preciso reiniciar a sessão.
6. Conferir o check do `ui-kit.ts` com a origem nova e publicar: primeiro o ec-ide, depois o ec-spec.
7. Para cada mod: adicionar o marketplace novo e instalar o plugin novo **antes** de desinstalar o antigo, sem `/reload-plugins` no meio. Se a instalação nova falhar, o antigo continua instalado e nada se perde. Só com o novo na lista, desinstalar o antigo e remover o marketplace antigo. O `/reload-plugins` vem no fim, com os dois mods novos já instalados.

### 4. O `release.sh` aceita mudança já commitada

Hoje o `release.sh` só publica quando há mudança não commitada em `mods/<mod>/`. Com o rename, todo o trabalho já está commitado na `main` quando o release roda. A regra passa a ser: publica se houver mudança não commitada em `mods/<mod>/`, ou se não existir nenhuma tag `<mod>-v*`, ou se houver commit em `mods/<mod>/` desde a última tag do mod (`git log <tag>..HEAD -- mods/<mod>`). Nos dois últimos casos, o commit do release leva só o `plugin.json` com a versão nova. É a regra que um release de um mod novo precisa, e continua valendo depois.

### 4b. O `release.sh` tolera o marketplace ainda não adicionado

O fim do `release.sh` passa a conferir com `claude plugin marketplace list --json` se o marketplace existe. Se não existir, ele avisa com os comandos de instalação, em vez de falhar depois do push. Isso cobre o primeiro release com o nome novo e outra máquina que ainda não tenha o marketplace.

### 5. Versões

ec-ide 0.8.0 e ec-spec 0.7.0 (minor, que é a troca incompatível antes do 1.0). As tags novas são `ec-ide-v0.8.0` e `ec-spec-v0.7.0`; as antigas ficam.

### 6. Specs

Um requisito MODIFIED não pode mudar o nome de um cenário: o cenário "/projeto logo no início" fica com esse título, e o texto passa a usar `/ec-projeto`. O requisito "Comando /projeto" é renomeado para "Comando /ec-projeto". A seção `## Purpose` das specs atuais não muda pelo arquivamento; a task de arquivamento atualiza os nomes nela à mão.

## Risks / Trade-offs

- [A sessão do Claude Code roda dentro dos clones que mudam de pasta] → A sessão começou na pasta-mãe, que não muda: depois do `mv` o shell volta para ela e os comandos usam os caminhos novos absolutos (decisão 3, passo 5). Uma sessão de teste aberta na 4.1 com `--plugin-dir` nos caminhos antigos precisa ser fechada antes da 5.3.
- [A passagem deixa a máquina sem mods] → A ordem do passo 7 instala o novo antes de tirar o antigo. Se o rename já foi feito e algo falhar depois, o rollback abaixo vale a partir de qualquer ponto.
- [Arquivos e atalhos com os nomes antigos] → Conferido: o `~/.claude/keybindings.json` só liga `ctrl+x <dígito>` a ações do engine e não cita `ide` nem `spec`; o `hooks.json` só cita `./register.tsx`. Os arquivos `ide.mode` e `spec.mode` antigos em `$XDG_RUNTIME_DIR/claude-mods/<sessão>/` não são lidos por ninguém e somem com a sessão. O `install-keybindings.sh` aceita `ec-ide`/`ec-spec` e também `ide`/`spec`, para o `--prune` de quem vem de antes da 0.3.0.
- [Entre o rename no GitHub e a reinstalação, `claude plugin marketplace update claude-mods` acha um `marketplace.json` com outro nome] → Ninguém roda `marketplace update` entre o rename e a passagem nesta máquina, e o passo 7 instala pelo marketplace novo antes de remover o antigo, tudo antes do `/reload-plugins`.
- [As skills `openspec-*` do usuário citam `spec:` em algum lugar fora do mod] → Conferido: os textos com `spec:intent`, `spec:review` e `spec:goldfish` estão só dentro de `mods/spec/` (register, skills, agente, README e testes). As varreduras 2.7 e 3.7 conferem com `grep`.
- [Os valores do `$.state` de sessão sob `ide` e `spec` são perdidos] → Aceito: são valores de sessão (aba, cursor, filtro), refeitos ao abrir o painel.

## Migration Plan

Ver a decisão 3. Em outra máquina, os comandos de passagem ficam no README de cada repositório.

**Rollback** (a partir de qualquer passo da fase 5, se a pessoa pedir ou se um passo falhar sem conserto simples):
1. Se a falha foi na instalação de um plugin novo (5.4 ou 5.5) e o antigo ainda está instalado: nada a desfazer na máquina. Repositórios, clones e `main` já estão com os nomes novos, que é o destino; corrigir a causa e repetir a instalação. Se a pessoa quiser desistir da troca, seguir o passo 2.
2. Senão: `gh repo rename claude-mods -R eusener/ec-ide` e `gh repo rename claude-spec -R eusener/ec-spec`, `mv` dos clones de volta, `git remote set-url`, `git revert` dos commits da change, publicar com os nomes antigos (ide 0.7.2 e spec 0.6.6) e reinstalar `ide@claude-mods` e `spec@claude-spec` antes de remover os novos.
As tags `ec-*-v*` já publicadas ficam, sem uso.
