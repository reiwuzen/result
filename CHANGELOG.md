# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.1] - 2026-02-21

### Added

- `isOk()` — type guard that narrows the type to `Result<T, never>`, allowing safe access to `.value` without try/catch
- `isErr()` — type guard that narrows the type to `Result<never, E>`, allowing safe access to `.error`
- `andThen(fn)` — chains operations that themselves return a `Result`, avoiding nested `Result<Result<T>>`
- `flatMap(fn)` — alias for `andThen`
- `match(onOk, onErr)` — pattern matching that handles both cases and returns a value
- `inspect(fn)` — runs a side effect on the `Ok` value without consuming the `Result`
- `unwrapOrElse(fn)` — like `unwrapOr` but lazily computes the default via a callback
- `Result.try(fn)` — wraps a throwing function, catching any error into an `Err`
- `Result.tryAsync(fn)` — async version of `Result.try`
- `Result.all(results)` — collects an array of `Result`s into a `Result<T[]>`, short-circuiting on the first `Err`

## [1.0.0] - 2026-02-21 [YANKED]

Initial release — deleted from npm registry shortly after publishing.

### Added

- `Result<T, E>` class with `Ok` and `Err` static constructors
- `.ok` boolean getter
- `.value` and `.error` getters with runtime guards
- `map(fn)` — transforms the `Ok` value
- `mapErr(fn)` — transforms the `Err` value
- `inspectErr(fn)` — side effect on `Err` without consuming the `Result`
- `unwrapOr(defaultValue)` — returns value or a default
- `Result.okOr(value, error)` — wraps a nullable value into a `Result`
