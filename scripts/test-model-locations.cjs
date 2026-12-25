// Exercise the client helper with the bundled data, without a network or server.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const Module = require('node:module')
const ts = require('typescript')
const filename = require.resolve('../src/lib/model-locations.ts')
const mod = new Module(filename, module)
mod.filename = filename
mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText, filename)

async function run() {
  const { modelDistances } = mod.exports
  const result = await modelDistances('10115 Berlin', ['Berlin', 'D-10115', 'Hamburg', '', '01067 Dresden', '99999', 'constructor'])
  assert.ok(result[0] < 5)
  assert.equal(result[1], 0)
  assert.ok(result[2] > 245 && result[2] < 265)
  assert.equal(result[3], null)
  assert.ok(result[4] > 160 && result[4] < 175)
  assert.deepEqual(result.slice(5), [null, null])
  const [same, nearby] = await modelDistances('  KÖLN ', ['Koeln', 'Bonn'])
  assert.equal(same, 0)
  assert.ok(nearby > 20 && nearby < 35)
  assert.equal(await modelDistances('Neuenkirchen', ['Berlin']), null)
  assert.equal(await modelDistances('Unbekannter Ort', ['Berlin']), null)
  assert.deepEqual(await modelDistances('01067', ['01067 Dresden']), [0])
  console.log('PASS: offline German postcode and city distances, umlauts, ambiguity and missing locations.')
}
run().catch(error => { console.error(error); process.exitCode = 1 })
