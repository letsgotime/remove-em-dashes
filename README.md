# Remove em dashes: a command line tool that finds and fixes em dashes and en dashes

Em dashes (U+2014) and en dashes (U+2013) are the first thing readers notice in machine written text. `em-dash` finds every one in your files, tells you the file, line and column, and can rewrite them for you. It also fails a build when one slips into a page, a README or a blog post.

No install step, no dependencies. It needs Node 18 or newer.

## Run it

Check a folder. The command exits with code 1 if it finds anything, so it works in CI:

```bash
npx github:letsgotime/remove-em-dashes check ./content
```

Fix the files in place. Look at what would change first:

```bash
npx github:letsgotime/remove-em-dashes fix ./content --dry-run
npx github:letsgotime/remove-em-dashes fix ./content
```

Fix text from a pipe and print the result:

```bash
pbpaste | npx github:letsgotime/remove-em-dashes fix - | pbcopy
```

## What fix does

| Found | Becomes |
| --- | --- |
| An em dash between words, spaced or not | A comma and a space (or a period, or a spaced hyphen with `--style`) |
| An em dash that ends or starts a line | Removed |
| An en dash between two numbers, as in a page or year range | A plain hyphen, so the range stays a range |
| Any other en dash | A hyphen |

Treat this as a mechanical first pass and read the diff. A comma is not always the right mark, and some sentences read better split in two.

Options for `fix`: `--style comma` (default), `--style period` (also capitalizes the next word), `--style hyphen`, and `--dry-run`.

## Catch machine written phrases too

Add `--tells` to `check` and it also flags a short list of stock phrases that make writing read as machine written. The list lives in `src/lib.js`, so you can edit it to match your own taste.

```bash
npx github:letsgotime/remove-em-dashes check README.md docs --tells
```

## Use it in GitHub Actions

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 22
- run: npx github:letsgotime/remove-em-dashes check content docs
```

## Use it from code

```js
const { findDashes, fixDashes, findTells } = require('remove-em-dashes');

findDashes(text);            // [{ kind, line, col, context }]
fixDashes(text, 'comma');    // { text, changes }
findTells(text);             // [{ phrase, line, col, context }]
```

## Which files it reads

When you give it a folder it reads `.md`, `.mdx`, `.txt`, `.html`, `.htm`, `.json`, `.yml`, `.yaml`, `.js`, `.ts`, `.jsx`, `.tsx` and `.css` files and skips `node_modules`, `.git`, `.next`, `dist` and `build`. Give it a file path and it reads that file whatever its type.

## Tests

```bash
npm test
```

## License

MIT. Made by [Paddock20](https://paddock20.com), a website design and development company in Nashville, TN. See [website development services](https://paddock20.com/website-development).
