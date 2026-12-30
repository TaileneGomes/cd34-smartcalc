# cd34-smartcalc

Calculadora de apoio ao processamento de células progenitoras hematopoéticas
(CPH), criada por Tailene Gomes. PWA em HTML/CSS/JavaScript puro, sem backend:
nenhum dado digitado sai do aparelho.

## Módulos (v2)

1. **Peso/Volume** — volume do produto a partir do peso bruto da bolsa:
   `V = (peso bruto − tara) ÷ densidade`, com tara padrão de 40 g e densidade
   1,050 g/mL (aférese) ou 1,057 g/mL (medula óssea). Também calcula o peso
   bruto alvo na balança para um volume desejado.
2. **Concentração** — ajuste da **concentração celular total** (leucograma)
   por `Ci × Vi = Cf × Vf`, com alvo padrão de até 400.000 células/µL antes
   do crioprotetor (200.000/µL após a mistura 1:1). Abaixo do alvo, calcula o
   volume a retirar; acima, o volume de diluente a adicionar.
3. **Dose CD34+** — a partir do volume, da concentração celular total e do
   **%CD34+** da citometria:
   `nucleadas (×10⁶) = V(mL) × C(células/µL) ÷ 1000`;
   `CD34+ total (×10⁶) = nucleadas × %CD34 ÷ 100`;
   `dose (×10⁶/kg) = CD34+ total ÷ peso do paciente/receptor`.
   Viabilidade opcional gera também a dose viável. Alerta quando a dose não
   supera o critério de controle de qualidade de 2,0 ×10⁶/kg.
4. **Recuperação** — recuperação celular total e, informando o %CD34+ antes
   e depois, recuperação de CD34+ pós-processamento.
5. **Criopreservação** — mistura 1:1 produto:solução, receita da solução
   escalada por regra de três a partir do padrão de 190 mL
   (120 mL HES 20% + 60 mL albumina 20% + 10 mL DMSO), número de bolsas de
   até 100 mL e de canisters (até 3 bolsas). As concentrações são exibidas
   separadamente **na solução** e **no produto final** após o 1:1.

## Conferência das fórmulas

Os parâmetros padrão foram conferidos com o protocolo do serviço em
30/12/2026. Dois exemplos resolvidos desse documento continham
inconsistências aritméticas e **não** foram reproduzidos:

- No exemplo de dose (326 mL, 150.000 células/µL, 0,99% CD34+, 114 kg), o
  resultado correto é **4,25 ×10⁶/kg** (484,11 ÷ 114), não 4,33.
- Na receita do crioprotetor, o DMSO de 5,2% é a concentração **na solução**;
  no produto final após o 1:1 ele é ≈2,6% (HES ≈6,3% e albumina ≈3,2% já
  eram valores do produto final). O app mostra as duas convenções.

Testes automatizados com exemplos conferidos à mão:

```bash
node tests/calc.test.js
```

## Aviso

Ferramenta de apoio matemático para conferência. Não substitui o protocolo
validado do serviço, o controle de qualidade nem a avaliação do responsável
técnico. Parâmetros padrão devem ser revisados antes de uso em outro serviço.
