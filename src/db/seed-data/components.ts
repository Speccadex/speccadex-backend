/**
 * Alkatrész-katalógus a seedhez.
 *
 * - A specifikációk a gyártói adatlapok alapján készültek (best effort); a
 *   max. RAM-sebesség, az M.2/SATA-darabszám és a táp-csatlakozószámok
 *   típusonként/revíziónként eltérhetnek, élesítés előtt érdemes szúrópróbaszerűen ellenőrizni.
 * - GPU-knál a chipgyártó referencia-/tipikus kártyája szerepel (hossz, TDP, csatlakozó).
 * - Az árak 2026. novemberi becslések HUF-ban (a RAM- és SSD-drágulással együtt);
 *   a `npm run db:sync-prices` a bolti és HardverApró-árak alapján pontosítja őket.
 * - A `name` az idempotencia kulcsa: meglévő név módosítása új sort hoz létre.
 */
import * as schema from '../schema';

/** Új ár + becsült használt ár (alapból az új ár 65%-a, 100 Ft-ra kerekítve). */
const p = (newPrice: number, usedRatio = 0.65) => ({
    newPrice,
    usedPrice: Math.round((newPrice * usedRatio) / 100) * 100,
});

const MODERN_SOCKETS = 'AM4,AM5,LGA1700,LGA1851';

// ---------------------------------------------------------------------------
// Gépházak
// ---------------------------------------------------------------------------

export const cases: (typeof schema.pcCase.$inferInsert)[] = [
    { name: 'NZXT H510', newPrice: 30000, usedPrice: 18000, manufacturer: 'NZXT', formFactor: 'ATX', maxGpuLengthMm: 381, maxCoolerHeightMm: 165, maxAioRadiatorMm: 280, hasTemperedGlass: true },
    { name: 'Fractal Design Pop Mini Air', newPrice: 35000, usedPrice: 24000, manufacturer: 'Fractal Design', formFactor: 'Micro-ATX', maxGpuLengthMm: 365, maxCoolerHeightMm: 170, maxAioRadiatorMm: 280, hasTemperedGlass: true },
    { name: 'NZXT H5 Flow', ...p(35000), manufacturer: 'NZXT', formFactor: 'ATX', maxGpuLengthMm: 365, maxCoolerHeightMm: 165, maxAioRadiatorMm: 280, hasTemperedGlass: true },
    { name: 'NZXT H9 Flow', ...p(60000), manufacturer: 'NZXT', formFactor: 'ATX', maxGpuLengthMm: 435, maxCoolerHeightMm: 165, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'Lian Li O11 Dynamic EVO', ...p(70000), manufacturer: 'Lian Li', formFactor: 'ATX', maxGpuLengthMm: 422, maxCoolerHeightMm: 167, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'Lian Li Lancool 216', ...p(38000), manufacturer: 'Lian Li', formFactor: 'ATX', maxGpuLengthMm: 392, maxCoolerHeightMm: 180, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'Lian Li Lancool 207', ...p(33000), manufacturer: 'Lian Li', formFactor: 'ATX', maxGpuLengthMm: 375, maxCoolerHeightMm: 175, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'Fractal Design North', ...p(55000), manufacturer: 'Fractal Design', formFactor: 'ATX', maxGpuLengthMm: 355, maxCoolerHeightMm: 170, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'Fractal Design Meshify 2 Compact', ...p(45000), manufacturer: 'Fractal Design', formFactor: 'ATX', maxGpuLengthMm: 341, maxCoolerHeightMm: 169, maxAioRadiatorMm: 280, hasTemperedGlass: true },
    { name: 'Fractal Design Pop Air', ...p(32000), manufacturer: 'Fractal Design', formFactor: 'ATX', maxGpuLengthMm: 405, maxCoolerHeightMm: 170, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'Fractal Design Terra', ...p(75000), manufacturer: 'Fractal Design', formFactor: 'Mini-ITX', maxGpuLengthMm: 322, maxCoolerHeightMm: 77, maxAioRadiatorMm: null, hasTemperedGlass: false },
    { name: 'Corsair 4000D Airflow', ...p(38000), manufacturer: 'Corsair', formFactor: 'ATX', maxGpuLengthMm: 360, maxCoolerHeightMm: 170, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'Corsair 3500X', ...p(40000), manufacturer: 'Corsair', formFactor: 'ATX', maxGpuLengthMm: 410, maxCoolerHeightMm: 170, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'be quiet! Pure Base 500DX', ...p(42000), manufacturer: 'be quiet!', formFactor: 'ATX', maxGpuLengthMm: 369, maxCoolerHeightMm: 190, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'Phanteks Eclipse G360A', ...p(32000), manufacturer: 'Phanteks', formFactor: 'ATX', maxGpuLengthMm: 400, maxCoolerHeightMm: 162, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'DeepCool CH560', ...p(30000), manufacturer: 'DeepCool', formFactor: 'ATX', maxGpuLengthMm: 380, maxCoolerHeightMm: 175, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'DeepCool CC560', ...p(22000), manufacturer: 'DeepCool', formFactor: 'ATX', maxGpuLengthMm: 370, maxCoolerHeightMm: 163, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'Montech AIR 903 MAX', ...p(30000), manufacturer: 'Montech', formFactor: 'ATX', maxGpuLengthMm: 400, maxCoolerHeightMm: 180, maxAioRadiatorMm: 360, hasTemperedGlass: true },
    { name: 'Cooler Master MasterBox NR200P', ...p(40000), manufacturer: 'Cooler Master', formFactor: 'Mini-ITX', maxGpuLengthMm: 330, maxCoolerHeightMm: 155, maxAioRadiatorMm: 280, hasTemperedGlass: true },
];

// ---------------------------------------------------------------------------
// Processzorok
// ---------------------------------------------------------------------------

const amd = (
    name: string, price: number, family: string, architecture: string, series: string,
    socket: string, tdpWatts: number, coreCount: number, threadCount: number, integratedGraphics: boolean,
): typeof schema.cpu.$inferInsert => ({
    name, ...p(price), manufacturer: 'AMD', family, architecture, series, socket, tdpWatts, coreCount, threadCount, integratedGraphics,
});
const intel = (
    name: string, price: number, family: string, architecture: string, series: string,
    socket: string, tdpWatts: number, coreCount: number, threadCount: number, integratedGraphics: boolean,
): typeof schema.cpu.$inferInsert => ({
    name, ...p(price), manufacturer: 'Intel', family, architecture, series, socket, tdpWatts, coreCount, threadCount, integratedGraphics,
});

export const cpus: (typeof schema.cpu.$inferInsert)[] = [
    { name: 'AMD Ryzen 5 5600X', newPrice: 60000, usedPrice: 40000, manufacturer: 'AMD', family: 'Ryzen 5000', architecture: 'Zen 3', series: 'Ryzen 5', socket: 'AM4', tdpWatts: 65, coreCount: 6, threadCount: 12, integratedGraphics: false },
    { name: 'Intel Core i5-12400F', newPrice: 50000, usedPrice: 35000, manufacturer: 'Intel', family: 'Alder Lake', architecture: 'Golden Cove', series: 'Core i5', socket: 'LGA1700', tdpWatts: 65, coreCount: 6, threadCount: 12, integratedGraphics: false },
    // AM4 – Zen 3
    amd('AMD Ryzen 5 5500', 32000, 'Ryzen 5000', 'Zen 3', 'Ryzen 5', 'AM4', 65, 6, 12, false),
    amd('AMD Ryzen 5 5600', 45000, 'Ryzen 5000', 'Zen 3', 'Ryzen 5', 'AM4', 65, 6, 12, false),
    amd('AMD Ryzen 5 5600G', 45000, 'Ryzen 5000', 'Zen 3', 'Ryzen 5', 'AM4', 65, 6, 12, true),
    amd('AMD Ryzen 7 5700X', 58000, 'Ryzen 5000', 'Zen 3', 'Ryzen 7', 'AM4', 65, 8, 16, false),
    amd('AMD Ryzen 7 5800X3D', 120000, 'Ryzen 5000', 'Zen 3', 'Ryzen 7', 'AM4', 105, 8, 16, false),
    amd('AMD Ryzen 9 5900X', 95000, 'Ryzen 5000', 'Zen 3', 'Ryzen 9', 'AM4', 105, 12, 24, false),
    amd('AMD Ryzen 9 5950X', 140000, 'Ryzen 5000', 'Zen 3', 'Ryzen 9', 'AM4', 105, 16, 32, false),
    // AM5 – Zen 4 (mindegyikben van integrált RDNA 2 grafika)
    amd('AMD Ryzen 5 7600', 70000, 'Ryzen 7000', 'Zen 4', 'Ryzen 5', 'AM5', 65, 6, 12, true),
    amd('AMD Ryzen 5 7600X', 75000, 'Ryzen 7000', 'Zen 4', 'Ryzen 5', 'AM5', 105, 6, 12, true),
    amd('AMD Ryzen 7 7700X', 105000, 'Ryzen 7000', 'Zen 4', 'Ryzen 7', 'AM5', 105, 8, 16, true),
    amd('AMD Ryzen 7 7800X3D', 160000, 'Ryzen 7000', 'Zen 4', 'Ryzen 7', 'AM5', 120, 8, 16, true),
    amd('AMD Ryzen 9 7900X', 135000, 'Ryzen 7000', 'Zen 4', 'Ryzen 9', 'AM5', 170, 12, 24, true),
    amd('AMD Ryzen 9 7950X', 200000, 'Ryzen 7000', 'Zen 4', 'Ryzen 9', 'AM5', 170, 16, 32, true),
    // AM5 – Zen 5
    amd('AMD Ryzen 5 9600X', 85000, 'Ryzen 9000', 'Zen 5', 'Ryzen 5', 'AM5', 65, 6, 12, true),
    amd('AMD Ryzen 7 9700X', 115000, 'Ryzen 9000', 'Zen 5', 'Ryzen 7', 'AM5', 65, 8, 16, true),
    amd('AMD Ryzen 7 9800X3D', 190000, 'Ryzen 9000', 'Zen 5', 'Ryzen 7', 'AM5', 120, 8, 16, true),
    amd('AMD Ryzen 9 9900X', 150000, 'Ryzen 9000', 'Zen 5', 'Ryzen 9', 'AM5', 120, 12, 24, true),
    amd('AMD Ryzen 9 9950X', 220000, 'Ryzen 9000', 'Zen 5', 'Ryzen 9', 'AM5', 170, 16, 32, true),
    amd('AMD Ryzen 9 9950X3D', 290000, 'Ryzen 9000', 'Zen 5', 'Ryzen 9', 'AM5', 170, 16, 32, true),
    // LGA1700 – Alder Lake / Raptor Lake (F = nincs integrált grafika)
    intel('Intel Core i3-12100F', 30000, 'Alder Lake', 'Golden Cove', 'Core i3', 'LGA1700', 58, 4, 8, false),
    intel('Intel Core i5-12600K', 70000, 'Alder Lake', 'Golden Cove', 'Core i5', 'LGA1700', 125, 10, 16, true),
    intel('Intel Core i7-12700K', 100000, 'Alder Lake', 'Golden Cove', 'Core i7', 'LGA1700', 125, 12, 20, true),
    intel('Intel Core i5-13400F', 65000, 'Raptor Lake', 'Raptor Cove', 'Core i5', 'LGA1700', 65, 10, 16, false),
    intel('Intel Core i5-13600K', 95000, 'Raptor Lake', 'Raptor Cove', 'Core i5', 'LGA1700', 125, 14, 20, true),
    intel('Intel Core i5-14400F', 70000, 'Raptor Lake Refresh', 'Raptor Cove', 'Core i5', 'LGA1700', 65, 10, 16, false),
    intel('Intel Core i5-14600K', 105000, 'Raptor Lake Refresh', 'Raptor Cove', 'Core i5', 'LGA1700', 125, 14, 20, true),
    intel('Intel Core i7-14700K', 140000, 'Raptor Lake Refresh', 'Raptor Cove', 'Core i7', 'LGA1700', 125, 20, 28, true),
    intel('Intel Core i9-14900K', 190000, 'Raptor Lake Refresh', 'Raptor Cove', 'Core i9', 'LGA1700', 125, 24, 32, true),
    // LGA1851 – Arrow Lake (nincs Hyper-Threading)
    intel('Intel Core Ultra 5 245K', 110000, 'Arrow Lake', 'Lion Cove', 'Core Ultra 5', 'LGA1851', 125, 14, 14, true),
    intel('Intel Core Ultra 7 265K', 150000, 'Arrow Lake', 'Lion Cove', 'Core Ultra 7', 'LGA1851', 125, 20, 20, true),
    intel('Intel Core Ultra 9 285K', 230000, 'Arrow Lake', 'Lion Cove', 'Core Ultra 9', 'LGA1851', 125, 24, 24, true),
];

// ---------------------------------------------------------------------------
// Processzorhűtők
// ---------------------------------------------------------------------------

const air = (name: string, price: number, manufacturer: string, fanCount: number, heightMm: number, supportedSockets = MODERN_SOCKETS): typeof schema.cpuCooler.$inferInsert => ({
    name, ...p(price), manufacturer, fanCount, supportedSockets, type: 'Air', heightMm, radiatorSizeMm: null,
});
const aio = (name: string, price: number, manufacturer: string, fanCount: number, radiatorSizeMm: number): typeof schema.cpuCooler.$inferInsert => ({
    name, ...p(price), manufacturer, fanCount, supportedSockets: MODERN_SOCKETS, type: 'AIO', heightMm: null, radiatorSizeMm,
});

export const cpuCoolers: (typeof schema.cpuCooler.$inferInsert)[] = [
    { name: 'DeepCool AK400', newPrice: 12000, usedPrice: 8000, manufacturer: 'DeepCool', fanCount: 1, supportedSockets: 'AM4,LGA1700', type: 'Air', heightMm: 155, radiatorSizeMm: null },
    { name: 'Be Quiet! Pure Rock 2', newPrice: 15000, usedPrice: 9500, manufacturer: 'Be Quiet!', fanCount: 1, supportedSockets: 'AM4,LGA1700', type: 'Air', heightMm: 160, radiatorSizeMm: null },
    air('DeepCool AK620', 22000, 'DeepCool', 2, 160),
    air('DeepCool AG400', 9000, 'DeepCool', 1, 150),
    air('Thermalright Peerless Assassin 120 SE', 14000, 'Thermalright', 2, 155),
    air('Thermalright Phantom Spirit 120 SE', 16000, 'Thermalright', 2, 154),
    air('Thermalright Assassin X 120 Refined SE', 7500, 'Thermalright', 1, 148),
    air('Noctua NH-D15', 40000, 'Noctua', 2, 165),
    air('Noctua NH-U12S redux', 20000, 'Noctua', 1, 158),
    air('Noctua NH-L9a-AM5', 18000, 'Noctua', 1, 37, 'AM4,AM5'),
    air('be quiet! Dark Rock Pro 5', 38000, 'be quiet!', 2, 168),
    air('ARCTIC Freezer 36', 12000, 'ARCTIC', 2, 159),
    air('Cooler Master Hyper 212 Black', 12000, 'Cooler Master', 1, 159),
    aio('ARCTIC Liquid Freezer III 240', 30000, 'ARCTIC', 2, 240),
    aio('ARCTIC Liquid Freezer III 360', 38000, 'ARCTIC', 3, 360),
    aio('NZXT Kraken 240', 45000, 'NZXT', 2, 240),
    aio('DeepCool LE520', 22000, 'DeepCool', 2, 240),
    aio('be quiet! Pure Loop 2 240', 32000, 'be quiet!', 2, 240),
    aio('Corsair NAUTILUS 360 RS', 40000, 'Corsair', 3, 360),
];

// ---------------------------------------------------------------------------
// Ventilátorok
// ---------------------------------------------------------------------------

const fanItem = (name: string, price: number, manufacturer: string, sizeMm: number, isRgb: boolean): typeof schema.fan.$inferInsert => ({
    name, ...p(price), manufacturer, sizeMm, isRgb,
});

export const fans: (typeof schema.fan.$inferInsert)[] = [
    { name: 'Arctic P12 PWM PST', newPrice: 3000, usedPrice: 1800, manufacturer: 'Arctic', sizeMm: 120, isRgb: false },
    { name: 'Corsair iCUE SP120 RGB', newPrice: 6000, usedPrice: 3500, manufacturer: 'Corsair', sizeMm: 120, isRgb: true },
    fanItem('Arctic P14 PWM PST', 3500, 'Arctic', 140, false),
    fanItem('Arctic P12 Max', 4500, 'Arctic', 120, false),
    fanItem('Arctic P14 Max', 5000, 'Arctic', 140, false),
    fanItem('Noctua NF-A12x25 PWM', 13000, 'Noctua', 120, false),
    fanItem('Noctua NF-A14 PWM', 10000, 'Noctua', 140, false),
    fanItem('Noctua NF-P12 redux-1700 PWM', 5500, 'Noctua', 120, false),
    fanItem('be quiet! Pure Wings 3 120mm PWM', 3500, 'be quiet!', 120, false),
    fanItem('be quiet! Silent Wings 4 120mm PWM', 8000, 'be quiet!', 120, false),
    fanItem('be quiet! Light Wings 120mm PWM', 7500, 'be quiet!', 120, true),
    fanItem('Lian Li UNI FAN SL120 V2', 11000, 'Lian Li', 120, true),
    fanItem('Corsair RS120 ARGB', 6500, 'Corsair', 120, true),
    fanItem('Corsair iCUE SP140 RGB Elite', 9000, 'Corsair', 140, true),
    fanItem('Thermalright TL-C12C', 2500, 'Thermalright', 120, false),
    fanItem('DeepCool FK120', 3500, 'DeepCool', 120, false),
    fanItem('Fractal Design Aspect 12', 3000, 'Fractal Design', 120, false),
];

// ---------------------------------------------------------------------------
// Videókártyák
// ---------------------------------------------------------------------------

const gpuItem = (
    name: string, price: number, manufacturer: string, family: string, architecture: string, series: string,
    pcieVersion: number, lengthMm: number, tdpWatts: number, powerConnectorType: string, powerConnectorAmount: number,
): typeof schema.gpu.$inferInsert => ({
    name, ...p(price), pcieVersion, manufacturer, family, architecture, series, lengthMm, tdpWatts, powerConnectorType, powerConnectorAmount,
});

export const gpus: (typeof schema.gpu.$inferInsert)[] = [
    { name: 'NVIDIA GeForce RTX 3060', newPrice: 110000, usedPrice: 75000, pcieVersion: 4, manufacturer: 'NVIDIA', family: 'GeForce RTX 30', architecture: 'Ampere', series: 'RTX 3060', lengthMm: 242, tdpWatts: 170, powerConnectorType: '8-pin', powerConnectorAmount: 1 },
    { name: 'AMD Radeon RX 6600', newPrice: 85000, usedPrice: 55000, pcieVersion: 4, manufacturer: 'AMD', family: 'Radeon RX 6000', architecture: 'RDNA 2', series: 'RX 6600', lengthMm: 200, tdpWatts: 132, powerConnectorType: '8-pin', powerConnectorAmount: 1 },
    // NVIDIA
    gpuItem('NVIDIA GeForce RTX 3050 8GB', 95000, 'NVIDIA', 'GeForce RTX 30', 'Ampere', 'RTX 3050', 4, 215, 130, '8-pin', 1),
    gpuItem('NVIDIA GeForce RTX 3060 Ti', 160000, 'NVIDIA', 'GeForce RTX 30', 'Ampere', 'RTX 3060 Ti', 4, 242, 200, '8-pin', 1),
    gpuItem('NVIDIA GeForce RTX 3070', 180000, 'NVIDIA', 'GeForce RTX 30', 'Ampere', 'RTX 3070', 4, 242, 220, '8-pin', 2),
    gpuItem('NVIDIA GeForce RTX 4060', 130000, 'NVIDIA', 'GeForce RTX 40', 'Ada Lovelace', 'RTX 4060', 4, 240, 115, '8-pin', 1),
    gpuItem('NVIDIA GeForce RTX 4060 Ti', 165000, 'NVIDIA', 'GeForce RTX 40', 'Ada Lovelace', 'RTX 4060 Ti', 4, 244, 160, '8-pin', 1),
    gpuItem('NVIDIA GeForce RTX 4070', 230000, 'NVIDIA', 'GeForce RTX 40', 'Ada Lovelace', 'RTX 4070', 4, 244, 200, '8-pin', 1),
    gpuItem('NVIDIA GeForce RTX 4070 Super', 260000, 'NVIDIA', 'GeForce RTX 40', 'Ada Lovelace', 'RTX 4070 Super', 4, 244, 220, '12VHPWR', 1),
    gpuItem('NVIDIA GeForce RTX 4070 Ti Super', 330000, 'NVIDIA', 'GeForce RTX 40', 'Ada Lovelace', 'RTX 4070 Ti Super', 4, 300, 285, '12VHPWR', 1),
    gpuItem('NVIDIA GeForce RTX 4080 Super', 450000, 'NVIDIA', 'GeForce RTX 40', 'Ada Lovelace', 'RTX 4080 Super', 4, 304, 320, '12VHPWR', 1),
    gpuItem('NVIDIA GeForce RTX 4090', 900000, 'NVIDIA', 'GeForce RTX 40', 'Ada Lovelace', 'RTX 4090', 4, 304, 450, '12VHPWR', 1),
    gpuItem('NVIDIA GeForce RTX 5060', 130000, 'NVIDIA', 'GeForce RTX 50', 'Blackwell', 'RTX 5060', 5, 240, 145, '8-pin', 1),
    gpuItem('NVIDIA GeForce RTX 5060 Ti 16GB', 185000, 'NVIDIA', 'GeForce RTX 50', 'Blackwell', 'RTX 5060 Ti', 5, 240, 180, '8-pin', 1),
    gpuItem('NVIDIA GeForce RTX 5070', 250000, 'NVIDIA', 'GeForce RTX 50', 'Blackwell', 'RTX 5070', 5, 242, 250, '12V-2x6', 1),
    gpuItem('NVIDIA GeForce RTX 5070 Ti', 340000, 'NVIDIA', 'GeForce RTX 50', 'Blackwell', 'RTX 5070 Ti', 5, 304, 300, '12V-2x6', 1),
    gpuItem('NVIDIA GeForce RTX 5080', 480000, 'NVIDIA', 'GeForce RTX 50', 'Blackwell', 'RTX 5080', 5, 304, 360, '12V-2x6', 1),
    gpuItem('NVIDIA GeForce RTX 5090', 1100000, 'NVIDIA', 'GeForce RTX 50', 'Blackwell', 'RTX 5090', 5, 304, 575, '12V-2x6', 1),
    // AMD
    gpuItem('AMD Radeon RX 6650 XT', 105000, 'AMD', 'Radeon RX 6000', 'RDNA 2', 'RX 6650 XT', 4, 250, 176, '8-pin', 1),
    gpuItem('AMD Radeon RX 6700 XT', 130000, 'AMD', 'Radeon RX 6000', 'RDNA 2', 'RX 6700 XT', 4, 267, 230, '8-pin', 2),
    gpuItem('AMD Radeon RX 6800', 170000, 'AMD', 'Radeon RX 6000', 'RDNA 2', 'RX 6800', 4, 267, 250, '8-pin', 2),
    gpuItem('AMD Radeon RX 7600', 105000, 'AMD', 'Radeon RX 7000', 'RDNA 3', 'RX 7600', 4, 204, 165, '8-pin', 1),
    gpuItem('AMD Radeon RX 7700 XT', 160000, 'AMD', 'Radeon RX 7000', 'RDNA 3', 'RX 7700 XT', 4, 267, 245, '8-pin', 2),
    gpuItem('AMD Radeon RX 7800 XT', 200000, 'AMD', 'Radeon RX 7000', 'RDNA 3', 'RX 7800 XT', 4, 267, 263, '8-pin', 2),
    gpuItem('AMD Radeon RX 7900 GRE', 230000, 'AMD', 'Radeon RX 7000', 'RDNA 3', 'RX 7900 GRE', 4, 276, 260, '8-pin', 2),
    gpuItem('AMD Radeon RX 7900 XT', 280000, 'AMD', 'Radeon RX 7000', 'RDNA 3', 'RX 7900 XT', 4, 276, 315, '8-pin', 2),
    gpuItem('AMD Radeon RX 7900 XTX', 360000, 'AMD', 'Radeon RX 7000', 'RDNA 3', 'RX 7900 XTX', 4, 287, 355, '8-pin', 2),
    gpuItem('AMD Radeon RX 9060 XT 16GB', 150000, 'AMD', 'Radeon RX 9000', 'RDNA 4', 'RX 9060 XT', 5, 240, 160, '8-pin', 1),
    gpuItem('AMD Radeon RX 9070', 230000, 'AMD', 'Radeon RX 9000', 'RDNA 4', 'RX 9070', 5, 280, 220, '8-pin', 2),
    gpuItem('AMD Radeon RX 9070 XT', 260000, 'AMD', 'Radeon RX 9000', 'RDNA 4', 'RX 9070 XT', 5, 300, 304, '8-pin', 2),
    // Intel
    gpuItem('Intel Arc B580', 115000, 'Intel', 'Arc B', 'Battlemage', 'Arc B580', 4, 272, 190, '8-pin', 1),
    gpuItem('Intel Arc A750', 85000, 'Intel', 'Arc A', 'Alchemist', 'Arc A750', 4, 267, 225, '8-pin', 2),
];

// ---------------------------------------------------------------------------
// Alaplapok
// ---------------------------------------------------------------------------

const moboItem = (
    name: string, price: number, manufacturer: string, socket: string, formFactor: string, ddrGeneration: number,
    ramSlots: number, maxRamSpeedMhz: number, pcieVersion: number, m2SlotsCount: number, sataPortsCount: number,
): typeof schema.mobo.$inferInsert => ({
    name, ...p(price), manufacturer, socket, formFactor, ddrGeneration, ramSlots, maxRamSpeedMhz, pcieVersion, m2SlotsCount, sataPortsCount,
});

export const mobos: (typeof schema.mobo.$inferInsert)[] = [
    { name: 'MSI B550M PRO-VDH WIFI', newPrice: 40300, usedPrice: 26000, manufacturer: 'MSI', socket: 'AM4', formFactor: 'Micro-ATX', ddrGeneration: 4, ramSlots: 4, maxRamSpeedMhz: 4400, pcieVersion: 4, m2SlotsCount: 2, sataPortsCount: 4 },
    { name: 'ASUS Prime H610M-A D4', newPrice: 34500, usedPrice: 22000, manufacturer: 'ASUS', socket: 'LGA1700', formFactor: 'Micro-ATX', ddrGeneration: 4, ramSlots: 2, maxRamSpeedMhz: 3200, pcieVersion: 4, m2SlotsCount: 2, sataPortsCount: 4 },
    // AM4
    moboItem('ASRock B450M Pro4', 30000, 'ASRock', 'AM4', 'Micro-ATX', 4, 4, 3466, 3, 2, 4),
    moboItem('ASUS TUF GAMING B550-PLUS', 55000, 'ASUS', 'AM4', 'ATX', 4, 4, 4800, 4, 2, 6),
    moboItem('Gigabyte B550 AORUS ELITE V2', 50000, 'Gigabyte', 'AM4', 'ATX', 4, 4, 5100, 4, 2, 4),
    moboItem('MSI MAG B550 TOMAHAWK', 60000, 'MSI', 'AM4', 'ATX', 4, 4, 5100, 4, 2, 6),
    moboItem('Gigabyte B550I AORUS PRO AX', 75000, 'Gigabyte', 'AM4', 'Mini-ITX', 4, 2, 5300, 4, 2, 4),
    moboItem('ASUS ROG STRIX X570-E GAMING', 110000, 'ASUS', 'AM4', 'ATX', 4, 4, 5100, 4, 2, 8),
    // AM5 (DDR5)
    moboItem('MSI PRO B650M-A WIFI', 60000, 'MSI', 'AM5', 'Micro-ATX', 5, 4, 6800, 4, 2, 4),
    moboItem('ASRock B650M Pro RS WiFi', 55000, 'ASRock', 'AM5', 'Micro-ATX', 5, 4, 7200, 4, 3, 4),
    moboItem('Gigabyte B650 AORUS ELITE AX', 75000, 'Gigabyte', 'AM5', 'ATX', 5, 4, 7600, 4, 3, 4),
    moboItem('ASUS TUF GAMING B650-PLUS WIFI', 75000, 'ASUS', 'AM5', 'ATX', 5, 4, 6400, 4, 3, 4),
    moboItem('ASUS ROG STRIX B650E-I GAMING WIFI', 120000, 'ASUS', 'AM5', 'Mini-ITX', 5, 2, 7600, 5, 2, 2),
    moboItem('MSI MAG X670E TOMAHAWK WIFI', 120000, 'MSI', 'AM5', 'ATX', 5, 4, 7800, 5, 4, 6),
    moboItem('MSI MAG B850 TOMAHAWK MAX WIFI', 95000, 'MSI', 'AM5', 'ATX', 5, 4, 8200, 5, 4, 4),
    moboItem('Gigabyte X870 AORUS ELITE WIFI7', 110000, 'Gigabyte', 'AM5', 'ATX', 5, 4, 8000, 5, 4, 4),
    // LGA1700
    moboItem('MSI PRO B760M-A WIFI DDR4', 50000, 'MSI', 'LGA1700', 'Micro-ATX', 4, 4, 4800, 4, 2, 4),
    moboItem('Gigabyte B760 GAMING X AX DDR4', 55000, 'Gigabyte', 'LGA1700', 'ATX', 4, 4, 5333, 4, 2, 4),
    moboItem('ASRock B760M Pro RS', 40000, 'ASRock', 'LGA1700', 'Micro-ATX', 5, 4, 6800, 4, 2, 4),
    moboItem('ASUS ROG STRIX B760-F GAMING WIFI', 80000, 'ASUS', 'LGA1700', 'ATX', 5, 4, 7800, 5, 3, 4),
    moboItem('ASUS PRIME Z790-P', 75000, 'ASUS', 'LGA1700', 'ATX', 5, 4, 7200, 5, 3, 4),
    moboItem('MSI MAG Z790 TOMAHAWK WIFI', 105000, 'MSI', 'LGA1700', 'ATX', 5, 4, 7800, 5, 4, 6),
    // LGA1851
    moboItem('MSI PRO Z890-A WIFI', 110000, 'MSI', 'LGA1851', 'ATX', 5, 4, 9200, 5, 4, 4),
    moboItem('ASUS TUF GAMING Z890-PLUS WIFI', 115000, 'ASUS', 'LGA1851', 'ATX', 5, 4, 9000, 5, 4, 4),
];

// ---------------------------------------------------------------------------
// Tápegységek
// ---------------------------------------------------------------------------

/** A PCIe 6+2 csatlakozók száma a tipikus kiépítés (teljesítményosztálytól függ). */
const psuItem = (
    name: string, price: number, manufacturer: string, wattage: number, efficiencyRating: string,
    modularity: string, pcie6plus2Connectors: number, connectors12vhpwr: number,
): typeof schema.psu.$inferInsert => ({
    name, ...p(price), manufacturer, wattage, efficiencyRating, modularity, pcie6plus2Connectors, '12vhpwrConnectors': connectors12vhpwr,
});

export const psus: (typeof schema.psu.$inferInsert)[] = [
    { name: 'Corsair RM650x', newPrice: 48000, usedPrice: 30000, manufacturer: 'Corsair', wattage: 650, efficiencyRating: '80+ Gold', modularity: 'Full', pcie6plus2Connectors: 4, '12vhpwrConnectors': 0 },
    { name: 'be quiet! System Power 10 500W', newPrice: 25000, usedPrice: 16000, manufacturer: 'be quiet!', wattage: 500, efficiencyRating: '80+ Bronze', modularity: 'Non-modular', pcie6plus2Connectors: 2, '12vhpwrConnectors': 0 },
    psuItem('MSI MAG A650BN', 20000, 'MSI', 650, '80+ Bronze', 'Non-modular', 2, 0),
    psuItem('Corsair CX650', 25000, 'Corsair', 650, '80+ Bronze', 'Non-modular', 2, 0),
    psuItem('MSI MAG A750GL PCIE5', 38000, 'MSI', 750, '80+ Gold', 'Full', 3, 1),
    psuItem('Corsair RM750e', 40000, 'Corsair', 750, '80+ Gold', 'Full', 3, 1),
    psuItem('Cooler Master MWE Gold 750 V2', 35000, 'Cooler Master', 750, '80+ Gold', 'Full', 4, 0),
    psuItem('Seasonic Focus GX-750', 45000, 'Seasonic', 750, '80+ Gold', 'Full', 4, 0),
    psuItem('be quiet! Pure Power 12 M 750W', 45000, 'be quiet!', 750, '80+ Gold', 'Full', 4, 1),
    psuItem('Fractal Design Ion+ 2 Platinum 760W', 60000, 'Fractal Design', 760, '80+ Platinum', 'Full', 4, 0),
    psuItem('Corsair SF750', 70000, 'Corsair', 750, '80+ Platinum', 'Full', 4, 0),
    psuItem('Corsair RM850x', 55000, 'Corsair', 850, '80+ Gold', 'Full', 4, 1),
    psuItem('Seasonic Focus GX-850 ATX 3', 55000, 'Seasonic', 850, '80+ Gold', 'Full', 4, 1),
    psuItem('Thermaltake Toughpower GF3 850W', 50000, 'Thermaltake', 850, '80+ Gold', 'Full', 4, 1),
    psuItem('be quiet! Straight Power 12 850W', 70000, 'be quiet!', 850, '80+ Platinum', 'Full', 4, 1),
    psuItem('Corsair RM1000x', 75000, 'Corsair', 1000, '80+ Gold', 'Full', 6, 1),
    psuItem('ASUS ROG Strix 1000W Gold Aura Edition', 90000, 'ASUS', 1000, '80+ Gold', 'Full', 6, 1),
    psuItem('be quiet! Dark Power 13 1000W', 110000, 'be quiet!', 1000, '80+ Titanium', 'Full', 6, 1),
    psuItem('Seasonic Prime TX-1000', 130000, 'Seasonic', 1000, '80+ Titanium', 'Full', 6, 0),
];

// ---------------------------------------------------------------------------
// Memóriák (a név tartalmazza a generációt és a sebességet az egyértelműség miatt)
// ---------------------------------------------------------------------------

const ramItem = (
    name: string, price: number, manufacturer: string, ddrGeneration: number,
    moduleCapacityGb: number, moduleCount: number, speedMhz: number, casLatency: number,
): typeof schema.ram.$inferInsert => ({
    name, ...p(price), manufacturer, ddrGeneration, moduleCapacityGb, moduleCount, speedMhz, casLatency,
});

export const rams: (typeof schema.ram.$inferInsert)[] = [
    { name: 'Kingston Fury Beast 16GB', newPrice: 58000, usedPrice: 40000, manufacturer: 'Kingston', ddrGeneration: 4, moduleCapacityGb: 8, moduleCount: 2, speedMhz: 3200, casLatency: 16 },
    { name: 'Corsair Vengeance LPX 32GB', newPrice: 105000, usedPrice: 75000, manufacturer: 'Corsair', ddrGeneration: 4, moduleCapacityGb: 16, moduleCount: 2, speedMhz: 3600, casLatency: 18 },
    // DDR4
    ramItem('Kingston Fury Beast 8GB DDR4 3200', 35000, 'Kingston', 4, 8, 1, 3200, 16),
    ramItem('Kingston Fury Beast 32GB DDR4 3200', 135000, 'Kingston', 4, 16, 2, 3200, 16),
    ramItem('Corsair Vengeance LPX 16GB DDR4 3200', 65000, 'Corsair', 4, 8, 2, 3200, 16),
    ramItem('G.Skill Ripjaws V 16GB DDR4 3600', 68000, 'G.Skill', 4, 8, 2, 3600, 16),
    ramItem('G.Skill Ripjaws V 32GB DDR4 3600', 140000, 'G.Skill', 4, 16, 2, 3600, 18),
    ramItem('Crucial Pro 32GB DDR4 3200', 125000, 'Crucial', 4, 16, 2, 3200, 22),
    ramItem('Patriot Viper Steel 32GB DDR4 3600', 135000, 'Patriot', 4, 16, 2, 3600, 18),
    // DDR5
    ramItem('Kingston Fury Beast 16GB DDR5 5600', 130000, 'Kingston', 5, 16, 1, 5600, 40),
    ramItem('Kingston Fury Beast 16GB DDR5 5200', 140000, 'Kingston', 5, 8, 2, 5200, 40),
    ramItem('Kingston Fury Beast 32GB DDR5 6000', 280000, 'Kingston', 5, 16, 2, 6000, 30),
    ramItem('Kingston Fury Beast 64GB DDR5 6000', 540000, 'Kingston', 5, 32, 2, 6000, 30),
    ramItem('Corsair Vengeance 32GB DDR5 6000', 270000, 'Corsair', 5, 16, 2, 6000, 30),
    ramItem('Corsair Vengeance RGB 32GB DDR5 6000', 275000, 'Corsair', 5, 16, 2, 6000, 36),
    ramItem('Corsair Vengeance 64GB DDR5 5600', 500000, 'Corsair', 5, 32, 2, 5600, 40),
    ramItem('G.Skill Trident Z5 Neo RGB 32GB DDR5 6000', 290000, 'G.Skill', 5, 16, 2, 6000, 30),
    ramItem('G.Skill Flare X5 32GB DDR5 6000', 260000, 'G.Skill', 5, 16, 2, 6000, 36),
    ramItem('Crucial Pro 32GB DDR5 5600', 250000, 'Crucial', 5, 16, 2, 5600, 46),
    ramItem('TeamGroup T-Force Delta RGB 32GB DDR5 6000', 270000, 'TeamGroup', 5, 16, 2, 6000, 30),
];

// ---------------------------------------------------------------------------
// Háttértárak
// ---------------------------------------------------------------------------

const nvme = (name: string, price: number, manufacturer: string, capacityGb: number, interfaceType = 'PCIe 4.0 x4'): typeof schema.storage.$inferInsert => ({
    name, ...p(price), manufacturer, formFactor: 'M.2 2280', interfaceType, capacityGb, type: 'SSD',
});
const sataSsd = (name: string, price: number, manufacturer: string, capacityGb: number): typeof schema.storage.$inferInsert => ({
    name, ...p(price), manufacturer, formFactor: '2.5"', interfaceType: 'SATA III', capacityGb, type: 'SSD',
});
const hdd = (name: string, price: number, manufacturer: string, capacityGb: number): typeof schema.storage.$inferInsert => ({
    name, ...p(price), manufacturer, formFactor: '3.5"', interfaceType: 'SATA III', capacityGb, type: 'HDD',
});

export const storages: (typeof schema.storage.$inferInsert)[] = [
    { name: 'Kingston NV2 1TB NVMe', newPrice: 47000, usedPrice: 35000, manufacturer: 'Kingston', formFactor: 'M.2 2280', interfaceType: 'PCIe 4.0 x4', capacityGb: 1000, type: 'SSD' },
    { name: 'Samsung 980 Pro 2TB', newPrice: 290000, usedPrice: 190000, manufacturer: 'Samsung', formFactor: 'M.2 2280', interfaceType: 'PCIe 4.0 x4', capacityGb: 2000, type: 'SSD' },
    nvme('Kingston NV3 1TB', 50000, 'Kingston', 1000),
    nvme('Kingston NV3 2TB', 95000, 'Kingston', 2000),
    nvme('Kingston KC3000 1TB', 70000, 'Kingston', 1000),
    nvme('Samsung 990 Pro 1TB', 90000, 'Samsung', 1000),
    nvme('Samsung 990 Pro 2TB', 170000, 'Samsung', 2000),
    nvme('Samsung 990 EVO Plus 1TB', 70000, 'Samsung', 1000),
    nvme('Crucial P3 Plus 1TB', 50000, 'Crucial', 1000),
    nvme('Crucial T500 2TB', 110000, 'Crucial', 2000),
    nvme('Crucial T705 2TB', 200000, 'Crucial', 2000, 'PCIe 5.0 x4'),
    nvme('WD Black SN850X 1TB', 80000, 'Western Digital', 1000),
    nvme('WD Black SN850X 2TB', 150000, 'Western Digital', 2000),
    nvme('WD Blue SN580 1TB', 50000, 'Western Digital', 1000),
    nvme('WD Blue SN5000 2TB', 95000, 'Western Digital', 2000),
    sataSsd('Samsung 870 EVO 500GB', 40000, 'Samsung', 500),
    sataSsd('Samsung 870 EVO 1TB', 70000, 'Samsung', 1000),
    sataSsd('Crucial MX500 1TB', 55000, 'Crucial', 1000),
    sataSsd('Kingston A400 480GB', 25000, 'Kingston', 480),
    hdd('WD Blue 1TB HDD 7200rpm', 22000, 'Western Digital', 1000),
    hdd('Seagate BarraCuda 2TB', 30000, 'Seagate', 2000),
    hdd('Seagate IronWolf 4TB', 50000, 'Seagate', 4000),
];
