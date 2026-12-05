import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod'

export const env = createEnv({
  server: {
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_BASE_URL: z.url({ protocol: /^https?$/ }).optional(),
    AI_PROVIDER: z.enum(['openai', 'fake']).optional(),
    AI_MODEL: z.string().default('gpt-6.2-sol')
  },
  experimental__runtimeEnv: {},
  emptyStringAsUndefined: true
})
