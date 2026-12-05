import { createOpenAI } from '@ai-sdk/openai'
import { type LanguageModel, simulateReadableStream } from 'ai'
import { MockLanguageModelV4 } from 'ai/test'
import { env } from '@/lib/env'

export function aiMode(): 'live' | 'fake' {
  return env.AI_PROVIDER !== 'fake' && env.OPENAI_API_KEY ? 'live' : 'fake'
}

export function getModel(): LanguageModel {
  if (aiMode() === 'fake') return fakeModel()

  return createOpenAI({ apiKey: env.OPENAI_API_KEY, baseURL: env.OPENAI_BASE_URL })(env.AI_MODEL)
}

const defaultReply = 'Offline model: no live interpretation was produced.'

export function fakeModel(reply = defaultReply): MockLanguageModelV4 {
  const words = reply.split(/(?<= )/)
  const usage = {
    inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
    outputTokens: { total: words.length, text: words.length, reasoning: undefined }
  }
  const finishReason = { unified: 'stop' as const, raw: undefined }

  return new MockLanguageModelV4({
    modelId: 'fake',
    doGenerate: async () => ({
      content: [{ type: 'text', text: reply }],
      finishReason,
      usage,
      warnings: []
    }),
    doStream: async () => ({
      stream: simulateReadableStream({
        initialDelayInMs: null,
        chunkDelayInMs: null,
        chunks: [
          { type: 'text-start', id: 'text' },
          ...words.map((delta) => ({ type: 'text-delta' as const, id: 'text', delta })),
          { type: 'text-end', id: 'text' },
          { type: 'finish', finishReason, logprobs: undefined, usage }
        ]
      })
    })
  })
}
