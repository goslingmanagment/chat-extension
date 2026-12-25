import * as z from 'zod/mini';

import { HubIntIdSchema } from './primitives';

/** Issue only from the assignment card. No message content is carried in this reference. */
export const FanQueueCheckSchema = z.strictObject({
  queueId: HubIntIdSchema,
  itemId: HubIntIdSchema,
  version: z.string().check(z.minLength(1), z.maxLength(128)),
  evidence: z.optional(z.string().check(z.minLength(1), z.maxLength(255))),
});
export type FanQueueCheck = z.infer<typeof FanQueueCheckSchema>;
