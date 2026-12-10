/* eslint-disable */
// @ts-nocheck

export interface UploadImageMultipart {
  /** Image file (JPEG, PNG, WebP, GIF still, BMP). Type is sniffed from bytes. */
  image: Blob | File;
}
