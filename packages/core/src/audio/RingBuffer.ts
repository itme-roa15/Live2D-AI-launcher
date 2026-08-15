export class RingBuffer {
  private buffer: Float32Array;
  private writeOffset: number;
  private readOffset: number;
  private _available: number;
  private capacity: number;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.buffer = new Float32Array(capacity);
    this.writeOffset = 0;
    this.readOffset = 0;
    this._available = 0;
  }

  get available(): number {
    return this._available;
  }

  push(data: Float32Array): void {
    if (data.length > this.capacity) {
      throw new Error('Data length exceeds buffer capacity');
    }

    if (this._available + data.length > this.capacity) {
      const overflow = (this._available + data.length) - this.capacity;
      this.readOffset = (this.readOffset + overflow) % this.capacity;
      this._available = this.capacity - data.length;
    }

    const firstChunk = Math.min(data.length, this.capacity - this.writeOffset);
    this.buffer.set(data.subarray(0, firstChunk), this.writeOffset);
    
    if (firstChunk < data.length) {
      this.buffer.set(data.subarray(firstChunk), 0);
    }
    
    this.writeOffset = (this.writeOffset + data.length) % this.capacity;
    this._available += data.length;
  }

  pull(length: number): Float32Array {
    if (length > this._available) {
      throw new Error('Not enough data in buffer');
    }

    const result = new Float32Array(length);
    const firstChunk = Math.min(length, this.capacity - this.readOffset);
    
    result.set(this.buffer.subarray(this.readOffset, this.readOffset + firstChunk), 0);
    
    if (firstChunk < length) {
      result.set(this.buffer.subarray(0, length - firstChunk), firstChunk);
    }
    
    this.readOffset = (this.readOffset + length) % this.capacity;
    this._available -= length;
    
    return result;
  }

  peek(length: number): Float32Array {
    if (length > this._available) {
      throw new Error('Not enough data in buffer');
    }

    const result = new Float32Array(length);
    const firstChunk = Math.min(length, this.capacity - this.readOffset);
    
    result.set(this.buffer.subarray(this.readOffset, this.readOffset + firstChunk), 0);
    
    if (firstChunk < length) {
      result.set(this.buffer.subarray(0, length - firstChunk), firstChunk);
    }
    
    return result;
  }

  clear(): void {
    this.writeOffset = 0;
    this.readOffset = 0;
    this._available = 0;
  }
}
