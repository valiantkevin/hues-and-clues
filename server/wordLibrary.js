import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';

const LIBRARY_PATH = join(dirname(fileURLToPath(import.meta.url)), 'data/word-library.json');

let library = {};
try {
  library = JSON.parse(readFileSync(LIBRARY_PATH, 'utf8'));
} catch {
  // file missing or malformed — fall through to AI for all words
}

export function lookupWord(word) {
  return library[word.toLowerCase()] ?? null;
}
