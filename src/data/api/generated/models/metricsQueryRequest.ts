/* eslint-disable */
// @ts-nocheck
import type { Period } from './period';
import type { WidgetRequest } from './widgetRequest';

export interface MetricsQueryRequest {
  /**
     * The scope, as the dashboard's scope bar says it: a branch id, or the
     * nil id for every branch the caller may see. A branch the caller cannot
     * see is refused (403). Omit it and the `X-Branch-Id` header decides, as
     * before.
     * @nullable
     */
  branch_id?: string | null;
  /**
     * Answer language for translated labels ("en" or "ar").
     * @nullable
     */
  locale?: string | null;
  period?: Period | null;
  widgets: WidgetRequest[];
}
