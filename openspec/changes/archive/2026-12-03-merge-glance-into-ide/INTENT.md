---
change: merge-glance-into-ide
created: 2026-12-03
depends_on: []
---

# Intent: o glance vira parte do ide

## Pedido original

> junar o mod spec ao ide, para manter somente 1 , refatore e faça os imports de forma inteligente, cuide para não quebrar nada que esta funcionando

Depois de perguntar se o glance também era necessário, a pessoa definiu o escopo:

> junta o glance e o ide

E deixou claro, em 2026-12-03:

> nao vamos mexer no spec

## Problema

O project-glance virou só um coletor de dados para a aba Projeto do claude-ide: lê git, linguagens e stack, grava `$XDG_RUNTIME_DIR/claude-mods/<sessão>/project.json`, e o ide lê esse arquivo. Isso exige dois plugins instalados, dois releases e um arquivo intermediário para algo que é uma aba de um mod só. Sem o glance, a aba Projeto fica vazia.

## Objetivo

O ide passa a coletar e mostrar os dados do projeto por conta própria, com o código do glance em módulos próprios dentro do ide, e o plugin project-glance deixa de ser necessário, sem perder nada do que a aba Projeto e o `/projeto` fazem hoje.

## Fora de escopo

- O mod spec: código, skills, agente, painel, scripts e cópia do `ui-kit.ts` ficam como estão.
- Juntar o spec ao ide.
- Reorganizar as outras abas do ide (Arquivos, Diffs, Trees, Git) em módulos.
- Os arquivos `.mode` que o ide e o spec gravam: continuam como estão.
- Apagar o repositório claude-project-glance no GitHub.

## Critérios de sucesso

- Com só o ide instalado (sem o project-glance), a aba Projeto mostra nome, versão, caminho, remoto, git, último commit, linguagens e stack, e `/projeto` imprime o resumo.
- O ide não lê nem depende de `project.json`.
- O código vindo do glance fica em módulos próprios dentro de `mods/ide/hooks/`, importados pelo `register.tsx`, e o `register.tsx` não cresce com ele.
- Os testes do ide e o teste do glance passam no ide, e `claude plugin validate` passa.
- O `project-glance@claude-project-glance` está desinstalado nesta máquina, e o repositório claude-project-glance tem um aviso apontando para o claude-ide.
- O spec continua funcionando igual, com o check do `ui-kit.ts` passando.

## Premissas e restrições

- O `ui-kit.ts` não muda nesta change, nem no ide nem no spec. O check do spec (`claude-spec/scripts/check-ui-kit.sh`) continua comparando a cópia dele com `claude-project-glance/mods/project-glance/hooks/ui-kit.ts`. Por isso o clone do claude-project-glance em `~/Projects/claude-mods/` e a pasta `mods/` desse repositório MUST continuar existindo. Apontar o check do spec para o ide fica para uma change que mexa no spec.
- O chip `CODE · <mod>` e a faixa do glance já saíram na 0.4.0, publicada em 2026-12-03. Esta change só tira da spec os requisitos que descreviam essas peças, sem remover nenhuma funcionalidade.
- A status line e o cabeçalho do ide já não mostram branch nem limpo/sujo hoje (conferido no código da 0.6.0). O requisito "Lugar único do estado do git" muda de capability, mas não pede código novo.
- "Não mexer no spec" vale para o código e as specs do mod spec: esta change não altera `mod-pane-layout`, `mod-modal-keyboard` nem `change-artifact-files`.
- O atalho `ctrl+x 8` já é do ide e não muda.
- O planejamento mora em `claude-spec/openspec/` porque é a única raiz OpenSpec que existe. Isso não toca o código do mod spec.
