# Design

## Context

- Os três `ui-kit.ts` (claude-ide, claude-spec e claude-project-glance) são idênticos hoje (sha1 `5218bcb…`). O cabeçalho aponta o glance como origem.
- `scripts/check-ui-kit.sh` é igual nos dois repositórios: compara `$root/<mod>/hooks/ui-kit.ts` com `$root/../claude-project-glance/mods/project-glance/hooks/ui-kit.ts`, falha quando diverge e só avisa quando a origem não existe. O `scripts/release.sh` de cada repositório o roda antes de validar.
- O `release.sh` só publica a partir da `main` e só quando há mudança não commitada em `mods/<mod>/`; o commit do release leva só essa pasta. Mudanças em `scripts/` e nos READMEs da raiz são commit e push comuns.
- `GLANCE_FILE` não é importado por nenhum mod. `parseMode`, `activeMode`, `MODE_MODS` e `MODE_STALE_MS` também não, mas ficam (ver INTENT, fora de escopo).

## Goals / Non-Goals

**Goals:**
- Um script de conferência só, igual nos dois repositórios, que aponta para o claude-ide.
- Nenhuma mudança visível nos painéis.

**Non-Goals:**
- Gerar ou sincronizar o `ui-kit.ts` automaticamente (continua sendo cópia manual conferida no release).
- Mexer no repositório do glance além do README.

## Decisions

### 1. O mesmo script nos dois repositórios

`check-ui-kit.sh` passa a usar `origin=$root/../claude-ide/mods/ide/hooks/ui-kit.ts`. No claude-ide, `$root/../claude-ide` é o próprio repositório, então a origem é comparada consigo mesma e passa; no claude-spec, compara a cópia com o ide ao lado. Assim o script continua idêntico nos dois, e qualquer um pode ser copiado para o outro.

*Alternativa considerada:* o script do ide pular a conferência quando o mod for `ide`. Foi descartada: os dois scripts ficariam diferentes, e a comparação consigo mesmo é inofensiva.

### 2. A ordem dos commits e dos releases

Primeiro o ide, depois o spec, e em cada repositório o script vem antes do release: commita-se o `check-ui-kit.sh` e os READMEs, e só então roda o `release.sh`, que commita `mods/<mod>/`, cria a tag e faz o push dos dois commits. Assim a tag publicada já tem o script novo. O `release.sh` roda o check na linha 37, antes de validar, testar e mexer na versão (linha 55): uma cópia divergente para tudo sem alterar a versão. Se o release falhar no meio, o commit do script continua local e válido, e basta corrigir e rodar de novo.

O spec só copia o `ui-kit.ts` depois do ide 0.7.1 publicado, e o próprio release do spec confere a cópia contra o ide clonado ao lado. O check do ide compara a origem consigo mesma e nunca pega uma cópia velha do spec: quem pega é o release do spec, que é quem tem a cópia.

### 3. A spec

`project-glance-band` só guarda "Origem dos tokens comuns". O requisito vai para `shared-ui-kit`, dividido em origem e conferência, e `project-glance-band` é aposentada com `retire_capabilities: true`. Mover para `mod-pane-layout` foi descartado: essa spec é do layout do painel do spec, e o ui-kit é compartilhado pelos dois mods.

## Risks / Trade-offs

- [Alguém edita o `ui-kit.ts` do spec direto, ou edita o do ide depois do release do spec] → O próximo release do spec falha e mostra o `cp` da origem, como hoje. A task 3.2 prova isso num clone, sem mexer nos repositórios.
- [O `check-ui-kit.sh` não tem teste automatizado] → Aceito: é um script de 20 linhas rodado a cada release. A 3.2 cobre os três casos (igual, divergente, origem ausente) num clone descartável.
- [Outra máquina sem o claude-ide clonado ao lado do claude-spec] → O release do spec avisa e segue, como hoje acontecia sem o glance. A conferência é uma proteção da máquina de desenvolvimento, não do usuário final.
- [O arquivamento pode não apagar a spec aposentada] → A task de arquivamento confere que `openspec/specs/project-glance-band/` sumiu e, se não, apaga à mão e roda `openspec validate --specs`.

## Migration Plan

1. claude-ide: editar `ui-kit.ts` e `scripts/check-ui-kit.sh`, rodar testes, `scripts/release.sh ide patch` (0.7.1) e commitar o script e os READMEs.
2. claude-spec: `cp` do `ui-kit.ts`, mesmo `check-ui-kit.sh`, `scripts/release.sh spec patch` (0.6.5) e commitar o script e os READMEs.
3. claude-project-glance: commitar o README sem a menção ao check.

**Rollback:** as versões 0.7.1 e 0.6.5 ficam publicadas no marketplace, e quem instalou recebe a versão mais nova. Voltar atrás é publicar uma versão nova (0.7.2 e 0.6.6) com `git revert` dos commits desta change; o glance continua com a mesma cópia, então o check antigo volta a passar. Como o comportamento dos painéis não muda, o rollback só faz sentido se o check novo atrapalhar o release.
