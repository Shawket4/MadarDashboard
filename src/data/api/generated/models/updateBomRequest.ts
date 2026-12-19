/* eslint-disable */
// @ts-nocheck

/**
 * `PATCH /production/boms/{id}`. `is_active: true` activates this version
 * and deactivates the others.
 */
export interface UpdateBomRequest {
  /** @nullable */
  is_active?: boolean | null;
  /**
     * `null` clears the note; absent leaves it.
     * @nullable
     */
  note?: string | null;
}
