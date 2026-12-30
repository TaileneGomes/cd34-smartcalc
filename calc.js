/* ============================================================
   CD34+ Calculadora v2 — fórmulas puras (sem tela)
   Parâmetros padrão conferidos com o POP do serviço em
   30/12/2026. Exemplos de cálculo do POP com inconsistência
   aritmética NÃO foram reproduzidos; ver README.md.
   ============================================================ */

const PARAMS = {
  taraPadraoG: 40,
  densidadeAferese: 1.050, // g/mL
  densidadeMedula: 1.057,  // g/mL
  concentracaoAlvoPadrao: 400000, // células/µL (concentração celular total)
  doseMinimaX6Kg: 2.0, // celularidade deve ser MAIOR que este valor
  volumeMaxBolsaCrioMl: 100, // 50 mL produto + 50 mL crioprotetor
  bolsasPorCanister: 3,
  // Receita padrão da solução crioprotetora (para 190 mL de solução)
  receitaPadrao: { solucaoMl: 190, hes20Ml: 120, albumina20Ml: 60, dmsoMl: 10 }
};

// Volume do produto a partir do peso bruto da bolsa.
function volumeFromWeight(pesoBrutoG, taraG, densidade) {
  return (pesoBrutoG - taraG) / densidade;
}

// Peso bruto alvo na balança para um volume desejado.
function grossWeightForVolume(volumeMl, taraG, densidade) {
  return taraG + volumeMl * densidade;
}

// Ajuste de concentração celular: Ci x Vi = Cf x Vf.
// deltaMl > 0: adicionar diluente; deltaMl < 0: retirar sobrenadante.
function adjustConcentration(volumeInicialMl, concInicial, concFinal) {
  const volumeFinalMl = (volumeInicialMl * concInicial) / concFinal;
  const deltaMl = volumeFinalMl - volumeInicialMl;
  const modo = deltaMl < -1e-9 ? 'reduzir' : deltaMl > 1e-9 ? 'diluir' : 'manter';
  return { volumeFinalMl, deltaMl, modo };
}

// Total de células nucleadas em x10^6:
// V(mL) x 1000(µL/mL) x C(células/µL) / 10^6 = V x C / 1000.
function totalNucleadasX6(volumeMl, concCelularPorUl) {
  return (volumeMl * concCelularPorUl) / 1000;
}

// Dose de CD34+ a partir da concentração celular total e do %CD34+.
function doseCD34({ volumeMl, concCelularPorUl, cd34Percent, pesoKg, viabilidadePercent }) {
  const nucleadasX6 = totalNucleadasX6(volumeMl, concCelularPorUl);
  const cd34TotalX6 = nucleadasX6 * (cd34Percent / 100);
  const doseX6Kg = cd34TotalX6 / pesoKg;
  const cd34PorUl = concCelularPorUl * (cd34Percent / 100);
  let viavel = null;
  if (viabilidadePercent !== null && viabilidadePercent !== undefined && !Number.isNaN(viabilidadePercent)) {
    const cd34ViavelTotalX6 = cd34TotalX6 * (viabilidadePercent / 100);
    viavel = { cd34ViavelTotalX6, doseViavelX6Kg: cd34ViavelTotalX6 / pesoKg };
  }
  return { nucleadasX6, cd34TotalX6, doseX6Kg, cd34PorUl, viavel };
}

// Recuperação pós-processamento (celular total e, se houver %CD34, de CD34+).
function recovery(antes, depois) {
  const nucAntesX6 = totalNucleadasX6(antes.volumeMl, antes.concCelularPorUl);
  const nucDepoisX6 = totalNucleadasX6(depois.volumeMl, depois.concCelularPorUl);
  const resultado = {
    nucAntesX6,
    nucDepoisX6,
    recuperacaoCelularPercent: (nucDepoisX6 / nucAntesX6) * 100,
    cd34: null
  };
  const temPercent = (x) => x.cd34Percent !== null && x.cd34Percent !== undefined && !Number.isNaN(x.cd34Percent);
  if (temPercent(antes) && temPercent(depois)) {
    const cd34AntesX6 = nucAntesX6 * (antes.cd34Percent / 100);
    const cd34DepoisX6 = nucDepoisX6 * (depois.cd34Percent / 100);
    resultado.cd34 = {
      cd34AntesX6,
      cd34DepoisX6,
      recuperacaoPercent: (cd34DepoisX6 / cd34AntesX6) * 100,
      perdaX6: cd34AntesX6 - cd34DepoisX6
    };
  }
  return resultado;
}

// Criopreservação 1:1 (1 volume de produto + 1 volume de solução).
// Receita escalada por regra de três a partir do padrão de 190 mL.
// Concentrações são mostradas na solução e no produto final (após 1:1),
// sem misturar as duas convenções.
function cryopreservation(volumeProdutoMl) {
  const r = PARAMS.receitaPadrao;
  const solucaoMl = volumeProdutoMl; // 1:1
  const fator = solucaoMl / r.solucaoMl;
  const hes20Ml = r.hes20Ml * fator;
  const albumina20Ml = r.albumina20Ml * fator;
  const dmsoMl = r.dmsoMl * fator;
  const volumeTotalMl = volumeProdutoMl + solucaoMl;
  const bolsas = Math.ceil(volumeTotalMl / PARAMS.volumeMaxBolsaCrioMl);
  const canisters = Math.ceil(bolsas / PARAMS.bolsasPorCanister);
  const conc = (volumeComponenteMl, concentracaoEstoquePercent, volumeTotal) =>
    (volumeComponenteMl * concentracaoEstoquePercent) / volumeTotal;
  return {
    solucaoMl, hes20Ml, albumina20Ml, dmsoMl, volumeTotalMl, bolsas, canisters,
    volumePorBolsaMl: volumeTotalMl / bolsas,
    produtoPorBolsaMl: volumeProdutoMl / bolsas,
    solucaoPorBolsaMl: solucaoMl / bolsas,
    concentracoes: {
      hesNaSolucao: conc(hes20Ml, 20, solucaoMl),
      hesFinal: conc(hes20Ml, 20, volumeTotalMl),
      albuminaNaSolucao: conc(albumina20Ml, 20, solucaoMl),
      albuminaFinal: conc(albumina20Ml, 20, volumeTotalMl),
      dmsoNaSolucao: conc(dmsoMl, 100, solucaoMl),
      dmsoFinal: conc(dmsoMl, 100, volumeTotalMl)
    }
  };
}

const CD34Calc = {
  PARAMS, volumeFromWeight, grossWeightForVolume, adjustConcentration,
  totalNucleadasX6, doseCD34, recovery, cryopreservation
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CD34Calc;
}
if (typeof window !== 'undefined') {
  window.CD34Calc = CD34Calc;
}
