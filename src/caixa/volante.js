// Preenche o volante do Loterias Online da Caixa. Roda no console do site, colado
// por quem aposta. Não lê login nem senha, não envia nada e não finaliza compra.
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
const esperar = async (condicao, ms) => {
  for (let t = 0; t < ms && !condicao(); t += 50) await pausa(50);
  return condicao();
};
const rotulo = (n) => String(n % 100).padStart(2, '0');

const abrirVolante = (doc, total) => {
  // A dezena 100 da Lotomania aparece como 00.
  const celula = (n) => doc.getElementById('n' + rotulo(n)) || doc.getElementById('n' + n);
  const todas = Array.from({ length: total }, (_, i) => i + 1);
  return {
    celula,
    // Volante de outro tamanho = outra loteria.
    confere: () => todas.every(celula) && (total >= 100 || !celula(total + 1)),
    marcada: (n) => celula(n).classList.contains('selected'),
    marcadas() { return todas.filter((n) => this.marcada(n)); },
  };
};

const limpar = async (v) => {
  for (const n of v.marcadas()) {
    v.celula(n).click();
    await esperar(() => !v.marcada(n), 600);
  }
  return v.marcadas().length === 0;
};

// Devolve '' quando o volante ficou igual ao jogo, ou o motivo de não ter ficado.
const marcarJogo = async (doc, total, dezenas) => {
  const v = abrirVolante(doc, total);
  if (!v.confere()) return 'Volante não encontrado. Abra a página de aposta desta loteria e tente de novo.';
  if (!(await limpar(v))) return 'Não consegui limpar o volante. Limpe à mão e tente de novo.';
  // O site só aceita dezenas até a "quantidade de números"; quando recusa, aumenta uma e insiste.
  for (let volta = 0; volta <= dezenas.length; volta++) {
    let recusou = false;
    for (const n of dezenas) {
      if (v.marcada(n)) continue;
      v.celula(n).click();
      if (!(await esperar(() => v.marcada(n), 600))) { recusou = true; break; }
    }
    if (!recusou) break;
    const mais = doc.getElementById('aumentarnumero');
    if (!mais) break;
    mais.click();
    await pausa(150);
  }
  await pausa(100);
  const faltam = dezenas.filter((n) => !v.marcada(n));
  if (faltam.length) return 'O site não aceitou: ' + faltam.map(rotulo).join(' ') + '. Ajuste a quantidade de números e tente de novo.';
  return v.marcadas().length === dezenas.length ? '' : 'Há dezenas a mais marcadas. Confira o volante.';
};

// Clica em "Colocar no carrinho" e só confirma quando o site esvazia o volante.
const porNoCarrinho = async (doc, total, dezenas) => {
  const v = abrirVolante(doc, total);
  const botao = doc.getElementById('colocarnocarrinho');
  if (!botao) return 'Botão do carrinho não encontrado. Use o do site e depois "Pular".';
  if (!v.confere() || v.marcadas().join() !== dezenas.join()) return 'O volante está diferente deste jogo. Use "Preencher de novo".';
  botao.click();
  return (await esperar(() => v.confere() && v.marcadas().length === 0, 6000))
    ? '' : 'O site não confirmou. Veja o carrinho antes de tentar de novo, para não repetir o jogo.';
};

const iniciar = (aposta) => {
  document.getElementById('lf-painel')?.remove();
  const criar = (tag, estilo, texto = '') => {
    const el = document.createElement(tag);
    Object.assign(el.style, estilo);
    el.textContent = texto;
    return el;
  };
  const painel = criar('div', {
    position: 'fixed', right: '16px', bottom: '16px', zIndex: '2147483647', width: '300px', padding: '14px', boxSizing: 'border-box',
    background: '#17131f', color: '#fff', borderRadius: '12px', boxShadow: '0 8px 30px rgba(0,0,0,.45)', font: '14px/1.4 system-ui, sans-serif',
  });
  painel.id = 'lf-painel';
  painel.setAttribute('role', 'region');
  painel.setAttribute('aria-label', 'Preenchimento dos jogos');
  const titulo = criar('strong', { display: 'block' });
  const numeros = criar('div', { margin: '6px 0', fontVariantNumeric: 'tabular-nums' });
  const aviso = criar('div', { margin: '6px 0', color: '#ffd479' });
  const estado = criar('div', { margin: '6px 0' });
  estado.setAttribute('role', 'status');
  painel.append(titulo, numeros, aviso, estado);

  let atual = 0;
  const botoes = [];
  const ocupar = async (tarefa) => {
    for (const b of botoes) b.disabled = true;
    try { await tarefa(); } catch (e) { estado.textContent = 'Erro: ' + e.message; }
    for (const b of botoes) b.disabled = false;
  };
  const preencher = async () => {
    const jogo = aposta.jogos[atual];
    titulo.textContent = `${aposta.loteria} · jogo ${atual + 1} de ${aposta.jogos.length}`;
    numeros.textContent = jogo.dezenas.map(rotulo).join(' ');
    aviso.textContent = jogo.aviso ? `Marque à mão: ${jogo.aviso}` : '';
    estado.textContent = 'Preenchendo…';
    estado.textContent = (await marcarJogo(document, aposta.total, jogo.dezenas)) || '✓ Volante preenchido. Confira antes de continuar.';
  };
  const avancar = async () => {
    if (atual + 1 < aposta.jogos.length) { atual++; await preencher(); return; }
    for (const b of botoes.splice(0, 3)) b.remove();
    estado.textContent = 'Fim dos jogos. Confira o carrinho e pague pelo site.';
  };
  const botao = (texto, tarefa, cor = '#3a3347') => {
    const b = criar('button', { margin: '4px 6px 0 0', padding: '8px 10px', border: '0', borderRadius: '8px', background: cor, color: '#fff', cursor: 'pointer', font: 'inherit' }, texto);
    b.type = 'button';
    b.onclick = () => ocupar(tarefa);
    botoes.push(b);
    painel.append(b);
  };
  botao('Pôr no carrinho e seguir', async () => {
    estado.textContent = 'Colocando no carrinho…';
    const erro = await porNoCarrinho(document, aposta.total, aposta.jogos[atual].dezenas);
    if (erro) estado.textContent = erro; else await avancar();
  }, '#7c3aed');
  botao('Preencher de novo', preencher);
  botao('Pular', avancar);
  botao('Fechar', async () => painel.remove());
  document.body.append(painel);
  ocupar(preencher);
};
