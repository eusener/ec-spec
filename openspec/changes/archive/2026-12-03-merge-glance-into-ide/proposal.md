# Proposal

## Why

A aba Projeto do claude-ide depende de outro plugin, o project-glance, que só coleta os dados e os grava num arquivo para o ide ler. São dois plugins, dois releases e um arquivo intermediário para uma aba só. Levar a coleta para dentro do ide deixa um plugin a menos para manter, e a aba funciona com o ide sozinho.

## What Changes

- A coleta do projeto (identidade, versão, git, remoto, último commit, linguagens, stack) passa do project-glance para o ide, num módulo próprio, com os mesmos gatilhos: início da sessão, fim de turno, mudança de diretório, a cada 20 s, `r` e `/projeto`.
- A aba Projeto passa para um módulo próprio e lê o resultado da coleta direto, sem `project.json`.
- O comando `/projeto` passa a ser do ide, com o mesmo resumo.
- O ide deixa de ler `$XDG_RUNTIME_DIR/claude-mods/<sessão>/project.json`, e ninguém mais grava esse arquivo.
- **BREAKING**: o plugin `project-glance@claude-project-glance` deixa de ser mantido: ele é desinstalado nesta máquina, e o repositório (que é o próprio marketplace, no GitHub) ganha um aviso no README, sem ser apagado e sem perder `mods/` nem `marketplace.json`, para o rollback continuar possível. Não existe outro registro de onde despublicá-lo.
- O mod spec não muda.

## Capabilities

### New Capabilities

- `project-overview`: a aba Projeto e o `/projeto` do ide: o que é lido do projeto, de onde, quando é atualizado e o que aparece quando a leitura falha.

### Modified Capabilities

- `project-glance-band`: a faixa do glance e o chip deixaram de existir na 0.4.0, e o glance sai agora. Os requisitos da faixa, do chip e do "lugar único do estado do git" são removidos (este último passa para `project-overview`). "Origem dos tokens comuns" fica como está: o `ui-kit.ts` não muda nesta change, e o check do spec continua comparando com a cópia do repositório do glance.

## Impact

- **claude-ide**: dois módulos novos em `mods/ide/hooks/project/` (coleta e aba), o `register.tsx` perde `readProject` e o desenho da aba e ganha o `/projeto` e os gatilhos, o `types/index.d.ts` troca `ProjectInfo` pelo tipo da coleta, e o teste do glance vai para `mods/ide/tests/`. Os READMEs também mudam.
- **claude-project-glance**: só o README de aviso. `mods/` fica, para o rollback.
- **claude-spec**: nada.
- **Esta máquina**: `project-glance@claude-project-glance` e o marketplace `claude-project-glance` saem do `~/.claude/settings.json` e do cache. O `keybindings.json` não muda.
