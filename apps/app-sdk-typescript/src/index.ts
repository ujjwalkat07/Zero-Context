export { BACKEND_URL, ZeroContext } from "./client.js";
export {
  MemoryNotFoundError,
  StorageError,
  ZeroContextError,
} from "./exceptions.js";
export {
  resolveMemoryConfig,
  type AddContent,
  type AddMemoryOptions,
  type ChatMessage,
  type MemoryConfig,
  type MemoryItem,
  type ResolvedMemoryConfig,
  type SearchMemoryOptions,
  type SearchResult,
  type UpdateMemoryOptions,
  type ZeroContextOptions,
} from "./models.js";

export const VERSION = "0.1.0";
