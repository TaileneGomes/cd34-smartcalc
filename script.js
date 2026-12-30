/* CD34+ Calculadora v2 — tela. Fórmulas em calc.js (testadas). */
(function () {
  const C = window.CD34Calc;
  const $ = (id) => document.getElementById(id);

  // Aceita padrão brasileiro: 213.040 / 172,6 / 0,99 / 1.050,5
  function parseBR(raw) {
    if (raw === null || raw === undefined) return NaN;
    let s = String(raw).trim().replace(/\s/g, '');
    if (s === '') return NaN;
    if (s.includes(',')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
    return Number(s);
  }
  const valor = (id) => parseBR($(id).value);
  const opcional = (id) => ($(id).value.trim() === '' ? null : parseBR($(id).value));

  function fmt(n, casas = 2) {
    return n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas });
  }
  function mostrarErro(modulo, mensagens) {
    const box = $('erro-' + modulo);
    const res = $('resultado-' + modulo);
    if (mensagens.length) {
      box.hidden = false;
      box.innerHTML = mensagens.map((m) => '• ' + m).join('<br>');
      res.hidden = true;
      return true;
    }
    box.hidden = true;
    box.innerHTML = '';
    return false;
  }
  function mostrarResultado(modulo, html, textoCopia) {
    const res = $('resultado-' + modulo);
    res.hidden = false;
    res.innerHTML = html +
      '<div><button class="btn-secondary" type="button" data-copy>Copiar resultado</button>' +
      '<button class="btn-secondary" type="button" data-clear>Limpar</button></div>';
    res.querySelector('[data-copy]').addEventListener('click', async (e) => {
      try { await navigator.clipboard.writeText(textoCopia); e.target.textContent = 'Copiado ✓'; }
      catch { e.target.textContent = 'Não foi possível copiar'; }
    });
    res.querySelector('[data-clear]').addEventListener('click', () => {
      const panel = $('panel-' + modulo);
      panel.querySelectorAll('input').forEach((i) => {
        if (!['pesoTara', 'concAlvo'].includes(i.id)) i.value = '';
      });
      res.hidden = true;
    });
    res.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function positivo(erros, v, rotulo) {
    if (Number.isNaN(v)) erros.push('Informe ' + rotulo + '.');
    else if (v <= 0) erros.push(rotulo + ' deve ser maior que zero.');
  }
  function percentual(erros, v, rotulo, obrigatorio) {
    if (v === null || Number.isNaN(v)) {
      if (obrigatorio) erros.push('Informe ' + rotulo + '.');
    } else if (v < 0 || v > 100) erros.push(rotulo + ' deve estar entre 0 e 100%.');
  }

  const calculos = {
    peso() {
      const densidade = Number($('pesoTipo').value);
      const bruto = valor('pesoBruto'), tara = valor('pesoTara'), alvo = opcional('pesoVolumeAlvo');
      const erros = [];
      positivo(erros, bruto, 'o peso bruto');
      if (Number.isNaN(tara) || tara < 0) erros.push('Informe a tara (0 ou mais).');
      if (!erros.length && bruto <= tara) erros.push('O peso bruto deve ser maior que a tara — confira a pesagem.');
      if (alvo !== null && (Number.isNaN(alvo) || alvo <= 0)) erros.push('O volume-alvo deve ser maior que zero.');
      if (mostrarErro('peso', erros)) return;
      const volume = C.volumeFromWeight(bruto, tara, densidade);
      const tipo = densidade === C.PARAMS.densidadeMedula ? 'medula óssea' : 'aférese';
      let linhas = `<li>Produto líquido: <strong>${fmt(bruto - tara, 1)} g</strong></li>
        <li>Conferência: (${fmt(bruto, 1)} − ${fmt(tara, 1)}) ÷ ${fmt(densidade, 3)} = ${fmt(volume)} mL</li>`;
      let copia = `Volume do produto: ${fmt(volume)} mL (${tipo}, peso bruto ${fmt(bruto, 1)} g, tara ${fmt(tara, 1)} g, densidade ${fmt(densidade, 3)} g/mL)`;
      if (alvo !== null) {
        const pesoAlvo = C.grossWeightForVolume(alvo, tara, densidade);
        const deltaG = pesoAlvo - bruto;
        const acao = deltaG < 0 ? `retirar ${fmt(Math.abs(deltaG), 1)} g` : deltaG > 0 ? `adicionar ${fmt(deltaG, 1)} g` : 'já está no alvo';
        linhas += `<li>Peso bruto para ${fmt(alvo)} mL: <strong>${fmt(pesoAlvo, 1)} g</strong> na balança (${acao})</li>`;
        copia += `\nPeso bruto alvo p/ ${fmt(alvo)} mL: ${fmt(pesoAlvo, 1)} g (${acao})`;
      }
      mostrarResultado('peso',
        `<div class="big">${fmt(volume)} mL</div><div class="sub">volume do produto (${tipo})</div><ul>${linhas}</ul>`,
        copia);
    },

    concentracao() {
      const vi = valor('concVolume'), ci = valor('concInicial'), cf = valor('concAlvo');
      const erros = [];
      positivo(erros, vi, 'o volume inicial');
      positivo(erros, ci, 'a concentração inicial');
      positivo(erros, cf, 'a concentração pretendida');
      if (mostrarErro('concentracao', erros)) return;
      const r = C.adjustConcentration(vi, ci, cf);
      const vfPratico = Math.round(r.volumeFinalMl);
      const concPratica = vfPratico > 0 ? (vi * ci) / vfPratico : NaN;
      let titulo, detalhe, copia;
      if (r.modo === 'reduzir') {
        titulo = `Retirar ${fmt(Math.abs(r.deltaMl))} mL`;
        detalhe = 'de sobrenadante após a centrifugação';
      } else if (r.modo === 'diluir') {
        titulo = `Adicionar ${fmt(r.deltaMl)} mL`;
        detalhe = 'de soro fisiológico albuminado a 4g%';
      } else {
        titulo = 'Sem ajuste de volume';
        detalhe = 'a concentração já está no alvo';
      }
      copia = `Ajuste de concentração: ${fmt(vi)} mL a ${fmt(ci, 0)} células/µL -> ${fmt(r.volumeFinalMl)} mL a ${fmt(cf, 0)} células/µL (${titulo.toLowerCase()})`;
      mostrarResultado('concentracao',
        `<div class="big">${titulo}</div><div class="sub">${detalhe}</div>
         <ul>
           <li>Volume final calculado: <strong>${fmt(r.volumeFinalMl)} mL</strong></li>
           <li>Volume final prático (mL inteiro): <strong>${fmt(vfPratico, 0)} mL</strong> → concentração resultante ≈ ${fmt(concPratica, 0)} células/µL</li>
           <li>Após mistura 1:1 com crioprotetor: ≈ <strong>${fmt(cf / 2, 0)} células/µL</strong></li>
         </ul>
         <details><summary>Ver cálculo</summary>
           Ci × Vi = Cf × Vf → Vf = (${fmt(ci, 0)} × ${fmt(vi)}) ÷ ${fmt(cf, 0)} = ${fmt(r.volumeFinalMl)} mL.
           Assume conservação teórica de células; confira com a contagem pós-processamento.
         </details>`,
        copia);
    },

    dose() {
      const volume = valor('doseVolume'), conc = valor('doseConc'),
        percent = valor('dosePercent'), peso = valor('dosePeso'),
        viab = opcional('doseViabilidade');
      const erros = [];
      positivo(erros, volume, 'o volume do produto');
      positivo(erros, conc, 'a concentração celular total');
      positivo(erros, peso, 'o peso do paciente/receptor');
      percentual(erros, percent, 'o %CD34+', true);
      percentual(erros, viab, 'a viabilidade', false);
      if (mostrarErro('dose', erros)) return;
      const d = C.doseCD34({ volumeMl: volume, concCelularPorUl: conc, cd34Percent: percent, pesoKg: peso, viabilidadePercent: viab });
      const minimo = C.PARAMS.doseMinimaX6Kg;
      const alerta = d.doseX6Kg > minimo
        ? `<div class="alert ok">Acima do critério de controle de qualidade (&gt; ${fmt(minimo, 1)} ×10⁶/kg). A interpretação clínica segue o protocolo e o responsável técnico.</div>`
        : `<div class="alert warn">⚠️ Dose igual ou abaixo de ${fmt(minimo, 1)} ×10⁶/kg — critério de controle de qualidade é <strong>maior que</strong> ${fmt(minimo, 1)} ×10⁶/kg. Confira os valores e discuta conforme o protocolo.</div>`;
      let linhas = `<li>CD34+ absoluto: ≈ <strong>${fmt(d.cd34PorUl, 0)} células/µL</strong></li>
        <li>Total de células nucleadas: ${fmt(d.nucleadasX6, 0)} ×10⁶</li>
        <li>Total de CD34+: <strong>${fmt(d.cd34TotalX6)} ×10⁶</strong></li>`;
      let copia = `Dose CD34+: ${fmt(d.doseX6Kg)} x10^6/kg (volume ${fmt(volume)} mL, concentração celular ${fmt(conc, 0)} células/µL, CD34+ ${fmt(percent)}%, peso ${fmt(peso, 1)} kg; total CD34+ ${fmt(d.cd34TotalX6)} x10^6)`;
      if (d.viavel) {
        linhas += `<li>Dose viável (${fmt(viab, 0)}%): <strong>${fmt(d.viavel.doseViavelX6Kg)} ×10⁶/kg</strong></li>`;
        copia += `\nDose viável (${fmt(viab, 0)}%): ${fmt(d.viavel.doseViavelX6Kg)} x10^6/kg`;
      }
      mostrarResultado('dose',
        `<div class="big">${fmt(d.doseX6Kg)} ×10⁶ CD34+/kg</div><div class="sub">dose estimada para ${fmt(peso, 1)} kg</div>
         <ul>${linhas}</ul>${alerta}
         <details><summary>Ver cálculo</summary>
           Nucleadas = ${fmt(volume)} mL × ${fmt(conc, 0)} células/µL ÷ 1000 = ${fmt(d.nucleadasX6, 0)} ×10⁶.<br>
           CD34+ total = ${fmt(d.nucleadasX6, 0)} × ${fmt(percent)}% = ${fmt(d.cd34TotalX6)} ×10⁶.<br>
           Dose = ${fmt(d.cd34TotalX6)} ÷ ${fmt(peso, 1)} kg = ${fmt(d.doseX6Kg)} ×10⁶/kg.
         </details>`,
        copia);
    },

    recuperacao() {
      const antes = { volumeMl: valor('recVolAntes'), concCelularPorUl: valor('recConcAntes'), cd34Percent: opcional('recPercentAntes') };
      const depois = { volumeMl: valor('recVolDepois'), concCelularPorUl: valor('recConcDepois'), cd34Percent: opcional('recPercentDepois') };
      const erros = [];
      positivo(erros, antes.volumeMl, 'o volume antes');
      positivo(erros, antes.concCelularPorUl, 'a concentração antes');
      positivo(erros, depois.volumeMl, 'o volume depois');
      positivo(erros, depois.concCelularPorUl, 'a concentração depois');
      percentual(erros, antes.cd34Percent, 'o %CD34+ antes', false);
      percentual(erros, depois.cd34Percent, 'o %CD34+ depois', false);
      if ((antes.cd34Percent === null) !== (depois.cd34Percent === null)) {
        erros.push('Para recuperação de CD34+, informe o %CD34+ antes E depois (ou nenhum dos dois).');
      }
      if (mostrarErro('recuperacao', erros)) return;
      const r = C.recovery(antes, depois);
      let linhas = `<li>Total celular antes: ${fmt(r.nucAntesX6, 0)} ×10⁶</li>
        <li>Total celular depois: ${fmt(r.nucDepoisX6, 0)} ×10⁶</li>`;
      let titulo = fmt(r.recuperacaoCelularPercent) + '%';
      let sub = 'recuperação celular total';
      let copia = `Recuperação celular: ${fmt(r.recuperacaoCelularPercent)}% (antes ${fmt(r.nucAntesX6, 0)} x10^6, depois ${fmt(r.nucDepoisX6, 0)} x10^6)`;
      if (r.cd34) {
        titulo = fmt(r.cd34.recuperacaoPercent) + '%';
        sub = 'recuperação de CD34+';
        linhas += `<li>CD34+ antes: ${fmt(r.cd34.cd34AntesX6)} ×10⁶</li>
          <li>CD34+ depois: ${fmt(r.cd34.cd34DepoisX6)} ×10⁶</li>
          <li>Perda estimada de CD34+: ${fmt(r.cd34.perdaX6)} ×10⁶</li>
          <li>Recuperação celular total: ${fmt(r.recuperacaoCelularPercent)}%</li>`;
        copia = `Recuperação CD34+: ${fmt(r.cd34.recuperacaoPercent)}% (antes ${fmt(r.cd34.cd34AntesX6)} x10^6, depois ${fmt(r.cd34.cd34DepoisX6)} x10^6); recuperação celular total ${fmt(r.recuperacaoCelularPercent)}%`;
      }
      const alerta = (r.cd34 ? r.cd34.recuperacaoPercent : r.recuperacaoCelularPercent) > 100
        ? '<div class="alert warn">⚠️ Recuperação acima de 100% indica inconsistência entre volumes/contagens — confira as amostras e os registros.</div>' : '';
      mostrarResultado('recuperacao',
        `<div class="big">${titulo}</div><div class="sub">${sub}</div><ul>${linhas}</ul>${alerta}`,
        copia);
    },

    crio() {
      const volume = valor('crioVolume');
      const erros = [];
      positivo(erros, volume, 'o volume do produto');
      if (mostrarErro('crio', erros)) return;
      const r = C.cryopreservation(volume);
      const cc = r.concentracoes;
      const copia = `Criopreservação 1:1: produto ${fmt(volume)} mL + solução ${fmt(r.solucaoMl)} mL (HES 20% ${fmt(r.hes20Ml, 1)} mL, albumina 20% ${fmt(r.albumina20Ml, 1)} mL, DMSO ${fmt(r.dmsoMl, 1)} mL); total ${fmt(r.volumeTotalMl)} mL em ${r.bolsas} bolsa(s), ${r.canisters} canister(s)`;
      mostrarResultado('crio',
        `<div class="big">${r.bolsas} bolsa(s) · ${r.canisters} canister(s)</div>
         <div class="sub">total ${fmt(r.volumeTotalMl)} mL (${fmt(volume)} mL produto + ${fmt(r.solucaoMl)} mL solução)</div>
         <ul>
           <li>Solução crioprotetora: <strong>${fmt(r.solucaoMl)} mL</strong></li>
           <li>HES 20%: <strong>${fmt(r.hes20Ml, 1)} mL</strong></li>
           <li>Albumina humana 20%: <strong>${fmt(r.albumina20Ml, 1)} mL</strong></li>
           <li>DMSO: <strong>${fmt(r.dmsoMl, 1)} mL</strong></li>
           <li>Por bolsa: ≈ ${fmt(r.volumePorBolsaMl, 1)} mL (${fmt(r.produtoPorBolsaMl, 1)} produto + ${fmt(r.solucaoPorBolsaMl, 1)} solução)</li>
         </ul>
         <details><summary>Concentrações (solução × produto final)</summary>
           Na solução crioprotetora: HES ${fmt(cc.hesNaSolucao, 1)}%, albumina ${fmt(cc.albuminaNaSolucao, 1)}%, DMSO ${fmt(cc.dmsoNaSolucao, 1)}%.<br>
           No produto final após 1:1: HES ${fmt(cc.hesFinal, 1)}%, albumina ${fmt(cc.albuminaFinal, 1)}%, DMSO ${fmt(cc.dmsoFinal, 1)}%.
         </details>
         <div class="alert warn">Reserve as amostras de controle conforme o protocolo (culturas/viabilidade) e confira a receita antes do preparo.</div>`,
        copia);
    }
  };

  // Abas
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.panel').forEach((p) =>
        p.classList.toggle('active', p.id === 'panel-' + tab.dataset.tab));
      $('subtitle').textContent = tab.dataset.subtitle;
    });
  });
  document.querySelectorAll('[data-calc]').forEach((btn) => {
    btn.addEventListener('click', () => calculos[btn.dataset.calc]());
  });
  document.querySelectorAll('input').forEach((input) => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const btn = input.closest('.panel').querySelector('[data-calc]');
        if (btn) btn.click();
      }
    });
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('service-worker.js').catch(() => {});
    });
  }
})();
