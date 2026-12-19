/* eslint-disable */
// @ts-nocheck
import type { TillCloseReport } from './tillCloseReport';
import type { UserRole } from './userRole';

export interface UpdateUserRequest {
  /** @nullable */
  email?: string | null;
  /**
     * With `password`: also end the person's till sessions (PIN sign-ins and
     * kitchen screens), so every till asks them to sign in again. The person
     * changing the password chooses. Ignored without `password`.
     * @nullable
     */
  end_till_sessions?: boolean | null;
  /** @nullable */
  is_active?: boolean | null;
  /** @nullable */
  name?: string | null;
  /**
     * Plain-text new password, at least 8 characters (`PASSWORD_TOO_SHORT`).
     * Server-side bcrypt-hashed. A new password ends the person's dashboard
     * sessions; when they changed their own, the session they did it from is
     * kept. Their till (PIN) sessions are kept unless `end_till_sessions`.
     * @minLength 8
     * @nullable
     */
  password?: string | null;
  /** @nullable */
  phone?: string | null;
  /**
     * A NEW PIN is exactly 6 digits; an existing shorter one keeps working
     * until it is changed.
     * @minLength 6
     * @maxLength 6
     * @nullable
     * @pattern ^[0-9]{6}$
     */
  pin?: string | null;
  role?: UserRole | null;
  till_close_report?: TillCloseReport | null;
}
