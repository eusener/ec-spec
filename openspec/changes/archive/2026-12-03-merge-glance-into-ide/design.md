# Design

## Context

- `claude-project-glance/mods/project-glance/hooks/register.tsx` (cerca de 290 linhas) tem: a coleta (`runner`, `age`, `shortRemote`, `languages`, `readText`, `stackOf`, `collect`), a fila (`isBusy` + `refresh`), a gravação do `project.json` (`publish`), o resumo (`summary`) e os hooks (`session.start`, `turn.complete`, `classic.CwdChanged`, `command.run` de `/projeto`). O teste `tests/glance.test.tsx` cobre a coleta, o resumo e a gravação.
- `claude-ide/mods/ide/hooks/register.tsx` (cerca de 2.060 linhas) lê o arquivo em `readProject` (chamado no `refreshOnce`, a cada 6 s), guarda o resultado no atom `project` (`ProjectInfo | null`, `shape` `project-1`) e desenha a aba em `projectTab`, uma função dentro da closure do `Pane` que usa `Box`, `Text`, `empty`, `width`, `TONE` e `KIT`.
- O `register.tsx` do ide já importa módulos locais (`./omarchy-theme.js`, `./ui-kit.js`), e os testes do spec importam funções de um módulo (`../hooks/register.js`), então importar módulos locais funciona com o engine e com `claude plugin validate`.

## Goals / Non-Goals

**Goals:**
- A coleta e a aba em módulos próprios, com o `register.tsx` só ligando os hooks.
- Nenhuma mudança visível na aba e no `/projeto`, a não ser deixarem de depender do glance.

**Non-Goals:**
- Modularizar as outras abas do ide.
- Mexer no `ui-kit.ts` (a constante `GLANCE_FILE` fica, sem uso no ide, para a cópia do spec continuar idêntica).
- Mexer nos arquivos `.mode`.

## Decisions

### 1. Dois módulos em `hooks/project/`

```
mods/ide/hooks/
  register.tsx          liga os hooks (ganha /projeto e os gatilhos da coleta)
  project/collect.ts    coleta, fila e resumo (vindos do glance, sem mudar a lógica)
  project/tab.tsx       desenho da aba Projeto (vindo de projectTab)
  ui-kit.ts, omarchy-theme.ts…   como estão
```

`project/collect.ts` exporta `readOverview($)` (coleta com fila, devolve o `Overview`), `summary(overview)` e `OVERVIEW_MS`. Ele importa só tipos de `claude-code` e `../../types` e não guarda estado da sessão. O atom `overview` e o `refreshOverview($)`, que grava o atom só quando muda, ficam no `register.tsx`: o `claude plugin validate` só aceita `read`/`update` de um atom declarado no próprio arquivo do hook, e só segue o `$` para dentro de outro módulo quando a função é uma declaração `function` (por isso as funções do `collect.ts` que recebem `$` são `function`, e não arrow functions). `project/tab.tsx` exporta `drawProjectTab(ui, overview, width)`, em que `ui` traz os elementos (`Box`, `Text`) e o `empty` que o painel já usa. Ele importa `../ui-kit.js` e os tipos. Nenhum dos dois importa o `register.tsx`, e os imports vão sempre de `register.tsx` para `project/`, nunca ao contrário.

*Alternativa considerada:* colar o código do glance no `register.tsx`. Foi descartada porque o arquivo já passa de 2.000 linhas e a pessoa pediu imports organizados. Também foi descartado um módulo único `project.tsx`: a coleta não desenha nada, e separar deixa a coleta testável sem montar o painel.

### 2. Estado

O atom `project` (`ProjectInfo`, lido do arquivo) dá lugar a `overview` (tipo `Overview`, os mesmos campos do `Glance` do glance, sem `at`), com `shape` `overview-1`, sob o plugin `ide`. O valor antigo de `project` não é lido de novo. O `types/index.d.ts` troca `ProjectInfo` por `Overview`. `view`, `repo` e as outras chaves não mudam.

### 3. Gatilhos e custo

A coleta roda no `session.start`, no `turn.complete`, no `classic.CwdChanged`, a cada 20 s (`$.clock.every`), no botão de atualizar (que hoje só chama o `refresh` do repo e passa a chamar os dois) e no `/projeto`. Ela tem fila própria, separada do `refresh` do repo (6 s), porque roda `git ls-files` no repositório inteiro. A fila é a mesma do `refresh` do ide: um pedido durante a leitura marca "mais uma", e quem pediu recebe a promessa dessa leitura. Assim, um `/projeto` ou uma troca de diretório nunca ficam com dado velho. O `isBusy` do glance, que descartava o pedido, sai. Cada comando tem o limite de 10 s que o glance já usa.

### 4. Remoção do glance

Depois do release do ide: desinstalar `project-glance@claude-project-glance`, remover o marketplace `claude-project-glance` e commitar no repositório do glance só um README de aviso. `mods/` fica no repositório para permitir o rollback e para o check do spec continuar achando `mods/project-glance/hooks/ui-kit.ts`.

## Risks / Trade-offs

- [Com o ide novo e o glance antigo carregados ao mesmo tempo, os dois registram `/projeto`] → A ordem da task 5.2 elimina essa situação nesta máquina: o release só atualiza o cache, a desinstalação do glance vem antes do `/reload-plugins`, e nenhuma sessão carrega os dois. Em outra máquina, o `scripts/update.sh` do claude-ide passa a desinstalar o glance, se ele estiver instalado. A 5.2 confere no menu `/` que existe um único `/projeto`.
- [O check do `ui-kit.ts` do spec compara com o repositório do glance, que deixa de ser mantido] → O `ui-kit.ts` não muda nesta change. Quando ele precisar mudar, o check do spec terá de apontar para o ide, numa change que mexa no spec.
- [Um `project.json` antigo continua no `$XDG_RUNTIME_DIR`] → Ninguém o lê. O arquivo some com o diretório de runtime ao reiniciar a sessão do sistema.

## Migration Plan

1. Implementar na branch `merge-glance` do claude-ide e testar com `claude --settings '{"enabledPlugins":{"ide@claude-mods":false,"project-glance@claude-project-glance":false}}' --plugin-dir ~/Projects/claude-mods/claude-ide/mods/ide`.
2. Com aprovação da pessoa: merge na `main` e `scripts/release.sh ide minor` (0.7.0), depois conferir com `claude plugin list` o ide 0.7.0 instalado. Só então desinstalar `project-glance@claude-project-glance`, remover o marketplace e rodar `/reload-plugins`.
3. Com aprovação da pessoa: commitar o README de aviso no claude-project-glance.

**Rollback:** `claude plugin marketplace add eusener/claude-project-glance`, `claude plugin install project-glance@claude-project-glance` (0.4.0) e reverter o ide para a tag `ide-v0.6.0`. O ide 0.6.0 lê a chave `project` e ignora a `overview`, e o `project.json` volta a ser gravado na primeira coleta do glance, ao iniciar a sessão. A verificação é a aba Projeto mostrar os dados depois de um `/reload-plugins`.
