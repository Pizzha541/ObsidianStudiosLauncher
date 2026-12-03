const assert = require('assert')
const { formatVramMiB, normalizeGlRenderer, parseNvidiaSmi, parseWindowsVideoControllers } = require('../src/main/hardware-info')

assert.strictEqual(formatVramMiB(8192), '8 GB VRAM')
assert.deepStrictEqual(parseNvidiaSmi('NVIDIA GeForce RTX 3060 Ti, 8192\r\n'), ['NVIDIA GeForce RTX 3060 Ti (8 GB VRAM)'])
assert.deepStrictEqual(parseWindowsVideoControllers('{"Name":"NVIDIA GeForce RTX 3060 Ti","AdapterRAM":8589934592}'), ['NVIDIA GeForce RTX 3060 Ti (8 GB VRAM)'])
assert.strictEqual(normalizeGlRenderer('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Ti, Direct3D11 vs_5_0 ps_5_0)'), 'NVIDIA GeForce RTX 3060 Ti')
assert.strictEqual(normalizeGlRenderer('GPU 10de:2489 (activa)'), '')
console.log('Hardware info OK: modelo y VRAM normalizados sin identificadores PCI.')
