# Mutirão

O mundo tá esquentando. Seu bairro pode esfriar.

Mutirão é um app do bem do bairro: plantar e trocar sementes, convocar mutirão de limpeza, emprestar ferramentas entre vizinhos e competir de forma amigável entre bairros. O bairro com mais pontos leva o selo **ar mais fresco** — a recompensa é o próprio ar.

## O que funciona hoje (v0.2.0)

- Registrar ação: plantar (50 pts), limpar (40), doar sementes (20), emprestar ferramenta (15), mutirão concluído (100).
- Placar de bairros ordenado por pontos, com selo para o primeiro. "Carianos", "CARIANOS" e "carianos " são o mesmo bairro no placar.
- Um processo só em produção: o servidor Node/TypeScript serve a API e a interface React buildada.
- Persistência em arquivo JSON com escrita atômica (`data/mutirao.json`): reiniciar não apaga o placar.
- Validação de entrada com schema, rate limit de escrita e de leitura, CORS restrito, headers de segurança e log sem dados pessoais.
- 25 testes automatizados cobrindo validação, placar, persistência, arquivo corrompido, path traversal e rate limit.

## Limites honestos

- Sem login nesta versão: pontos são simbólicos e podem ser inflados. Não é prova oficial de nada.
- Sem foto da ação ainda.
- Persistência em arquivo serve para instância única. O schema Postgres está pronto em [`docs/postgres.sql`](docs/postgres.sql) e a interface `ActionStore` é o contrato para trocar sem mudar rotas nem front.

## Começando

Pré-requisito: Node 22 ou mais novo.

```bash
npm install
npm test
npm run build
npm start
```

`npm start` sobe tudo em `http://127.0.0.1:3000` (interface + API). Para desenvolver o front com recarga automática, rode `npm start` num terminal e `npm run dev` em outro.

Configuração por variável de ambiente, veja [`.env.example`](.env.example): `PORT`, `HOST`, `ALLOWED_ORIGINS` e `DATA_FILE` (vazio = só memória).

Exemplo de uso da API em [`examples/registrar-acao.sh`](examples/registrar-acao.sh). Arquitetura e limites em [`docs/arquitetura.md`](docs/arquitetura.md).

## Segurança

Achou um problema? Veja [`SECURITY.md`](SECURITY.md). Não abra issue pública com detalhe explorável.

## Contribuindo

Veja [`CONTRIBUTING.md`](CONTRIBUTING.md) e o [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## Licença

[MIT](LICENSE) © 2026 João Vitor Joukoski da Cruz
