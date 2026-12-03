# claude-spec

Mod do Claude Code para trabalhar com OpenSpec: um painel nas cores comuns aos mods, com teclado modal no estilo vim, que mostra as changes em execução, as tarefas e as dependências, e uma extensão das skills `openspec-*` que acrescenta o `INTENT.md` e a revisão elephant-goldfish. Detalhes em [mods/spec/README.md](mods/spec/README.md).

<p>
  <img src="docs/screenshots/spec-normal.png" alt="Painel do claude-spec em NORMAL, aba Changes" width="420">
  <img src="docs/screenshots/spec-code-detail.png" alt="Painel do claude-spec em CODE, aba Detalhe" width="420">
</p>

## Instalar em outra máquina

1. Credencial git para o github.com, porque o repositório é privado: `gh auth login` e depois `gh auth setup-git` (ou uma chave SSH).
2. No prompt de uma sessão do Claude Code no terminal:

   ```
   /plugin install spec --marketplace eusener/claude-spec
   ```

   Responda `y` para adicionar o marketplace e escolha o escopo `user` para valer em todos os projetos. Pelo shell, o mesmo comando é:

   ```
   claude plugin install spec --marketplace eusener/claude-spec
   ```

3. Atalhos `ctrl+x 9` (entrar no painel) e `ctrl+x 5`–`7` (abas): clone o repositório e rode o script, que junta os bindings ao `~/.claude/keybindings.json` sem apagar os existentes. Quem vem de uma versão anterior à 0.4.0 tira os atalhos antigos com `--prune`:

   ```
   git clone https://github.com/eusener/claude-spec.git ~/Projects/claude-mods/claude-spec
   ~/Projects/claude-mods/claude-spec/scripts/install-keybindings.sh
   ~/Projects/claude-mods/claude-spec/scripts/install-keybindings.sh spec --prune
   ```

Requisitos: o CLI `openspec` no PATH e uma Nerd Font no terminal. Nenhum outro mod é necessário: o spec funciona sozinho ou ao lado do [claude-ide](https://github.com/eusener/claude-mods).

## Atualizar

Na máquina onde o mod é editado (os arquivos ficam em `mods/spec/`):

1. Para ver as mudanças ao vivo enquanto edita, abra uma sessão com `claude --plugin-dir mods/spec`.
2. Publique:

   ```
   scripts/release.sh                         # patch
   scripts/release.sh spec minor -m "feat(spec): nova aba"
   ```

   O script valida, roda os testes, sobe a versão em `plugin.json`, commita, cria a tag `spec-v<versão>`, faz o push e atualiza a cópia instalada nesta máquina. Só roda no branch `main` e só quando há mudança não commitada em `mods/spec/`.

   Antes de publicar, o `scripts/check-ui-kit.sh` compara `mods/spec/hooks/ui-kit.ts` com a origem em `../claude-ide/mods/ide/hooks/ui-kit.ts`, então o [claude-ide](https://github.com/eusener/claude-mods) precisa estar clonado em `~/Projects/claude-mods/`, ao lado deste. Sem ele, o release avisa que não conferiu a cópia e segue. Para mudar o `ui-kit.ts`, edite a origem no claude-ide, publique o ide e copie para cá.

Nas outras máquinas:

```
claude plugin marketplace update claude-spec
claude plugin update spec@claude-spec
```

ou, com o repositório clonado, `scripts/update.sh`. Depois reinicie o Claude Code ou rode `/reload-plugins`.
