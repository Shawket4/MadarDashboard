/* eslint-disable */
// @ts-nocheck
import type { SessionCursor } from './sessionCursor';
import type { SessionRow } from './sessionRow';

export interface SessionPage {
  next?: SessionCursor | null;
  sessions: SessionRow[];
}
