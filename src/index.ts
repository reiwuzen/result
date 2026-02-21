export class Result<T, E = string> {
  private constructor(
    private readonly _data:
      | { ok: true; value: T }
      | { ok: false; error: E }
  ) {}

  static Ok<T>(value: T): Result<T, never> {
    return new Result<T, never>({ ok: true, value });
  }

  static Err<E>(error: E): Result<never, E> {
    return new Result<never, E>({ ok: false, error });
  }

  // --- Type guards ---

  isOk(): this is Result<T, never> {
    return this._data.ok;
  }

  isErr(): this is Result<never, E> {
    return !this._data.ok;
  }

  // --- Accessors ---

  get ok(): boolean {
    return this._data.ok;
  }

  get value(): T {
    if (!this._data.ok) {
      throw new Error("Tried to access value on Err");
    }
    return this._data.value;
  }

  get error(): E {
    if (this._data.ok) {
      throw new Error("Tried to access error on Ok");
    }
    return this._data.error;
  }

  // --- Transformations ---

  map<U>(fn: (value: T) => U): Result<U, E> {
    if (!this._data.ok) return Result.Err(this._data.error);
    return Result.Ok(fn(this._data.value));
  }

  mapErr<F>(fn: (error: E) => F): Result<T, F> {
    if (this._data.ok) return Result.Ok(this._data.value);
    return Result.Err(fn(this._data.error));
  }

  /**
   * Chain operations that themselves return a Result,
   * avoiding nested Result<Result<T, E>, E>.
   */
  andThen<U>(fn: (value: T) => Result<U, E>): Result<U, E> {
    if (!this._data.ok) return Result.Err(this._data.error);
    return fn(this._data.value);
  }

  /**
   * Alias for andThen.
   */
  flatMap<U>(fn: (value: T) => Result<U, E>): Result<U, E> {
    return this.andThen(fn);
  }

  // --- Side effects ---

  inspectErr(fn: (error: E) => void): Result<T, E> {
    if (!this._data.ok) fn(this._data.error);
    return this;
  }

  inspect(fn: (value: T) => void): Result<T, E> {
    if (this._data.ok) fn(this._data.value);
    return this;
  }

  // --- Unwrapping ---

  unwrapOr(defaultValue: T): T {
    return this._data.ok ? this._data.value : defaultValue;
  }

  unwrapOrElse(fn: (error: E) => T): T {
    return this._data.ok ? this._data.value : fn(this._data.error);
  }

  /**
   * Pattern match on Ok/Err, returning a value in both cases.
   */
  match<U>(onOk: (value: T) => U, onErr: (error: E) => U): U {
    if (this._data.ok) return onOk(this._data.value);
    return onErr(this._data.error);
  }

  // --- Static helpers ---

  /**
   * Wraps a nullable value, returning Err with the given error if null/undefined.
   */
  static okOr<T, E>(value: T | null | undefined, error: E): Result<T, E> {
    if (value == null) return Result.Err(error);
    return Result.Ok(value);
  }

  /**
   * Wraps a function that may throw, catching any thrown error.
   */
  static try<T>(fn: () => T): Result<T, unknown> {
    try {
      return Result.Ok(fn());
    } catch (e) {
      return Result.Err(e);
    }
  }

  /**
   * Wraps an async function that may throw, catching any thrown error.
   */
  static async tryAsync<T>(fn: () => Promise<T>): Promise<Result<T, unknown>> {
    try {
      return Result.Ok(await fn());
    } catch (e) {
      return Result.Err(e);
    }
  }

  /**
   * Collects an array of Results into a Result of an array.
   * Returns the first Err encountered, or Ok with all values.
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