export type LlmConfig = { baseUrl: string; apiKey: string; model: string };
export type Message = { role: "system" | "user" | "assistant"; content: string };
export type LlmRequest = {
  config: LlmConfig;
  messages: Message[];
  signal: AbortSignal;
  maxTokens?: number;
};
export interface Llm {
  json(request: LlmRequest): Promise<unknown>;
  stream(request: LlmRequest): AsyncIterable<string>;
}

export function llmConfig(env: (name: string) => string | undefined): LlmConfig | null {
  const baseUrl = env("LLM_BASE_URL");
  const apiKey = env("LLM_API_KEY");
  const model = env("LLM_MODEL");
  return baseUrl?.trim() && apiKey?.trim() && model?.trim() ? { baseUrl, apiKey, model } : null;
}

async function requestUpstream(request: LlmRequest, stream: boolean): Promise<Response> {
  const response = await fetch(`${request.config.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${request.config.apiKey}`,
    },
    signal: request.signal,
    body: JSON.stringify({
      model: request.config.model,
      messages: request.messages,
      temperature: 0.9,
      max_tokens: request.maxTokens ?? 900,
      ...(stream ? { stream: true } : { response_format: { type: "json_object" } }),
    }),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("Model request failed");
  }
  return response;
}

export const llm: Llm = {
  async json(request) {
    const response = await requestUpstream(request, false);
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = body.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new Error("Invalid model response");
    return JSON.parse(content);
  },
  async *stream(request) {
    const response = await requestUpstream(request, true);
    if (!response.body) throw new Error("Missing model stream");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let data: string[] = [];
    function event(): string | null | undefined {
      const payload = data.join("\n");
      data = [];
      if (!payload) return;
      if (payload === "[DONE]") return null;
      const parsed = JSON.parse(payload) as { choices?: { delta?: { content?: unknown } }[] };
      const content = parsed.choices?.[0]?.delta?.content;
      return typeof content === "string" ? content : undefined;
    }
    try {
      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        if (done && buffer && !buffer.endsWith("\n")) buffer += "\n";
        let newline: number;
        while ((newline = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, newline).replace(/\r$/, "");
          buffer = buffer.slice(newline + 1);
          if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
          else if (line === "") {
            const content = event();
            if (content === null) return;
            if (content) yield content;
          }
        }
        if (done) {
          const content = event();
          if (content) yield content;
          return;
        }
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  },
};
