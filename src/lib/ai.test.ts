import { generateText, streamText } from 'ai'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('OPENAI_API_KEY', '')
  vi.stubEnv('OPENAI_BASE_URL', undefined)
  vi.stubEnv('AI_PROVIDER', '')
  vi.stubEnv('AI_MODEL', '')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('getModel', () => {
  it('generates an offline reply without credentials', async () => {
    const { aiMode, getModel } = await import('./ai')
    const { text } = await generateText({ model: getModel(), prompt: 'Interpret the loader note.' })

    expect(aiMode()).toBe('fake')
    expect(text).toMatch(/^Offline model:/)
  })

  it('stays offline when openai is selected but no key is set', async () => {
    vi.stubEnv('AI_PROVIDER', 'openai')
    const { aiMode, getModel } = await import('./ai')

    expect(aiMode()).toBe('fake')
    expect(getModel()).toMatchObject({ modelId: 'fake' })
  })

  it('can force offline mode even with a key', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'test-key')
    vi.stubEnv('AI_PROVIDER', 'fake')
    const { aiMode, getModel } = await import('./ai')

    expect(aiMode()).toBe('fake')
    expect(getModel()).toMatchObject({ modelId: 'fake' })
  })

  it('selects the default live model when a key is present', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'test-key')
    const { aiMode, getModel } = await import('./ai')

    expect(aiMode()).toBe('live')
    expect(getModel()).toMatchObject({ modelId: 'gpt-6.2-sol' })
  })

  it('passes the configured endpoint, key and model to the OpenAI adapter', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'test-key')
    vi.stubEnv('OPENAI_BASE_URL', 'https://model.example/v1/')
    vi.stubEnv('AI_PROVIDER', 'openai')
    vi.stubEnv('AI_MODEL', 'test-model')
    const fetchStub = vi.fn<typeof fetch>(async () => new Response(null, { status: 401 }))
    vi.stubGlobal('fetch', fetchStub)
    const { getModel } = await import('./ai')

    await expect(
      generateText({ model: getModel(), prompt: 'Loader note', maxRetries: 0 })
    ).rejects.toMatchObject({ statusCode: 401 })

    expect(fetchStub).toHaveBeenCalledTimes(1)
    const [url, request] = fetchStub.mock.calls[0]
    expect(url).toBe('https://model.example/v1/responses')
    expect(new Headers(request?.headers).get('authorization')).toBe('Bearer test-key')
    expect(JSON.parse(String(request?.body))).toMatchObject({ model: 'test-model' })
  })
})

describe('fakeModel', () => {
  it('streams a scripted reply without dropping spaces', async () => {
    const { fakeModel } = await import('./ai')
    const script = 'Offline answer for a rehearsal.'
    const result = streamText({ model: fakeModel(script), prompt: 'Loader note' })
    let text = ''
    for await (const chunk of result.textStream) text += chunk

    expect(text).toBe(script)
  })
})
