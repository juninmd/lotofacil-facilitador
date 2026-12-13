# Benchmark Timemania — 2026-12-13

Base: concurso 2479. Walk-forward sem lookahead; z contra a hipergeométrica (média 0.875 acertos por sorteio na aposta de 10).

| Gerador | Dezenas | Alvos | Média | z | z antiga | z recente | Premiado | Retorno/R$ | Passa? |
|---|---|---|---|---|---|---|---|---|---|
| vpe | 10 | 2000 | 0.8635 | -0.61 | 0.49 | -1.35 | 4.05% | 0.0361 | não |
| hot | 10 | 2000 | 0.876 | 0.05 | 0.34 | -0.26 | 4.05% | 0.0371 | não |
| late | 10 | 2000 | 0.8625 | -0.66 | -1.32 | 0.38 | 4.85% | 0.1796 | não |
| balanced | 10 | 2000 | 0.874 | -0.05 | -0.56 | 0.49 | 4.00% | 4.9505 | não |
| contrarian | 10 | 2000 | 0.8935 | 0.98 | -0.26 | 1.65 | 4.50% | 4.956 | não |
| random | 10 | 2000 | 0.8665 | -0.45 | -0.83 | 0.19 | 3.80% | 4.9486 | não |

## Perícia do sorteio (p-valor Monte Carlo contra o mundo uniforme)

| Estatística | Observado | p |
|---|---|---|
| soma:\|autocorr lag1\| | 1.555 | 0.149 |
| lag(n→n):max\|z\| | 3.056 | 0.468 |
| freq:chi2 | 77.852 | 0.537 |
| persistência:corr metades | -0.016 | 0.567 |
| soma:\|razão de variância-1\| | 0.028 | 0.970 |
| VPE walk-forward: z log-verossimilhança | -1.253 | — |
