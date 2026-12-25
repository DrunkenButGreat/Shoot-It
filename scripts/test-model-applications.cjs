// Exercise the real submission handler and image pipeline without a database, mail, or network.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')
const sharp = require('sharp')
const { NextRequest } = require('next/server')
const root = path.resolve(__dirname, '..')
const project = { id: 'test', name: 'Test', ownerId: 'owner', owner: { email: 'owner@example.test' }, isPublic: true, allowApplications: true }
const measurements = { height: '178', bust: '90', waist: '70', hips: '96,5' }
const applications = [], mail = []
let account, blocked = false, lookup
const mocks = {
  '@/auth': { auth: async () => account ? { user: { id: account.id } } : null },
  '@/lib/prisma': {
    project: { findUnique: async () => project },
    user: { findUnique: async () => account },
    modelListEntry: { findFirst: async ({ where }) => { lookup = where; return blocked ? { id: 'entry' } : null } },
    projectApplication: { create: async ({ data }) => applications.push(data) },
  },
  '@/lib/public-url': { getPublicUrl: async () => 'https://example.test' },
  '@/lib/mail': { sendMail: async data => mail.push(data) },
  '@/lib/permissions': { canAccessProject: async () => false },
  '@/lib/recaptcha': { verifyRecaptcha: async value => value === 'test' },
}

function load(file) {
  const filename = ['', '.ts'].map(ext => path.resolve(root, file + ext)).find(fs.existsSync)
  if (filename.endsWith('.json') || filename.endsWith('.js')) return require(filename)
  const mod = new Module(filename, module)
  mod.filename = filename
  mod.paths = module.paths
  mod.require = id => mocks[id] ?? (id.startsWith('@/') ? load('src/' + id.slice(2))
    : id.startsWith('.') ? load(path.resolve(path.dirname(filename), id)) : require(id))
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } }).outputText, filename)
  return mod.exports
}

async function main() {
  const { POST } = load('src/app/api/projects/[id]/applications/route')
  const png = await sharp({ create: { width: 40, height: 50, channels: 3, background: '#abc' } }).png().toBuffer()
  const file = new File([png], 'pola.png', { type: 'image/png' })
  const invalid = new File(['invalid'], 'pola.png', { type: 'image/png' })
  const guest = { role: 'Model', name: 'Guest', email: 'Guest@EXAMPLE.test', recaptchaToken: 'test', pola: file, modelData: JSON.stringify(measurements) }
  const submit = async data => {
    const body = new FormData()
    for (const [key, value] of Object.entries(data)) if (value !== undefined) body.append(key, value)
    const result = await POST(new NextRequest('http://localhost/test', { method: 'POST', body }), { params: Promise.resolve({ id: project.id }) })
    return [result.status, await result.json()]
  }
  const ok = [201, { success: true }]
  const failure = error => [400, { error }]
  const { modelFieldsSchema, parseDailyFee } = load('src/lib/model-fields')
  const single = { from: '2028-02-29', to: '2028-02-29' }
  const range = { from: '2028-03-01', to: '2028-03-07' }
  const booking = { ...measurements, fee: '350,50', availability: [single, range] }
  assert.equal(parseDailyFee('0'), 0)
  assert.equal(parseDailyFee(''), null)
  assert.equal(parseDailyFee('350,50'), 350.5)
  assert.equal(parseDailyFee('350.50'), 350.5)
  assert.equal(parseDailyFee('1000000,00'), 1000000)
  assert.ok(modelFieldsSchema.safeParse({ availability: Array(30).fill(single) }).success)
  for (const invalid of [
    { fee: '-1' }, { fee: '250 €/Tag' }, { fee: '1000000.01' }, { fee: '12,345' }, { fee: '1e3' },
    { availability: [{ from: '2027-02-29', to: '2027-03-01' }] },
    { availability: [{ from: range.to, to: range.from }] },
    { availability: [{ from: range.from, to: '' }] }, { availability: Array(31).fill(single) },
  ]) {
    assert.deepEqual(await submit({ ...guest, modelData: JSON.stringify({ ...measurements, ...invalid }) }), failure('invalidData'))
  }
  assert.deepEqual(await submit({ ...guest, recaptchaToken: '' }), failure('captcha'))
  assert.deepEqual(await submit({ ...guest, recaptchaToken: 'invalid' }), [403, { error: 'captcha' }])
  assert.deepEqual(await submit({ ...guest, modelData: '{' }), failure('invalidData'))
  assert.deepEqual(await submit({ ...guest, modelData: JSON.stringify({ ...measurements, height: '0' }) }), failure('invalidData'))
  process.env.MAX_APPLICATION_IMAGES = '1'
  assert.deepEqual(await submit({ ...guest, images: file }), failure('tooMany'))
  process.env.MAX_APPLICATION_IMAGES = '10'
  assert.deepEqual(await submit({ ...guest, pola: undefined }), failure('polaRequired'))
  assert.deepEqual(await submit({ ...guest, role: ' Fotomodell ', pola: undefined }), failure('polaRequired'))
  for (const key of Object.keys(measurements)) {
    assert.deepEqual(await submit({ ...guest, modelData: JSON.stringify({ ...measurements, [key]: '' }) }), failure('measurementsRequired'))
  }
  assert.deepEqual(await submit({ ...guest, images: invalid }), failure('invalidImage'))
  assert.deepEqual(fs.readdirSync('uploads/applications/test'), [])
  assert.equal(applications.length, 0)
  assert.equal(mail.length, 0)

  assert.deepEqual(await submit({ ...guest, images: file, modelData: JSON.stringify(booking) }), ok)
  const [submitted] = applications
  assert.equal(submitted.email, 'guest@example.test')
  assert.equal(submitted.userId, null)
  assert.equal(submitted.usesModelProfile, false)
  assert.deepEqual(submitted.modelData, booking)
  assert.deepEqual(submitted.images.create.map(item => item.isPola), [true, false])
  const image = submitted.images.create[0]
  assert.deepEqual([image.width, image.height], [40, 50])
  assert.equal((await sharp(image.path.slice('/api/'.length)).metadata()).format, 'webp')
  assert.ok(fs.existsSync(image.thumbnail.slice('/api/'.length)))
  blocked = true
  assert.deepEqual(await submit(guest), ok)
  assert.equal(lookup.ownerId, project.ownerId)
  assert.equal(lookup.kind, 'BLOCKED')
  assert.ok(lookup.OR.some(clause => clause.email === submitted.email))
  assert.equal(fs.readdirSync('uploads/applications/test').length, 1)
  assert.equal(applications.length, 1)
  assert.equal(mail.length, 2)

  blocked = false
  const model = { id: 'model', name: 'Model', email: 'model@example.test', profileType: 'MODEL' }
  account = { ...model, modelImages: [], modelData: {} }
  const live = { role: 'Model', usesModelProfile: 'true', email: 'other@example.test', modelData: JSON.stringify(measurements) }
  assert.deepEqual(await submit(live), failure('profilePolaRequired'))
  account.modelImages = [{ id: 'primary' }]
  assert.deepEqual(await submit(live), failure('profileMeasurementsRequired'))
  account.modelData = measurements
  assert.deepEqual(await submit({ ...live, usesModelProfile: undefined }), failure('profileChanged'))
  assert.deepEqual(await submit({ ...live, pola: file }), failure('invalidData'))
  assert.deepEqual(await submit({ ...live, portfolioUrl: 'https://other.example.test' }), ok)
  assert.equal(applications[1].userId, account.id)
  assert.equal(applications[1].email, null)
  assert.equal(applications[1].usesModelProfile, true)
  assert.equal(applications[1].modelData, undefined)
  assert.equal(applications[1].portfolioUrl, null)
  assert.deepEqual(applications[1].images.create, [])
  assert.equal(mail.at(-1).to, account.email)
  blocked = true
  assert.deepEqual(await submit(live), ok)
  assert.ok(lookup.OR.some(clause => clause.userId === account.id))
  assert.equal(mail.length, 4)
  assert.equal(applications.length, 2)
  blocked = false
  assert.deepEqual(await submit({ role: 'Stylist' }), ok)
  assert.equal(applications[2].usesModelProfile, false)
  account.profileType = 'STUDIO'
  assert.deepEqual(await submit({ ...guest, recaptchaToken: undefined }), ok)
  assert.equal(applications[3].usesModelProfile, false)
  assert.deepEqual(applications[3].modelData, measurements)
  const closed = [404, { error: 'closed' }]
  const link = { ...guest, castingCode: 'current' }
  account = null
  assert.deepEqual(await submit(link), closed)
  project.casting = { code: link.castingCode }
  assert.deepEqual(await submit({ ...guest, castingCode: 'revoked' }), closed)
  assert.deepEqual(await submit({ ...guest, castingCode: '' }), closed)
  project.isPublic = false
  assert.deepEqual(await submit(guest), closed)
  assert.deepEqual(await submit(link), closed)
  project.allowApplications = false
  assert.deepEqual(await submit(link), closed)
  project.isPublic = true
  assert.deepEqual(await submit(guest), failure('closed'))
  assert.deepEqual(await submit(link), ok)
  assert.deepEqual(await submit({ ...link, recaptchaToken: '' }), failure('captcha'))
  account = { ...model, modelImages: [{ id: 'primary' }], modelData: measurements }
  assert.deepEqual(await submit({ ...live, castingCode: link.castingCode, images: file }), ok)
  assert.equal(applications.at(-1).images.create.length, 1)
  assert.equal(applications.at(-1).images.create[0].isPola, false)
  account = null
  const before = applications.length
  project.isArchived = true
  assert.deepEqual(await submit(link), closed)
  project.isArchived = false
  project.isTemplate = true
  assert.deepEqual(await submit(link), closed)
  project.isTemplate = false
  project.casting = { code: 'rotated' }
  assert.deepEqual(await submit(link), closed)
  assert.equal(applications.length, before)
  console.log('PASS model submissions, daily rates, availability, required measurements and polas, live sharing, image cleanup, blocks, casting links and role isolation')
}

const cwd = process.cwd()
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'shootit-applications-'))
process.chdir(temp)
process.env.MAX_APPLICATION_IMAGES = '10'
main().catch(error => { console.error(error); process.exitCode = 1 }).finally(() => {
  process.chdir(cwd)
  fs.rmSync(temp, { recursive: true, force: true })
})
