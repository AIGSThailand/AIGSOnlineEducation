export type EditorFlushHandle = {
  /** Persist pending work. Return true if safe to leave. */
  flush: () => Promise<boolean>;
  /** Drop local dirty state / open drafts without writing. */
  discardLocal: () => void;
};
