// Offline rendering checks; no server, account, network, or database access.
// Run with: node scripts/test-design.cjs
// Keep server rendering in a non-UTC environment to catch device-time hydration mismatches.
process.env.TZ = 'America/Los_Angeles';
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { resolve, dirname } = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const cache = new Map();

function load(file, overrides = {}) {
  const path = ['', '.tsx', '.ts', '.json'].map(ext => resolve(file + ext)).find(existsSync);
  assert.ok(path, `Missing module: ${file}`);
  if (path.endsWith('.json')) return JSON.parse(readFileSync(path, 'utf8'));
  if (cache.has(path)) return cache.get(path).exports;
  const mod = new Module(path, module);
  mod.filename = path;
  mod.paths = module.paths;
  mod.require = id => {
    if (Object.hasOwn(overrides, id)) return overrides[id];
    if (id.endsWith('.css')) return {};
    if (id === 'next/navigation') return { useRouter: () => ({ refresh() {} }) };
    if (id.startsWith('@/')) return load(`src/${id.slice(2)}`);
    if (id.startsWith('.')) return load(resolve(dirname(path), id));
    return require(id);
  };
  cache.set(path, mod);
  mod._compile(ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText, path);
  return mod.exports;
}

const { I18nProvider } = load('src/components/I18nProvider');
const view = new URLSearchParams();
const { ProjectWorkflow } = load('src/components/projects/ProjectWorkflow', {
  'next/navigation': { useSearchParams: () => view },
});
const { ProjectDetails } = load('src/components/projects/ProjectDetails');
const { GalleryActivityCard } = load('src/components/projects/GalleryActivityCard');
const { Production } = load('src/components/projects/Production', {
  'next/navigation': { useSearchParams: () => view, useRouter: () => ({}) },
  '@/components/moodboard/ImageUpload': () => null,
});
const { ImageCard } = load('src/components/selection/ImageCard');
const { ParticipantCard } = load('src/components/participants/ParticipantCard');
const { PasswordInput } = load('src/components/auth/PasswordInput');
const { CallsheetContent } = load('src/components/callsheet/CallsheetContent');
const { AppointmentPublicList, ScheduleTime } = load('src/components/appointments/AppointmentPublicList');
const { PublicSelection } = load('src/components/public/PublicSelection');
const { PublicGallery } = load('src/components/public/PublicGallery');
const { ResultsContent } = load('src/components/results/ResultsContent');
cache.delete(resolve('src/components/results/ResultImageGrid.tsx'));
const { ResultImageGrid } = load('src/components/results/ResultImageGrid', {
  'yet-another-react-lightbox': props => React.createElement('div', { 'data-slide-count': props.slides.length }),
  'yet-another-react-lightbox/plugins/video': () => null,
});
let hookIndex = 0;
let hookState = [];
let pendingEffects = [];
let testDictionary;
const publicResultsReact = {
  ...React,
  useState(initial) {
    const index = hookIndex++;
    if (!(index in hookState)) hookState[index] = typeof initial === 'function' ? initial() : initial;
    return [hookState[index], value => { hookState[index] = typeof value === 'function' ? value(hookState[index]) : value; }];
  },
  useMemo: factory => factory(),
  useEffect: effect => pendingEffects.push(effect),
};
cache.delete(resolve('src/components/public/PublicResults.tsx'));
const { PublicResults } = load('src/components/public/PublicResults', {
  react: publicResultsReact,
  '@/components/I18nProvider': { useI18n: () => ({ t: key => key.split('.').reduce((value, part) => value?.[part], testDictionary) || key }) },
  '../results/FolderTree': { FolderTree: () => null },
  '../results/ResultImageGrid': { ResultImageGrid: ({ images, allImages }) => React.createElement('div', { 'data-grid-count': images.length, 'data-all-count': allImages.length }, images.map(image => React.createElement('span', { key: image.id }, image.filename))) },
});
const { scheduleItemSchema } = load('src/lib/validations');
const image = { id: 'sample', filename: 'Sample.jpg', path: '/sample.jpg', thumbnail: null, ratings: null };
const participant = { id: 'person', name: 'Test Person', role: 'Model', email: null, phone: null, notes: null, images: [{ path: '/portrait.jpg' }] };
const noop = () => {};
const { matchesSelectionFilters } = load('src/lib/selection-filters');
const filters = { folderId: null, stars: [], colors: [], unrated: false };
const rated = { folderId: 'folder', ratings: { stars: 4, color: 'GREEN' } };
assert.ok(matchesSelectionFilters(rated, { ...filters, stars: ['3', '4'], colors: ['GREEN'] }));
assert.ok(!matchesSelectionFilters(rated, { ...filters, stars: ['5'], colors: ['GREEN'] }));
assert.ok(!matchesSelectionFilters(rated, { ...filters, folderId: 'unassigned' }));
assert.ok(!matchesSelectionFilters(rated, { ...filters, unrated: true }));
assert.ok(matchesSelectionFilters({ ratings: null }, { ...filters, folderId: 'unassigned', unrated: true }));


(async () => {
for (const locale of ['de', 'en']) {
  const dictionary = load(`src/dictionaries/${locale}.json`);
  const render = (component, props) => renderToStaticMarkup(React.createElement(I18nProvider,
    { initialLocale: locale, initialDictionary: dictionary }, React.createElement(component, props)));
  const overview = {
    projectId: 'shoot', shootStarted: false, selectionCount: 0, previews: [],
    resultCount: 0, participantCount: 1, contractCount: 0,
  };
  const activePhase = html => {
    assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1);
    return html.match(/aria-pressed="true" aria-controls="phase-(\w+)"/)?.[1];
  };
  const newProject = render(ProjectWorkflow, overview);
  assert.equal(activePhase(newProject), 'plan');
  assert.ok(newProject.includes(dictionary.common.noImages));
  assert.ok(newProject.includes(dictionary.overview.onePerson));
  assert.doesNotMatch(newProject, /\/shoot\/(applications|appointments)/);
  assert.equal(activePhase(render(ProjectWorkflow, { ...overview, shootStarted: true })), 'shoot');
  const photos = { ...overview, selectionCount: 1282, previews: ['/one.jpg', '/two.jpg', '/three.jpg'] };
  const selection = render(ProjectWorkflow, { ...photos, pendingApplications: 0, appointmentCount: 1 });
  assert.equal(activePhase(selection), 'select');
  assert.ok(selection.includes(dictionary.overview.noneOpen));
  assert.ok(selection.includes(dictionary.overview.oneAppointment));
  assert.ok(selection.includes((1282).toLocaleString(locale)));
  assert.equal((selection.match(/<img /g) || []).length, 3);
  for (const route of ['plan', 'moodboard', 'appointments', 'callsheet', 'production?tab=set', 'selection',
                      'production?tab=delivery', 'results', 'applications', 'participants', 'contracts']) {
    assert.ok(selection.includes(`href="/project/shoot/${route}"`), route);
  }
  assert.doesNotMatch(selection, /overview\.|studio\.|project\./);
  assert.equal(activePhase(render(ProjectWorkflow, { ...photos, resultCount: 1 })), 'deliver');
  view.set('phase', 'shoot');
  assert.equal(activePhase(render(ProjectWorkflow, photos)), 'shoot');
  view.set('phase', 'invalid');
  assert.equal(activePhase(render(ProjectWorkflow, photos)), 'select');
  view.delete('phase');
  const production = { initialTime: 0, id: 'shoot', name: 'Test', editor: false, ordered: [],
    images: [], files: [], refs: [], people: [], shots: [], schedule: [], call: null, location: '' };
  assert.ok(render(Production, production).includes(dictionary.studio.noShots));
  view.set('tab', 'delivery');
  assert.ok(render(Production, production).includes(dictionary.studio.noVersions));
  view.set('tab', 'set');
  assert.ok(render(Production, production).includes(dictionary.studio.noShots));
  view.delete('tab');
  for (const isPublic of [true, false]) {
    const props = { owner: 'Example owner', date: '12.02.2027',
      location: 'Studio', address: 'Example address', isPublic, publicUrl: '/p/test' };
    const details = render(ProjectDetails, props);
    assert.ok(details.includes(isPublic ? dictionary.projectForm.public : dictionary.projectForm.private));
    assert.ok(details.includes(dictionary.overview.share));
    assert.equal(details.split('Example owner').length, 2);
    assert.ok(details.includes('Example address'));
    assert.ok(!details.includes(dictionary.galleryActivity.title));
    const withActivity = render(ProjectDetails, {
      ...props, activity: React.createElement(GalleryActivityCard, { projectId: 'test' }),
    });
    assert.ok(withActivity.indexOf(dictionary.galleryActivity.title) > withActivity.indexOf(dictionary.overview.share));
    assert.match(withActivity, /aria-labelledby="gallery-activity-heading"/);
  }
  const planner = load('src/components/projects/ShootingPlan').ShootingPlan;
  const plan = { id:'p',items:[{id:'t',kind:'task',due:'2000-01-01',done:false,title:'Bring camera'}],images:[{id:'i',filename:'test.png',editStatus:'editing'}],files:[{id:'f',filename:'result.png',isVideo:false,expires:null}] };
  const editable = render(planner,{...plan,editor:true}), readOnly = render(planner,{...plan,editor:false});
  assert.ok(editable.includes(dictionary.plan.reminder)); assert.ok(editable.includes(dictionary.plan.share));
  assert.ok(!readOnly.includes(dictionary.plan.share)); assert.ok(readOnly.includes('/api/delivery/f?variant=web')); assert.ok(!editable.includes('plan.'));
  // Schedule timestamps must survive server serialization and render in the browser locale.
  const time = '2026-10-14T07:30:00.000Z';
  const serverTime = new Date(time).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' });
  assert.ok(render(Production, { ...production, call: time }).includes(serverTime));
  const schedule = scheduleItemSchema.parse({ time, activity: 'Lighting setup', notes: 'Test studio' });
  const callsheet = render(CallsheetContent, { projectId: 'test', initialCallsheet: { id: 'test', callTime: time, locationName: null, locationAddress: null, additionalNotes: null, scheduleItems: [{ id: 'item', ...schedule }] } });
  const utc = new Date(time).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
  assert.ok(callsheet.includes(utc));
  assert.ok(render(ScheduleTime, { date: new Date(time) }).includes(utc));
  const appointments = render(AppointmentPublicList, { slots: [{ id: 'a', startTime: new Date(time),
    endTime: new Date('2026-10-14T13:00:00Z'), accepted: 1, rejected: 0 }] });
  assert.doesNotMatch(appointments, /[\u2009\u202f]/);
  assert.ok(callsheet.includes('Lighting setup'));
  assert.ok(callsheet.includes('Test studio'));
  assert.ok(!callsheet.includes('Invalid Date'));

  const password = render(PasswordInput, { id: 'password', autoComplete: 'current-password' });
  assert.match(password, /type="password"/);
  assert.match(password, /type="button"/);
  assert.ok(password.includes(dictionary.auth.showPassword));

  // The shared contact sheet keeps public ratings read-only and disables dragging.
  const publicCard = render(ImageCard, { image, projectId: 'test', readOnly: true, onSelect: noop });
  assert.match(publicCard, /draggable="false"/);
  assert.ok(!publicCard.includes(`${dictionary.design.selectImage}: Sample.jpg`));
  assert.equal((publicCard.match(/disabled=""/g) || []).length, 8);
  assert.ok(publicCard.includes(dictionary.design.preview));

  // Explicit download selection remains available in a read-only results gallery.
  const selectable = render(ImageCard, { image, projectId: 'test', readOnly: true, forceSelectable: true, onSelect: noop, selected: true, hideRatings: true });
  assert.ok(selectable.includes(`${dictionary.design.selectImage}: Sample.jpg`));
  assert.match(selectable, /aria-pressed="true"/);

  const privateCard = render(ImageCard, { image, projectId: 'test', onSelect: noop, hideRatings: true });
  assert.match(privateCard, /draggable="true"/);
  assert.ok(privateCard.includes(`${dictionary.design.selectImage}: Sample.jpg`));

  // Participant uploads fill missing portraits; linked profile photos take precedence.
  const person = render(ParticipantCard, { participant, projectId: 'test' });
  assert.match(person, /src="\/portrait.jpg"/);
  const linked = render(ParticipantCard, { participant: { ...participant, user: { id: 'linked', name: 'Test', image: '/profile.jpg' } }, projectId: 'test' });
  assert.match(linked, /src="\/profile.jpg"/);
  assert.ok(!linked.includes('src="/portrait.jpg"'));

  assert.ok(person.includes(`${dictionary.common.actions}: Test Person`));
  const owner = render(ParticipantCard, { participant: { ...participant, id: 'owner-test' }, projectId: 'test' });
  assert.ok(!owner.includes(`${dictionary.common.actions}: Test Person`));

  const manyImages = Array.from({ length: 101 }, (_, index) => ({
    id: `image-${index}`,
    filename: `image-${index}.jpg`,
    path: `/image-${index}.jpg`,
    thumbnail: null,
    ratings: null,
  }));
  const publicSelection = render(PublicSelection, {
    projectId: 'test', images: manyImages, folders: [], userHasAccess: false,
    isAuthenticated: false, allowDownload: false,
  });
  assert.ok(publicSelection.includes('image-99.jpg'));
  assert.ok(!publicSelection.includes('image-100.jpg'));
  assert.ok(publicSelection.includes(dictionary.common.loadMore));

  const publicGallery = render(PublicGallery, { images: manyImages, layout: 'grid' });
  assert.ok(publicGallery.includes('image-99.jpg'));
  assert.ok(!publicGallery.includes('image-100.jpg'));
  assert.ok(publicGallery.includes(dictionary.common.loadMore));

  const results = render(ResultsContent, {
    projectId: 'test', initialFolders: [], rootImages: manyImages.map(image => ({
      ...image, folderId: null, createdAt: new Date('2026-01-01'), width: 100, height: 100,
    })),
  });
  assert.ok(results.includes('image-99.jpg'));
  assert.ok(!results.includes('image-100.jpg'));
  assert.ok(results.includes(dictionary.common.loadMore));

  const resultsGrid = render(ResultImageGrid, {
    images: manyImages.slice(0, 100).map(image => ({ ...image, folderId: null })),
    allImages: manyImages.map(image => ({ ...image, folderId: null })),
    selectedIds: new Set(), onToggleSelect: noop, projectId: 'test', layout: 'grid',
  });
  assert.ok(resultsGrid.includes('image-99.jpg'));
  assert.ok(!resultsGrid.includes('image-100.jpg'));
  assert.ok(resultsGrid.includes('data-slide-count="101"'));

  testDictionary = dictionary;
  hookIndex = 0;
  hookState = [];
  pendingEffects = [];
  PublicResults({ projectId: 'test' });
  global.fetch = async () => ({ ok: true, json: async () => ({ rootImages: manyImages.map(image => ({ ...image, folderId: null })), folders: [], galleryLayout: 'grid' }) });
  for (const effect of pendingEffects) effect();
  await new Promise(resolve => setTimeout(resolve, 0));
  hookIndex = 0;
  const loadedPublicResults = PublicResults({ projectId: 'test' });
  const publicResults = renderToStaticMarkup(React.createElement(I18nProvider,
    { initialLocale: locale, initialDictionary: dictionary }, loadedPublicResults));
  assert.ok(publicResults.includes('image-99.jpg'));
  assert.ok(!publicResults.includes('image-100.jpg'));
  assert.ok(publicResults.includes(dictionary.common.loadMore));
  assert.ok(publicResults.includes('data-grid-count="100"'));
  assert.ok(publicResults.includes('data-all-count="101"'));
}
console.log('Design rendering checks passed in German and English.');
})().catch(error => { console.error(error); process.exitCode = 1; });
