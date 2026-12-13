# Benchmark Dia de Sorte — 2026-12-13

Base: concurso 1370. Walk-forward sem lookahead; z contra a hipergeométrica (média 1.5806451612903225 acertos por sorteio na aposta de 7).

| Gerador | Dezenas | Alvos | Média | z | z antiga | z recente | Premiado | Retorno/R$ | Passa? |
|---|---|---|---|---|---|---|---|---|---|
| vpe | 7 | 1320 | 1.5697 | -0.4 | -0.68 | 0.11 | 2.80% | 0.077 | não |
| vpe | 10 | 1320 | 2.2538 | -0.14 | -1.1 | 0.9 | 11.82% | — | não |
| vpe | 15 | 1320 | 3.4098 | 0.7 | -1.37 | 2.35 | 46.06% | — | não |
| hot | 7 | 1320 | 1.5697 | -0.4 | -0.28 | -0.28 | 2.65% | 0.0736 | não |
| hot | 10 | 1320 | 2.2121 | -1.51 | -0.61 | -1.52 | 12.35% | — | não |
| hot | 15 | 1320 | 3.3553 | -0.98 | -0.11 | -1.27 | 44.62% | — | não |
| late | 7 | 1320 | 1.5917 | 0.4 | 0.42 | 0.15 | 2.96% | 0.063 | não |
| late | 10 | 1320 | 2.2561 | -0.07 | -0.57 | 0.48 | 12.12% | — | não |
| late | 15 | 1320 | 3.4636 | 2.35 | 1.17 | 2.16 | 48.86% | — | sim |
| balanced | 7 | 1320 | 1.5992 | 0.68 | 0.35 | 0.62 | 2.50% | 0.073 | não |
| balanced | 10 | 1320 | 2.2561 | -0.07 | 0.2 | -0.29 | 12.73% | — | não |
| balanced | 15 | 1320 | 3.3273 | -1.84 | -1.79 | -0.81 | 43.86% | — | não |
| contrarian | 7 | 1320 | 1.5326 | -1.77 | -2.57 | 0.07 | 3.03% | 0.0709 | não |
| contrarian | 10 | 1320 | 2.2523 | -0.19 | -0.01 | -0.26 | 12.73% | — | não |
| contrarian | 15 | 1320 | 3.3356 | -1.58 | -1.73 | -0.51 | 44.32% | — | não |
| random | 7 | 1320 | 1.5576 | -0.85 | -0.95 | -0.24 | 2.88% | 0.0661 | não |
| random | 10 | 1320 | 2.2098 | -1.58 | -0.96 | -1.28 | 11.36% | — | não |
| random | 15 | 1320 | 3.3212 | -2.02 | -2.09 | -0.77 | 43.56% | — | não |

## Perícia do sorteio (p-valor Monte Carlo contra o mundo uniforme)

| Estatística | Observado | p |
|---|---|---|
| persistência:corr metades | 0.463 | 0.025 |
| lag(n→n):max\|z\| | 3.083 | 0.174 |
| freq:chi2 | 33.357 | 0.333 |
| soma:\|razão de variância-1\| | 0.137 | 0.905 |
| soma:\|autocorr lag1\| | 0.077 | 0.965 |
| VPE walk-forward: z log-verossimilhança | -1.370 | — |
