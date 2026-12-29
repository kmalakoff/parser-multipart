# Changelog

## 1.1.16 - 2026-12-28

- Fix `Attempting to parse a completed response` when a part body contains an empty line; empty lines inside a body are now preserved (a single blank line before the closing boundary is still dropped).
- Fix `Unexpected line: --<boundary>` when the `Content-Type` `boundary` parameter is quoted; surrounding double quotes are now removed.
