# Aprendizados: o que fazer e o que não fazer

> **Regra de ouro:** Estatística existe pra dizer o possível, a matemática para fazer o impossível.

Diário das rodadas semanais de benchmark. **Leia tudo antes de começar uma rodada** e acrescente uma seção nova no fim.
Relatórios completos em [`docs/benchmarks/`](benchmarks/). Contexto: [`FORENSE.md`](FORENSE.md).

## Regras que já se provaram (não quebre)

1. **Sem lookahead.** O gerador só vê concursos anteriores ao alvo. O VPE do app lê o JSON completo; no benchmark ele é
   recalculado só com o passado (`vpePick` em `src/utils/weekly/contenders.ts`).
2. **Duas metades.** Uma ideia só vira padrão com z ≥ 2 no total **e** z ≥ 1 na metade antiga **e** na recente.
   Testar 10 variantes e pegar a melhor numa amostra só é sobreajuste garantido (ver rodada 1).
3. **Poder estatístico.** Com 300 alvos o erro-padrão da média é ±0,07 acerto; o maior efeito real conhecido é +0,08.
   Rodada curta serve para achar **bugs** e regressões; vantagem real só se mede na rodada longa (≈1.700 alvos).
4. **Semente fixa.** `Math.random` é semeado por alvo: relatórios são comparáveis semana a semana.

## Rodada 1 (2026-11-22), base até o concurso 3738

**Funcionou**
- **VPE com o histórico todo** é o único gerador com vantagem consistente: 9,076 acertos/jogo em 1.738 alvos
  (z = 2,59; metades 1,91 e 1,74), P(≥11) 11,6% vs 10,8% do aleatório. Segue como recomendado.
- **Bug corrigido:** Random Forest, Gradient Boosting e XGBoost exigiam ≥120 concursos, mas o app entrega 100, então
  **sempre devolviam 1..15** (um jogo fixo). Agora a janela de treino se adapta (`src/utils/mlWindow.ts`) e o fallback
  usa frequência.

**Falhou (não repita sem ideia nova)**
- **Recência/decaimento no VPE** (λ = 0,9999 a 0,99), **janela 500**, **janela 100**, "frio" (menos saídos),
  repetir/evitar o último concurso, e misturas VPE + recente/último. Pareciam ótimos na 1ª metade
  (λ=0,999: z=+3,4) e somem na 2ª (z=−0,4). Clássico sobreajuste. O viés é **persistente e de longo prazo**.
- **Todos os geradores de janela 100 do app** (smart, consenso, KNN, Markov, bayesiana, genético, Q-learning, regressão,
  RF, GBDT, XGBoost, padrões, pares): todos dentro de ±1,2 z do acaso em 300 alvos. Com 100 concursos não dá para ver
  um viés de ~1 pp (ruído de ~5 pp por dezena).
- Max15 deu z=1,41 (sinal fraco) em 300 alvos: tratar como provável sorte até repetir em outra rodada.
- MLP, LSTM e Bi-LSTM são lentos demais (4 a 50 s por palpite) para ter poder; não dá para validá-los assim.

**Observações**
- Retorno com rateio real ≈ R$ 0,22 a 0,27 por R$ 1 apostado nas faixas 11–13 (sem contar raros 14/15).
- A rede do ambiente de nuvem bloqueia as APIs da loteria: a base não foi atualizada nesta rodada.

**Próximos passos (rodada 2)**
1. Dar aos geradores de ML o histórico todo (ou features de longo prazo como a frequência de VPE) e medir na rodada longa.
2. Prêmio, não só acertos: usar o nº de ganhadores do rateio para estimar dezenas populares e evitar dividir prêmio
   (eleva o retorno R$/R$ mesmo com os mesmos acertos).
3. Portfólio: medir 10 jogos VPE + cobertura (Monte Carlo) contra 10 aleatórios em P(≥11) e P(≥13).
4. Repetir Max15 na rodada longa para confirmar ou descartar.

## Rodada 2 (2026-11-29), base até o concurso 3738

**Base:** a rede da nuvem bloqueou de novo as duas APIs (`fetch failed`); a base não mudou. A rodada curta saiu
**idêntica** à da rodada 1 (mesma semente, mesma base): o benchmark é reprodutível.

**Auditoria de bugs:** cada gerador barato do app rodou em 30 janelas diferentes de 100 concursos e com 18 dezenas.
Nenhum devolve jogo inválido (repetido, fora de 1..25, tamanho errado) nem fixo. `pattern` repete jogo em 7 de 30
janelas e `smart` em 1 de 30 (determinísticos, aceitável). O VPE é sempre o mesmo jogo por desenho (lê o JSON todo).

**Ideias testadas (pré-registradas, uma variante cada, rodada longa de 1.738 alvos)**

| Ideia | Acertos/jogo | z | z antigo | z recente | P(≥11) | Decisão |
|---|---:|---:|---:|---:|---:|---|
| vpe (referência) | 9,076 | 2,59 | 1,91 | 1,74 | 11,6% | segue padrão |
| vpe estável (mín. da freq. nas 2 metades do treino) | 9,070 | 2,37 | 2,13 | 1,22 | 11,6% | não promover |
| max15 (janela 100) | 9,019 | 0,65 | 0,03 | 0,89 | 11,3% | descartado |

- **Max15 descartado.** O z=1,41 da rodada curta era sorte: em 1.738 alvos cai para 0,65 e a metade antiga é 0,03.
- **VPE estável** passa a regra das duas metades, mas é **pior que o VPE** (−0,006 acerto) e escolhe quase as mesmas
  dezenas. Não traz informação nova: exigir estabilidade só joga fora dados. Não promovido.

**Matemática (para não perder tempo de novo)**
- Qualquer transformação **monótona** da frequência (encolhimento, logit, Bayes com prior simétrico) dá o **mesmo top-15**
  que a frequência bruta. Mexer no encolhimento não muda o jogo único; só muda a amostragem ponderada.
- Para 1 jogo, acertos esperados = soma das p̂ das dezenas escolhidas: o top-15 do VPE é o ótimo dado o modelo.
  Só ganha dele quem estimar p̂ melhor, e a perícia não achou outra fonte de sinal.
- **Portfólio não muda o valor esperado.** Com prêmios fixos nas faixas 11–13, o retorno de N jogos é a soma dos
  retornos de cada um, com ou sem cobertura. Cobertura só reduz a variância (menos semanas sem prêmio). O rateio
  (popularidade) só pesa nas faixas 14 e 15, raras demais para medir em 1.738 alvos.
- O `bayesian` do app usa um classificador **global** (o mesmo para as 25 dezenas): por construção ele não enxerga o
  viés por dezena. Dar o histórico todo a ele não ajuda; seria preciso a identidade da dezena como feature.

**Próximos passos (rodada 3)**
1. Rodar com a base atualizada (rodar `pnpm data:update` localmente, fora da nuvem, e commitar o JSON).
2. Risco, não média: medir 10 jogos com cobertura vs 10 cópias do VPE em P(≥1 jogo com ≥11) e no pior mês.
3. Estimar p̂ melhor: prior hierárquico entre dezenas com o mesmo **conjunto físico de bolas** se houver registro
   público de troca de bolas/globo (a deriva CUSUM da perícia teve p=0,008).

## Rodada 3 (2026-12-06), base até o concurso 3846

**Base:** desta vez a rede liberou: `fetch_history.mjs` trouxe 108 concursos novos (3739–3846). Pela primeira vez há
uma amostra **realmente fora da amostra** para o VPE (escolhido na rodada 1 com a base até 3738).

**Rodada curta:** todos os geradores de janela 100 seguem dentro de ±1,9 z do acaso. Nenhum jogo inválido ou fixo.
Max15 de novo em 1º na curta (z=1,18) e de novo nada na longa (z=0,48): confirma o descarte.

**Ideias testadas (pré-registradas, uma variante cada)**

| Ideia | Alvos | Acertos/jogo | z | z antigo | z recente | P(≥11) | Decisão |
|---|---:|---:|---:|---:|---:|---:|---|
| vpe plackett-luce (ordem do sorteio) | 1846 | 9,094 | 3,31 | 2,98 | 1,69 | 12,3% | candidato forte, não promovido |
| vpe (referência) | 1846 | 9,068 | 2,38 | 1,61 | 1,75 | 11,2% | segue padrão |
| vpe só concursos novos (> 3738) | 108 | 8,935 | −0,55 | 0,00 | −0,78 | 5,6% | não confirmou (pouco poder) |
| plackett-luce só concursos novos | 108 | 9,037 | 0,31 | 0,22 | 0,22 | 5,6% | — |
| random só concursos novos | 108 | 8,972 | −0,24 | | | 9,3% | — |

- **Plackett–Luce** (`src/utils/bias/plackettLuce.ts`): em vez de contar QUAIS dezenas saíram, estima o "peso" de cada
  bola pela **ordem de extração** (`ordemSorteio`), por máxima verossimilhança (MM de Hunter). Física: bola com peso
  maior tende a sair mais cedo; a ordem carrega informação que a frequência joga fora. Passa a regra contra o acaso
  (z=3,31; metades 2,98 e 1,69). Sem lookahead: o ajuste a frio em cada alvo dá o mesmo resultado que o warm start.
- **Mas, pareado contra o VPE** (mesmos alvos): +0,027 acerto/jogo, z=1,66; metade antiga +0,055 (z=2,16), metade
  recente −0,002 (z=−0,11). A vantagem **sobre o VPE** não aparece nas duas metades, então não substitui o VPE no app.
  Nos 108 concursos novos foi +0,10 sobre o VPE (z=1,78): promissor, ainda sem poder. Os dois coincidem nas 15 dezenas
  em 17% dos alvos (sobreposição média 14,1 de 15).
- **VPE nos concursos novos:** 8,935 (z=−0,55). Com 108 alvos o erro-padrão é ±0,13: compatível tanto com o +0,07 do
  backtest quanto com zero. Não refuta, não confirma. Seguir acumulando.
- **Bug achado nos testes:** com separação perfeita (uma bola que sempre sai) o MLE vai ao infinito e os pesos viravam
  NaN, devolvendo 1..15. Agora o ajuste para no último ponto finito.

**Próximos passos (rodada 4)**
1. Critério pré-registrado para promover o Plackett–Luce: pareado contra o VPE com z ≥ 2 no total **e** z ≥ 0 na
   metade recente, mais os concursos novos (> 3738) somados semana a semana sem piorar.
2. Plackett–Luce encolhido (prior hierárquico nos log-pesos), análogo ao encolhimento do VPE; uma variante só.
3. Continuar medindo VPE e PL nos concursos novos a cada rodada (a amostra cresce ~6 concursos por semana).

## Mega-Sena, rodada 0 (2026-12-11), base até o concurso 3097

Walk-forward sem lookahead, 2.000 alvos, apostas de 6, 10 e 15 dezenas
([relatório](benchmarks/megasena-2026-12-11.md)).

- **Nenhum gerador passa** (z ≥ 2 e z ≥ 1 nas duas metades). Melhor: quentes com 10 dezenas, z=1,64 (metades 1,52 e
  0,80); com 15, z=1,52 (1,53 e 0,62). Recente fraca: não promover. Atrasadas é o pior (z=−1,62 com 6).
- **VPE na Mega-Sena:** z=1,02 com 6 dezenas e ~0 com 10 e 15. Log-verossimilhança walk-forward z=1,41. Sem poder.
- **Perícia:** χ² de frequência no histórico todo dá p=0,005 (as dezenas NÃO saíram uniformes), mas a correlação entre
  metades é 0,08 (p=0,29): o desvio não persiste, então não dá para explorar. Hipótese: era antiga (globos/regras
  anteriores). Próximo: repetir o χ² só depois do concurso ~1000 e testar VPE com janela recente.
- Lag, soma e variância da soma: compatíveis com uniforme (p ≥ 0,22).

## Rodada 4 (2026-12-13), base até o concurso 3851

**Base:** a rede liberou de novo: 5 concursos novos (3847–3851). Checagem de dados: todos os 3.851 concursos têm
`ordemSorteio` com 15 dezenas iguais a `listaDezenas`, e nenhum vem em ordem crescente (a ordem é a real de extração;
o PL não está aprendendo um artefato de ordenação). Média da 1ª bola por era entre 12,6 e 13,8 (uniforme = 13).

**Infra:** o teste **pareado contra o VPE** (critério pré-registrado na rodada 3) agora sai no relatório
(`src/utils/weekly/paired.ts`): mesma lista de alvos, diferença por alvo, z total e nas duas metades. Veredito
"supera" só com z ≥ 2 e nenhuma metade negativa. A amostra nova (> 3738) é pareada com o VPE da amostra nova.

**Ideias testadas (pré-registradas, uma variante cada)**

| Ideia | Alvos | Acertos/jogo | z vs acaso | Δ vs VPE | z pareado | z antigo | z recente | Decisão |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| vpe plackett-luce | 1851 | 9,094 | 3,28 | +0,026 | 1,65 | 2,12 | −0,06 | não promovido |
| consenso vpe + PL (Borda dos postos) | 1851 | 9,085 | 3,00 | +0,018 | 1,34 | 1,17 | 0,69 | não promovido |
| vpe (referência) | 1851 | 9,067 | 2,35 | — | — | — | — | segue padrão |
| PL só concursos novos | 113 | 9,027 | 0,23 | +0,097 | 1,69 | 0,53 | 1,70 | acumulando |
| vpe só concursos novos | 113 | 8,929 | −0,61 | — | — | — | — | acumulando |

- **Consenso Borda:** é o único candidato positivo sobre o VPE nas **duas** metades (1,17 e 0,69), mas o z total é
  1,34 < 2. Ele dilui a parte do PL que ganha na metade antiga. Não promovido; fica no benchmark.
- **PL:** praticamente igual à rodada 3 (só 5 alvos novos). Metade recente pareada segue ≈ 0. Na amostra nova o PL
  está +0,10 sobre o VPE (z=1,69): a única evidência a favor do PL fora da amostra. Precisa de ~4× mais concursos.
- **PL encolhido (próximo passo 2 da rodada 3) não foi testado de propósito:** encolher os log-pesos para a média por um
  fator comum é transformação monótona, então o top-15 é o mesmo do PL (mesma lição da rodada 2 com o VPE).
- **Rodada curta:** todos dentro do ruído, exceto `smart` com z=−2,22 (rodada 3: −1,89). Com 18 geradores, um |z|>2 é
  esperado por acaso (p≈0,03 cada); vigiar, não corrigir às cegas.
- `vpe decay 0.9995` e `vpe janela 500` caíram para "sinal fraco" (metade recente < 1): confirma que recência não ajuda.

**Período independente 1001–2000** (nunca usado para escolher nada; walk-forward, treino só com concursos ≤ alvo−1):

| Gerador | Alvos | Acertos/jogo | z vs acaso | z antigo | z recente | Δ vs VPE | z pareado |
|---|---:|---:|---:|---:|---:|---:|---:|
| vpe | 1000 | 8,980 | −0,52 | −1,24 | 0,51 | — | — |
| plackett-luce | 1000 | 8,992 | −0,21 | −0,55 | 0,26 | +0,012 | 0,54 |
| consenso Borda | 1000 | 8,992 | −0,21 | −0,69 | 0,40 | +0,012 | 0,65 |

- **Achado importante e desconfortável:** nos concursos 1001–2000 **nem o VPE bate o acaso** (z=−0,52). A vantagem
  do VPE só aparece a partir do 2001. Ou o viés físico surgiu/mudou por volta do concurso 2000 (troca de globo ou de
  bolas?), ou o z=2,35 do backtest longo é em parte sorte do período. Isso **enfraquece** a tese do "viés persistente"
  e explica por que a amostra nova (> 3738) também não confirma. PL e Borda ficam levemente à frente do VPE, sem poder.

**Próximos passos (rodada 5)**
1. Seguir somando a amostra nova (PL vs VPE pareado); decidir o PL só quando a amostra nova tiver ≥ 300 alvos.
2. Localizar a quebra: CUSUM/teste de ponto de mudança na frequência por dezena ao longo dos concursos (a perícia já
   viu deriva com p=0,008). Se houver uma era física, o VPE deveria treinar só dentro da era atual. Pré-registrar a
   regra de corte ANTES de medir o ganho.
3. Investigar `smart` se cair de novo abaixo de −2 (possível bug de anti-viés).

## Outras loterias, rodada 0 (2026-12-13)

Walk-forward sem lookahead, até 2.000 alvos por jogo, apostas do tamanho mínimo, 10 e 15 dezenas quando o jogo
permite ([relatórios](benchmarks/)). Barra: z ≥ 2 e z ≥ 1 nas duas metades.

| Jogo | Base | Melhor | z (antiga / recente) | Perícia: menor p | VPE walk-forward z |
|---|---|---|---|---|---|
| Quina | 7184 | vpe 5 | 1,95 (0,09 / 2,67) | lag 0,060 | 0,85 |
| Dupla Sena | 3043 | vpe 6 | 1,05 (1,07 / 0,42) | lag 0,323 | −0,62 |
| Dia de Sorte | 1370 | **atrasadas 15** | **2,35 (1,17 / 2,16)** | persistência 0,025 | −1,37 |
| Timemania | 2479 | menos disputado 10 | 0,98 (−0,26 / 1,65) | soma lag1 0,149 | −1,25 |
| Lotomania | 3010 | menos disputado 50 | 0,89 (0,00 / 1,26) | soma lag1 0,104 | −1,16 |
| +Milionária | 415 | **quentes 10** | **2,88 (1,23 / 2,84)** | variância da soma 0,065 | −0,33 |
| Super Sete | 933 | quentes 14 | −0,29 (−0,26 / −0,15) | χ² coluna 6 p=0,169 | −2,14 a 0,77 por coluna |

- **Nenhum promovido.** Dois passam a barra, mas foram ~100 combinações (jogo × gerador × tamanho): 2 a 3 com z ≥ 2 é o
  que o acaso entrega. A +Milionária tem só 365 alvos e o VPE walk-forward dela é negativo; no Dia de Sorte o VPE
  também é negativo e "atrasadas" falha com 7 e 10 dezenas. Critério pré-registrado: repetir exatamente a mesma
  configuração só nos concursos posteriores à base acima, z ≥ 2 nos alvos novos, sem reajustar nada.
- **Quina:** o VPE tem sinal só na metade recente (2,67 com 5; 3,29 com 10; 3,37 com 15) e negativo na antiga. Mesmo
  critério pré-registrado nos concursos depois de 7184.
- **Retorno/R$ enganoso:** Quina "padrões reais" 1,58 é uma quadra; Timemania ~4,95 em surpresinha, padrões e menos
  disputado é UM 6 acertos (R$ 34 mil, concurso 661) que os três pegaram porque partem do mesmo sorteio semeado.
- **Bug achado e corrigido:** a Lotomania antiga não tinha faixa de 15 acertos e o "0 acertos" era a faixa 6; mapear
  faixa por posição pagava o prêmio do 0 a quem fez 15 (retorno de 55 a 101 por real). O prêmio agora vem da descrição
  da faixa quando o rateio a tem.
- Perícia: nada abaixo de p = 0,02 em ~35 testes; compatível com sorteios uniformes.

## Rodada 5 (2026-12-13): algoritmo próprio ERA, base até o concurso 3851

Pesquisa ampla de estratégias em [`PESQUISA-ALGORITMOS.md`](PESQUISA-ALGORITMOS.md). Resumo: quase tudo que circula
(quentes/frias, atrasadas, repetidas do anterior, moldura, pares/ímpares, soma, linhas/colunas, LSTM) é filtro de
**forma**, não de probabilidade; os únicos casos históricos de vantagem real vieram de **viés físico** (roleta de Jagger
e Pelayo), de **regras do jogo** (roll-down do Cash WinFall) e de **não dividir prêmio** (dezenas impopulares).

**Ideia (pré-registrada ANTES de medir, uma variante só):** o VPE mistura eras. ERA (`src/utils/bias/eraBocpd.ts`) é
detecção Bayesiana online de ponto de mudança (Adams & MacKay, 2007): a previsão de cada dezena é a média sobre
todos os inícios possíveis da era atual, ponderada pela posterior. Sem quebra vira o VPE encolhido; com quebra,
esquece o passado. Não é transformação monótona da frequência total (lição da rodada 2), então pode mudar o top-15.
Hiperparâmetros fixos: H = 1/2000 (era média ≈ 2.000 concursos), κ = 50 (prior Beta em 60%).

**Critério de promoção (fixado antes):** pareado contra o VPE no backtest longo (≥ 2001) com z ≥ 2 e nenhuma metade
negativa; **e** no período independente 1001–2000 não pode perder do VPE (Δ ≥ 0); **e** na amostra nova (> 3738)
não pode perder do VPE.

**Segunda ideia, pré-registrada antes de medir: anti-rateio** (`src/utils/popularity.ts`). Ganhar mais por acerto em
vez de acertar mais. As faixas 14 e 15 são de rateio; para cada concurso, log(ganhadores14 / ganhadores11) mede
quanta gente apostou perto da combinação sorteada (a faixa 11 normaliza o volume). Regressão ridge (λ = 5) nas 25
dezenas dá a popularidade β_n de cada dezena entre os apostadores. **VPE-R:** fica com as 10 dezenas de maior p̂ do
VPE e completa com as 5 menos populares entre os postos 11–20 (fronteira onde a diferença de p̂ é ruído).
Critério: (a) acertos pareados contra o VPE sem perda significativa (z > −2); (b) a popularidade prevista só com o
passado tem de prever o nº real de ganhadores do concurso seguinte (walk-forward, z ≥ 2); (c) Σβ do VPE-R menor que
o do VPE. Exploração prévia (splits 1–1500→1501–2000 e 2001–3300→3301–3851) já mostrou r ≈ 0,18 fora da amostra.

**Resultados** ([relatório](benchmarks/era-2026-12-13.md))

| Ideia | Período | Acertos/jogo | z vs acaso | Δ vs VPE | z pareado | z antigo | z recente | Decisão |
|---|---|---:|---:|---:|---:|---:|---:|---|
| ERA | ≥ 2001 (1851) | 9,084 | 2,96 | +0,017 | 0,96 | 1,75 | −0,28 | não promovido |
| ERA | 1001–2000 | 8,970 | −0,77 | −0,010 | −0,39 | −0,32 | −0,23 | perde do VPE |
| ERA | > 3738 (113) | 9,071 | 0,61 | +0,142 | 1,88 | 0,90 | 1,66 | acumulando |
| VPE-R | ≥ 2001 (1851) | 9,079 | — | +0,012 | 0,43 | 0,62 | 0,00 | **promovido ao app (opção, VPE segue padrão)** |

- **ERA não passa** (z pareado 0,96 e metade recente negativa; perde do VPE no período independente). Mesmo padrão do
  PL: ganha na metade antiga e na amostra nova, empata na recente.
- **Não há quebra de era visível na frequência.** A posterior põe o início da era atual no concurso 1 com H = 1/2000 e
  também com H = 1/500 (diagnóstico, não ajuste); só com H = 1/200 corta para o recente (≈ ruído). Isso responde o
  passo 2 da rodada 4: o VPE perder em 1001–2000 é mais provavelmente ruído do período do que troca física de
  equipamento. Não procure mais "eras" na frequência sem uma data externa (registro público de troca de globo).
- **VPE-R passa os três critérios:** não perde acerto (z = 0,43); a popularidade ajustada só com o passado prevê o nº
  real de ganhadores de 14 do concurso seguinte com r = 0,197 (**z = 8,49**, inclinação 0,90, bem calibrada); e o
  jogo divide o prêmio 14/15 com **8,6% menos** gente que o do VPE. Faixas 14 e 15 ≈ R$ 0,43 por jogo de R$ 3,50
  (média desde o 3000), então ≈ +R$ 0,04 por jogo. Pequeno, mas é o único ganho com z alto fora da amostra.
- **Lição:** o sinal mais forte do histórico não está nas bolas, está nos **apostadores** (z = 8,5 contra ~2,4 do VPE).
  Dezenas menos populares: 6 e 16, depois 20–22; mais populares: 2, 5, 13.

**Próximos passos (rodada 6)**
1. Seguir somando a amostra nova para ERA, PL e VPE (decidir com ≥ 300 alvos).
2. Popularidade além da dezena: sequências, linhas/colunas cheias, repetidas do concurso anterior (apostadores
   perseguem o último resultado?). Mesmo protocolo: ajuste só com o passado, prever ganhadores do concurso seguinte.
3. Anti-rateio nas outras loterias (Mega-Sena, Quina: a sena/quina é quase todo o valor esperado e é de rateio).

## Rodada 6 (2026-12-20), base até o concurso 3858

**Base:** 3858 (o job diário de dados já tinha trazido os 7 concursos novos; `fetch_history.mjs` funcionou na nuvem).
[Relatório semanal](benchmarks/2026-12-20.md) · [popularidade e VPE-R2](benchmarks/era-2026-12-20.md).

**Rodada longa sem surpresa** (7 alvos a mais que a rodada 4/5): VPE 9,066 (z 2,31), PL 9,092 (pareado 1,65, recente
−0,06), Borda pareado 1,26, ERA pareado 0,96, VPE-R pareado 0,48. Amostra nova (> 3738, 120 alvos): ERA +0,133 e PL
+0,092 sobre o VPE, ainda sem poder. **`smart` de novo em −2,40** (rodadas 3/4: −1,89/−2,22), mas a rodada curta usa
quase os mesmos 300 alvos toda semana: não é evidência nova. O código é heurística de forma (frequência + atraso +
"momentum"), sem bug visível. Não mexer.

**Ideia 1 (pré-registrada, passo 2 da rodada 5): popularidade além da dezena.** Três formas que NÃO são combinação
linear das 25 indicadoras (moldura, soma e pares/ímpares são, e já estão no modelo por dezena): repetidas do concurso
anterior, pares consecutivos (n e n+1 juntos) e linhas/colunas cheias no volante 5×5 (`src/utils/popularityFeatures.ts`).
Critério: ganho incremental fora da amostra (walk-forward, ridge λ=5, reajuste a cada 25) com z ≥ 2 e metades ≥ 1.

| Período | Alvos | r só dezenas | r com forma | Ganho incremental z (antigo / recente) | Coef. repetidas | Coef. pares | Coef. linhas |
|---|---:|---:|---:|---:|---:|---:|---:|
| independente 1001–2000 | 1000 | 0,163 | 0,497 | 15,10 (10,77 / 10,60) | +0,004 | −0,163 | +0,034 |
| longo ≥ 2001 | 1858 | 0,162 | 0,502 | 20,75 (15,09 / 14,23) | +0,003 | −0,153 | +0,017 |

- **O maior sinal já achado no projeto.** A forma triplica o poder de prever quantos dividem o 14 (r 0,16 → 0,50),
  igual nos dois períodos. Quem faz tudo é o nº de **pares consecutivos**: apostadores evitam sequências e espalham as
  dezenas no volante. Jogo "espalhado" (≤ 6 pares) divide ~90% mais que o médio (8 pares); 9–10 pares dividem ~13% menos.
- **Ninguém persegue o último resultado:** repetidas do anterior ≈ 0 nos dois períodos. Linhas/colunas cheias ≈ 0.
- **Não é linear:** acima de 10 pares o efeito some (resíduo real −0,02 com 11+, o linear previa −0,37). Por isso o
  modelo do app usa faixas (≤6, 7, 8, 9, ≥10), não uma reta. Sem artefato: com apostas uniformes a razão 14/11 é a
  mesma para todo sorteio por simetria; o efeito só pode vir do comportamento dos apostadores.

**Ideia 2 (pré-registrada depois da 1, uma variante): VPE-R2** (`src/utils/sharePopularity.ts`). Igual ao VPE-R (10
dezenas de maior p̂ ficam), mas entre as C(10,5)=252 escolhas das 5 seguintes do ranking pega a que menos divide o
prêmio no modelo dezenas + faixas de pares. Critério: acertos pareados contra o VPE z > −2 e divisão prevista menor que
a do VPE e a do VPE-R, nos dois períodos.

| Período | Gerador | Acertos/jogo | Δ vs VPE (z; antigo / recente) | Divisão 14/15 prevista vs VPE |
|---|---|---:|---:|---:|
| 1001–2000 | vpe-r | 9,031 | +0,051 (1,42; 0,66 / 1,29) | −7,4% |
| 1001–2000 | **vpe-r2** | 9,035 | +0,055 (1,59; 1,41 / 0,88) | **−11,5%** |
| ≥ 2001 | vpe-r | 9,079 | +0,013 (0,48; 0,68 / 0,03) | −5,4% |
| ≥ 2001 | **vpe-r2** | 9,083 | +0,018 (0,65; 0,93 / 0,03) | **−15,0%** |

- **Promovido ao app** como o VPE-R em jogos de 15 dezenas (com 16+ dezenas segue o VPE-R por dezena; a forma de
  uma aposta de k dezenas é a de C(k,15) jogos, fica para depois). Não perde acerto e divide ~10% menos que o VPE-R.
- **Ressalva honesta:** a divisão é medida pelo mesmo tipo de modelo que o VPE-R2 otimiza (não dá para observar quantos
  dividiriam um jogo que não saiu). O que sustenta é que o modelo de forma prevê o nº REAL de ganhadores fora da amostra
  com z = 15 num período nunca usado, e as faixas foram calibradas fora da amostra nos dois períodos.
- **VPE-R2 entrou em `candidateContenders`** (não estava na rodada semanal de hoje, que já rodava).

**Próximos passos (rodada 7)**
1. `ShareMeter` (medidor de disputa) ainda usa só o modelo por dezena: passar para o modelo com forma em 15 dezenas,
   e mostrar "pares consecutivos" ao usuário (é a dica mais acionável do app).
2. Forma em apostas de 16–20 dezenas: média do score nos C(k,15) subjogos (amostrar se for caro).
3. Outras formas comportamentais pré-registradas, uma de cada vez:
   diagonais e "desenhos" no volante, dezenas da surpresinha. Mesmo protocolo: incremental z ≥ 2 nos dois períodos.
4. Anti-rateio com forma na Mega-Sena e Quina (a sena/quina é quase todo o valor esperado e é de rateio).
5. Seguir somando a amostra nova para ERA, PL e VPE (decidir com ≥ 300 alvos).

## Rodada 7 (2026-12-27), base até o concurso 3863

**Ideias pré-registradas (escritas ANTES de medir, uma variante cada)**

1. **Mapa de deslocamentos** (passo 3 da rodada 6: diagonais e "desenhos"). Em vez de caçar desenho por desenho, conta os
   105 pares do jogo pelo deslocamento (Δlinha, Δcoluna) no volante 5×5: 40 contagens que cobrem de uma vez vizinho
   horizontal, vertical, diagonais e espaçamentos. Base = modelo do app (25 dezenas + faixas de pares consecutivos);
   estendido = base + 40 contagens; ridge λ = 5. Critério: ganho incremental walk-forward com z ≥ 2 e metades ≥ 1, em
   1001–2000 **e** em ≥ 2001.
2. **VPE-R3**: o VPE-R2 com o modelo da ideia 1 (mesmas 252 escolhas). Só vale se a 1 passar. Critério: acertos pareados
   contra o VPE com z > −2 e divisão prevista menor que a do VPE-R2, nos dois períodos.
3. **Prova na faixa de 15** (ataca a ressalva de circularidade da rodada 6): o modelo é treinado só com ganhadores de
   **14**; ele prevê, fora da amostra, quantos ganham com **15**? Correlação de Pearson dos resíduos de Poisson com a
   previsão, z ≥ 2 e metades ≥ 1, nos dois períodos.

**Rodada longa sem surpresa** ([relatório](benchmarks/2026-12-27.md), 5 concursos novos): VPE 9,064 (z 2,27); pareados contra
o VPE: PL 1,61, Borda 1,22, ERA 0,96, VPE-R2 0,61, VPE-R 0,44. Amostra nova (> 3738, 125 alvos): ERA +0,128 (z 1,78) e
PL +0,080 (z 1,45) sobre o VPE; o próprio VPE está em 8,904 (z −0,88). `smart` −2,50 nos mesmos ~300 alvos de sempre.

**Resultados das ideias** ([relatório](benchmarks/era-2026-12-27.md))

| Medida (tudo fora da amostra) | 1001–2000 | ≥ 2001 | Critério |
|---|---:|---:|---|
| 1. r com ganhadores de 14: modelo da rodada 6 → com o mapa | 0,579 → 0,687 | 0,588 → 0,688 | |
| 1. Ganho incremental do mapa, z (antigo / recente) | 14,38 (10,35 / 9,99) | 18,97 (14,48 / 12,26) | **passa** |
| 2. VPE-R3: Δ acertos vs VPE, z (antigo / recente) | −0,03 (−0,09 / 0,04) | 1,14 (0,37 / 1,42) | **passa** (> −2) |
| 2. Divisão prevista vs VPE: R2 → R3 | −9,3% → −26,8% | −13,9% → −26,2% | **passa** |
| 3. Prevê ganhadores de **15**, z (antigo / recente) | 15,89 (11,55 / 11,06) | 13,88 (9,81 / 11,70) | **passa** |

- **VPE-R3 promovido ao app** (é o "VPE-R" em 15 dezenas; 16+ segue por dezena) e o medidor de disputa usa o mesmo modelo.
- **A ressalva da rodada 6 caiu em parte.** Treinado só com o 14, o modelo prevê quem ganha com 15: no quinto menos
  disputado saíram 0,57 / 0,65 dos ganhadores de 15 esperados pelo volume; no mais disputado, 1,78 / 1,70.
- **Mas o modelo exagera na cauda, que é onde o VPE-R3 joga.** Nos 5% menos disputados: previsto −39% / −37%, real
  −28% / −24%. A razão dos logs fica entre 0,59 e 0,76. Ganho honesto do VPE-R3 sobre o VPE: ~18%, não 26%. O medidor
  aplica fator 0,65 no log quando o jogo é menos disputado que o médio (escolhido **depois** de ver os dois períodos;
  é monótono, não muda o jogo escolhido).
- O VPE-R3 entrou em `candidateContenders`, mas depois que a rodada longa de hoje já tinha começado: ele aparece no
  relatório semanal a partir da rodada 8 (os números acima são do bench `mapShare`).
- **O que o mapa ensinou:** o que espanta apostador é encher a **mesma linha** do volante (pares na mesma linha têm
  coeficiente negativo). A virada de linha (5-6, 10-11, 15-16, 20-21) é "consecutiva" no número mas compensa a favor da
  popularidade (+0,18): contar pares consecutivos misturava as duas coisas. Diagonais quase não contam (≈ +0,02).
- **Isto não aumenta a chance de acertar.** Só muda quanto se recebe no 14 e no 15.

**Bugs corrigidos**
- `src/utils/weekly` (o comando da rodada) roda cinco benches **em paralelo** e quatro gravavam o mesmo `era-<data>.md`: o
  `era`, que sobrescrevia, apagava o que os outros já tinham escrito. Agora cada bench é dono de uma seção marcada
  (`section.ts`) e os arquivos rodam em série; rodar de novo troca a seção em vez de duplicar.
- O ponteiro do medidor saturava em ±19%, mas 90% dos jogos vão de −21% a +66%: quase metade ficava colada na ponta.
  Agora a escala é logarítmica.

**Não redescubra:** `src/utils/mc/crowd.ts` (aba Monte Carlo) já é um modelo de popularidade à parte, com pares
consecutivos e linha cheia/vazia desde antes da rodada 6. São dois modelos para a mesma coisa.

**Próximos passos (rodada 8)**
1. Comparar o `crowd.ts` com o mapa no mesmo walk-forward e unificar: o portfólio Monte Carlo deve usar o vencedor.
2. Corrigir a cauda no próprio modelo (Poisson com os ganhadores de 14 **e** 15, ou saturação), pré-registrado, e então
   aposentar o fator 0,65. Confirmar em concursos > 3863.
3. Mapa em 16–20 dezenas: a contagem por deslocamento é linear, então a média nos C(k,15) subjogos é exata
   (cada par entra em 15·14/(k·(k−1)) deles); só as faixas de pares pedem enumeração.
4. Mesmo mapa na Mega-Sena e na Quina (volante 6×10 e 8×10), onde quase todo o valor esperado é de rateio.
5. Seguir somando a amostra nova para ERA, PL e VPE (decidir com ≥ 300 alvos).

## Rodada 8 (2027-01-02, fora da rotina), Lotofácil até o 3867 e Mega-Sena até a 3099

Pedido: melhorar os lotes de vários jogos da Lotofácil e estudar a Mega-Sena a fundo.
[Lotes](benchmarks/era-2027-01-02.md) · [disputa da sena](benchmarks/megasena-disputa-2027-01-02.md) ·
[benchmark da Mega](benchmarks/megasena-2027-01-02.md).

**1. O lote do app desperdiçava cobertura.** Do 2º jogo em diante as dezenas vinham de um grupo de 20 (aposta + 5), então os
jogos ganhavam e perdiam juntos. Enumerando todos os 3.268.760 sorteios, chance de **ao menos um prêmio**:

| Jogos | Concentrado (como era) | Aleatório | Espalhado (`src/utils/spread.ts`) |
|---|---:|---:|---:|
| 5 | 36% | 42% | **50%** |
| 10 | 50% | 68% | **78%** |
| 20 | 64% | 90% | **97%** |

O método minimiza, aos pares, a chance exata de dois jogos premiarem no mesmo sorteio (só depende de quantas dezenas têm em
comum). Iguala o otimizador Monte Carlo (49%, 78%, 96%) em milissegundos e serve a qualquer loteria *k de n*. Na Mega, com 10
jogos do VPE, a chance de algum prêmio vai de 0,36% para 0,435%.

**Confirmado em concursos reais** (walk-forward, 1.867 concursos ≥ 2001, mesmo 1º jogo e mesmo custo):

| Jogos | Algum prêmio: concentrado → espalhado | z pareado (antiga / recente) | Prêmios por concurso | z pareado |
|---|---:|---:|---:|---:|
| 5 | 38,7% → **51,0%** | 8,1 (5,2 / 6,2) | 0,559 → 0,543 | −0,7 |
| 10 | 53,6% → **76,1%** | 14,9 (9,9 / 11,2) | 1,139 → 1,041 | −2,5 |
| 20 | 66,6% → **96,5%** | 25,4 (17,6 / 18,4) | 2,288 → 2,091 | −2,8 |

- **O preço é real:** concentrar nas dezenas do VPE rendeu **mais prêmios no total** em 10 e 20 jogos (z pareado entre −2 e
  −3 contra o espalhado), coerente com o pequeno viés que o VPE mede. Espalhar ganha mais vezes; concentrar ganha mais
  prêmios juntos. Por isso o app mostra as duas opções, com Espalhar como padrão.
- **Não promovido: cobertura + VPE.** Dar preferência às dezenas do VPE dentro do lote espalhado (peso derivado, sem ajuste:
  inclinação exponencial, 1,44 por acerto esperado) não mudou nada de forma medida: 49,3% e 0,522 prêmio com 5 jogos;
  77,1% e 1,055 com 10 (só cobertura: 49,2% e 0,531; 76,3% e 1,034). Saiu do código.

**2. Mega-Sena: os apostadores são muito previsíveis; as bolas, não.** O total pago na quadra é fração fixa da arrecadação,
então quadra barata = muita gente nas dezenas sorteadas. Modelo: 60 dezenas + pares consecutivos, só com o passado.

- Prevê a popularidade do concurso seguinte com r = 0,80 (Lotofácil: 0,69) e, treinado **só na quadra**, prevê os ganhadores
  da **sena**: z = 8,1 (5,1 / 6,6). Senas no quinto menos disputado saíram com 0,63 dos ganhadores esperados; no mais
  disputado, 1,82.
- Menos marcadas: 40, 50, 41, 52, 31, 51, 30, 60. Mais marcadas: 13, 5, 7, 3, 17, 12, 9, 10.
- "Menos disputado" passa a usar esse modelo e vira o padrão da Mega: −36% de disputa prevista contra a surpresinha. O modelo
  tem piso no quantil 5% para não extrapolar e o lote limita a repetição de dezenas (sem o limite, a 40 entrava em 7 de 10).
- **Exploração declarada:** a forma do modelo foi escolhida olhando o histórico todo (testei antes linha, coluna, paridade e
  datas ao quadrado, r 0,79 → 0,81). A prova mais limpa é a sena, que não entra no treino.
- **Nenhum gerador aumenta os acertos na Mega.** 18 combinações em 2.000 concursos, nenhuma com z ≥ 2. A frequência tem
  p = 0,005, mas sem persistência entre metades (p = 0,28): não dá para usar.

**Próximos passos (rodada 9)**
1. O mesmo modelo de disputa na Quina e na Dupla Sena (`shareTier` no spec, depois de provar na faixa principal).
2. Retorno por concurso na Mega: quando o acumulado compensa a divisão do prêmio.
3. Seguem de pé os passos 1 a 3 e 5 da rodada 7.
