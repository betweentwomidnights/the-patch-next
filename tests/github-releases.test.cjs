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

function release(tag, day, files, { repository = repo, ...flags } = {}) {
  return {
    tag_name: tag,
    html_url: `${repository}/releases/tag/${tag}`,
    published_at: `2026-12-${day}T12:00:00Z`,
    draft: false,
    prerelease: false,
    assets: files.map(name => ({ name, size: 2048, browser_download_url: `${repository}/releases/download/${tag}/${name}` })),
    ...flags,
  };
}

function loadGithub(fetch) {
  return loadModule('github', {
    fetch, AbortSignal, console, process: { env: {} },
    require: id => ({ 'server-only': {}, './catalog': catalog })[id],
  });
}

test('reads the repository star count with one hour of server caching', async () => {
  const api = loadGithub(async (url, options) => {
    assert.equal(url, 'https://api.github.com/repos/betweentwomidnights/gary4juce');
    assert.equal(options.next.revalidate, 3600);
    assert.equal(options.headers.Accept, 'application/vnd.github+json');
    return Response.json({ stargazers_count: 237 });
  });
  assert.equal(await api.getRepoStars('gary4juce'), 237);
});

test('omits the star count when GitHub is unavailable or the response is invalid', async () => {
  const responses = [
    async () => new Response('', { status: 429 }),
    async () => new Response('invalid JSON'),
    async () => Response.json({}),
    async () => Response.json({ stargazers_count: '237' }),
    async () => { throw new Error('GitHub unreachable'); },
  ];
  for (const fetch of responses) {
    assert.equal(await loadGithub(fetch).getRepoStars('gary4juce'), null);
  }
});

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
  const api = loadGithub(async (url, options) => {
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
  const api = loadGithub(async url => {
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
  const api = loadGithub(async () => Response.json([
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
  const api = loadGithub(async () => Response.json([...newer, selected]));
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

  const incompleteApi = loadGithub(async () => Response.json(newer));
  assert.equal(await incompleteApi.getLatestVersion(keys), null);
});

test('Gary4Local resolves only stable Windows and Apple Silicon installers and excludes the legacy ROCm preview', async () => {
  const gary = catalog.getProduct('gary4local');
  const repository = 'https://github.com/betweentwomidnights/gary-localhost-installer';
  const windows = release('v0.10.0', '29', [
    'gary4local_0.10.0_x64-setup.exe',
    'gary4local_0.10.0_x64-setup.exe.sig',
    'gary4local_0.10.0_amd64.deb',
    'gary4local-server-linux-x64-experimental.tar.gz',
    'gary4local_0.10.0_macos-arm64.app.zip',
    'gary4local_0.9.1_aarch64.dmg',
  ], { repository });
  const mac = release('v0.9.1', '25', [
    'gary4local_0.9.1_aarch64.dmg',
    'gary4local_0.9.1_aarch64.app.tar.gz',
    'gary4local_0.9.1_macos-arm64.app.zip',
    'BUILD-INFO-macos-arm64.json',
    'gary4local_0.9.1_x64-setup.exe',
    'gary4local_0.9.1_arm64.deb',
  ], { repository });
  const rocm = release('v0.7.4-rocm.1', '24', [
    'gary4local-rocm_0.7.4-rocm.1_x64-setup.exe',
    'gary4local-rocm_0.7.4-rocm.1_x64-setup.exe.sig',
  ], { repository, prerelease: true });
  const preview = release('v0.11.0', '30', [
    'gary4local_0.11.0_x64-setup.exe',
    'gary4local_0.11.0_aarch64.dmg',
  ], { repository, prerelease: true });
  const rocmTagWithoutPrerelease = release('v0.12.0-rocm.1', '30', [
    'gary4local-rocm_0.12.0-rocm.1_x64-setup.exe',
  ], { repository });

  const pages = [];
  const api = loadGithub(async url => {
    const request = new URL(url);
    assert.equal(request.pathname, '/repos/betweentwomidnights/gary-localhost-installer/releases');
    const page = request.searchParams.get('page') ?? '1';
    pages.push(page);
    return page === '1'
      ? Response.json([rocmTagWithoutPrerelease, preview, windows], { headers: { link: '<https://api.github.com/example?page=2>; rel="next"' } })
      : Response.json([mac, rocm]);
  });

  const downloads = await api.getDownloads(gary);
  assert.deepEqual(pages, ['1', '2']);
  assert.deepEqual(Array.from(downloads, ({ channel, release, downloads }) => [
    channel.label, release.version, release.url, Array.from(downloads, ({ url }) => url),
  ]), [
    ['windows', 'v0.10.0', windows.html_url, [windows.assets[0].browser_download_url]],
    ['macOS (apple silicon)', 'v0.9.1', mac.html_url, [mac.assets[0].browser_download_url]],
  ]);
  assert.equal(await api.getLatestVersion(gary), 'v0.10.0');
});

test('Drumform tracks published plugin packages for each platform and skips CLI-only releases', async () => {
  const drumform = catalog.getProduct('drumform');
  const repository = 'https://github.com/betweentwomidnights/drumform.cpp';
  const firstRelease = release('v0.1.0', '15', [
    'Drumform-0.1.0-macos-arm64.zip',
    'Drumform-0.1.0-windows-x64.zip',
    'drumform-cli-0.1.0-macos-arm64.zip',
    'drumform-cli-0.1.0-windows-x64.zip',
    'SHA256SUMS',
  ], { repository });
  const windowsRelease = release('v0.2.0', '17', [
    'Drumform-0.2.0-windows-x64.zip',
    'drumform-cli-0.2.0-macos-arm64.zip',
    'Drumform-0.1.0-macos-arm64.zip',
  ], { repository });
  const api = loadGithub(async url => {
    assert.equal(new URL(url).pathname, '/repos/betweentwomidnights/drumform.cpp/releases');
    return Response.json([
      release('v0.5.0', '21', ['Drumform-0.5.0-macos-arm64.zip'], { repository, draft: true }),
      release('v0.4.0', '20', ['Drumform-0.4.0-macos-arm64.zip'], { repository, prerelease: true }),
      release('v0.3.0', '18', ['drumform-cli-0.3.0-windows-x64.zip', 'drumform-cli-0.3.0-macos-arm64.zip'], { repository }),
      windowsRelease,
      firstRelease,
    ]);
  });

  const downloads = await api.getDownloads(drumform);
  assert.equal(await api.getLatestVersion(drumform), 'v0.2.0');
  assert.deepEqual(Array.from(downloads, ({ channel, release, downloads }) => [
    channel.label, release.version, release.url, Array.from(downloads, ({ url }) => url),
  ]), [
    ['windows', 'v0.2.0', windowsRelease.html_url, [windowsRelease.assets[0].browser_download_url]],
    ['macOS (apple silicon)', 'v0.1.0', firstRelease.html_url, [firstRelease.assets[0].browser_download_url]],
  ]);
});
