/**
 * Populates server/data/word-library.json with AI-generated entries.
 *
 * Usage: node server/scripts/buildLibrary.js
 *
 * Reads existing library, skips already-known words, appends new entries.
 * Requires ANTHROPIC_API_KEY in server/.env (or environment).
 */

import dotenv from 'dotenv';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';

const ROOT        = join(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: join(ROOT, '.env') }); // load server/.env regardless of cwd
const LIBRARY_PATH = join(ROOT, 'data/word-library.json');
const AI_URL      = 'https://api.anthropic.com/v1/messages';
const MODEL       = 'claude-sonnet-4-20250514';
const DELAY_MS    = 150; // pause between API calls to avoid rate limits

// ── Seed word list ────────────────────────────────────────────────────────────
// Words with strong, near-universal color associations covering the full grid.
const SEED_WORDS = [
  // ── Reds (~0°) ──────────────────────────────────────────────────────────
  'ember', 'lava', 'blood', 'crimson', 'cherry', 'ruby', 'scarlet',
  'tomato', 'strawberry', 'poppy', 'flame', 'cardinal', 'garnet',
  'burgundy', 'wine', 'pomegranate', 'raspberry', 'carnation',
  'apple', 'cayenne', 'hibiscus', 'sangria', 'vermillion',
  'redwood', 'amaranth', 'carmine', 'chili', 'lobster', 'claret',
  'henna', 'maroon', 'cinnabar', 'alizarin', 'sanguine',
  'merlot', 'port', 'auburn', 'titian', 'amaryllis', 'heliconia',

  // ── Oranges (~36°) ──────────────────────────────────────────────────────
  'rust', 'brick', 'terracotta', 'copper', 'clay',
  'orange', 'pumpkin', 'sunset', 'carrot', 'tangerine', 'tiger',
  'marigold', 'sienna', 'paprika', 'persimmon', 'mango',
  'apricot', 'marmalade', 'fox', 'ginger', 'cider',
  'peach', 'butterscotch', 'caramel', 'toffee', 'cheddar',
  'cantaloupe', 'adobe', 'ochre', 'yam', 'squash',
  'nectarine', 'sherbet', 'melon', 'papaya', 'kumquat',
  'tawny', 'russet', 'gamboge',

  // ── Yellows (~72°) ──────────────────────────────────────────────────────
  'lime', 'citrus', 'banana', 'mustard', 'gold', 'butter',
  'lemon', 'canary', 'sunshine', 'dandelion', 'pineapple',
  'corn', 'hay', 'wheat', 'straw', 'saffron', 'turmeric',
  'daffodil', 'buttercup', 'maize', 'goldenrod', 'chartreuse',
  'sulfur', 'flax', 'jasmine', 'beeswax', 'custard',
  'daisy', 'primrose', 'blonde', 'topaz', 'champagne',
  'fawn', 'buff', 'khaki',

  // ── Greens (~108°) ──────────────────────────────────────────────────────
  'grass', 'fern', 'leaf', 'shamrock', 'jungle',
  'forest', 'pine', 'emerald', 'jade', 'clover', 'basil',
  'spinach', 'cedar', 'cucumber', 'kiwi', 'parsley',
  'succulent', 'ivy', 'cactus', 'aloe', 'matcha',
  'pickle', 'lichen', 'army', 'hunter', 'kelly',
  'broccoli', 'sprout', 'fir', 'spruce', 'thyme',
  'meadow', 'glade', 'pistachio', 'rosemary', 'pear',
  'celery', 'wasabi', 'artichoke', 'chard', 'chive',
  'oregano', 'dill', 'tarragon', 'watercress', 'arugula',

  // ── Teal-greens (~144°) ─────────────────────────────────────────────────
  'mint', 'sage', 'seafoam', 'avocado', 'moss', 'olive',
  'eucalyptus', 'willow', 'cypress', 'algae',
  'seaweed', 'patina', 'celadon', 'viridian', 'asparagus',
  'juniper', 'verdigris', 'malachite', 'absinthe', 'pea', 'fennel',

  // ── Cyans (~180°) ───────────────────────────────────────────────────────
  'turquoise', 'teal', 'aqua', 'lagoon',
  'robin', 'peacock', 'cerulean', 'glacier', 'pool',
  'tropical', 'reef', 'caribbean', 'bahama', 'iceberg',
  'pacific', 'aquamarine', 'kingfisher',

  // ── Blues (~216°) ───────────────────────────────────────────────────────
  'ocean', 'steel', 'denim', 'cobalt', 'cornflower', 'sky',
  'periwinkle', 'chambray', 'wedgwood', 'airforce', 'capri',
  'carolina', 'haze', 'nordic', 'fjord', 'arctic',
  'horizon', 'powder', 'waterfall', 'bluebell',
  'adriatic', 'aegean', 'baltic', 'cloud', 'delphinium',
  'azure', 'bluebird', 'jay', 'lobelia', 'azurite',

  // ── Deep blues (~252°) ──────────────────────────────────────────────────
  'navy', 'midnight', 'indigo', 'twilight', 'sapphire',
  'royal', 'lapis', 'hyacinth', 'ultramarine', 'prussian',
  'imperial', 'harbor', 'ink', 'storm', 'dusk',
  'thunder', 'depths', 'cosmos', 'blueberry', 'abyss', 'larkspur',

  // ── Purples (~288°) ─────────────────────────────────────────────────────
  'grape', 'plum', 'eggplant', 'amethyst', 'violet', 'lavender',
  'lilac', 'orchid', 'iris', 'wisteria', 'heather', 'thistle',
  'mulberry', 'boysenberry', 'blackberry', 'mauve',
  'byzantium', 'nightshade', 'elderberry', 'damson',
  'purple', 'pansy', 'verbena', 'aster', 'currant',
  'foxglove', 'freesia', 'tanzanite', 'viola', 'salvia', 'puce',

  // ── Pinks / magentas (~324°) ────────────────────────────────────────────
  'flamingo', 'rose', 'blush', 'coral', 'fuchsia', 'magenta',
  'pink', 'bubblegum', 'watermelon', 'salmon', 'carnation',
  'petal', 'blossom', 'ballet', 'cotton', 'cerise', 'rouge',
  'lipstick', 'punch', 'peony', 'azalea', 'zinnia', 'rosewater',
  'dragonfruit', 'petunia', 'phlox', 'magnolia', 'camellia',
  'bougainvillea', 'cyclamen', 'anthurium', 'begonia',

  // ── Very dark (rows 1-2) ────────────────────────────────────────────────
  'coal', 'charcoal', 'ebony', 'shadow', 'onyx',
  'tar', 'pitch', 'raven', 'night', 'obsidian', 'jet',
  'soot', 'licorice', 'noir', 'crow', 'stout', 'porter',
  'basalt', 'bistre',

  // ── Grays / whites / lights (rows 8-10) ─────────────────────────────────
  'snow', 'ivory', 'cream', 'pearl', 'fog', 'ash', 'smoke', 'slate',
  'white', 'cotton', 'milk', 'chalk', 'linen', 'lace', 'alabaster',
  'porcelain', 'marshmallow', 'vanilla', 'eggshell', 'bone',
  'parchment', 'beige', 'ecru', 'seashell', 'bisque', 'ghost',
  'frost', 'mist', 'dove', 'egret', 'swan',
  'marble', 'pumice', 'limestone', 'granite',

  // ── Browns / earthy ─────────────────────────────────────────────────────
  'bronze', 'honey', 'amber', 'sunflower',
  'leather', 'mahogany', 'walnut', 'chestnut', 'hazel', 'mocha',
  'coffee', 'espresso', 'cocoa', 'chocolate', 'tan', 'camel',
  'taupe', 'burlap', 'cork', 'bamboo', 'sepia',
  'brown', 'mud', 'earth', 'wood', 'bark',
  'saddle', 'cognac', 'teak', 'hickory', 'maple', 'oak',
  'pecan', 'almond', 'cashew', 'driftwood', 'pebble',
  'stone', 'flint', 'sand', 'gravel', 'soil',
  'cinnamon', 'nutmeg', 'umber', 'hematite', 'jasper',
  'sandstone', 'latte', 'cappuccino', 'chai', 'tahini',
  'tobacco', 'truffle', 'mushroom', 'bourbon', 'rum',
  'whiskey', 'brandy', 'macchiato',

  // ── Metals / silvers ────────────────────────────────────────────────────
  'silver', 'platinum', 'chrome', 'mercury', 'titanium',
  'nickel', 'gunmetal', 'iron', 'tin', 'zinc',
  'pewter', 'graphite', 'lead', 'aluminum',
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function callAI(prompt, maxTokens = 150) {
  const res = await fetch(AI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const text = data.content?.find(b => b.type === 'text')?.text || '';
  return JSON.parse(text.replace(/```json|```/g, '').trim());
}

async function validateWord(word) {
  return callAI(
    `You are a judge in the board game "Hues and Clues", where players give one-word clues and an AI places that word on a color grid.

Rate your confidence (0-10) in placing the word "${word}" on a specific region of a color grid.

Scoring guide:
- 8-10: Strong, near-universal color association. Almost everyone agrees. Examples: ember, ocean, grass, rust, banana, blood, lava, midnight, widow, coal, honey, brick, moss, copper
- 5-7: Decent association but somewhat ambiguous or culturally specific. Examples: autumn, toxic, military, vintage
- 0-4: Abstract, personal, or no dominant color. Examples: freedom, beautiful, work, fast, love, a persons name, made-up words

Respond ONLY with JSON: {"confidence": 7, "reason": "one short phrase explaining the association or lack of it"}`,
    100,
  );
}

async function judgeWord(word) {
  return callAI(
    `You are placing a word on a color grid for the board game "Hues and Clues".
Grid: cols A–J (A=red 0°, B=36°, C=72°, D=108°, E=144°, F=180°, G=216°, H=252°, I=288°, J=violet 324°). Rows 1–10 (1=very dark, 10=very light).
Word: "${word}". Based purely on the word's real-world color association, place it on the grid.
Respond ONLY with JSON: {"col":"A","row":5,"reasoning":"one sentence"}`,
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('ANTHROPIC_API_KEY is not set. Add it to server/.env');
    process.exit(1);
  }

  // Load existing library
  let library = {};
  try {
    library = JSON.parse(readFileSync(LIBRARY_PATH, 'utf8'));
    console.log(`Loaded existing library: ${Object.keys(library).length} entries`);
  } catch {
    console.log('No existing library found — starting fresh');
  }

  const toProcess = SEED_WORDS.filter(w => !(w.toLowerCase() in library));
  console.log(`Words to process: ${toProcess.length} (${SEED_WORDS.length - toProcess.length} already cached)\n`);

  let added = 0;
  for (const word of toProcess) {
    const key = word.toLowerCase();
    process.stdout.write(`  ${word} ... `);

    try {
      // Step 1: validate
      const v = await validateWord(word);
      await sleep(DELAY_MS);

      const confidence = typeof v.confidence === 'number' ? v.confidence : 0;

      if (confidence < 5) {
        library[key] = {
          ok: false,
          reason: v.reason ? `"${word}" — ${v.reason}` : `"${word}" is too abstract to place on the grid.`,
        };
        console.log(`rejected (confidence ${confidence})`);
      } else {
        // Step 2: judge
        const j = await judgeWord(word);
        await sleep(DELAY_MS);

        const col = (j.col || '').trim().toUpperCase();
        if (!['A','B','C','D','E','F','G','H','I','J'].includes(col)) {
          throw new Error(`Unexpected col "${j.col}" from AI for word "${word}"`);
        }
        library[key] = {
          ok: true,
          col,
          row: Math.max(1, Math.min(10, Math.round(j.row || 5))),
          reasoning: j.reasoning || '',
        };
        console.log(`ok → ${library[key].col}${library[key].row}`);
      }

      added++;
    } catch (err) {
      console.log(`ERROR: ${err.message}`);
    } finally {
      await sleep(DELAY_MS);
    }
  }

  // Write library
  mkdirSync(join(ROOT, 'data'), { recursive: true });
  writeFileSync(LIBRARY_PATH, JSON.stringify(library, null, 2) + '\n', 'utf8');
  console.log(`\nDone. Added ${added} entries. Library now has ${Object.keys(library).length} words.`);
  console.log(`Saved to ${LIBRARY_PATH}`);
}

main();
