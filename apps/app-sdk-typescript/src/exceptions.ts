/**
 * Base exception for all Zero-Context SDK errors.
 */
export class ZeroContextError extends Error {
  override readonly message: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
    this.message = message;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Raised when an operation references a memory item that does not exist (HTTP 404).
 */
export class MemoryNotFoundError extends ZeroContextError {}

/**
 * Raised when a backend API request or network call fails.
 */
export class StorageError extends ZeroContextError {
  readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.statusCode = statusCode;
  }
}
