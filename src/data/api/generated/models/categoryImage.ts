/* eslint-disable */
// @ts-nocheck

/**
 * The picture a category resolves to.
 */
export interface CategoryImage {
  /**
     * The catalogue kind (`override_catalog`, `matched`): draw its art.
     * @nullable
     */
  catalog_key?: string | null;
  /**
     * `override_upload` and `item`: the content hash of the picture's file
     * as a till's asset bundle carries it (the `tile`, or the `full` of a
     * picture smaller than a tile). Absent for a picture that was never
     * through the asset pipeline (a bare URL).
     * @nullable
     */
  image_hash?: string | null;
  /**
     * `item` only: the menu item whose picture this is.
     * @nullable
     */
  item_id?: string | null;
  /**
     * `matched` only: `name` (the category's own name matched) or `items`
     * (a clear majority of its items did).
     * @nullable
     */
  matched_by?: string | null;
  /**
     * Why this picture: `override_catalog` (the shop picked a catalogue
     * kind), `override_upload` (the shop's own picture), `matched` (picked
     * automatically), `item` (the picture of one of its items) or `none`.
     * A client that meets a value it does not know shows no picture.
     */
  source: string;
  /**
     * Where the picture is: the catalogue art, or the signed address of the
     * uploaded or item picture (its `tile` size, or the whole picture when
     * it is smaller than a tile). Absent on the till's feed rows, which
     * carry `image_hash` instead.
     * @nullable
     */
  url?: string | null;
}
