# Tasks

## 1. Linha de base

- [x] 1.1 Criar a branch `merge-glance` no claude-ide, rodar `claude plugin test` no ide 0.6.0 e no glance 0.4.0 e gravar o nome de cada teste em `openspec/changes/merge-glance-into-ide/baseline.txt` (medido em 2026-12-03: 18 e 1). Vale o que for medido; verificar que o arquivo existe e que todos passaram

## 2. Coleta dentro do ide

- [x] 2.1 Criar `mods/ide/hooks/project/collect.ts` com a coleta do glance sem mudar a lógica (`runner` com limite de 10 s, `age`, `shortRemote`, `languages`, `stackOf`, `collect`), a fila do `refresh` do ide (um pedido durante a leitura agenda mais uma e espera por ela), o atom `overview` (`overview-1`) e `summary`; trocar `ProjectInfo` por `Overview` no `types/index.d.ts`; verificar `claude plugin validate mods/ide` sem erros
- [x] 2.2 Mover o teste do glance para `mods/ide/tests/project.test.tsx`, com as mesmas asserções do resumo e sem a parte do `project.json`, usando o mesmo arcabouço de hoje (`claude-code/testing`, com `process.run`, `fs.list`, `fs.read` e `clock.now` simulados por `on(...)`). Acrescentar testes dos cenários "Fora de um repositório" (`rev-parse` com código 128), "Pastas de terceiros não contam", "Leitura falha ou demora" (`process.run` que lança erro), "Troca de diretório durante uma leitura" e da ordem da stack (`package.json` com next e react, `uv.lock`, `Dockerfile`, `justfile`); verificar que todos passam

## 3. Aba Projeto e /projeto no ide

- [x] 3.1 Mover `projectTab` do `register.tsx` para `mods/ide/hooks/project/tab.tsx` (`drawProjectTab`), lendo o atom `overview`, e apagar do `register.tsx` o `readProject`, o atom `project` e o import de `GLANCE_FILE`; verificar com `grep -n "project.json\|GLANCE_FILE\|readProject" mods/ide/hooks/register.tsx` sem resultado
- [x] 3.2 Ligar no `register.tsx` os gatilhos da coleta (`session.start`, `turn.complete`, `classic.CwdChanged`, `$.clock.every` de 20 s e o botão `refresh`, que passa a chamar o `refresh` do repo e a coleta) e registrar `/projeto`, que espera a leitura e devolve `summary`. Verificar com testes do `modal.test.tsx`, que já monta o painel e dispara eventos pelo `$` do teste: "Só o ide instalado" (montar a aba sem `project.json`), "Arquivo antigo na pasta da sessão" (`fs.read` de `project.json` com outro nome), "Commit feito pelo Claude" (`$.turn.complete` com o `git log` trocado), "Painel recolhido" e "/projeto logo no início" (`$.command.run`), o botão `refresh` chamando a coleta (contar as chamadas a `git ls-files`), o `clock.every` de 20 s registrado e "Status line sem branch"
- [x] 3.3 Adaptar o teste "Projeto shows…" do `modal.test.tsx` para não usar arquivo (anotando a mudança ao lado do nome dele no `baseline.txt`) e rodar a suíte inteira; verificar que cada nome do `baseline.txt` existe e passa e que `claude plugin validate mods/ide` passa
- [x] 3.4 Verificar que os imports vão só de `register.tsx` para `project/` (`grep -n "register" mods/ide/hooks/project/*` sem resultado), que o `register.tsx` tem menos linhas que as 2.062 da 0.6.0 (`wc -l`) e que `project/collect.ts` e `project/tab.tsx` têm menos de 400 linhas cada

## 4. Documentação

- [x] 4.0 Fazer o `scripts/update.sh` do claude-ide desinstalar `project-glance@claude-project-glance` quando ele estiver instalado; verificar com `bash -n scripts/update.sh` e lendo o trecho
- [x] 4.1 Atualizar o README de `mods/ide/` (a aba Projeto e o `/projeto` são do ide, sem precisar do glance) e o README da raiz do claude-ide; verificar que eles não citam mais `project.json` nem a instalação do glance

## 5. Teste real e publicação

- [x] 5.1 Abrir uma sessão com `claude --settings '{"enabledPlugins":{"ide@claude-mods":false,"project-glance@claude-project-glance":false}}' --plugin-dir ~/Projects/claude-mods/claude-ide/mods/ide` e conferir com `/plugin` que só o ide da pasta está carregado; verificar à mão que a aba Projeto (`ctrl+x 8`) mostra os dados, que `/projeto` imprime o resumo e que o spec continua abrindo com `/spec`
- [x] 5.2 Com aprovação da pessoa: merge da `merge-glance` na `main` do claude-ide, depois `scripts/release.sh ide minor` (0.7.0), depois conferir com `claude plugin list` o ide 0.7.0. Só então `claude plugin uninstall project-glance@claude-project-glance`, `claude plugin marketplace remove claude-project-glance` e `/reload-plugins`. Verificar que `~/.claude/settings.json` não cita mais `project-glance`, que o menu `/` mostra um único `/projeto` e que a aba Projeto mostra os dados na sessão
- [x] 5.3 Com aprovação da pessoa: commitar no claude-project-glance só um README de aviso (incorporado ao claude-ide, rollback em uma linha); verificar com `git show --stat HEAD` que só o README mudou e que `claude-spec/scripts/check-ui-kit.sh mods/spec` continua passando
- [x] 5.4 Verificar que o spec não foi tocado: `git -C ~/Projects/claude-mods/claude-spec status --short mods scripts` sem saída e nenhum commit novo em `mods/` ou `scripts/` desde o início da change

## Workflow follow-up

- Arquivar a change (`openspec archive merge-glance-into-ide`) depois da 5.2. A spec `project-glance-band` fica só com "Origem dos tokens comuns", que continua verdadeira enquanto o check do spec apontar para o repositório do glance. Movê-la fica para uma change que mexa no spec.
