const rp = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(n));

function calculateSnackPack({
  totalWeightGram,
  totalCost,
  profitPercent,
  sellingPricePerPack,
  packagingCostPerPack = 0,
  method = 'markup',
}) {
  const effectivePricePerPack = sellingPricePerPack - packagingCostPerPack;
  if (totalWeightGram <= 0 || totalCost <= 0 || effectivePricePerPack <= 0) return null;
  if (method === 'margin' && profitPercent >= 100) return null;

  const targetRevenue =
    method === 'margin'
      ? totalCost / (1 - profitPercent / 100)
      : totalCost * (1 + profitPercent / 100);

  const targetPacks = targetRevenue / effectivePricePerPack;
  const exactWeightPerPack = totalWeightGram / targetPacks;
  const recommendedWeightPerPack = Math.max(1, Math.floor(exactWeightPerPack));

  const actualPacks = Math.floor(totalWeightGram / recommendedWeightPerPack);
  const leftoverWeightGram = totalWeightGram - actualPacks * recommendedWeightPerPack;
  const estimatedGrossRevenue = actualPacks * sellingPricePerPack;
  const estimatedTotalCost = totalCost + actualPacks * packagingCostPerPack;
  const estimatedNetProfit = estimatedGrossRevenue - estimatedTotalCost;

  return {
    recommendedWeightPerPack,
    exactWeightPerPack,
    actualPacks,
    leftoverWeightGram,
    estimatedGrossRevenue,
    estimatedNetProfit,
    actualProfitPercent: (estimatedNetProfit / estimatedTotalCost) * 100,
  };
}

function calculatePriceByWeight({
  totalWeightGram,
  totalCost,
  profitPercent,
  targetWeights,
  packagingCostPerPack = 0,
  roundTo = 500,
  method = 'markup',
}) {
  if (totalWeightGram <= 0 || totalCost <= 0) return [];
  if (method === 'margin' && profitPercent >= 100) return [];

  const costPerGram = totalCost / totalWeightGram;

  return targetWeights.map((weightGram) => {
    const totalPackCost = costPerGram * weightGram + packagingCostPerPack;
    const rawSellingPrice =
      method === 'margin'
        ? totalPackCost / (1 - profitPercent / 100)
        : totalPackCost * (1 + profitPercent / 100);

    const recommendedPrice =
      roundTo > 0 ? Math.ceil(rawSellingPrice / roundTo) * roundTo : Math.round(rawSellingPrice);
    const estimatedProfit = recommendedPrice - totalPackCost;

    return {
      weightGram,
      totalPackCost,
      rawSellingPrice,
      recommendedPrice,
      estimatedProfit,
      markupPct: (estimatedProfit / totalPackCost) * 100,
      marginPct: (estimatedProfit / recommendedPrice) * 100,
    };
  });
}

const el = (id) => document.getElementById(id);
const inputs = [
  'totalWeightGram',
  'totalCost',
  'profitPercent',
  'sellingPricePerPack',
  'packagingCostPerPack',
  'roundTo',
  'method',
  'targetWeights',
];

function render() {
  const totalWeightGram = Number(el('totalWeightGram').value);
  const totalCost = Number(el('totalCost').value);
  const profitPercent = Number(el('profitPercent').value);
  const sellingPricePerPack = Number(el('sellingPricePerPack').value);
  const packagingCostPerPack = Number(el('packagingCostPerPack').value);
  const roundTo = Number(el('roundTo').value);
  const method = el('method').value;
  const targetWeights = el('targetWeights')
    .value.split(',')
    .map((v) => Number(v.trim()))
    .filter((v) => v > 0);

  const pack = calculateSnackPack({
    totalWeightGram,
    totalCost,
    profitPercent,
    sellingPricePerPack,
    packagingCostPerPack,
    method,
  });

  if (!pack) {
    el('packSummary').innerHTML = '<p>Periksa kembali input (margin harus &lt; 100% dan harga &gt; kemasan).</p>';
  } else {
    el('packSummary').innerHTML = `
      <div class="metric"><span>Gramasi / Bungkus</span><strong>${pack.recommendedWeightPerPack} g</strong></div>
      <div class="metric"><span>Jumlah Bungkus</span><strong>${pack.actualPacks} pcs</strong></div>
      <div class="metric"><span>Sisa Curah</span><strong>${pack.leftoverWeightGram} g</strong></div>
      <div class="metric"><span>Estimasi Omzet</span><strong>${rp(pack.estimatedGrossRevenue)}</strong></div>
      <div class="metric"><span>Estimasi Laba</span><strong>${rp(pack.estimatedNetProfit)}</strong></div>
      <div class="metric"><span>Laba Aktual</span><strong>${pack.actualProfitPercent.toFixed(2)}%</strong></div>
    `;
  }

  const rows = calculatePriceByWeight({
    totalWeightGram,
    totalCost,
    profitPercent,
    targetWeights: targetWeights.length ? targetWeights : [500, 1000],
    packagingCostPerPack,
    roundTo,
    method,
  });

  el('priceRows').innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td>${r.weightGram} g</td>
        <td>${rp(r.totalPackCost)}</td>
        <td>${rp(r.rawSellingPrice)}</td>
        <td><strong>${rp(r.recommendedPrice)}</strong></td>
        <td>${rp(r.estimatedProfit)}</td>
        <td>${r.markupPct.toFixed(1)}% / ${r.marginPct.toFixed(1)}%</td>
      </tr>
    `,
    )
    .join('');
}

inputs.forEach((id) => el(id).addEventListener('input', render));
el('btnReset').addEventListener('click', () => {
  el('totalWeightGram').value = 1700;
  el('totalCost').value = 67000;
  el('profitPercent').value = 35;
  el('sellingPricePerPack').value = 10000;
  el('packagingCostPerPack').value = 0;
  el('roundTo').value = 500;
  el('method').value = 'markup';
  el('targetWeights').value = '500, 1000';
  render();
});

render();
