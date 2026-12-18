# ec-spec

> **Obsoleto.** O `ec-spec` foi substituído pelo **ec-studio** ([eusener/ec-studio-claude](https://github.com/eusener/ec-studio-claude)), que junta o ec-ide e o ec-spec num painel só. Para migrar, clone o ec-studio-claude e rode `scripts/update.sh --migrate`: ele instala o ec-studio, desinstala o ec-ide e o ec-spec e ajusta os atalhos. Este repositório não recebe mais mudanças.

Mod do Claude Code para trabalhar com OpenSpec: um painel nas cores comuns aos mods, com teclado modal no estilo vim, que mostra as changes em execução, as tarefas e as dependências, e uma extensão das skills `openspec-*` que acrescenta o `INTENT.md` e a revisão elephant-goldfish. Detalhes em [mods/ec-spec/README.md](mods/ec-spec/README.md).

<p>
  <img src="docs/screenshots/spec-normal.png" alt="Painel do ec-spec em NORMAL, aba Changes" width="420">
  <img src="docs/screenshots/spec-code-detail.png" alt="Painel do ec-spec em CODE, aba Detalhe" width="420">
</p>

## Instalar em outra máquina

1. Credencial git para o github.com, porque o repositório é privado: `gh auth login` e depois `gh auth setup-git` (ou uma chave SSH).
2. No prompt de uma sessão do Claude Code no terminal:

   ```
   /plugin install ec-spec --marketplace eusener/ec-spec
   ```

   Responda `y` para adicionar o marketplace e escolha o escopo `user` para valer em todos os projetos. Pelo shell, o mesmo comando é:

   ```
   claude plugin install ec-spec --marketplace eusener/ec-spec
   ```

3. Atalhos `ctrl+x 9` (entrar no painel) e `ctrl+x 5`–`7` (abas): clone o repositório e rode o script, que junta os bindings ao `~/.claude/keybindings.json` sem apagar os existentes. Quem vem de uma versão anterior à 0.4.0 tira os atalhos antigos com `--prune`:

   ```
   git clone https://github.com/eusener/ec-spec.git ~/Projects/claude-mods/ec-spec
   ~/Projects/claude-mods/ec-spec/scripts/install-keybindings.sh
   ~/Projects/claude-mods/ec-spec/scripts/install-keybindings.sh ec-spec --prune
   ```

Requisitos: o CLI `openspec` no PATH e uma Nerd Font no terminal. Nenhum outro mod é necessário: o ec-spec funciona sozinho ou ao lado do [ec-ide](https://github.com/eusener/ec-ide).

## Atualizar

Na máquina onde o mod é editado (os arquivos ficam em `mods/ec-spec/`):

1. Para ver as mudanças ao vivo enquanto edita, abra uma sessão com `claude --plugin-dir mods/ec-spec`.
2. Publique:

   ```
   scripts/release.sh                         # patch
   scripts/release.sh ec-spec minor -m "feat(ec-spec): nova aba"
   ```

   O script valida, roda os testes, sobe a versão em `plugin.json`, commita, cria a tag `ec-spec-v<versão>`, faz o push e atualiza a cópia instalada nesta máquina. Só roda no branch `main`. Publica quando há mudança não commitada em `mods/ec-spec/`, ou quando o mod já está commitado e ainda não tem tag `ec-spec-v*` ou mudou desde a última (aí o commit do release leva só o `plugin.json`). Se o marketplace ainda não estiver adicionado nesta máquina, publica e mostra os comandos para instalar.

   Antes de publicar, o `scripts/check-ui-kit.sh` compara `mods/ec-spec/hooks/ui-kit.ts` com a origem em `../ec-ide/mods/ec-ide/hooks/ui-kit.ts`, então o [ec-ide](https://github.com/eusener/ec-ide) precisa estar clonado em `~/Projects/claude-mods/ec-ide`, ao lado deste. Sem ele, o release avisa que não conferiu a cópia e segue. Para mudar o `ui-kit.ts`, edite a origem no ec-ide, publique o ec-ide e copie para cá.

Nas outras máquinas:

```
claude plugin marketplace update ec-spec
claude plugin update ec-spec@ec-spec
```

ou, com o repositório clonado, `scripts/update.sh`, que também faz a passagem abaixo, se precisar. Depois reinicie o Claude Code ou rode `/reload-plugins`.

## Vindo dos nomes antigos

Até a 0.6.5, o mod se chamava `spec`, vinha do marketplace `claude-spec` (repositório `eusener/claude-spec`), o comando era `/spec` e as skills eram `spec:intent` e `spec:review`. Numa máquina com `spec@claude-spec` instalado, instale o novo antes de tirar o antigo:

```
claude plugin marketplace add eusener/ec-spec
claude plugin install ec-spec@ec-spec
claude plugin uninstall spec@claude-spec
claude plugin marketplace remove claude-spec
```

Depois rode `/reload-plugins`. O comando passa a ser `/ec-spec` e as skills, `ec-spec:intent` e `ec-spec:review`.

## Licença

Distribuído sob a [Apache License 2.0](LICENSE). Copyright 2026 Eusener Castilho. Veja também o [NOTICE](NOTICE).
