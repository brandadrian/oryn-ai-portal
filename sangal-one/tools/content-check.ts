import type { Plugin } from 'vite';
import { z } from 'zod';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { schemas } from '../src/content/schemas';
import type { ModelsContent } from '../src/content/schemas/models';

const FOLDER = 'src/content';
const PUBLIC = 'public';

/** Every shape and picture that models.json names has to be there, and every look needs a known shape. */
function findMissingModels(file: string, { models, looks, people, players }: ModelsContent): string[] {
  const missing = [...models.map(({ file: shape }) => shape), ...looks.map(({ picture }) => picture)]
    .filter((path) => !existsSync(join(PUBLIC, path)))
    .map((path) => `${file}: ${path} is not in ${PUBLIC}/`);
  const unknown = looks
    .filter(({ model }) => !models.some(({ id }) => id === model))
    .map(({ id, model }) => `${file}: look ${id} names the unknown model ${model}`);
  const named = [
    ...Object.values(people?.looks ?? {}).flat(),
    ...Object.values(players ?? {}).map(({ look }) => look),
  ];
  const unnamed = named
    .filter((wanted) => !looks.some(({ id }) => id === wanted))
    .map((wanted) => `${file}: people names the unknown look ${wanted}`);
  return [...missing, ...unknown, ...unnamed];
}

/**
 * Returns one line per mistake in the content files, empty if all of them fit their schema.
 * Every year has its own folder below `folder`. A file is checked against the schema with its name.
 */
export function findContentMistakes(folder = FOLDER): string[] {
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) =>
    file.endsWith('.json'),
  );
  return files.flatMap((file) => {
    const name = basename(file, '.json');
    const schema = (schemas as Record<string, z.ZodType>)[name];
    if (!schema) return [`${file}: no schema in src/content/schemas/`];
    const result = schema.safeParse(JSON.parse(readFileSync(join(folder, file), 'utf8')));
    if (result.success) return name === 'models' ? findMissingModels(file, result.data as ModelsContent) : [];
    return result.error.issues.map((issue) => `${file}: ${issue.path.join('.')}: ${issue.message}`);
  });
}

/** Stops the build when a content file has a missing field or an unknown value. */
export function contentCheck(): Plugin {
  return {
    name: 'content-check',
    buildStart() {
      const mistakes = findContentMistakes();
      if (mistakes.length) this.error(`Content files do not fit their schema:\n${mistakes.join('\n')}`);
    },
  };
}
