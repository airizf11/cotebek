// cotebek/src/agent/conversation-memory.service.ts
import { Injectable } from '@nestjs/common';
import type { LlmMessage } from './llm.service';

const MAX_MESSAGES = 8; // 4 exchanges
const TTL_MS = 50 * 60_000; // forget after 30 minutes idle

@Injectable()
export class ConversationMemoryService {
  private store = new Map<
    string,
    { messages: LlmMessage[]; updatedAt: number }
  >();

  get(key: string): LlmMessage[] {
    const entry = this.store.get(key);
    if (!entry) return [];
    if (Date.now() - entry.updatedAt > TTL_MS) {
      this.store.delete(key);
      return [];
    }
    return entry.messages;
  }

  append(key: string, user: string, assistant: string): void {
    const messages: LlmMessage[] = [
      ...this.get(key),
      { role: 'user' as const, content: user },
      { role: 'assistant' as const, content: assistant },
    ].slice(-MAX_MESSAGES);
    this.store.set(key, { messages, updatedAt: Date.now() });
  }

  clear(key: string): void {
    this.store.delete(key);
  }
}
