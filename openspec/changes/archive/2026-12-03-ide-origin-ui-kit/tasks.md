# Tasks

## 1. Linha de base

- [x] 1.1 Rodar `claude plugin test` e `claude plugin validate` em `claude-ide/mods/ide` e em `claude-spec/mods/spec` e gravar em `openspec/changes/ide-origin-ui-kit/baseline.txt` uma linha por mod no formato `<mod> <passaram> pass <falharam> fail` (medido em 2026-12-03: `ide 26 pass 0 fail`, `spec 28 pass 0 fail`), mais o `sha1sum` dos três `ui-kit.ts`. Vale o que for medido; se algo já falhar, parar e avisar a pessoa. Verificar que o arquivo existe, que não há falha e que os três `sha1sum` são iguais

## 2. Origem no claude-ide

- [x] 2.1 Em `claude-ide/mods/ide/hooks/ui-kit.ts`, só comentários e uma constante: (a) o cabeçalho passa a ter a linha exata `// Origem: claude-ide/mods/ide/hooks/ui-kit.ts. A cópia em claude-spec é idêntica byte a byte (o release do spec confere); edite só a origem e copie.` e a lista de mods vira `claude-ide e claude-spec`; (b) o comentário de `TONE` diz "os três hex são os acentos comuns aos mods"; (c) o comentário da seção de modo diz que cada painel grava o seu modo e que hoje nenhum mod lê esses arquivos (as funções da seção não mudam); (d) sai a seção `GLANCE_FILE` inteira. Verificar: `grep -c "^// Origem: claude-ide/mods/ide/hooks/ui-kit.ts\." mods/ide/hooks/ui-kit.ts` dá 1; `grep -n -i glance mods/ide/hooks/ui-kit.ts` não acha nada; `git diff -U0 mods/ide/hooks/ui-kit.ts | grep '^[-+][^-+]' | grep -v '^[-+]\s*\(//\|\*\|/\*\*\)'` mostra só a linha removida de `GLANCE_FILE`; testes e `validate` do ide batem com o `baseline.txt`
- [x] 2.2 Mudar `claude-ide/scripts/check-ui-kit.sh`: `origin=$root/../claude-ide/mods/ide/hooks/ui-kit.ts`, comentário de cabeçalho e mensagens citando o claude-ide. Verificar: `scripts/check-ui-kit.sh mods/ide` sai com 0 e `grep -c glance scripts/check-ui-kit.sh` dá 0
- [x] 2.3 Atualizar `README.md` e `mods/ide/README.md` do claude-ide: o ide é a origem do `ui-kit.ts`, a cópia do spec é conferida contra ele, e o clone do glance não é mais necessário (sai a seção "Repositórios necessários" sobre o glance, que passa a dizer que para publicar o spec o claude-ide precisa estar clonado ao lado). Verificar: `grep -n -i "glance" README.md mods/ide/README.md | grep -i -E "ui-kit|origem|check|clone|publicar"` não acha nada; as únicas linhas com `glance` que sobram são a de "Substitui o antigo project-glance" no README da raiz e a de "Antes da 0.7.0 isso era do plugin project-glance" no README do mod
- [x] 2.4 Com aprovação da pessoa, nesta ordem: commitar `scripts/check-ui-kit.sh` e os dois READMEs (commit comum, ainda sem push); conferir com `git status --short` que só `mods/ide/hooks/ui-kit.ts` está modificado; rodar `scripts/release.sh ide patch -m "chore(ide): ui-kit tem a origem no ide"`, que commita o mod, cria a tag `ide-v0.7.1` e faz o push da `main` com os dois commits. Se o release falhar, corrigir e rodar de novo: o commit do script é local e aponta para um arquivo que existe. Verificar com `claude plugin list` o ide 0.7.1 e com `git status -sb` a `main` igual à remota

## 3. Cópia no claude-spec (só depois da 2.4)

- [x] 3.1 Copiar `claude-ide/mods/ide/hooks/ui-kit.ts` para `claude-spec/mods/spec/hooks/ui-kit.ts` e `claude-ide/scripts/check-ui-kit.sh` para `claude-spec/scripts/`. Verificar com `cmp` que os dois pares são idênticos e que `scripts/check-ui-kit.sh mods/spec` sai com 0
- [x] 3.2 Provar a conferência e a parada do release sem mexer nos repositórios, numa pasta de `mktemp -d` (chamada `$T`): `git clone -q ~/Projects/claude-mods/claude-spec $T/claude-spec`, copiar o `check-ui-kit.sh` e o `ui-kit.ts` novos para o clone e criar `$T/claude-ide/mods/ide/hooks/ui-kit.ts` copiando o do ide (não há `$T/claude-project-glance`). Casos: (a) iguais: `scripts/check-ui-kit.sh mods/spec` sai com 0; (b) acrescentar uma linha ao `ui-kit.ts` do clone e rodar `scripts/release.sh spec patch`: sai com 1, mostra o `cp` da origem, e `jq -r .version mods/spec/.claude-plugin/plugin.json` continua `0.6.4` e `git log -1` não muda; (c) apagar `$T/claude-ide`: o check sai com 0 e avisa que não conferiu. Verificar os três resultados e apagar `$T`
- [x] 3.3 Atualizar `README.md` e `mods/spec/README.md` do claude-spec: o `ui-kit.ts` é cópia do ide, e o repositório que precisa estar ao lado para publicar é o claude-ide. Verificar com `grep -n -i "glance" README.md mods/spec/README.md | grep -i -E "ui-kit|origem|check|clone|publicar"` sem resultado
- [x] 3.4 Rodar os testes e o `validate` do spec; verificar que batem com a linha `spec` do `baseline.txt`
- [x] 3.5 Com aprovação da pessoa, na mesma ordem da 2.4: commitar o script e os READMEs, conferir que só `mods/spec/hooks/ui-kit.ts` está modificado, rodar `scripts/release.sh spec patch -m "chore(spec): ui-kit copiado do ide"` (0.6.5). Verificar com `claude plugin list` o spec 0.6.5 e com `git status -sb` a `main` igual à remota

## 4. Glance

- [x] 4.1 Com aprovação da pessoa: tirar do `README.md` do claude-project-glance a seção "Por que o código continua aqui" que cita o check do spec, deixando só o rollback como motivo de a pasta `mods/` ficar; commit e push. Verificar com `grep -c check-ui-kit README.md` igual a 0 e `git show --stat HEAD` só com o README

- [x] 4.2 (Decidido pela pessoa em 2026-12-03, depois da revisão.) Depois da 4.1, arquivar o repositório no GitHub (`gh repo archive eusener/claude-project-glance`) e apagar o clone local `~/Projects/claude-mods/claude-project-glance`, só depois de conferir que ele está igual ao remoto, sem stash, branch local ou arquivo ignorado. Verificar com `gh repo view eusener/claude-project-glance --json isArchived` igual a `true` e com o check dos dois repositórios ainda saindo com 0

## 5. Conferência final

- [x] 5.1 Verificar: os `ui-kit.ts` do ide e do spec têm o mesmo `sha1sum`, e os dois têm a linha `// Origem: claude-ide/mods/ide/hooks/ui-kit.ts.`; `grep -c "claude-project-glance"` nos `check-ui-kit.sh` e `release.sh` dos dois repositórios dá 0 (o `claude-ide/scripts/update.sh` cita o glance de propósito: desinstala o plugin em outras máquinas, desde a change `merge-glance-into-ide`); os greps das 2.3, 3.3 e 4.1 continuam vazios; `openspec validate ide-origin-ui-kit --strict` passa

## Workflow follow-up

- Arquivar a change (`openspec archive ide-origin-ui-kit`), que leva o `baseline.txt` junto, como na change anterior. A aposentadoria vem do `retire_capabilities: true` já declarado em `.openspec.yaml`. Conferir que `openspec/specs/project-glance-band/` sumiu e que `openspec/specs/shared-ui-kit/` existe; se a spec aposentada ficar, apagá-la e rodar `openspec validate --specs`.
