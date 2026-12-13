# Benchmark Lotomania — 2026-12-13

Base: concurso 3010. Walk-forward sem lookahead; z contra a hipergeométrica (média 10 acertos por sorteio na aposta de 50).

| Gerador | Dezenas | Alvos | Média | z | z antiga | z recente | Premiado | Retorno/R$ | Passa? |
|---|---|---|---|---|---|---|---|---|---|
| vpe | 50 | 2000 | 9.9825 | -0.39 | -1.21 | 0.66 | 1.30% | 0.0311 | não |
| hot | 50 | 2000 | 10.002 | 0.04 | -0.85 | 0.91 | 1.00% | 0.0587 | não |
| late | 50 | 2000 | 10.032 | 0.71 | 1.34 | -0.33 | 1.05% | 0.0332 | não |
| balanced | 50 | 2000 | 9.9405 | -1.32 | -1.23 | -0.65 | 1.10% | 0.061 | não |
| contrarian | 50 | 2000 | 10.04 | 0.89 | 0 | 1.26 | 0.95% | 0.0718 | não |
| random | 50 | 2000 | 9.9435 | -1.26 | -1.27 | -0.5 | 1.10% | 0.061 | não |

## Perícia do sorteio (p-valor Monte Carlo contra o mundo uniforme)

| Estatística | Observado | p |
|---|---|---|
| soma:\|autocorr lag1\| | 1.685 | 0.104 |
| soma:\|razão de variância-1\| | 1.408 | 0.124 |
| freq:chi2 | 102.384 | 0.423 |
| lag(n→n):max\|z\| | 2.840 | 0.731 |
| persistência:corr metades | -0.085 | 0.811 |
| VPE walk-forward: z log-verossimilhança | -1.161 | — |
