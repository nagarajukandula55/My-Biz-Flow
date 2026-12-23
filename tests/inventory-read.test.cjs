const assert = require('node:assert/strict');
const test = require('node:test');
const load = require('./loadModule.cjs');

const stock = [
  { id: 'S1', materialId: 'MAT-1 - Screen', warehouseName: 'Main', qtyOnHand: 5, reservedQty: 1, availableQty: 0 },
  { id: 'S2', materialId: 'MAT-1 — Screen (legacy)', warehouseName: 'Branch', qtyOnHand: 2, availableQty: 2 },
  { id: 'S3', materialId: 'MAT-1 - Screen', warehouseName: 'Returns', condition: 'Defective', qtyOnHand: 20 },
  { id: 'S4', materialId: 'MAT-2 - Battery', warehouseName: 'Main', availableQty: 3 },
];

const materialLabel = load('src/lib/materialLabel.ts');
const inventoryRead = load('src/lib/inventoryRead.ts', {
  '@/lib/businessRecords': { listBusinessRecords: async () => stock },
  '@/lib/materialLabel': materialLabel,
});

const materialStatus = load('src/lib/materialStatus.ts');

test('partner material picker excludes inactive and stock-only records', async () => {
  const calls = [];
  const bom = load('src/lib/sample-data/bom.ts', {
    '@/lib/materialStatus': materialStatus,
    '@/lib/businessRecords': { listBusinessRecords: async (partner, slug) => {
      calls.push([partner, slug]);
      return [
        { id: 'A', description: ' Screen ', status: ' Active ', serialized: true },
        { id: 'B', status: ' INACTIVE ' },
        { id: 'C', description: 'Legacy' },
        { id: 'D', status: 'Archived' },
      ];
    } },
  });
  const options = await bom.getBomOptionsForPartner('partner-1');
  assert.deepEqual(Array.from(options, o => o.value), ['A', 'C']);
  assert.deepEqual(calls, [['partner-1', 'inventory-bom']]);
  assert.equal(options[0].label, 'A — Screen');
  assert.equal(options[0].serialized, true);
  for (const label of ['A', 'A - Old name', 'A – Screen', 'A — Screen']) {
    assert.equal(materialStatus.findMaterialOption(options, label).value, 'A');
  }
  for (const label of ['B', 'D', 'stock-only', '', null]) {
    assert.equal(materialStatus.findMaterialOption(options, label), undefined);
  }
});

test('stock adjustment rejects a stale inactive selection before writing stock', async () => {
  const noWrite = () => { throw new Error('unexpected stock write'); };
  const actions = load('src/app/partner/[partnerId]/inventory/stock-adjustments/actions.ts', {
    '@/lib/inventoryAction': { withInventoryAction: (_partner, fn) => fn() },
    'next/cache': { revalidatePath: noWrite },
    '@/lib/requirePartnerSession': { requireSessionPartnerId: async () => 'partner-1' },
    '@/lib/businessRecords': { createBusinessRecord: noWrite },
    '@/lib/bulkImportCsv': {}, '@/lib/sample-data/warehouse': {},
    '@/lib/sample-data/bom': { getBomOptionsForPartner: async () => [{ value: 'A', label: 'A — Screen' }] },
    '@/lib/materialStatus': materialStatus,
    '@/lib/inventoryStock': { adjustStockQty: noWrite, getQtyOnHand: noWrite },
    '@/lib/stockLots': {}, '@/lib/inventoryLedger': {},
  });
  const result = await actions.createStockAdjustmentAction('partner-1', {
    materialId: 'B — Retired', warehouseName: 'Main', quantity: 1, adjustmentType: 'Decrease',
  });
  assert.match(result.error, /inactive/);
});

test('availability derives from on-hand minus reservations instead of stale availableQty', () => {
  assert.equal(inventoryRead.availableQtyForStockRow(stock[0]), 4);
  assert.equal(inventoryRead.availableQtyForStockRow(stock[3]), 3);
});

test('material identity accepts standard, en-dash and em-dash legacy labels', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(materialLabel.splitMaterialLabel('MAT-1 - Screen'))), { code: 'MAT-1', name: 'Screen' });
  assert.equal(inventoryRead.materialCode('MAT-1 - Screen'), 'MAT-1');
  assert.equal(inventoryRead.materialCode('MAT-1 – Screen'), 'MAT-1');
  assert.equal(inventoryRead.materialCode('MAT-1 — Screen'), 'MAT-1');
});

test('usable stock spans warehouses and excludes Defective rows', async () => {
  const rows = await inventoryRead.getAvailableStockRows('P1', 'MAT-1');
  assert.deepEqual(Array.from(rows, row => [row.warehouseName, row.available]), [['Main', 4], ['Branch', 2]]);
  const availability = await inventoryRead.getAvailabilityDetailByMaterial('P1');
  assert.equal(availability.get('MAT-1').total, 6);
});
