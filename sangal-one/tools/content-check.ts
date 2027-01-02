import type { Plugin } from 'vite';
import { z } from 'zod';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { schemas } from '../src/content/schemas';

const FOLDER = 'src/content';

/** Returns one line per mistake in the content files, empty if all of them fit their schema. */
export function findContentMistakes(folder = FOLDER): string[] {
  const files = readdirSync(folder).filter((file) => file.endsWith('.json'));
  return files.flatMap((file) => {
    const name = file.replace('.json', '');
    const schema = (schemas as Record<string, z.ZodType>)[name];
    if (!schema) return [`${file}: no schema in src/content/schemas/`];
    const result = schema.safeParse(JSON.parse(readFileSync(join(folder, file), 'utf8')));
    if (result.success) return [];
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
