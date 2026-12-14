# ec-spec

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

## Uso

Em um projeto que já usa o OpenSpec (tem a pasta `openspec/`), o painel abre sozinho quando o terminal tem 144 colunas ou mais. Em qualquer largura, `/ec-spec` abre ou fecha.

### Atalhos a partir do prompt

Precisam ser instalados pelo script (passo 3 de [Instalar em outra máquina](#instalar-em-outra-máquina)), que usa o `jq`. Sem eles, dê o teclado ao painel com `ctrl+x tab` ou com um clique.

| Tecla | Faz |
| --- | --- |
| `ctrl+x 9` | abre o painel, se fechado, e dá o teclado a ele |
| `ctrl+x 5` | aba Changes |
| `ctrl+x 6` | aba Detalhe |
| `ctrl+x 7` | aba Deps |

### Teclas com o painel em foco

Já vêm no plugin, sem instalar nada. O rodapé do painel mostra as que valem na aba e na linha atuais.

| Tecla | Faz |
| --- | --- |
| `j` / `k` | desce / sobe o cursor |
| `l` / `h` | entra na linha / volta um nível |
| `g` | primeira linha; na primeira, vai à última |
| `1`–`4` | abas Changes, Detalhe, Arquivos e Deps |
| `x` | executa a change selecionada |
| `v` | revisa (elephant-goldfish) |
| `y` | valida |
| `z` | arquiva (pede um segundo `z`) |
| `s` | reconcilia os artefatos depois de uma edição pelo painel |
| `n` | nova change (abas Changes e Detalhe) |
| `f` | filtra a lista (aba Changes) |
| `i` | nova change (aba Changes) ou editar aqui (arquivo aberto) |
| `e` | abre no Helix (arquivo aberto) |
| `r` | atualiza |
| `0` | ajuda |
| `-` | recolhe o painel |
| `esc` | devolve o teclado ao prompt |

Os detalhes de cada aba e ação estão no [README do mod](mods/ec-spec/README.md).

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
