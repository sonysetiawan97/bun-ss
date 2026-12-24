# Libraries use only web-standard APIs

The libraries must work in any project, whatever its runtime or framework, so they use only web-standard APIs such as `Request`, `Response` and `URL`, and never `Bun.*`. This deliberately departs from the "default to Bun" rule in `CLAUDE.md`, which still applies to the boilerplate.

The one exception is the separate `logger/file` entry, which uses `node:fs` and so does not run on runtimes without a filesystem. The main `logger` entry stays portable.
