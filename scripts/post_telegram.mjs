// Posta o resumo do benchmark da Lotofácil no Telegram.
//
// SEGURANÇA: nenhum segredo no código. Credenciais vêm de variáveis de ambiente:
//   TELEGRAM_BOT_TOKEN  -> token do seu bot (via @BotFather)
//   TELEGRAM_CHAT_ID    -> id do chat/canal de destino
//
// Uso (PowerShell):
//   $env:TELEGRAM_BOT_TOKEN="123:ABC"; $env:TELEGRAM_CHAT_ID="123456"; \
//   npm run test:backtest; node scripts/post_telegram.mjs
//
// Requer bench-report.json (gerado por megabench.bench.test.ts).

import { readFileSync } from 'node:fs';

const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;

if (!token || !chatId) {
  console.error('ERRO: defina TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID no ambiente.');
  process.exit(1);
}

let report;
try {
  report = JSON.parse(readFileSync('bench-report.json', 'utf8'));
} catch {
  console.error('ERRO: bench-report.json não encontrado. Rode `npm run test:backtest` antes.');
  process.exit(1);
}

// Telegram HTML: escapa só os valores dinâmicos para não quebrar a formatação.
const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const tradeoff = report.tradeoffDezenas
  .map((t) => `<code>${esc(t.dezenas)}</code> dez | E=${esc(t.E_acertos)} | P≥14=${esc(((t['P>=14'] ?? 0) * 100).toFixed(3))}% | R$${esc(t.custoR$)}`)
  .join('\n');

const topStrats = report.estrategias
  .slice(0, 5)
  .map((s, i) => `${i + 1}. ${esc(s.estrategia)}: ${esc(s.mediaAcertos)} acertos/jogo`)
  .join('\n');

const text =
  `🎰 <b>Homologação Lotofácil</b> (concurso ${esc(report.ultimoConcurso)}, ${esc(report.jogosAnalisados)} jogos)\n\n` +
  `📊 <b>A verdade matemática</b>: a Lotofácil é sorteio uniforme. Nenhuma estratégia PREVÊ resultado — todas empatam na esperança de 9,0 acertos ao marcar 15 dezenas.\n\n` +
  `<b>Top 5 estratégias (cartela de 15):</b>\n${topStrats}\n\n` +
  `✅ <b>A ÚNICA forma real de acertar mais números</b> = marcar mais dezenas (custo × probabilidade):\n${tradeoff}\n\n` +
  `🧮 Desdobramento garante acertos mínimos de forma matemática (não por sorte).\n` +
  `⚠️ Jogue com responsabilidade: aposta é entretenimento, não investimento.`;

const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
});

const body = await res.json();
if (!res.ok || !body.ok) {
  console.error('Falha ao postar:', body);
  process.exit(1);
}
console.log('Postado no Telegram com sucesso. message_id:', body.result?.message_id);
