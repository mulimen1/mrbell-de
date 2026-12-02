// Englische Namen und Beschreibungen der Excel-Vorlagen – nur für die App (Seite auf Englisch).
// Die Werkzeugseiten (tutor/tools, xl-build.mjs) bleiben deutsch und importieren diese Datei nicht.
import { EN } from './i18n.js';

const CAT = { invest: 'Investment appraisal', finanz: 'Finance & financial maths', kosten: 'Cost accounting', controlling: 'Controlling & planning', rewe: 'Bookkeeping & financial statements', logistik: 'Procurement, production & logistics', marketing: 'Marketing & sales' };

const T = {
  kapitalwert: ['Net present value & internal rate of return', 'Is the investment worth it? Present values, NPV, IRR and decision – up to 8 years.'],
  amortisation: ['Payback period (static & dynamic)', 'After how many years is the money back – with and without discounting, to two decimal places.'],
  kostenvergleich: ['Cost comparison method', 'Two machines compared: imputed depreciation, interest, unit costs and critical quantity.'],
  gewinnvergleich: ['Profit comparison method', 'Two machines compared: average profit, break-even point and critical quantity.'],
  rentabilitaet: ['Return on investment comparison', 'Two machines: profit, average capital employed and return – compared with the minimum required return.'],
  annuitaetenmethode: ['Annuity method', 'NPV × capital recovery factor: annuity of the investment, debt service and decision.'],
  kapitalwertvergleich: ['NPV comparison of two alternatives', 'Two investments up to 8 years: NPVs, IRR, differential investment and decision.'],
  dcf: ['Company valuation (DCF, simplified)', 'Free cash flows for 5 years + terminal value (Gordon growth): enterprise value and equity value.'],
  annuitaet: ['Annuity loan & repayment schedule', 'Instalment, interest and repayment year by year – remaining debt down to 0, up to 20 years.'],
  ratendarlehen: ['Instalment loan & repayment schedule', 'Equal repayment, falling instalments: interest, instalments and remaining debt year by year – up to 20 years.'],
  sparplan: ['Compound interest & savings plan', 'Final value from a lump sum and regular savings – yearly or monthly, in advance or in arrears, up to 40 years.'],
  rentenrechnung: ['Annuities: present value, future value, perpetuity', 'Present value, future value and perpetuity with factors – in advance or in arrears.'],
  effektivzins: ['Effective interest rate of a loan', 'Effective rate of an annuity loan with discount and fee – plus nominal vs. effective rate.'],
  skonto: ['Supplier credit vs. cash discount', 'Effective annual rate of supplier credit and the decision: take the discount or use the payment term?'],
  leverage: ['Leverage effect', 'Return on equity depending on the debt ratio – with upside and downside in a crisis.'],
  wacc: ['WACC – weighted average cost of capital', 'Weighted cost of capital with tax shield – cost of equity directly or via CAPM.'],
  kapitalbedarf: ['Capital requirement planning (start-up)', 'Fixed and working capital requirement over the capital tie-up period – total requirement for the start-up.'],
  breakeven: ['Break-even analysis', 'Break-even point in units and euros, margin of safety and profit table.'],
  deckungsbeitrag: ['Multi-level contribution margin accounting', '3 products, 2 product groups: DB I, II, III down to the operating result.'],
  zuschlag: ['Job order costing (industry)', 'From materials to the list selling price – with cash discount, commission and trade discount.'],
  bab: ['Overhead allocation sheet (BAB)', 'Allocate overheads to 4 cost centres by key and calculate the overhead rates.'],
  divisionskalkulation: ['Process costing (single & two-stage)', 'Full cost per unit, single and two-stage, inventory change at production cost and operating result.'],
  aequivalenzziffern: ['Equivalence number costing', 'Up to 6 varieties: calculation units, cost per unit, unit costs and costs per variety.'],
  maschinenstundensatz: ['Machine hour rate', 'Machine hour rate from imputed depreciation, interest, space, energy and maintenance – fixed/variable separated.'],
  kuppelkalkulation: ['Joint product costing (residual value & allocation)', 'Production cost of the main product by the residual value method and allocation by market value.'],
  handelvorwaerts: ['Retail costing (forward)', 'From the list purchase price to the list selling price – with mark-up, calculation factor and trade margin.'],
  handelrueckwaerts: ['Retail costing (backward)', 'From the achievable list selling price back to the maximum list purchase price.'],
  makeorbuy: ['Make or buy (short term)', 'Make in-house or buy in? Relevant costs, critical quantity and maximum purchase price.'],
  preisuntergrenze: ['Price floor & special order', 'Short- and long-term price floor and whether a special order pays off – also with tight capacity.'],
  kostenaufloesung: ['Cost separation & cost function', 'Fixed and variable costs with the high-low method (and regression) – cost function K = Kf + kv · x.'],
  prozesskosten: ['Activity-based costing', 'Up to 4 sub-processes: process cost rates, allocation, total rates and process costs per product.'],
  plankosten: ['Flexible standard costing (full costs)', 'Target costs, applied standard costs and price, usage and volume variances of a cost centre.'],
  produktionsprogramm: ['Optimal production programme (one bottleneck)', 'Up to 5 products: relative contribution margin per bottleneck unit, ranking, quantities up to capacity and total DB.'],
  cashcycle: ['Working capital & cash conversion cycle', 'Working capital, DSO, DIO, DPO and cash conversion cycle in days from the balance sheet and P&L.'],
  ebitda: ['EBITDA, EBIT, EBT & margins', 'From the P&L: total output, EBITDA, EBIT, EBT, net income and margins in % of revenue.'],
  produktivitaet: ['Productivity, efficiency & profitability', 'Ratio sheet: labour, machine and material productivity, efficiency, returns, utilisation.'],
  nutzwertanalyse: ['Utility analysis', 'Weight up to 8 criteria, score 3 alternatives – weighted utility, ranking and winner.'],
  liquiditaetsplan: ['Liquidity plan (12 months)', 'Cash inflows and outflows per month, closing balances, shortfalls and use of the credit line.'],
  sollist: ['Budget vs. actual (variance)', 'Up to 10 items: absolute and relative variance, favourable/unfavourable and traffic light by tolerance.'],
  personalbedarf: ['Staff requirement planning', 'From operational need via reserve and gross need to net staff need – with leavers and joiners.'],
  mehrproduktbe: ['Break-even for multiple products', 'Up to 5 products: average contribution margin ratio from the sales mix, break-even revenue in total and per product.'],
  abschreibung: ['Depreciation: straight-line vs. declining', 'Depreciation schedule with book values and automatic switch to straight-line – up to 15 years.'],
  kennzahlen: ['Balance sheet ratios & profitability', 'Enter the balance sheet – 13 ratios from equity ratio to ROI with an assessment.'],
  umsatzsteuer: ['VAT payable', 'Output VAT minus input VAT: payment to the tax office or input tax surplus – with 19 % and 7 %.'],
  guvverfahren: ['P&L: total cost and cost of sales method', 'P&L under § 275 HGB in both methods – with a check line that net income is the same.'],
  cashflow: ['Cash flow statement (indirect)', 'Cash flow from operating, investing and financing activities and change in cash.'],
  leistungsafa: ['Units-of-production depreciation', 'Depreciation by usage (km, hours, units) – depreciation per unit and book values up to 10 years.'],
  vorratsbewertung: ['Inventory valuation: average, FIFO & lower of cost', 'Value closing stock by weighted average and FIFO – balance sheet value under the strict lower of cost principle.'],
  gewinnverteilung: ['Profit distribution OHG & KG', 'Split annual profit by partnership agreement: interest on capital, management fee, rest by shares.'],
  rechnungsabgrenzung: ['Accruals and deferrals (prepaid & deferred income)', 'To the month: expense or income of the financial year, deferral items and closing entry.'],
  bewegungsbilanz: ['Structural & funds flow balance sheet', 'Compare two balance sheets: structure in %, changes and sources / uses of funds.'],
  anlagenspiegel: ['Fixed asset schedule', 'Up to 5 assets: cost, additions, disposals, reclassifications, accumulated depreciation and book values – gross method.'],
  inventar: ['Inventory, net assets & net worth comparison', 'From the inventory to equity on two reporting dates – profit by net worth comparison.'],
  bestellmenge: ['Economic order quantity (Andler)', 'Andler formula: optimal order quantity, number of orders, order cycle and cost curve as a table.'],
  abcanalyse: ['ABC analysis', 'Sort up to 15 items by consumption value, build cumulative shares and split into A, B and C goods.'],
  lagerkennzahlen: ['Inventory ratios', 'Average stock from 13 counts, turnover rate, average storage period, storage interest rate and interest.'],
  meldebestand: ['Reorder point, safety and maximum stock', 'When do you have to order? Daily usage, safety stock, reorder point, maximum stock and coverage.'],
  losgroesse: ['Economic batch size (Andler)', 'Cost-minimising batch size from set-up costs and holding cost rate, number of batches, production cycle and cost table.'],
  preisabsatz: ['Price-demand function, Cournot point & price elasticity', 'Linear demand in a monopoly: revenue maximum, Cournot point, break-even points and price elasticity (point/arc).'],
  marketingkennzahlen: ['Marketing KPIs & customer lifetime value', 'Market share, relative market share, saturation, CAC, ROAS and customer lifetime value with discounting.'],
};

let done = false;
// Einmal beim Laden: bei englischer Seite Titel, Beschreibung und Kategorien ersetzen
export function xlEnglisch(mod) {
  if (!EN || done || !mod) return; done = true;
  for (const t of mod.TEMPLATES || []) { const e = T[t.id]; if (e) { t.title = e[0]; t.desc = e[1]; } }
  for (const c of mod.CATS || []) if (CAT[c[0]]) c[1] = CAT[c[0]];
}
