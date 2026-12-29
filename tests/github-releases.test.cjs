const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function loadModule(name, globals = {}) {
  const exports = {};
  const source = fs.readFileSync(path.join(__dirname, '../src/app/lib', `${name}.ts`), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  vm.runInNewContext(outputText, { exports, ...globals });
  return exports;
}

const repo = 'https://github.com/betweentwomidnights/mrt.cpp';
const catalog = loadModule('catalog');
const product = catalog.getProduct('mrtiplug2demo');

function release(tag, day, files, flags = {}) {
  return {
    tag_name: tag,
    html_url: `${repo}/releases/tag/${tag}`,
    published_at: `2026-12-${day}T12:00:00Z`,
    draft: false,
    prerelease: false,
    assets: files.map(name => ({ name, size: 2048, browser_download_url: `${repo}/releases/download/${tag}/${name}` })),
    ...flags,
  };
}

function loadReleases(fetch) {
  return loadModule('github', {
    fetch, console, process: { env: {} },
    require: id => ({ 'server-only': {}, './catalog': catalog })[id],
  });
}

test('badge and downloads select the same published Demo release even with a newer runtime first', async () => {
  const selected = release('mrtiplug2-v0.7.0', '15', [
    'MRTIPlug2Embedded-0.7.0-win-cuda-vst3.zip',
    'MRTIPlug2Demo-0.7.0-macos-arm64.zip',
    'MRTIPlug2Demo-0.7.0-win-vst3.zip',
    'MRTIPlug2Demo-0.7.0-win-standalone.zip',
    'SHA256SUMS-mrtiplug2-macos',
  ]);
  const fixtures = [
    release('v0.4.0', '18', ['darius-v0.4.0-windows-x64-standalone.zip']),
    release('mrtiplug2-v0.9.0', '18', ['MRTIPlug2Demo-0.9.0-win-vst3.zip'], { draft: true }),
    release('mrtiplug2-v0.8.1', '18', ['MRTIPlug2Demo-0.8.1-win-vst3.zip'], { prerelease: true }),
    release('mrtiplug2-v0.8.0', '17', ['MRTIPlug2Embedded-0.8.0-win-cuda-vst3.zip', 'MRTIPlug2Demo-0.7.0-win-vst3.zip']),
    release('mrtiplug2-v0.6.0', '14', ['MRTIPlug2Demo-0.6.0-windows-x64.zip', 'MRTIPlug2Demo-0.7.0-win-vst3.zip']),
    selected,
  ];
  const api = loadReleases(async (url, options) => {
    assert.match(url, /\/mrt\.cpp\/releases\?/);
    assert.equal(options.next.revalidate, 600);
    return Response.json(fixtures);
  });

  const [downloads] = await api.getDownloads(product);
  assert.equal(await api.getLatestVersion(product), 'v0.7.0');
  assert.equal(downloads.release.version, 'v0.7.0');
  assert.equal(downloads.release.url, selected.html_url);
  assert.deepEqual(Array.from(downloads.downloads, d => d.fileName), [
    'MRTIPlug2Demo-0.7.0-win-vst3.zip',
    'MRTIPlug2Demo-0.7.0-win-standalone.zip',
    'MRTIPlug2Demo-0.7.0-macos-arm64.zip',
  ]);
  assert.ok(downloads.downloads.every(d => d.url.startsWith(`${repo}/releases/download/${selected.tag_name}/`)));
});

test('finds a Demo package on an older page and ignores a ZIP for a different version', async () => {
  const runtime = release('v0.4.0', '18', ['darius-v0.4.0-windows-x64-standalone.zip']);
  const plugin = release('mrtiplug2-v0.6.0', '14', ['MRTIPlug2Demo-0.6.0-windows-x64.zip', 'MRTIPlug2Demo-0.7.0-win-vst3.zip']);
  const pages = [];
  const api = loadReleases(async url => {
    const page = new URL(url).searchParams.get('page') ?? '1';
    pages.push(page);
    return page === '1' ? Response.json([runtime], { headers: { link: '<https://api.github.com/example?page=2>; rel="next"' } }) : Response.json([plugin]);
  });
  const [downloads] = await api.getDownloads(product);
  assert.deepEqual(pages, ['1', '2']);
  assert.equal(downloads.release.url, plugin.html_url);
  assert.deepEqual(Array.from(downloads.downloads, d => d.fileName), ['MRTIPlug2Demo-0.6.0-windows-x64.zip']);
});

test('an Embedded-only release leaves the badge and downloads empty', async () => {
  const api = loadReleases(async () => Response.json([
    release('mrtiplug2-v0.8.0', '17', ['MRTIPlug2Embedded-0.8.0-macos-arm64.zip']),
  ]));
  assert.equal(await api.getLatestVersion(product), null);
  const [downloads] = await api.getDownloads(product);
  assert.equal(downloads.release, null);
  assert.equal(downloads.downloads.length, 0);
});

test('MRT2Keys uses the latest complete version-matched package set without changing Demo downloads', async () => {
  const keys = catalog.getProduct('mrt2keys');
  const keysFiles = [
    'MRT2Keys-0.8.0-win-cuda-vst3.zip',
    'MRT2Keys-0.8.0-win-vulkan-vst3.zip',
    'MRT2Keys-0.8.0-win-cuda-standalone.zip',
    'MRT2Keys-0.8.0-win-vulkan-standalone.zip',
    'MRT2Keys-0.8.0-macos-arm64.zip',
  ];
  const demoFiles = [
    'MRTIPlug2Demo-0.8.0-win-vst3.zip',
    'MRTIPlug2Demo-0.8.0-win-standalone.zip',
    'MRTIPlug2Demo-0.8.0-macos-arm64.zip',
  ];
  const selected = release('mrtiplug2-v0.8.0', '15', [
    ...keysFiles, ...demoFiles, 'MRTIPlug2Embedded-0.8.0-macos-arm64.zip',
  ]);
  const newer = [
    release('v0.6.0', '19', ['darius-v0.6.0-windows-x64-standalone.zip']),
    release('mrtiplug2-v0.9.1', '18', [
      ...keysFiles.slice(0, -1).map(name => name.replace('0.8.0', '0.9.1')),
      keysFiles.at(-1),
    ]),
    release('mrtiplug2-v0.9.0', '17', [
      ...keysFiles.slice(0, -1).map(name => name.replace('0.8.0', '0.9.0')),
      'MRTIPlug2Embedded-0.9.0-macos-arm64.zip',
    ]),
  ];
  const api = loadReleases(async () => Response.json([...newer, selected]));
  const [downloads] = await api.getDownloads(keys);
  assert.equal(await api.getLatestVersion(keys), 'v0.8.0');
  assert.equal(downloads.release.version, 'v0.8.0');
  assert.equal(downloads.release.url, selected.html_url);
  assert.deepEqual(Array.from(downloads.downloads, ({ fileName }) => fileName), keysFiles);
  assert.deepEqual(Array.from(downloads.downloads, ({ url }) => url), keysFiles.map(
    name => `${repo}/releases/download/${selected.tag_name}/${name}`,
  ));

  const [demo] = await api.getDownloads(product);
  assert.equal(demo.release.url, selected.html_url);
  assert.deepEqual(Array.from(demo.downloads, ({ url }) => url), demoFiles.map(
    name => `${repo}/releases/download/${selected.tag_name}/${name}`,
  ));

  const incompleteApi = loadReleases(async () => Response.json(newer));
  assert.equal(await incompleteApi.getLatestVersion(keys), null);
});
