// cotebek/src/agent/llm.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);
  private readonly baseUrl?: string;
  private readonly apiKey?: string;
  private readonly model?: string;

  constructor(private config: ConfigService) {
    this.baseUrl = this.config.get<string>('LLM_BASE_URL')?.replace(/\/+$/, '');
    this.apiKey = this.config.get<string>('LLM_API_KEY');
    this.model = this.config.get<string>('LLM_MODEL');
    if (!this.baseUrl || !this.apiKey || !this.model) {
      this.logger.warn(
        'LLM_BASE_URL/LLM_API_KEY/LLM_MODEL not set — LLM disabled.',
      );
    }
  }

  /* async chat(messages: LlmMessage[], timeoutMs = 60_000): Promise<string> {
    if (!this.baseUrl || !this.apiKey || !this.model) {
      throw new Error('LLM is not configured.');
    }

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: 0.2,
        stream: false,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`LLM request failed (${res.status}): ${body}`);
    }

    // V1
    // const data: any = await res.json();

    // V2
    const raw = await res.text();
    let data: any;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(
        `LLM returned non-JSON (${raw.length} chars). Start: ${raw.slice(0, 200)} ... End: ${raw.slice(-200)}`,
      );
    }

    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('LLM returned an empty response.');
    return String(text).trim();
  } */

  private async request(
    body: Record<string, unknown>,
    timeoutMs: number,
  ): Promise<any> {
    if (!this.baseUrl || !this.apiKey || !this.model) {
      throw new Error('LLM is not configured.');
    }
    const started = Date.now();
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.2,
        stream: false,
        ...body,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`LLM request failed (${res.status}): ${text}`);
    }
    const raw = await res.text();
    let data: any;
    try {
      // return JSON.parse(raw);
      data = JSON.parse(raw);
    } catch {
      throw new Error(
        `LLM returned non-JSON (${raw.length} chars). Start: ${raw.slice(0, 200)} ... End: ${raw.slice(-200)}`,
      );
    }
    this.logger.log(
      `LLM ${data?.model ?? 'unknown model'} | ${Date.now() - started}ms | tokens ${data?.usage?.total_tokens ?? '?'}`,
    );
    return data;
  }

  async chat(messages: LlmMessage[], timeoutMs = 60_000): Promise<string> {
    const data = await this.request({ messages }, timeoutMs);
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('LLM returned an empty response.');
    return String(text).trim();
  }

  async chatWithTools(
    messages: LlmMessage[],
    tools: unknown[],
    execute: (name: string, args: unknown) => Promise<string>,
    opts: { totalTimeoutMs?: number; maxRounds?: number } = {},
  ): Promise<string> {
    const deadline = Date.now() + (opts.totalTimeoutMs ?? 100_000);
    const maxRounds = opts.maxRounds ?? 2;
    const convo: any[] = [...messages];

    // rounds 0..maxRounds-1 may call tools; the last round must answer
    for (let round = 0; round <= maxRounds; round++) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        const err = new Error('LLM time budget exceeded');
        err.name = 'TimeoutError';
        throw err;
      }
      const canCallTools = round < maxRounds && tools.length > 0;
      const data = await this.request(
        {
          messages: convo,
          ...(tools.length > 0
            ? { tools, tool_choice: canCallTools ? 'auto' : 'none' }
            : {}),
        },
        remaining,
      );

      const msg = data?.choices?.[0]?.message;
      const calls = msg?.tool_calls;
      if (!canCallTools || !Array.isArray(calls) || calls.length === 0) {
        if (!msg?.content) throw new Error('LLM returned an empty response.');
        return String(msg.content).trim();
      }

      convo.push({
        role: 'assistant',
        content: msg.content ?? null,
        tool_calls: calls,
      });
      const results = await Promise.all(
        calls.map(async (call: any) => {
          let args: unknown = call.function?.arguments ?? '{}';
          if (typeof args === 'string') {
            try {
              args = JSON.parse(args || '{}');
            } catch {
              args = {};
            }
          }
          const content = await execute(
            String(call.function?.name ?? ''),
            args,
          );
          return { role: 'tool', tool_call_id: call.id, content };
        }),
      );
      convo.push(...results);
    }
    throw new Error('Tool loop ended without an answer.');
  }
}
