// Resolve the frontend's "@/..." alias and extensionless .ts imports so Node can run lib/sample/*.ts.
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(fileURLToPath(import.meta.url), '../../../frontend');

export async function resolve(specifier, context, next) {
  let spec = specifier;
  if (spec.startsWith('@/')) spec = pathToFileURL(path.join(root, spec.slice(2))).href;
  if ((spec.startsWith('.') || spec.startsWith('file:')) && !path.extname(spec)) {
    const base = spec.startsWith('file:') ? fileURLToPath(spec) : path.resolve(path.dirname(fileURLToPath(context.parentURL)), spec);
    if (existsSync(base + '.ts')) spec = pathToFileURL(base + '.ts').href;
  }
  return next(spec, context);
}
