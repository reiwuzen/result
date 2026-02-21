/**
 * A `Result<T, E>` represents either a successful value of type `T` (`Ok`)
 * or a failure value of type `E` (`Err`).
 *
 * Instead of throwing exceptions or returning `null`, functions return a `Result`
 * so the caller is forced by the type system to handle both cases explicitly.
 *
 * @example
 * ```ts
 * async function loadUser(id: string): Promise<Result<User>> {
 *   const user = await db.find(id);
 *   if (!user) return Result.Err("User not found");
 *   return Result.Ok(user);
 * }
 *
 * const name = (await loadUser("123"))
 *   .inspectErr(e => console.error(e))
 *   .map(user => user.name)
 *   .unwrapOr("Guest");
 * ```
 *
 * @typeParam T - The type of the success value.
 * @typeParam E - The type of the error value. Defaults to `string`.
 */
export class Result<T, E = string> {
  private constructor(
    private readonly _data: { ok: true; value: T } | { ok: false; error: E },
  ) {}

  // ---------------------------------------------------------------------------
  // Constructors
  // ---------------------------------------------------------------------------

  /**
   * Creates a successful `Result` wrapping the given value.
   *
   * The error type is `never` because an `Ok` result cannot have an error.
   *
   * @param value - The success value to wrap.
   * @returns A `Result<T, never>` in the `Ok` state.
   *
   * @example
   * ```ts
   * const result = Result.Ok(42);
   * result.ok;    // true
   * result.value; // 42
   * ```
   */
  static Ok<T>(value: T): Result<T, never> {
    return new Result<T, never>({ ok: true, value });
  }

  /**
   * Creates a failed `Result` wrapping the given error.
   *
   * The value type is `never` because an `Err` result cannot have a value.
   *
   * @param error - The error value to wrap.
   * @returns A `Result<never, E>` in the `Err` state.
   *
   * @example
   * ```ts
   * const result = Result.Err("something went wrong");
   * result.ok;    // false
   * result.error; // "something went wrong"
   * ```
   */
  static Err<E>(error: E): Result<never, E> {
    return new Result<never, E>({ ok: false, error });
  }

  // ---------------------------------------------------------------------------
  // Type Guards
  // ---------------------------------------------------------------------------

  /**
   * Narrows the type to `Result<T, never>` if the result is `Ok`.
   *
   * Prefer this over checking `.ok` directly when you need TypeScript
   * to narrow the type in a conditional block.
   *
   * @returns `true` if the result is `Ok`, `false` otherwise.
   *
   * @example
   * ```ts
   * if (result.isOk()) {
   *   result.value; // TypeScript knows this is safe
   * }
   * ```
   */
  isOk(): this is Result<T, never> {
    return this._data.ok;
  }

  /**
   * Narrows the type to `Result<never, E>` if the result is `Err`.
   *
   * Prefer this over checking `.ok` directly when you need TypeScript
   * to narrow the error type in a conditional block.
   *
   * @returns `true` if the result is `Err`, `false` otherwise.
   *
   * @example
   * ```ts
   * if (result.isErr()) {
   *   result.error; // TypeScript knows this is safe
   * }
   * ```
   */
  isErr(): this is Result<never, E> {
    return !this._data.ok;
  }

  // ---------------------------------------------------------------------------
  // Accessors
  // ---------------------------------------------------------------------------

  /**
   * Returns `true` if the result is `Ok`, `false` if it is `Err`.
   *
   * Use this to branch before accessing `.value` or `.error`.
   *
   * @example
   * ```ts
   * if (result.ok) {
   *   console.log(result.value);
   * } else {
   *   console.error(result.error);
   * }
   * ```
   */
  get ok(): boolean {
    return this._data.ok;
  }

  /**
   * Returns the success value if the result is `Ok`.
   *
   * @throws {Error} If the result is `Err`. Always check `.ok` or use
   * `.isOk()` before accessing this property, or prefer safer alternatives
   * like `.unwrapOr()` or `.match()`.
   *
   * @example
   * ```ts
   * const result = Result.Ok(42);
   * result.value; // 42
   *
   * const err = Result.Err("bad");
   * err.value; // throws: "Tried to access value on Err"
   * ```
   */
  get value(): T {
    if (!this._data.ok) {
      throw new Error("Tried to access value on Err");
    }
    return this._data.value;
  }

  /**
   * Returns the error value if the result is `Err`.
   *
   * @throws {Error} If the result is `Ok`. Always check `.ok` or use
   * `.isErr()` before accessing this property, or prefer `.match()` instead.
   *
   * @example
   * ```ts
   * const result = Result.Err("not found");
   * result.error; // "not found"
   *
   * const ok = Result.Ok(42);
   * ok.error; // throws: "Tried to access error on Ok"
   * ```
   */
  get error(): E {
    if (this._data.ok) {
      throw new Error("Tried to access error on Ok");
    }
    return this._data.error;
  }

  // ---------------------------------------------------------------------------
  // Transformations
  // ---------------------------------------------------------------------------

  /**
   * Transforms the success value using the given function, leaving any `Err`
   * untouched and passing it through unchanged.
   *
   * Use this to transform the value inside a `Result` without unwrapping it.
   *
   * @param fn - A function that transforms `T` into `U`.
   * @returns A new `Result<U, E>` with the transformed value, or the original `Err`.
   *
   * @example
   * ```ts
   * Result.Ok(5).map(x => x * 2);          // Ok(10)
   * Result.Err("bad").map(x => x * 2);     // Err("bad") — fn never runs
   *
   * // Chaining maps
   * Result.Ok("  hello  ")
   *   .map(s => s.trim())
   *   .map(s => s.toUpperCase());           // Ok("HELLO")
   * ```
   */
  map<U>(fn: (value: T) => U): Result<U, E> {
    if (!this._data.ok) return Result.Err(this._data.error);
    return Result.Ok(fn(this._data.value));
  }

  /**
   * Transforms the error value using the given function, leaving any `Ok`
   * untouched and passing it through unchanged.
   *
   * Use this to reformat or reclassify an error without handling it yet.
   *
   * @param fn - A function that transforms `E` into `F`.
   * @returns A new `Result<T, F>` with the transformed error, or the original `Ok`.
   *
   * @example
   * ```ts
   * Result.Err("timeout").mapErr(e => ({ message: e, code: 503 }));
   * // Err({ message: "timeout", code: 503 })
   *
   * Result.Ok(42).mapErr(e => "never runs");
   * // Ok(42)
   * ```
   */
  mapErr<F>(fn: (error: E) => F): Result<T, F> {
    if (this._data.ok) return Result.Ok(this._data.value);
    return Result.Err(fn(this._data.error));
  }

  /**
   * Chains an operation that itself returns a `Result`, flattening the result
   * to avoid nested `Result<Result<T, E>, E>`.
   *
   * If the current result is `Err`, the function is never called and the error
   * is passed through. This makes it the primary tool for sequencing fallible
   * operations — the closest equivalent to Rust's `?` operator in a chain.
   *
   * @param fn - A function that takes the success value and returns a new `Result`.
   * @returns The `Result` returned by `fn`, or the original `Err`.
   *
   * @example
   * ```ts
   * // Without andThen you'd get Result<Result<Profile, string>, string>
   * // With andThen the chain stays flat
   * (await getUser(id))
   *   .andThen(user => getProfile(user.profileId))
   *   .andThen(profile => getAvatar(profile.avatarId))
   *   .match(
   *     avatar => setAvatar(avatar),
   *     error  => console.error(error)
   *   );
   * ```
   */
  andThen<U>(fn: (value: T) => Result<U, E>): Result<U, E> {
    if (!this._data.ok) return Result.Err(this._data.error);
    return fn(this._data.value);
  }

  /**
   * Alias for {@link andThen}.
   *
   * @example
   * ```ts
   * Result.Ok(5).flatMap(x => Result.Ok(x * 2)); // Ok(10)
   * ```
   */
  flatMap<U>(fn: (value: T) => Result<U, E>): Result<U, E> {
    return this.andThen(fn);
  }

  // ---------------------------------------------------------------------------
  // Side Effects
  // ---------------------------------------------------------------------------

  /**
   * Runs a side-effect function if the result is `Err`, then returns the
   * same result unchanged so the chain can continue.
   *
   * Use this for logging or reporting errors mid-chain without breaking the flow.
   *
   * @param fn - A function that receives the error value. Its return value is ignored.
   * @returns The same `Result<T, E>`, unchanged.
   *
   * @example
   * ```ts
   * (await reload(id))
   *   .inspectErr(e => console.error("[reload] failed:", e))
   *   .map(page => setPage(page));
   * ```
   */
  inspectErr(fn: (error: E) => void): Result<T, E> {
    if (!this._data.ok) fn(this._data.error);
    return this;
  }

  /**
   * Runs a side-effect function if the result is `Ok`, then returns the
   * same result unchanged so the chain can continue.
   *
   * Use this for logging or triggering effects on success mid-chain.
   *
   * @param fn - A function that receives the success value. Its return value is ignored.
   * @returns The same `Result<T, E>`, unchanged.
   *
   * @example
   * ```ts
   * (await reload(id))
   *   .inspect(page => analytics.track("page_loaded", page.id))
   *   .map(page => setPage(page));
   * ```
   */
  inspect(fn: (value: T) => void): Result<T, E> {
    if (this._data.ok) fn(this._data.value);
    return this;
  }

  /**
   * Runs a side-effect function with the entire `Result` regardless of its state,
   * then returns the same result unchanged so the chain can continue.
   *
   * Use this for debugging or structured logging where you want to inspect
   * the full result — both state and value — at a point in a chain.
   *
   * @param fn - A function that receives the full `Result`. Its return value is ignored.
   * @returns The same `Result<T, E>`, unchanged.
   *
   * @example
   * ```ts
   * (await reload(id))
   *   .tap(r => appLogger.log(r.toJSON()))
   *   .inspectErr(e => toast.error(e))
   *   .map(page => setPage(page));
   * ```
   */
  tap(fn: (result: Result<T, E>) => void): Result<T, E> {
    fn(this);
    return this;
  }

  // ---------------------------------------------------------------------------
  // Unwrapping
  // ---------------------------------------------------------------------------

  /**
   * Returns the success value, or throws an error if the result is `Err`.
   *
   * The error message includes the stringified error value to aid debugging.
   * Prefer `.unwrapOr()` or `.match()` in UI code where crashing is undesirable.
   * Reserve `.unwrap()` for situations where an `Err` is genuinely unexpected
   * and a crash is the right response.
   *
   * @throws {Error} If the result is `Err`.
   * @returns The success value `T`.
   *
   * @example
   * ```ts
   * Result.Ok(42).unwrap();          // 42
   * Result.Err("bad").unwrap();      // throws: "Tried to unwrap Err: bad"
   * ```
   */
  unwrap(): T {
    if (!this._data.ok) {
      throw new Error(`Tried to unwrap Err: ${String(this._data.error)}`);
    }
    return this._data.value;
  }

  /**
   * Returns the success value if `Ok`, or the given default value if `Err`.
   *
   * Use this at the end of a chain when you have a sensible fallback and
   * don't need to inspect the error.
   *
   * @param defaultValue - The value to return if the result is `Err`.
   * @returns The success value or `defaultValue`.
   *
   * @example
   * ```ts
   * Result.Ok("Alice").unwrapOr("Guest");   // "Alice"
   * Result.Err("not found").unwrapOr("Guest"); // "Guest"
   *
   * // Common UI pattern
   * const name = (await loadUser(id))
   *   .map(user => user.name)
   *   .unwrapOr("Guest");
   * ```
   */
  unwrapOr(defaultValue: T): T {
    return this._data.ok ? this._data.value : defaultValue;
  }

  /**
   * Returns the success value if `Ok`, or calls `fn` with the error to
   * produce a fallback value if `Err`.
   *
   * Use this when the fallback value depends on the error itself.
   *
   * @param fn - A function that receives the error and returns a fallback `T`.
   * @returns The success value or the value returned by `fn`.
   *
   * @example
   * ```ts
   * Result.Err(404).unwrapOrElse(code => `Error ${code}: not found`);
   * // "Error 404: not found"
   *
   * Result.Ok("data").unwrapOrElse(e => "fallback");
   * // "data" — fn never runs
   * ```
   */
  unwrapOrElse(fn: (error: E) => T): T {
    return this._data.ok ? this._data.value : fn(this._data.error);
  }

  /**
   * Returns the success value if `Ok`, or calls `fn` with the error and
   * throws whatever `fn` returns if `Err`.
   *
   * `fn` must return `never` — meaning it must always throw. TypeScript
   * enforces this at the call site. This is the closest equivalent to
   * Rust's `?` operator when used inside a `try/catch` boundary.
   *
   * @param fn - A function that receives the error and throws. Must return `never`.
   * @returns The success value `T` if `Ok`.
   * @throws Whatever `fn` throws if `Err`.
   *
   * @example
   * ```ts
   * try {
   *   const page    = (await reload(id)).unwrapOrThrow(e => new Error(`reload: ${e}`));
   *   const profile = getProfile(page.userId).unwrapOrThrow(e => new Error(`profile: ${e}`));
   *   setData({ page, profile });
   * } catch (e) {
   *   toast.error("Failed to load");
   * }
   * ```
   */
  unwrapOrThrow(fn: (error: E) => never): T {
    if (this._data.ok === true) return this._data.value;
    throw fn(this._data.error);
  }

  /**
   * Pattern matches on the result, running `onOk` if `Ok` and `onErr` if `Err`,
   * and returning the result of whichever branch runs.
   *
   * Both branches must return the same type `U`. This is the safest way to
   * consume a `Result` because it forces you to handle both cases explicitly
   * and TypeScript narrows the type in each branch automatically.
   *
   * @param onOk  - Called with the success value if the result is `Ok`.
   * @param onErr - Called with the error value if the result is `Err`.
   * @returns The value returned by whichever branch ran.
   *
   * @example
   * ```ts
   * // Rendering in React
   * return result.match(
   *   page  => <PageView page={page} />,
   *   error => <ErrorState message={error} />
   * );
   *
   * // Producing a string message
   * const message = result.match(
   *   user  => `Welcome, ${user.name}`,
   *   error => `Failed: ${error}`
   * );
   * ```
   */
  match<U>(onOk: (value: T) => U, onErr: (error: E) => U): U {
    if (this._data.ok) return onOk(this._data.value);
    return onErr(this._data.error);
  }

  // ---------------------------------------------------------------------------
  // Serialization
  // ---------------------------------------------------------------------------

  /**
   * Returns the internal data object for serialization.
   *
   * Called automatically by `JSON.stringify`, so you can pass a `Result`
   * directly to any logging or error reporting system that serializes to JSON.
   *
   * @returns `{ ok: true, value: T }` or `{ ok: false, error: E }`.
   *
   * @example
   * ```ts
   * JSON.stringify(Result.Ok(42));
   * // '{"ok":true,"value":42}'
   *
   * JSON.stringify(Result.Err("not found"));
   * // '{"ok":false,"error":"not found"}'
   *
   * // Structured app logging
   * (await reload(id)).tap(r => logger.info(r.toJSON()));
   * ```
   */
  toJSON() {
    return this._data;
  }

  // ---------------------------------------------------------------------------
  // Static Helpers
  // ---------------------------------------------------------------------------

  /**
   * Converts a nullable value into a `Result`.
   *
   * Returns `Ok` if the value is non-null and non-undefined, or `Err` with
   * the provided error if the value is `null` or `undefined`.
   *
   * Use this to bridge nullable APIs into the `Result` world.
   *
   * @param value - A value that may be `null` or `undefined`.
   * @param error - The error to use if `value` is nullish.
   * @returns `Result<T, E>`.
   *
   * @example
   * ```ts
   * Result.okOr(user.profile, "No profile found");
   * // Ok(profile)  — if profile exists
   * // Err("No profile found") — if profile is null/undefined
   *
   * Result.okOr(null, "missing");      // Err("missing")
   * Result.okOr(undefined, "missing"); // Err("missing")
   * Result.okOr("hello", "missing");   // Ok("hello")
   * ```
   */
  static okOr<T, E>(value: T | null | undefined, error: E): Result<T, E> {
    if (value == null) return Result.Err(error);
    return Result.Ok(value);
  }

  /**
   * Wraps a synchronous function that may throw, catching any thrown error
   * and returning it as an `Err`.
   *
   * The error type is `unknown` because `catch` in TypeScript always gives
   * you `unknown`. Narrow it downstream with `.mapErr()` if needed.
   *
   * @param fn - A synchronous function that may throw.
   * @returns `Ok(returnValue)` if `fn` succeeds, `Err(thrownError)` if it throws.
   *
   * @example
   * ```ts
   * const result = Result.try(() => JSON.parse(rawInput));
   * // Ok(parsed) or Err(SyntaxError)
   *
   * Result.try(() => JSON.parse(rawInput))
   *   .mapErr(e => e instanceof Error ? e.message : "parse failed")
   *   .unwrapOr(null);
   * ```
   */
  static try<T>(fn: () => T): Result<T, unknown> {
    try {
      return Result.Ok(fn());
    } catch (e) {
      return Result.Err(e);
    }
  }

  /**
   * Wraps an async function that may throw, catching any thrown error
   * and returning it as an `Err`.
   *
   * The async equivalent of {@link Result.try}. Use this to safely wrap
   * `async` operations like `fetch`, `invoke`, or database calls.
   *
   * @param fn - An async function that may throw or reject.
   * @returns A `Promise` of `Ok(returnValue)` or `Err(thrownError)`.
   *
   * @example
   * ```ts
   * const result = await Result.tryAsync(() =>
   *   invoke<VersionedPage>("load_page_details", { memoryId: id })
   * );
   *
   * result
   *   .mapErr(e => e instanceof Error ? e.message : "unknown error")
   *   .inspectErr(e => console.error(e))
   *   .map(page => setPage(page));
   * ```
   */
  static async tryAsync<T>(fn: () => Promise<T>): Promise<Result<T, unknown>> {
    try {
      return Result.Ok(await fn());
    } catch (e) {
      return Result.Err(e);
    }
  }

  /**
   * Collects an array of `Result`s into a single `Result` of an array.
   *
   * If all results are `Ok`, returns `Ok` with an array of all values in order.
   * If any result is `Err`, returns the first `Err` encountered and stops.
   *
   * Use this when you have multiple independent operations that all need to
   * succeed before you can continue.
   *
   * @param results - An array of `Result<T, E>`.
   * @returns `Ok(T[])` if all are `Ok`, or the first `Err(E)` encountered.
   *
   * @example
   * ```ts
   * const results = await Promise.all([
   *   loadPage(id1),
   *   loadPage(id2),
   *   loadPage(id3),
   * ]);
   *
   * Result.all(results).match(
   *   pages => setPages(pages),
   *   error => toast.error(error)
   * );
   * ```
   */
  static all<T, E>(results: Result<T, E>[]): Result<T[], E> {
    const values: T[] = [];
    for (const r of results) {
      if (!r._data.ok) return Result.Err(r._data.error);
      values.push(r._data.value);
    }
    return Result.Ok(values);
  }
}