# Benchmark Dupla Sena — 2026-12-13

Base: concurso 3043. Walk-forward sem lookahead; z contra a hipergeométrica (média 0.72 acertos por sorteio na aposta de 6).

| Gerador | Dezenas | Alvos | Média | z | z antiga | z recente | Premiado | Retorno/R$ | Passa? |
|---|---|---|---|---|---|---|---|---|---|
| vpe | 6 | 2000 | 0.7325 | 1.05 | 1.07 | 0.42 | 1.88% | 0.0672 | não |
| vpe | 10 | 2000 | 1.2058 | 0.39 | 0.48 | 0.07 | 8.82% | — | não |
| vpe | 15 | 2000 | 1.8102 | 0.61 | 0.55 | 0.32 | 24.75% | — | não |
| hot | 6 | 2000 | 0.716 | -0.34 | 0.06 | -0.53 | 1.93% | 0.0442 | não |
| hot | 10 | 2000 | 1.2023 | 0.15 | -0.19 | 0.41 | 8.35% | — | não |
| hot | 15 | 2000 | 1.7965 | -0.21 | -0.46 | 0.17 | 23.95% | — | não |
| late | 6 | 2000 | 0.728 | 0.67 | 0.42 | 0.53 | 1.98% | 0.0812 | não |
| late | 10 | 2000 | 1.2038 | 0.26 | 0.65 | -0.29 | 9.38% | — | não |
| late | 15 | 2000 | 1.8028 | 0.16 | -0.06 | 0.29 | 24.45% | — | não |
| balanced | 6 | 2000 | 0.7272 | 0.61 | -0.95 | 1.81 | 1.90% | 0.0508 | não |
| balanced | 10 | 2000 | 1.2075 | 0.51 | 0.17 | 0.55 | 8.55% | — | não |
| balanced | 15 | 2000 | 1.7862 | -0.82 | -1.03 | -0.13 | 24.35% | — | não |
| contrarian | 6 | 2000 | 0.7295 | 0.8 | 0.36 | 0.77 | 1.57% | 0.0976 | não |
| contrarian | 10 | 2000 | 1.1955 | -0.31 | -0.07 | -0.36 | 8.25% | — | não |
| contrarian | 15 | 2000 | 1.7953 | -0.28 | 0.15 | -0.55 | 25.25% | — | não |
| random | 6 | 2000 | 0.7278 | 0.65 | -0.33 | 1.25 | 1.70% | 0.0513 | não |
| random | 10 | 2000 | 1.1985 | -0.1 | -0.43 | 0.29 | 8.28% | — | não |
| random | 15 | 2000 | 1.7815 | -1.1 | -1.47 | -0.08 | 24.57% | — | não |

## Perícia do sorteio (p-valor Monte Carlo contra o mundo uniforme)

| Estatística | Observado | p |
|---|---|---|
| lag(n→n):max\|z\| | 3.052 | 0.323 |
| freq:chi2 | 54.601 | 0.328 |
| soma:\|autocorr lag1\| | 1.063 | 0.363 |
| soma:\|razão de variância-1\| | 0.677 | 0.517 |
| persistência:corr metades | -0.115 | 0.821 |
| VPE walk-forward: z log-verossimilhança | -0.621 | — |
