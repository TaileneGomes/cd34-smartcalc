/* Testes das fórmulas com exemplos conferidos à mão.
   Rodar: node tests/calc.test.js */
const assert = require('node:assert');
const C = require('../calc.js');

const perto = (a, b, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) <= tol, `esperado ${b}, obtido ${a}`);

// Peso -> volume: (380 - 40) / 1,050 = 323,8095... mL (aférese)
perto(C.volumeFromWeight(380, 40, 1.050), 323.8095238, 1e-6);
// Medula: (380 - 40) / 1,057 = 321,665... mL
perto(C.volumeFromWeight(380, 40, 1.057), 321.6650908, 1e-6);
// Inverso: volume 324 mL, tara 40, densidade 1,050 -> 380,2 g
perto(C.grossWeightForVolume(324, 40, 1.050), 380.2, 1e-9);

// Redução (exemplo do POP): 324 mL, 213.040 -> 400.000 células/µL
// Vf = 324 x 213040 / 400000 = 172,5624 mL; retirar 151,4376 mL
let r = C.adjustConcentration(324, 213040, 400000);
perto(r.volumeFinalMl, 172.5624, 1e-9);
perto(r.deltaMl, -151.4376, 1e-9);
assert.strictEqual(r.modo, 'reduzir');

// Diluição (exemplo do POP): 324 mL, 450.000 -> 400.000
// Vf = 364,5 mL; adicionar 40,5 mL
r = C.adjustConcentration(324, 450000, 400000);
perto(r.volumeFinalMl, 364.5, 1e-9);
perto(r.deltaMl, 40.5, 1e-9);
assert.strictEqual(r.modo, 'diluir');

// Já no alvo
r = C.adjustConcentration(200, 400000, 400000);
perto(r.deltaMl, 0, 1e-9);
assert.strictEqual(r.modo, 'manter');

// Dose (exemplo do POP, com a aritmética corrigida):
// 326 mL, 150.000 células/µL, 0,99% CD34+, 114 kg
// Nucleadas = 326 x 150000 / 1000 = 48.900 x10^6
// CD34 total = 48.900 x 0,0099 = 484,11 x10^6
// Dose = 484,11 / 114 = 4,2466 x10^6/kg  (o POP escreve 4,33: não reproduzir)
const d = C.doseCD34({ volumeMl: 326, concCelularPorUl: 150000, cd34Percent: 0.99, pesoKg: 114 });
perto(d.nucleadasX6, 48900, 1e-9);
perto(d.cd34TotalX6, 484.11, 1e-9);
perto(d.doseX6Kg, 4.246578947, 1e-9);
perto(d.cd34PorUl, 1485, 1e-9);

// Dose viável: 90% de viabilidade sobre o exemplo acima
const dv = C.doseCD34({ volumeMl: 326, concCelularPorUl: 150000, cd34Percent: 0.99, pesoKg: 114, viabilidadePercent: 90 });
perto(dv.viavel.doseViavelX6Kg, 4.246578947 * 0.9, 1e-9);

// Recuperação: antes 324 mL a 213.040; depois 172,5624 mL a 400.000
// Sem perda teórica -> 100%
const rec = C.recovery(
  { volumeMl: 324, concCelularPorUl: 213040, cd34Percent: 1 },
  { volumeMl: 172.5624, concCelularPorUl: 400000, cd34Percent: 1 }
);
perto(rec.recuperacaoCelularPercent, 100, 1e-6);
perto(rec.cd34.recuperacaoPercent, 100, 1e-6);

// Recuperação de 90%: depois com 90% do total
const rec90 = C.recovery(
  { volumeMl: 800, concCelularPorUl: 200000 },
  { volumeMl: 400, concCelularPorUl: 360000 }
);
perto(rec90.recuperacaoCelularPercent, 90, 1e-9);
assert.strictEqual(rec90.cd34, null);

// Criopreservação: produto 190 mL -> solução 190 mL (receita padrão exata)
const crio = C.cryopreservation(190);
perto(crio.solucaoMl, 190, 1e-9);
perto(crio.hes20Ml, 120, 1e-9);
perto(crio.albumina20Ml, 60, 1e-9);
perto(crio.dmsoMl, 10, 1e-9);
perto(crio.volumeTotalMl, 380, 1e-9);
assert.strictEqual(crio.bolsas, 4); // teto 100 mL/bolsa
assert.strictEqual(crio.canisters, 2); // até 3 bolsas/canister
// Concentrações: na solução x no produto final (1:1) — convenções separadas
perto(crio.concentracoes.hesFinal, 6.315789, 1e-6);
perto(crio.concentracoes.albuminaFinal, 3.157895, 1e-6);
perto(crio.concentracoes.dmsoNaSolucao, 5.263158, 1e-6);
perto(crio.concentracoes.dmsoFinal, 2.631579, 1e-6);

// Criopreservação: produto 50 mL -> total 100 mL -> 1 bolsa, 1 canister
const crio50 = C.cryopreservation(50);
assert.strictEqual(crio50.bolsas, 1);
assert.strictEqual(crio50.canisters, 1);
perto(crio50.volumePorBolsaMl, 100, 1e-9);

console.log('Todos os testes passaram.');
