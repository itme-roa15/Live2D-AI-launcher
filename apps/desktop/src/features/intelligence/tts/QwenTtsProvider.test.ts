import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { QwenTtsProvider } from './QwenTtsProvider';
import type { CancellationToken } from '@ai-companion/core';

describe('QwenTtsProvider', () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  it('should unregister cancellation token listener in finally block to prevent memory leaks', async () => {
    const provider = new QwenTtsProvider();
    const unsubscribeSpy = vi.fn();
    const onCancelledSpy = vi.fn().mockReturnValue(unsubscribeSpy);
    const throwIfCancelledSpy = vi.fn();
    
    const token = {
      onCancelled: onCancelledSpy,
      throwIfCancelled: throwIfCancelledSpy,
    } as unknown as CancellationToken;

    (global.fetch as Mock).mockResolvedValueOnce({
      ok: true,
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(48000 * 4)), // Dummy buffer
    });

    await provider.synthesize('hello', token);

    expect(onCancelledSpy).toHaveBeenCalled();
    expect(unsubscribeSpy).toHaveBeenCalled();
  });

  it('should unregister cancellation token listener even on error', async () => {
    const provider = new QwenTtsProvider();
    const unsubscribeSpy = vi.fn();
    const onCancelledSpy = vi.fn().mockReturnValue(unsubscribeSpy);
    const throwIfCancelledSpy = vi.fn();
    
    const token = {
      onCancelled: onCancelledSpy,
      throwIfCancelled: throwIfCancelledSpy,
    } as unknown as CancellationToken;

    (global.fetch as Mock).mockRejectedValueOnce(new Error('Network error'));

    await expect(provider.synthesize('hello', token)).rejects.toThrow('Network error');

    expect(onCancelledSpy).toHaveBeenCalled();
    expect(unsubscribeSpy).toHaveBeenCalled();
  });

  it('should abort fetch if token is cancelled', async () => {
    const provider = new QwenTtsProvider();
    const unsubscribeSpy = vi.fn();
    
    const onCancelledSpy = vi.fn().mockImplementation((cb) => {
      cb(); // Trigger cancellation
      return unsubscribeSpy;
    });
    
    const token = {
      onCancelled: onCancelledSpy,
      throwIfCancelled: vi.fn(),
    } as unknown as CancellationToken;

    (global.fetch as Mock).mockImplementationOnce((_url: string, options: any) => {
      expect(options.signal.aborted).toBe(true);
      return Promise.resolve({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(48000 * 4)),
      });
    });

    await provider.synthesize('hello', token);
    
    expect(unsubscribeSpy).toHaveBeenCalled();
  });
});
