import { describe, it, expect } from 'vitest';
import { RingBuffer } from '../audio/RingBuffer.js';
import { AudioFormat } from '../audio/AudioFormat.js';

describe('RingBuffer', () => {
  it('should initialize correctly', () => {
    const buffer = new RingBuffer(100);
    expect(buffer.available).toBe(0);
  });

  it('should push and pull data correctly', () => {
    const buffer = new RingBuffer(10);
    const data = new Float32Array([1, 2, 3]);
    
    buffer.push(data);
    expect(buffer.available).toBe(3);

    const pulled = buffer.pull(2);
    expect(pulled).toEqual(new Float32Array([1, 2]));
    expect(buffer.available).toBe(1);

    const remaining = buffer.pull(1);
    expect(remaining).toEqual(new Float32Array([3]));
    expect(buffer.available).toBe(0);
  });

  it('should handle wrapping around the buffer', () => {
    const buffer = new RingBuffer(5);
    
    // push 3 elements: [1, 2, 3, -, -]
    buffer.push(new Float32Array([1, 2, 3]));
    
    // pull 2 elements: [-, -, 3, -, -]
    const pulled1 = buffer.pull(2);
    expect(pulled1).toEqual(new Float32Array([1, 2]));
    
    // push 3 elements: [5, 6, 3, 4, -] -> wrap around
    buffer.push(new Float32Array([4, 5, 6]));
    expect(buffer.available).toBe(4); // 3 (left) + 3 (new) - 2 (pulled) = 4
    
    // pull 4 elements, should be [3, 4, 5, 6]
    const pulled2 = buffer.pull(4);
    expect(pulled2).toEqual(new Float32Array([3, 4, 5, 6]));
    expect(buffer.available).toBe(0);
  });

  it('should drop oldest data if buffer overflows', () => {
    const buffer = new RingBuffer(5);
    buffer.push(new Float32Array([1, 2, 3]));
    buffer.push(new Float32Array([4, 5, 6])); // Overflows by 1. Drops [1]
    
    expect(buffer.available).toBe(5);
    const pulled = buffer.pull(5);
    expect(pulled).toEqual(new Float32Array([2, 3, 4, 5, 6]));
  });

  it('should peek without removing data', () => {
    const buffer = new RingBuffer(5);
    buffer.push(new Float32Array([1, 2, 3]));
    
    const peeked = buffer.peek(2);
    expect(peeked).toEqual(new Float32Array([1, 2]));
    expect(buffer.available).toBe(3); // Unchanged
  });

  it('should clear data', () => {
    const buffer = new RingBuffer(5);
    buffer.push(new Float32Array([1, 2, 3]));
    buffer.clear();
    expect(buffer.available).toBe(0);
    expect(() => buffer.pull(1)).toThrow('Not enough data in buffer');
  });

  it('should throw if data exceeds capacity on push', () => {
    const buffer = new RingBuffer(2);
    expect(() => buffer.push(new Float32Array([1, 2, 3]))).toThrow('Data length exceeds buffer capacity');
  });

  it('should throw if pulling more than available', () => {
    const buffer = new RingBuffer(5);
    buffer.push(new Float32Array([1, 2]));
    expect(() => buffer.pull(3)).toThrow('Not enough data in buffer');
  });
});

describe('AudioFormat', () => {
  it('should resample data correctly', () => {
    const data = new Float32Array([1, 2, 3, 4]);
    // 4 samples at 2Hz -> 2 samples at 1Hz (downsample by 2x)
    const resampled = AudioFormat.resample(data, 48000, 24000);
    // [1, 2, 3, 4] length 4 -> length 2. 
    // ratio = 2.
    // i=0: pos=0, index=0 -> 1
    // i=1: pos=2, index=2 -> 3
    expect(resampled.length).toBe(2);
    expect(resampled[0]).toBe(1);
    expect(resampled[1]).toBe(3);
  });

  it('should convert Int16Array to Float32Array', () => {
    const int16 = new Int16Array([-32768, 0, 16383, 32767]);
    const float32 = AudioFormat.int16ToFloat32(int16);
    
    expect(float32.length).toBe(4);
    expect(float32[0]).toBe(-1.0);
    expect(float32[1]).toBe(0);
    expect(float32[2]).toBeCloseTo(0.5, 1);
    expect(float32[3]).toBe(32767 / 32767.0); // 1.0
  });

  it('should convert Float32Array to Int16Array', () => {
    const float32 = new Float32Array([-1.0, 0, 0.5, 1.0]);
    const int16 = AudioFormat.float32ToInt16(float32);
    
    expect(int16.length).toBe(4);
    expect(int16[0]).toBe(-32768);
    expect(int16[1]).toBe(0);
    expect(int16[2]).toBe(Math.round(0.5 * 32767.0)); // 16383.5 -> floor/round. Actually my code uses multiplier without round, so it's 16383.5 which becomes 16383 in typed array.
    expect(int16[3]).toBe(32767);
  });
});
