// cotebek/src/agent/agent-guard.service.ts
import { Injectable } from '@nestjs/common';

const DEDUPE_TTL_MS = 10 * 60_000;
const MAX_PENDING = 3;
const RATE_PER_MINUTE = 10;
const RATE_PER_DAY = 200;
const DAY_MS = 24 * 60 * 60_000;

@Injectable()
export class AgentGuardService {
  private seen = new Map<string, number>();
  private queues = new Map<string, Promise<void>>();
  private pending = new Map<string, number>();

  private hits = new Map<string, number[]>();
  private noticeAt = new Map<string, number>();

  checkRate(appId: string): 'ok' | 'minute' | 'day' {
    const now = Date.now();
    const list = (this.hits.get(appId) ?? []).filter((t) => now - t < DAY_MS);
    const lastMinute = list.filter((t) => now - t < 60_000).length;
    let result: 'ok' | 'minute' | 'day' = 'ok';
    if (list.length >= RATE_PER_DAY) result = 'day';
    else if (lastMinute >= RATE_PER_MINUTE) result = 'minute';
    else list.push(now);
    this.hits.set(appId, list);
    return result;
  }

  /** true at most once per minute per tenant, so notices never become spam */
  shouldNotify(appId: string): boolean {
    const now = Date.now();
    if (now - (this.noticeAt.get(appId) ?? 0) < 60_000) return false;
    this.noticeAt.set(appId, now);
    return true;
  }

  /** true if this message id was already handled recently */
  isDuplicate(messageId: string): boolean {
    const now = Date.now();
    for (const [id, at] of this.seen) {
      if (now - at > DEDUPE_TTL_MS) this.seen.delete(id);
    }
    if (this.seen.has(messageId)) return true;
    this.seen.set(messageId, now);
    return false;
  }

  /** run tasks one at a time per tenant; false if the queue is full */
  enqueue(appId: string, task: () => Promise<void>): boolean {
    const count = this.pending.get(appId) ?? 0;
    if (count >= MAX_PENDING) return false;
    this.pending.set(appId, count + 1);

    const run = async () => {
      try {
        await task();
      } catch {
        // the task logs its own errors
      } finally {
        this.pending.set(appId, (this.pending.get(appId) ?? 1) - 1);
      }
    };
    const prev = this.queues.get(appId) ?? Promise.resolve();
    this.queues.set(appId, prev.then(run, run));
    return true;
  }
}
