import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const PARTS = 'src/app/parts/';
const files = [...readFileSync(`${PARTS}parts.ts`, 'utf8').matchAll(/import\('\.\/([^']+)'\)/g)].map(
  ([, path]) => `${PARTS}${path}.ts`,
);

function exportedNames(file: string): string[] {
  const code = readFileSync(file, 'utf8');
  const declared = [...code.matchAll(/^export (?:async )?(?:let|const|function|class) (\w+)/gm)].map(
    ([, name]) => name ?? '',
  );
  const listed = [...code.matchAll(/^export \{([^}]+)\}/gm)].flatMap(([, names = '']) =>
    names.split(',').map((name) => name.trim().split(' as ').at(-1) ?? ''),
  );
  return [...declared, ...listed].filter((name) => name && name !== 'setup');
}

// The test build offers the names of all parts as global variables. A second one with the same name would hide the first
it('no two parts export the same name', () => {
  const owners = new Map<string, string[]>();
  for (const file of files)
    for (const name of exportedNames(file)) owners.set(name, [...(owners.get(name) ?? []), file]);
  expect(files.length).toBeGreaterThan(50);
  expect([...owners].filter(([, where]) => where.length > 1)).toEqual([]);
});
