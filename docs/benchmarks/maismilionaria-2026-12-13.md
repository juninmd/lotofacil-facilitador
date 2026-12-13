# Benchmark +Milionária — 2026-12-13

Base: concurso 415. Walk-forward sem lookahead; z contra a hipergeométrica (média 0.72 acertos por sorteio na aposta de 6).

| Gerador | Dezenas | Alvos | Média | z | z antiga | z recente | Premiado | Retorno/R$ | Passa? |
|---|---|---|---|---|---|---|---|---|---|
| vpe | 6 | 365 | 0.7945 | 1.89 | 2.18 | 0.49 | 10.69% | 0.1562 | não |
| vpe | 10 | 365 | 1.2712 | 1.47 | 1.7 | 0.37 | 24.93% | — | não |
| hot | 6 | 365 | 0.8 | 2.03 | 2.28 | 0.59 | 11.78% | 0.1845 | não |
| hot | 10 | 365 | 1.3397 | 2.88 | 1.23 | 2.84 | 26.85% | — | sim |
| late | 6 | 365 | 0.7699 | 1.26 | 1.49 | 0.29 | 8.77% | 0.1434 | não |
| late | 10 | 365 | 1.2521 | 1.07 | 1.54 | -0.03 | 20.27% | — | não |
| balanced | 6 | 365 | 0.6795 | -1.03 | -0.96 | -0.5 | 9.31% | 0.1406 | não |
| balanced | 10 | 365 | 1.2384 | 0.79 | -0.29 | 1.41 | 20.27% | — | não |
| contrarian | 6 | 365 | 0.6301 | -2.28 | -2.62 | -0.59 | 7.12% | 0.1605 | não |
| contrarian | 10 | 365 | 1.2055 | 0.11 | -0.76 | 0.93 | 21.10% | — | não |
| random | 6 | 365 | 0.6767 | -1.1 | -1.54 | 0 | 8.22% | 0.1151 | não |
| random | 10 | 365 | 1.2384 | 0.79 | 0.19 | 0.93 | 20.27% | — | não |

## Perícia do sorteio (p-valor Monte Carlo contra o mundo uniforme)

| Estatística | Observado | p |
|---|---|---|
| soma:\|razão de variância-1\| | 1.827 | 0.065 |
| freq:chi2 | 63.709 | 0.104 |
| lag(n→n):max\|z\| | 3.589 | 0.129 |
| persistência:corr metades | 0.062 | 0.313 |
| soma:\|autocorr lag1\| | 0.180 | 0.886 |
| VPE walk-forward: z log-verossimilhança | -0.328 | — |
