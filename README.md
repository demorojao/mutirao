# Mutirão

O mundo tá esquentando. Seu bairro pode esfriar.

Mutirão é um app do bem do bairro: plantar e trocar sementes, convocar mutirão de limpeza, emprestar ferramentas entre vizinhos e competir de forma amigável entre bairros. O bairro com mais pontos leva o selo **ar mais fresco** — a recompensa é o próprio ar.

## O que funciona hoje (v0.1.0)

- Registrar ação: plantar (50 pts), limpar (40), doar sementes (20), emprestar ferramenta (15), mutirão concluído (100).
- Placar de bairros ordenado por pontos, com selo para o primeiro.
- API Node/TypeScript sem framework, interface React.
- Validação de entrada com schema, rate limit, CORS restrito, headers de segurança e log sem dados pessoais.

## Limites honestos

- Dados em memória: reiniciar apaga tudo. Persistência é o próximo passo.
- Sem login nesta versão: pontos são simbólicos e podem ser inflados. Não é prova oficial de nada.
- Sem foto da ação ainda.

## Começando

Pré-requisito: Node 22 ou mais novo.

```bash
npm install
npm test
npm run build
```

Para rodar: `npm start` sobe a API em `http://127.0.0.1:3000` e `npm run dev` sobe a interface com proxy para a API.

Exemplo de uso da API em [`examples/registrar-acao.sh`](examples/registrar-acao.sh). Arquitetura e limites em [`docs/arquitetura.md`](docs/arquitetura.md).

## Segurança

Achou um problema? Veja [`SECURITY.md`](SECURITY.md). Não abra issue pública com detalhe explorável.

## Contribuindo

Veja [`CONTRIBUTING.md`](CONTRIBUTING.md) e o [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## Licença

[MIT](LICENSE) © 2026 João Vitor Joukoski da Cruz
