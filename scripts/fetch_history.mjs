// Baixa TODO o histórico de uma loteria e salva em src/data/<loteria>-history.json
// (versionado), para o app/bench não precisarem consultar a API o tempo todo.
//
// Uso:  node scripts/fetch_history.mjs [lotofacil|megasena|quina|duplasena|diadesorte|timemania|lotomania|maismilionaria|supersete] [--force]
//       (padrão: lotofacil; --force aceita um histórico menor que o salvo)
//
// Fontes (em ordem): API comunitária (bulk, 1 requisição) -> Caixa (por concurso).
// Assim, se o IP for bloqueado numa fonte, tentamos a outra.

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

// k = dezenas sorteadas por concurso (Dupla Sena: 6 + 6); descarta registros incompletos da fonte.
const GAMES = { lotofacil: 15, megasena: 6, quina: 5, duplasena: 12, diadesorte: 7, timemania: 7, lotomania: 20, maismilionaria: 6, supersete: 7 };
const GAME = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'lotofacil';
if (!(GAME in GAMES)) {
  console.error(`Loteria desconhecida: ${GAME}. Use: ${Object.keys(GAMES).join(' | ')}`);
  process.exit(1);
}
const DRAWN = GAMES[GAME];
const OUT = `src/data/${GAME}-history.json`;
const BULK = `https://loteriascaixa-api.herokuapp.com/api/${GAME}`;
const CAIXA = `https://servicebus2.caixa.gov.br/portaldeloterias/api/${GAME}`;
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'pt-BR,pt;q=0.9',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const asc = (xs) => [...xs].sort((a, b) => a - b);
// Lotomania sorteia de 00 a 99: o app usa 1..100, com 100 no lugar do 00.
const toNumber = (x) => (GAME === 'lotomania' && Number(x) === 0 ? 100 : Number(x));

// Dupla Sena: a API comunitária manda as 12 dezenas juntas (6 do 1º sorteio, 6 do 2º);
// a Caixa manda o 2º sorteio em listaDezenasSegundoSorteio.
const splitDraws = (d) => {
  const all = (d.dezenas ?? d.listaDezenas ?? []).map(toNumber);
  // Super Sete: um dígito por coluna, a ordem é a das colunas (não ordenar).
  if (GAME === 'supersete') return { listaDezenas: all };
  if (GAME !== 'duplasena') return { listaDezenas: asc(all) };
  const second = (d.listaDezenasSegundoSorteio ?? all.slice(6)).map(toNumber);
  return { listaDezenas: asc(all.slice(0, 6)), segundoSorteio: asc(second) };
};

// Mês da sorte / time do coração / trevos: só gravados nos jogos que têm (o JSON dos outros não muda).
const extras = (d) => {
  if (GAME === 'maismilionaria') return { trevos: asc((d.trevos ?? d.trevosSorteados ?? []).map(Number)) };
  const value = (d.mesSorte ?? d.timeCoracao ?? d.nomeTimeCoracaoMesSorte ?? '').trim();
  if (!value) return {};
  if (GAME === 'diadesorte') return { mesSorte: value };
  if (GAME === 'timemania') return { timeCoracao: value };
  return {};
};

const drawnCount = (g) => g.listaDezenas.length + (g.segundoSorteio?.length ?? 0);
// +Milionária sem os 2 trevos é registro incompleto.
const complete = (g) => drawnCount(g) === DRAWN && (GAME !== 'maismilionaria' || g.trevos?.length === 2);

// Normaliza um registro (de qualquer fonte) para o formato do app.
const normalize = (d) => ({
  numero: Number(d.concurso ?? d.numero),
  ...splitDraws(d),
  ...extras(d),
  // Na +Milionária a ordem traz os 2 trevos no fim: fica só a das dezenas.
  ordemSorteio: (d.dezenasOrdemSorteio ?? d.ordemSorteio ?? []).map(toNumber).slice(0, GAME === 'maismilionaria' ? 6 : undefined),
  dataApuracao: d.data ?? d.dataApuracao ?? '',
  listaRateioPremio: (d.premiacoes ?? d.listaRateioPremio ?? []).map((p) => ({
    faixa: p.faixa,
    numeroDeGanhadores: p.ganhadores ?? p.numeroDeGanhadores ?? 0,
    valorPremio: p.valorPremio ?? 0,
    descricaoFaixa: p.descricao ?? p.descricaoFaixa ?? '',
  })),
});

const fromBulk = async () => {
  console.log(`Fonte 1 (bulk): ${BULK}`);
  const r = await fetch(BULK, { headers: HEADERS });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const arr = await r.json();
  if (!Array.isArray(arr) || arr.length === 0) throw new Error('resposta vazia');
  const games = arr.map(normalize).filter((g) => g.numero && complete(g));
  return fillGaps(games);
};

// O bulk às vezes vem com buracos (Timemania) ou um concurso atrasado: completa
// pela rota por concurso da mesma API, inclusive o mais recente.
const fillGaps = async (games) => {
  const have = new Set(games.map((g) => g.numero));
  const max = Math.max(...have);
  const wanted = [...Array.from({ length: max }, (_, i) => i + 1).filter((n) => !have.has(n)), 'latest'];
  for (const n of wanted) {
    try {
      const r = await fetch(`${BULK}/${n}`, { headers: HEADERS });
      if (!r.ok) continue;
      const g = normalize(await r.json());
      if (g.numero && !have.has(g.numero) && complete(g)) { games.push(g); have.add(g.numero); }
    } catch { /* buraco continua; o app tolera concursos faltando */ }
    await sleep(100);
  }
  if (wanted.length > 1) console.log(`  ${wanted.length - 1} concurso(s) faltando no bulk; tentei completar um a um.`);
  return games;
};

const fromCaixa = async () => {
  console.log(`Fonte 2 (Caixa, por concurso): ${CAIXA}`);
  const r0 = await fetch(`${CAIXA}/`, { headers: HEADERS });
  if (!r0.ok) throw new Error(`HTTP ${r0.status} (latest)`);
  const latest = normalize(await r0.json());
  const games = [latest];
  let consecutiveFailures = 0;
  for (let n = latest.numero - 1; n >= 1; n--) {
    try {
      const r = await fetch(`${CAIXA}/${n}`, { headers: HEADERS });
      if (r.ok) {
        games.push(normalize(await r.json()));
        consecutiveFailures = 0;
      } else {
        consecutiveFailures++;
      }
    } catch {
      consecutiveFailures++;
    }
    if (consecutiveFailures > 20) {
      throw new Error('Muitas falhas consecutivas na Caixa. Abortando.');
    }
    if (n % 5 === 0) await sleep(120);
    if (n % 100 === 0) process.stdout.write(`  ${n}...\n`);
  }
  return games;
};

// O job diário roda sem ninguém olhando: uma fonte que devolve menos concursos (falha
// parcial) não pode encolher o histórico versionado. `--force` libera de propósito.
const assertNoShrink = (games) => {
  if (!existsSync(OUT) || process.argv.includes('--force')) return;
  const old = JSON.parse(readFileSync(OUT, 'utf8'));
  const oldMax = Math.max(...old.map((g) => g.numero));
  if (games.length < old.length || games[0].numero < oldMax) {
    throw new Error(`fonte devolveu ${games.length} concursos até o ${games[0].numero}; o arquivo tem ${old.length} até o ${oldMax}. Mantive o arquivo (use --force para sobrescrever).`);
  }
};

const run = async () => {
  let games;
  try {
    games = await fromBulk();
  } catch (e) {
    console.warn(`  bulk falhou: ${e.message}`);
    games = await fromCaixa();
  }
  games.sort((a, b) => b.numero - a.numero); // mais novo primeiro
  assertNoShrink(games);
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(games));
  console.log(`OK: ${games.length} concursos salvos em ${OUT} (nº ${games[games.length - 1].numero}–${games[0].numero}).`);
};

run().catch((e) => {
  console.error('ERRO:', e.message);
  process.exit(1);
});