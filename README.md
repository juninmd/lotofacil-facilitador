<p align="center">
  <img src="public/icon-192.png" alt="Ícone Lotofácil Facilitador" width="84" height="84" />
</p>

# Lotofácil Facilitador

[![Deploy to GitHub Pages](https://github.com/juninmd/lotofacil-facilitador/actions/workflows/pages.yml/badge.svg)](https://github.com/juninmd/lotofacil-facilitador/actions/workflows/pages.yml)
[![Validate](https://github.com/juninmd/lotofacil-facilitador/actions/workflows/validate.yml/badge.svg)](https://github.com/juninmd/lotofacil-facilitador/actions/workflows/validate.yml)
![Node 22](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![pnpm 10](https://img.shields.io/badge/pnpm-10-F69220?logo=pnpm&logoColor=white)
![PWA Ready](https://img.shields.io/badge/PWA-instal%C3%A1vel%20%26%20offline-7c3aed)

Este projeto é uma aplicação web (**PWA instalável com suporte offline**) desenvolvida para auxiliar na geração e análise de números para a Lotofácil. Ele oferece geradores, análise estatística, simulação e micro-animações CSS (respeitando `prefers-reduced-motion`). Nenhum método prevê o sorteio (veja [A verdade matemática](#a-verdade-matemática-leia-antes-de-apostar)).

> **App:** https://juninmd.github.io/lotofacil-facilitador/

![Demonstração do app: gerador, palpite, estatísticas e chances](docs/screenshots/demo.gif)

![Palpite gerado, com acertos esperados, prêmio médio e medidor de quanta gente divide o prêmio](docs/screenshots/gerador.png)

## Abas

| Aba | O que faz |
|---|---|
| ✨ Gerador | Começa pelo VPE e VPE-R (os únicos que passaram fora da amostra); outras 17 estratégias ficam em "Explorar". Permite fixar dezenas no palpite, mostra quanto o jogo dividiria o prêmio de 14/15 e traz o desdobramento abreviado com garantia comprovada |
| 🎲 Monte Carlo | Portfólio de jogos com pouca sobreposição e jogos "menos disputados" |
| 📊 Estatísticas | Frequência, atrasos e dezenas faltantes no ciclo, com o último concurso |
| 🧮 Chances | Probabilidade exata (hipergeométrica) e custo por quantidade de dezenas marcadas |
| 🔎 Concursos | Busca de concursos anteriores |
| ⭐ Meus jogos | Guarda apostas no navegador, confere sozinho quando o concurso sai (acertos e prêmio do rateio) e exporta/importa backup em JSON |

O seletor no topo troca para as outras loterias da Caixa: Mega-Sena, Quina, Dupla Sena, Dia de Sorte, Timemania, Lotomania, +Milionária e Super Sete (`#<id>` na URL abre direto, ex. `#quina`); veja [Outras loterias](#outras-loterias-da-caixa).

| Estatísticas | Chances | Celular |
|---|---|---|
| ![Frequência, ciclo e atrasos](docs/screenshots/estatisticas.png) | ![Probabilidade exata, custo e perda esperada no mês](docs/screenshots/chances.png) | ![Tela inicial no celular](docs/screenshots/mobile.png) |

## PWA (instalável e offline)

- **Ícones próprios:** `public/favicon.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png` e `public/apple-touch-icon.png`.
- **Manifest:** `public/manifest.webmanifest` com caminhos relativos (`./`), funcionando tanto em `/` local quanto em `/lotofacil-facilitador/` no GitHub Pages.
- **Service Worker:** `public/sw.js` (`NetworkFirst` para navegação HTML com fallback offline e `CacheFirst` para `/assets/*`, ícones e manifest). Registrado automaticamente apenas em produção.

## Tecnologias

React 19, TypeScript, Vite 8, Tailwind CSS 4, TensorFlow.js (estratégias de ML) e Vitest. Componentes de UI: [`@juninmd/sonido`](https://github.com/juninmd/sonido) (ver `docs/sonido-migration/`). Gerenciador de pacotes: **pnpm** (`pnpm-lock.yaml`).

## Arquitetura

- `src/App.tsx` e `src/lottery.ts`: seletor das 9 loterias, com estado sincronizado ao hash da URL (`#quina`, `#supersete` etc.).
- `src/LotofacilApp.tsx` + `src/components/`: abas da Lotofácil (gerador, Monte Carlo, estatísticas, chances, concursos e Meus jogos), carregadas sob demanda.
- `src/games/`: motor genérico *k de n* (`catalog.ts` descreve cada loteria; regras, geradores, benchmark e UI leem o `GameSpec`). Históricos em `src/data/` são importados dinamicamente por jogo.
- `src/supersete/`: módulo próprio para as 7 colunas de dígitos do Super Sete.
- `src/lotofacil/`: histórico embutido e modelo de popularidade usado pelo VPE-R.
- `src/caixa/`: script que preenche o volante no site da Caixa (`volante.js` roda lá, colado no console).
- `src/mygames/`: "Meus jogos" em `localStorage`, com validação de entrada e conferência contra o histórico.
- `src/utils/`: probabilidade, estatística, Monte Carlo, VPE/perícia, fórmulas e benchmarks. `docs/` guarda os relatórios e aprendizados.

## Como rodar

Requisitos: Node.js 22 (versão usada no deploy) e pnpm.

```bash
git clone https://github.com/juninmd/lotofacil-facilitador.git
cd lotofacil-facilitador
pnpm install
pnpm dev            # http://localhost:5173
```

### Scripts

| Comando | Uso |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento (Vite) |
| `pnpm build` | `tsc -b` + build de produção em `dist/` |
| `pnpm typecheck` | Checagem de tipos (`tsc -b`) |
| `pnpm preview` | Serve o build |
| `pnpm test` | Suíte determinística (Vitest) |
| `pnpm test:coverage` | Relatório de cobertura |
| `pnpm test:backtest` | Backtest e benchmarks com dados reais da Caixa (fora do CI) |
| `pnpm data:update` | Baixa o histórico completo para `src/data/lotofacil-history.json` (API comunitária, com fallback para a Caixa) |
| `pnpm data:update:mega` | Mesmo, para a Mega-Sena: `src/data/megasena-history.json` |
| `pnpm bench:mega` | Benchmark walk-forward dos geradores da Mega-Sena; escreve `docs/benchmarks/megasena-*.md` |
| `pnpm data:update:quina` / `pnpm bench:quina` | Mesmos dois, para a Quina |
| `node scripts/fetch_history.mjs <id>` | Histórico de qualquer jogo: `duplasena`, `diadesorte`, `timemania`, `lotomania`, `maismilionaria`, `supersete` |
| `npx vitest run --config vitest.backtest.config.ts src/games -t <id>` | Benchmark de qualquer jogo do motor genérico (Super Sete: `src/supersete`) |
| `pnpm lint` | ESLint (TypeScript/React) |

### Dados

O histórico fica versionado em `src/data/<loteria>-history.json`; `pnpm data:update` (ou `node scripts/fetch_history.mjs <id>`) o atualiza. O workflow `data.yml` faz isso todo dia às 23h (Brasília) para as 9 loterias: commita só `src/data/` depois de lint, tipos e testes e dispara o deploy. O script recusa gravar um histórico menor que o salvo (falha parcial da fonte); `--force` libera. A aba da Lotofácil abre com esse histórico e só pede à API da Caixa os concursos mais novos. Não há variáveis de ambiente obrigatórias.

### Deploy

O deploy para produção roda automaticamente a cada push na branch `master`, publicando no GitHub Pages via o workflow `.github/workflows/pages.yml`. `pnpm build` local usa a base `/`; no deploy o build usa o caminho `/lotofacil-facilitador/` (`vite build --base=/lotofacil-facilitador/`), que depois é publicado automaticamente pelo GitHub Actions.

Para fazer o deploy manualmente:

1. `pnpm build` — gera os arquivos em `dist/`
2. `pnpm preview` — visualiza localmente o build antes de publicar

O workflow `.github/workflows/pages.yml` cuida do restante: o job `check` roda `pnpm lint`, `tsc -b` e `pnpm test`, o job `build` compila e envia o artefato, e só se passarem o job `deploy` publica no GitHub Pages.

**Rollback:** reverta o commit em `master` (`git revert <sha>` e push, ou PR de revert); o deploy roda de novo com a versão anterior. Para republicar sem commit novo, use *Run workflow* em `Deploy to GitHub Pages` (`workflow_dispatch`).

## Monte Carlo & jogos menos disputados

Aba **Monte Carlo** (`src/utils/mc/`):

- **Portfólio otimizado**: busca local sobre sorteios simulados (números aleatórios
  comuns) escolhe jogos com pouca sobreposição. Recozimento simulado + troca de dezenas. Medido em 300 mil
  sorteios *fora da amostra*: P(≥1 prêmio) sobe de 43,5→49,4% (5 jogos), 67,1→77,4% (10) e 89,8→96,1% (20).
  Relatório completo em [`docs/HOMOLOGACAO.md`](docs/HOMOLOGACAO.md).
- **Modelo de multidão**: regressão de Poisson nos rateios reais (ganhadores de 14/15
  por concurso) mostra quais formatos de jogo são populares. Validado em hold-out
  temporal: jogos previstos "menos disputados" têm ~40% menos co-ganhadores no 14.
  Isso aumenta o prêmio *condicional* a acertar — não a chance de acertar.
- O retorno esperado por real continua negativo (~−57%): nenhum método prevê o sorteio.

## Mega-Sena (6 de 60)

`src/games/` é o motor genérico das loterias *k de n* (regras, geradores, benchmark e UI lidos de um `GameSpec` em
`src/games/catalog.ts`). A Mega-Sena é o primeiro jogo nele: regras e preços (R$ 6 a simples, 6 a 20 dezenas, custo C(m,6)·R$ 6),
probabilidade exata de sena/quina/quadra, 6 geradores (VPE, quentes, atrasadas, padrões reais, menos disputado e
surpresinha) e um benchmark walk-forward sem lookahead com o mesmo critério de promoção da Lotofácil (z ≥ 2 e z ≥ 1 nas
duas metades). O app lê só o histórico versionado: a API da Caixa não libera CORS no navegador.
Resultado da primeira rodada em [docs/benchmarks/megasena-2026-12-11.md](docs/benchmarks/megasena-2026-12-11.md):
nenhum gerador passa.

**Menos disputado** é o padrão da Mega-Sena. `src/games/sharePopularity.ts` aprende no rateio da quadra quais dezenas o público
marca; fora da amostra, isso prevê quantos dividem a sena (os 20% menos disputados saíram com 0,63 dos ganhadores esperados,
os 20% mais disputados com 1,82). Não muda a chance de acertar. Relatório:
[docs/benchmarks/megasena-disputa-2027-01-02.md](docs/benchmarks/megasena-disputa-2027-01-02.md).

## Vários jogos e preenchimento no site da Caixa

Em todas as loterias *k de n* o gerador faz de 1 a 20 jogos distintos por vez, montados de dois jeitos:

- **Espalhar** (padrão, `src/utils/spread.ts`): o 1º jogo é o do algoritmo; os outros minimizam a chance exata de dois jogos
  premiarem no mesmo sorteio. Com o mesmo gasto, a chance de sair ao menos um prêmio na Lotofácil vai de ≈ 36% para ≈ 50%
  (5 jogos), de ≈ 50% para ≈ 78% (10) e de ≈ 64% para ≈ 97% (20). O número esperado de prêmios não aumenta.
- **Concentrar** (`src/utils/batch.ts`): todos os jogos saem do grupo de dezenas mais bem colocado pelo algoritmo. Ganha menos
  vezes, mas com mais prêmios juntos quando ganha.

“Copiar script para o site da Caixa” gera um script (`src/caixa/`) para colar no console do
[Loterias Online](https://www.loteriasonline.caixa.gov.br/silce-web/), com a página de aposta da loteria aberta. Um painel
marca as dezenas do primeiro jogo e, a cada clique em “Pôr no carrinho e seguir”, passa ao próximo. O pagamento fica com
você. Trevos, mês da sorte e time do coração são marcados à mão (o painel mostra quais). Super Sete não tem script. O script
depende dos ids da página da Caixa (`n01`..., `aumentarnumero`, `colocarnocarrinho`); se ela mudar, ajuste `volante.js`.

## Outras loterias da Caixa

As loterias *k de n* usam o mesmo motor (`src/games/`), cada uma descrita por um spec em `src/games/catalog.ts`. Preços da tabela de
jul/2025; histórico completo versionado em `src/data/`. Rodada 0 de cada uma em `docs/benchmarks/<id>-2026-12-13.md`.

| Jogo | Sorteio | Aposta | Simples | Particularidade |
|---|---|---|---|---|
| Quina | 5 de 80 | 5 a 15 dezenas | R$ 3,00 | paga de 2 a 5 acertos |
| Dupla Sena | 6 de 50, 2 sorteios | 6 a 15 dezenas | R$ 3,00 | a aposta vale nos 2 sorteios |
| Dia de Sorte | 7 de 31 + mês | 7 a 15 dezenas | R$ 2,50 | mês da sorte sugerido ao acaso (1 em 12) |
| Timemania | 7 de 80 + time | 10 dezenas fixas | R$ 3,50 | time do coração fica com você (1 em 80) |
| Lotomania | 20 de 100 (00–99) | 50 dezenas fixas | R$ 3,00 | 0 acertos também paga |
| +Milionária | 6 de 50 + 2 trevos de 6 | 6 a 12 dezenas e 2 a 6 trevos | R$ 6,00 | 10 faixas dezenas × trevos; trevos ao acaso |
| Super Sete | 1 dígito em cada uma de 7 colunas | 7 a 21 números (1–3 por coluna) | R$ 3,00 | módulo próprio (`src/supersete/`); paga 3 a 7 colunas |

Nenhum gerador foi promovido. Dois passaram a regra das duas metades por pouco (Dia de Sorte atrasadas com 15 e
+Milionária quentes com 10), mas entre ~100 combinações testadas isso é esperado do acaso; ficam pré-registrados para
confirmação em concursos novos (ver `docs/LEARNINGS.md`).

## Loterias internacionais (sem dados brasileiros)

`src/utils/intl/` aplica a mesma perícia e a fórmula VPE a qualquer loteria *k de n* (Powerball 5/69, Mega Millions 5/70,
NY Lotto 6/59, Take 5, Cash4Life). Baixe os históricos públicos com `node scripts/fetch_intl.mjs` (requer acesso a
`data.ny.gov`) e rode `npx vitest run --config vitest.backtest.config.ts src/utils/intl` para gerar `docs/INTERNACIONAL.md`.
Validado em mundos sintéticos: sem viés nada é sinalizado; com viés injetado a frequência, a persistência e o VPE detectam.

## Perícia estatística e a fórmula VPE

`src/utils/forensics/` roda uma bateria de ~50 testes (frequências, pares, trios, dependência entre concursos,
ordem de saída das bolas, calendário, espectro, deriva, duplicatas, modelo de aprendizado grande) com p-valores exatos por
Monte Carlo. **Descoberta:** as dezenas têm um viés **real e persistente de ~±1 pp** (única coisa que sobrevive a Bonferroni;
correlação 0,48 entre metades do histórico). Tudo o mais é compatível com sorteio uniforme. A fórmula **VPE** (Bayes empírico,
`src/utils/bias/`) estima esse viés sem hiperparâmetros e vale ≈ +0,05 a +0,08 acertos/jogo (+~1 pp de P(≥11) por jogo);
combinada com o otimizador Monte Carlo, 10 jogos chegam a 78% de P(≥1 prêmio) em concursos reais fora da amostra.
Relatório completo, teste de poder e limites: [`docs/FORENSE.md`](docs/FORENSE.md).

**VPE-R (anti-rateio):** mesmo núcleo do VPE, mas as 5 dezenas da fronteira do ranking são as que os apostadores
menos escolhem (popularidade inferida do nº de ganhadores de 14 vs 11 em cada concurso, `src/utils/popularity.ts`).
Não perde acertos e, fora da amostra, reduz em ~8,6% quem divide as faixas 14 e 15. Desde a rodada 7, em jogos de
15 dezenas ele também olha o **desenho no volante**: um mapa com os 40 deslocamentos possíveis entre duas dezenas no
cartão 5×5 (`src/utils/displacementMap.ts`), somado aos pares consecutivos (`src/utils/sharePopularity.ts`). Treinado só
com ganhadores de 14, o modelo também prevê os de 15 fora da amostra. Contra o VPE, a divisão prevista cai ~26%; como o
modelo exagera nos extremos, espere algo como 18%. O medidor de disputa do resultado usa o mesmo modelo, já com essa
correção, e mostra quantos pares consecutivos o jogo tem. Pesquisa de todas as estratégias
conhecidas e o algoritmo ERA (mudança de era): [`docs/PESQUISA-ALGORITMOS.md`](docs/PESQUISA-ALGORITMOS.md).

## Laboratório de fórmulas

`src/utils/formulas/` testa **63 fórmulas** de escolha de dezenas (frequência, decaimento, atraso, Markov,
Bayes, hazard, regressão logística online, KNN, dia da semana, vizinhança no volante, pares, ensembles,
controles aleatórios) em walk-forward com Holm-Bonferroni. Resultado: **nenhuma supera o acaso**
(4/63 com p<0,05 contra ≈3,2 esperado). Relatório completo: [`docs/FORMULAS.md`](docs/FORMULAS.md).

O que funciona de verdade (mesmo custo, medido): jogos **espalhados** (+10 pp de P(≥1 prêmio) com 10 jogos)
e **menos disputados** (+~6-8% de retorno esperado). Fórmula própria **REA** (`mc/expectedReturn.ts`):
`REA = Σ P11..13·prêmio + P14·prêmio14/c + P15·pool·(1−e^{−λc})/(λc)`. Retorno segue negativo (≈ −60%);
com jackpot acumulado sobe, sem nunca ficar positivo. "Rotação cíclica" (comum em sistemas) é *pior* que aleatório.

## Homologação & Testes

O projeto usa **vitest**. Testes cobrem invariantes dos 19 geradores, funções
estatísticas puras, probabilidade exata (hipergeométrica), conferência de jogos e desdobramento.

```bash
pnpm test            # suite determinística (entra no CI)
pnpm test:coverage   # relatório de cobertura
pnpm test:backtest   # backtest + mega-benchmark com dados REAIS da Caixa (fora do CI)
```

## A verdade matemática (leia antes de apostar)

A Lotofácil sorteia 15 de 25 dezenas de forma **uniforme e independente**. O
benchmark com dados reais (`pnpm test:backtest`) comprova:

- **Prever não funciona.** Todas as estratégias (heurística, Markov, ML, ensemble)
  e até a aposta aleatória empatam na esperança de **9,0 acertos** ao marcar 15
  dezenas. Sorteios passados não influenciam os futuros.
- **A única forma real de acertar mais números** é marcar mais dezenas — o que
  aumenta a probabilidade de forma exata, ao custo de mais combinações:

  | Dezenas | Esperança | P(≥14) | Custo (combinações × R$3,50) |
  |---:|---:|---:|---:|
  | 15 | 9,0 | 1 em 21.647 | R$ 3,50 (1) |
  | 16 | 9,6 | 1 em 2.982 | R$ 56 (16) |
  | 18 | 10,8 | 1 em 147 | R$ 2.856 (816) |
  | 20 | 12,0 | 1 em 16 | R$ 54.264 (15.504) |

- **Desdobramento** (wheeling) garante um número mínimo de acertos de forma
  **matemática** (não por sorte), distribuindo um pool em vários jogos. A aba
  Gerador gera um fechamento abreviado de 16 a 18 dezenas (ex.: 17 dezenas com
  14 pontos garantidos em 8 jogos, em vez de 136) e confere a garantia por força bruta.

⚠️ Aposta é entretenimento, não investimento. Jogue com responsabilidade.

## Contribuição

Contribuições são bem-vindas! Sinta-se à vontade para abrir issues ou enviar pull requests.

## Licença

Este projeto está licenciado sob a licença MIT.
