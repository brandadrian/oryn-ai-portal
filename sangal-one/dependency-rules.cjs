/** Allowed dependencies between the folders, see docs/adr/0003-layers-with-checked-dependencies.md */
const layers = {
  shared: ['shared'],
  content: ['content', 'shared'],
  domain: ['domain', 'content', 'shared'],
  world: ['world', 'domain', 'content', 'shared'],
  audio: ['audio', 'domain', 'content', 'shared'],
  ui: ['ui', 'domain', 'content', 'shared'],
};
module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', from: { pathNot: '^src/app/parts/' }, to: { circular: true } },
    ...Object.entries(layers).map(([layer, allowed]) => ({
      name: `${layer}-only-uses-allowed-folders`,
      severity: 'error',
      from: { path: `^src/${layer}/` },
      to: { path: '^src/', pathNot: `^src/(${allowed.join('|')})/` },
    })),
    {
      name: 'years-do-not-know-each-other',
      severity: 'error',
      from: { path: '^src/(?:years|content)/([0-9]+)/' },
      to: { path: '^src/(?:years|content)/[0-9]+/', pathNot: '^src/(?:years|content)/$1/' },
    },
    {
      name: 'only-the-choice-loads-a-year',
      severity: 'error',
      from: { pathNot: '^src/(years/|app/choose-year)' },
      to: { path: '^src/(years|content)/[0-9]+/' },
    },
    {
      name: 'three-only-in-world',
      severity: 'error',
      from: { path: '^src/(shared|content|domain|audio|ui)/' },
      to: { path: 'node_modules/three' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
  },
};
