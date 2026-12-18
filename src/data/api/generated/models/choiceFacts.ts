/* eslint-disable */
// @ts-nocheck

/**
 * Facts the server states about a saved choice. Read only: ignored on save.
 */
export interface ChoiceFacts {
  /**
     * A drink's private "Options" set from before choices (its options are
     * optional fields). Opens like any choice, on one drink only.
     */
  legacy_private?: boolean;
  /** An option of it has been sold: the kind is fixed (D3). */
  sold?: boolean;
  /**
     * The type old tills see (`legacy_addon_type`), written by the server.
     * @nullable
     */
  till_type?: string | null;
}
