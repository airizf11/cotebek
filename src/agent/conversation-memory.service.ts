// cotebek/src/agent/conversation-memory.service.ts
import { Injectable } from '@nestjs/common';
import type { LlmMessage } from './llm.service';

const MAX_MESSAGES = 8; // 4 exchanges
const TTL_MS = 50 * 60_000; // forget after 30 minutes idle
const SEED_TTL_MS = 12 * 60 * 60_000; // a delivered briefing stays answerable for 12 hours

@Injectable()
export class ConversationMemoryService {
  private store = new Map<
    string,
    // { messages: LlmMessage[]; updatedAt: number }
    { messages: LlmMessage[]; expiresAt: number }
  >();

  get(key: string): LlmMessage[] {
    const entry = this.store.get(key);
    if (!entry) return [];
    // if (Date.now() - entry.updatedAt > TTL_MS) {
    if (Date.now() > entry.expiresAt) {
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
    // this.store.set(key, { messages, updatedAt: Date.now() });
    const keep = this.store.get(key)?.expiresAt ?? 0;
    this.store.set(key, {
      messages,
      expiresAt: Math.max(keep, Date.now() + TTL_MS),
    });
  }

  /** remember a message the assistant sent on its own (e.g. the daily briefing) */
  seed(key: string, assistantText: string): void {
    const messages: LlmMessage[] = [
      ...this.get(key),
      { role: 'user' as const, content: '(briefing pagi dikirim otomatis)' },
      { role: 'assistant' as const, content: assistantText },
    ].slice(-MAX_MESSAGES);
    this.store.set(key, { messages, expiresAt: Date.now() + SEED_TTL_MS });
  }

  clear(key: string): void {
    this.store.delete(key);
  }
}
