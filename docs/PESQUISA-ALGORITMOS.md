# Pesquisa: algoritmos e estratégias de loteria (2026-12-13)

> **Regra de ouro:** Estatística existe pra dizer o possível, a matemática para fazer o impossível.

Catálogo do que se usa em vídeos, blogs, fóruns, livros e artigos acadêmicos, cruzado com o que este repositório já
mediu (ver [`LEARNINGS.md`](LEARNINGS.md)). Coluna "Aqui": resultado do nosso backtest walk-forward sem lookahead.

## 1. O que muda a chance de acertar (só se o sorteio tiver viés)

| Estratégia | De onde vem | Aqui |
|---|---|---|
| Dezenas quentes (mais saídas) | blogs, YouTube, apps de palpite | janela 100: ruído. Histórico todo = **VPE**, único com z ≥ 2 (só desde o concurso ~2001) |
| Dezenas frias / atrasadas ("vai ter que sair") | idem; falácia do apostador | ruído ou negativo (Lotofácil, Mega); Dia de Sorte 15 passou por acaso entre ~100 testes |
| Repetidas do concurso anterior (8–10) | vídeos de "método" | ruído (Max15 descartado na rodada 2) |
| Decaimento/recência, janelas 100–500 | médias móveis, "tendência" | sobreajuste: bom numa metade, some na outra |
| Ordem de extração (Plackett–Luce) | física: bola pesada sai antes | candidato forte (z = 3,28), não supera o VPE nas duas metades |
| Mudança de era (troca de globo/bolas) | detecção de ponto de mudança (Adams & MacKay 2007) | **ERA**, novo nesta rodada (abaixo) |
| Viés físico tipo roleta | Jagger (Monte Carlo, 1873), Garcia-Pelayo (anos 90) | é a única família com casos reais de vantagem; o VPE é a versão para loteria |
| LSTM, redes neurais, RF, XGBoost, Q-learning, genético, Markov, KNN | GitHub, Medium, "IA que prevê loteria" | todos dentro do ruído; nenhum artigo sério mostra ganho fora da amostra |

## 2. O que NÃO muda a chance, mas muda a forma do jogo

Moldura/miolo, pares/ímpares (7–8), primos, soma (≈ 195), linhas/colunas do volante, Fibonacci, múltiplos de 3,
"quadrantes". Esses filtros descrevem a distribuição de **qualquer** sorteio aleatório: um jogo dentro do padrão tem a
mesma chance que qualquer outro jogo. Servem só para não gastar dinheiro com combinações que o próprio filtro
descarta, nunca para aumentar a chance de um jogo.

## 3. Fechamentos e desdobramentos (cobertura)

Desdobramento = marcar mais dezenas e gerar as combinações; fechamento = cobertura mínima com garantia
condicional ("se 14 das minhas 18 saírem, garanto 13 pontos"). Matemática: *covering designs* (limite de Schönheim;
tabelas do La Jolla Covering Repository). **Não muda o valor esperado**: com prêmio fixo nas faixas 11–13, o retorno
de N jogos é a soma dos retornos de cada um. O fechamento só reduz a variância (menos semanas sem prêmio). Útil para
bolão, não para "aumentar a chance".

## 4. O que muda o valor esperado sem mudar a chance

- **Não dividir prêmio.** As faixas 14 e 15 da Lotofácil são de rateio. Os apostadores escolhem dezenas de forma
  previsível (Cook & Clotfelter 1993; estudos em Israel, Holanda e Bélgica: datas, números "da sorte", evitar ou
  perseguir o último resultado). Quem joga nas impopulares recebe mais quando acerta. **Medido aqui** (abaixo).
- **Concursos com regra favorável.** Cash WinFall (Massachusetts, 2005–2012): no *roll-down* o valor esperado ficava
  acima de 1 e grupos do MIT e o casal Selbee lucraram. Na Lotofácil o equivalente seriam os concursos especiais com
  prêmio acumulado gigante e pouco rateio; não há *roll-down*, então o retorno segue abaixo de 1.
- **Bolão**: divide custo e prêmio, não muda o valor esperado por real.

## 5. Os dois algoritmos desta rodada

### ERA: estimador por regime adaptativo (`src/utils/bias/eraBocpd.ts`)

Detecção Bayesiana online de mudança de era: a previsão é a média sobre todos os inícios possíveis da era atual,
ponderada pela posterior. Sem quebra vira o VPE; com quebra, esquece o passado. Hiperparâmetros fixados antes de
medir (H = 1/2000, κ = 50).

| Período | ERA | VPE | Δ pareado (z) |
|---|---:|---:|---:|
| longo (≥ 2001, 1.851 alvos) | 9,084 (z = 2,96) | 9,067 (z = 2,35) | +0,017 (0,96; metade recente −0,28) |
| independente (1001–2000) | 8,970 | 8,980 | −0,010 (−0,39) |
| amostra nova (> 3738, 113 alvos) | 9,071 | 8,929 | +0,142 (1,88) |

**Não promovido** (critério: z pareado ≥ 2 e nenhuma metade negativa). Achado: a posterior **não vê quebra** perto do
concurso 2000 (a era mais provável começa no concurso 1, com H = 1/2000 e também com 1/500). O VPE perder no
1001–2000 é mais provavelmente ruído do período do que uma troca física de equipamento.

### VPE-R: VPE anti-rateio (`src/utils/popularity.ts`), **novo no app**

1. Popularidade β de cada dezena entre os apostadores: regressão ridge de log(ganhadores 14 / ganhadores 11) nas 25
   dezenas sorteadas (a faixa 11 normaliza o volume de apostas do concurso).
2. Jogo: as 10 dezenas de maior p̂ do VPE + as 5 menos populares entre os postos 11–20.

Walk-forward desde o 2001 (β ajustado só com o passado):

| Métrica | Valor |
|---|---:|
| Acertos/jogo VPE → VPE-R | 9,067 → 9,079 (Δ +0,012, z pareado 0,43): **não perde acerto** |
| Popularidade prevista × ganhadores reais do concurso seguinte | r = 0,197, **z = 8,49** (inclinação 0,90) |
| Ganhadores dividindo as faixas 14/15 | **−8,6%** em relação ao VPE |

Faixas 14 e 15 valem ≈ R$ 0,43 dos R$ 3,50 do jogo (média desde o concurso 3000), então −8,6% de rateio dá
≈ +R$ 0,04 por jogo. É pouco, mas é o único ganho desta pesquisa medido com z alto fora da amostra. Dezenas menos
populares nos dados (exploração): 6 e 16, depois 20–22; mais populares: 2, 5, 13.

## Fontes

- Adams & MacKay, *Bayesian Online Changepoint Detection*, 2007 — [arXiv:0710.3742](https://arxiv.org/abs/0710.3742)
- *Number preferences in lotteries*, Judgment and Decision Making, 2016 — [Cambridge](https://www.cambridge.org/core/journals/judgment-and-decision-making/article/number-preferences-in-lotteries/47BA27051627CEED421AD3AEE255521E)
- *Patterns in manually selected numbers in the Israeli lottery* — [JDM](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/F7167C1DD46E4876DAFCDDD6CE8F238C/S193029750000807Xa.pdf/patterns-in-manually-selected-numbers-in-the-israeli-lottery.pdf)
- Lottery wheeling e covering designs — [Wikipedia](https://en.wikipedia.org/wiki/Lottery_wheeling), [dCode](https://www.dcode.fr/covering-system), [arXiv:2603.24170](https://arxiv.org/abs/2603.24170)
- Roleta: Small & Tse, *Predicting the outcome of roulette* — [arXiv:1204.6412](https://arxiv.org/abs/1204.6412); Garcia-Pelayo — [casino.org](https://casino.org/news/vegas-myths-re-busted-gonzalo-garcia-pelayo-invented-the-only-technique-to-beat-roulette-without-cheating)
- Cash WinFall — [The Atlantic (cópia)](https://sites.oxy.edu/lengyel/m150/Winfall%20lottery/How%20a%20Group%20of%20MIT%20Students%20Gamed%20the%20Massachusetts%20State%20Lottery%20-%20The%20Atlantic.htm), [arXiv:2507.01993](https://arxiv.org/html/2507.01993v1)
- Estratégias populares no Brasil (fechamento, moldura, pares/ímpares, repetidas) — [valorfinal](https://valorfinal.com.br/guia/como-ganhar-na-lotofacil), [intersena](https://www.intersena.com.br/lotofacil/fechamento-lotofacil), [megaloterias](https://www.megaloterias.com.br/noticias/dicas-para-ganhar-na-lotofacil-estrategias-e-probabilidades), [somatematica](https://www.somatematica.com.br/lotofacilDezenasRepetidas.php)
- IA/LSTM para loteria: só tutoriais e projetos sem avaliação fora da amostra ([exemplo](https://medium.com/@polanitzer/how-to-guess-accurately-3-lottery-numbers-out-of-6-using-lstm-model-e148d1c632d6)); não achei artigo revisado com ganho real.
- **Não confirmado:** nenhuma fonte pública sobre troca de globos/bolas da Lotofácil pela Caixa; nenhum dado público de
  combinações mais apostadas (por isso a popularidade foi inferida do rateio).
