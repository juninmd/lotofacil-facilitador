# AGENTS.md

Lotofácil Facilitador: a web app (Vite, React, TypeScript, Tailwind) that generates and analyzes number sets for the Lotofácil lottery: generators, statistics, and Monte Carlo simulation. It also covers other "k of n" lotteries (Mega-Sena, Quina, Dupla Sena, Dia de Sorte, Timemania, Lotomania, +Milionária) through the generic engine in `src/games/`, and Super Sete (7 digit columns) in `src/supersete/`.

> **Regra de ouro:** Estatística existe pra dizer o possível, a matemática para fazer o impossível.

## Stack

- Vite, React 19, TypeScript, Tailwind CSS 4; TensorFlow.js for the model-based generators. UI components from `@juninmd/sonido`.
- Vitest for unit tests and the backtest. ESLint with `eslint.config.js`.
- pnpm (`pnpm-lock.yaml`).

## Commands

```bash
pnpm install
pnpm dev                 # Vite dev server
pnpm build               # tsc -b && vite build
pnpm lint                # eslint .
pnpm typecheck           # tsc -b
pnpm test                # vitest run
pnpm test:coverage       # vitest run --coverage
pnpm test:backtest       # vitest run --config vitest.backtest.config.ts
pnpm data:update         # node scripts/fetch_history.mjs (updates the history data)
pnpm data:update:mega    # node scripts/fetch_history.mjs megasena
pnpm bench:mega          # Mega-Sena benchmark, writes docs/benchmarks/megasena-*.md (~5 min: refits the popularity model per contest)
npx vitest run --config vitest.backtest.config.ts src/games -t <id>   # benchmark of any game in src/games/catalog.ts
npx vitest run --config vitest.backtest.config.ts src/utils/weekly   # weekly benchmark, writes docs/benchmarks/
npx vitest run --config vitest.backtest.config.ts src/utils/weekly/era src/utils/weekly/antiShare   # ERA and VPE-R, writes docs/benchmarks/era-*.md (~30 s)
npx vitest run --config vitest.backtest.config.ts src/utils/weekly/popFeatures src/utils/weekly/shapeShare   # popularity shape and VPE-R2, sections of era-*.md (~3 min)
npx vitest run --config vitest.backtest.config.ts src/utils/weekly/mapShare   # board displacement map and VPE-R3, section of era-*.md (~6 min)
npx vitest run --config vitest.backtest.config.ts src/utils/weekly/batchSpread   # spread vs concentrated batches, sections of era-*.md (~6 min)
npx vitest run --config vitest.backtest.config.ts src/games/share   # Mega-Sena popularity, writes docs/benchmarks/megasena-disputa-*.md (~5 s)
```

## Structure

- `src/utils/weekly/`: weekly benchmark. `contenders.ts` exports `candidateContenders`, where new ideas are tested.
- `src/utils/mc/`: Monte Carlo simulation.
- `src/games/`: generic engine for "k of n" lotteries. A game is a `GameSpec` in `catalog.ts` (n, k, price, bet range, prize tiers, data loader); rules, generators (`generators.ts`, injected RNG), benchmark and UI (`ui/`) read only the spec. New ideas go in `ALGORITHMS` and must pass `passesGoldenBar`. Adding a game: spec in `catalog.ts`, id in `scripts/fetch_history.mjs`, versioned history in `src/data/`.
- `docs/LEARNINGS.md`: results of past weekly rounds, with numbers.
- `docs/benchmarks/`: output of the weekly benchmark.
- `docs/screenshots/`: README screenshots of the real app (`gerador`, `estatisticas`, `chances`, `mobile`; the `antes`/`depois-*` files are from an old redesign). `docs/evidence/`: before and after of each change.
- `scripts/`: data update (`fetch_history.mjs`) and verification scripts.
- `.Jules/palette.md`: notes kept by the Jules agent. Read it before UI work.
- `.github/workflows/`: `pages.yml` (GitHub Pages, deploy só depois do job `check`), `data.yml` (históricos das 9 loterias, diário, commit direto em `master` de `src/data/`), `validate.yml` (base-actions), `sast.yml`, `security.yml`, `release-drafter.yml`.
- `src/lotofacil/`: histórico embutido como fonte primária da aba e o modelo de popularidade (VPE-R e medidor de disputa).
- `src/mygames/`: "Meus jogos" (armazenamento local, conferência e prêmio), usado pela Lotofácil e pelo motor genérico.

## Weekly improvement round (required for agents)

1. Read `docs/LEARNINGS.md` first. Do not repeat what already failed.
2. Update the history (`node scripts/fetch_history.mjs`), then run the benchmark command above. It writes `docs/benchmarks/`.
3. Test new ideas in `src/utils/weekly/contenders.ts` (`candidateContenders`). Promote an idea to the app only if it has z ≥ 2 **and** z ≥ 1 in each half (old and recent) of the long backtest. Picking the best of many variants on one sample is overfitting. Confirm on a separate period.
4. Other games: `node scripts/fetch_history.mjs <id>`, then `npx vitest run --config vitest.backtest.config.ts src/games -t <id>` (`pnpm bench:mega` / `pnpm bench:quina` are shortcuts); same promotion rule.
5. Record what worked and what failed in `docs/LEARNINGS.md`, with numbers, and open a PR.

## Conventions

- Each file has at most 180 lines of code.
- Write tests before the implementation. Cover edge cases and error conditions. Mock the agent's logic in tests.
- Target at least 80% coverage for functions and classes. The Vitest config does not enforce a threshold.
- Document the why of the code, not the what. Document assumptions and dependencies.
- Keep the README current with setup and usage.
- Commit in small, focused changes. Follow the existing commit style in `git log`.
- Principles: DRY, KISS, YAGNI, SOLID. Build only what the task requires.

## Gotchas

- Every push to `master` deploys to GitHub Pages (`pages.yml`). Merging to `master` is a publish.
- O build local (`pnpm build`) usa a base `/`; o deploy no GitHub Pages passa `--base=/lotofacil-facilitador/` no workflow `pages.yml`. Confira a base ao publicar caminhos absolutos.
- `scripts/verify_*.ts` are standalone checks that no script or workflow runs. Run them by hand.

<!-- base-actions-main-policy -->
## GitHub Actions — padrão obrigatório (@main)

- Referencie as actions internas sempre pelo branch, nunca por SHA:
  - `uses: juninmd/base-actions/<action>@main`
  - `uses: juninmd/base-actions/.github/workflows/<arquivo>.yml@main`
- Não fixe `@<sha>` em `juninmd/base-actions`: a atualização é centralizada no
  `main` e passa a valer no próximo run.
- PRs cujos checks não iniciam por billing/spending limit são mesclados pelo bot central
  `juninmd/base-actions/.github/workflows/auto-merge-billing-blocked.yml`.
  Para impedir o merge automático de um PR, aplique a label `do-not-merge`.
