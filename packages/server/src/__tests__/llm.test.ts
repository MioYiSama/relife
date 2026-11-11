import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { llm, llmConfig, type LlmRequest } from "../lib/llm.ts";

const request: LlmRequest = {
  config: { baseUrl: "https://example.invalid/v1/", apiKey: "secret", model: "chosen-model" },
  messages: [{ role: "user", content: "hello" }],
  signal: new AbortController().signal,
};
afterEach(() => vi.unstubAllGlobals());

describe("OpenAI-compatible transport", () => {
  test("JSON mode uses the configured endpoint, credentials and generation parameters", async () => {
    const fetch = vi.fn(async () =>
      Response.json({ choices: [{ message: { content: '{"reply":"hi"}' } }] }),
    );
    vi.stubGlobal("fetch", fetch);
    expect(await llm.json(request)).toEqual({ reply: "hi" });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://example.invalid/v1/chat/completions");
    expect(init.headers).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer secret",
    });
    expect(init.signal).toBe(request.signal);
    expect(JSON.parse(String(init.body))).toEqual({
      model: "chosen-model",
      messages: request.messages,
      temperature: 0.9,
      max_tokens: 900,
      response_format: { type: "json_object" },
    });
  });

  test("stream decodes split UTF-8 and SSE boundaries and stops at DONE", async () => {
    const source = new TextEncoder().encode(
      'data: {"choices":[{"delta":{"content":"你好"}}]}\r\n\r\ndata: {"choices":[{"delta":{"content":"。"}}]}\n\ndata: [DONE]\n\n',
    );
    const fetch = vi.fn(
      async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              for (let i = 0; i < source.length; i += 7) controller.enqueue(source.slice(i, i + 7));
              controller.close();
            },
          }),
        ),
    );
    vi.stubGlobal("fetch", fetch);
    const chunks: string[] = [];
    for await (const chunk of llm.stream(request)) chunks.push(chunk);
    expect(chunks).toEqual(["你好", "。"]);
    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(body.stream).toBe(true);
    expect(body.response_format).toBeUndefined();
  });

  test("upstream errors never expose the provider body", async () => {
    vi.stubGlobal("fetch", async () => new Response("sensitive upstream error", { status: 401 }));
    await expect(llm.json(request)).rejects.toThrow("Model request failed");
  });

  test("configuration normalizes padded URL, key and model", () => {
    const values: Record<string, string> = {
      LLM_BASE_URL: " \thttps://example.invalid/v1/\n",
      LLM_API_KEY: " \tsecret\n",
      LLM_MODEL: " \tchosen-model\n",
    };
    const env = vi.fn((name: string) => values[name]);
    expect(llmConfig(env)).toEqual({
      baseUrl: "https://example.invalid/v1/",
      apiKey: "secret",
      model: "chosen-model",
    });
    expect(env.mock.calls).toEqual([["LLM_BASE_URL"], ["LLM_API_KEY"], ["LLM_MODEL"]]);
  });

  describe.each(["LLM_BASE_URL", "LLM_API_KEY", "LLM_MODEL"])("%s configuration", (variable) => {
    test.each([
      { kind: "missing", value: undefined },
      { kind: "empty", value: "" },
      { kind: "whitespace-only", value: " \t\r\n " },
    ])("$kind is unconfigured", ({ value }) => {
      expect(llmConfig((name) => (name === variable ? value : "configured"))).toBeNull();
    });
  });
});
