export class AudioFormat {
  /**
   * Resamples a Float32Array audio buffer from one sample rate to another using linear interpolation.
   */
  static resample(
    buffer: Float32Array,
    fromRate: number,
    toRate: number
  ): Float32Array {
    if (fromRate === toRate) {
      return new Float32Array(buffer);
    }

    const ratio = fromRate / toRate;
    const newLength = Math.round(buffer.length / ratio);
    const result = new Float32Array(newLength);

    for (let i = 0; i < newLength; i++) {
      const position = i * ratio;
      const index = Math.floor(position);
      const fraction = position - index;

      if (index >= buffer.length - 1) {
        result[i] = buffer[buffer.length - 1];
      } else {
        result[i] = buffer[index] * (1 - fraction) + buffer[index + 1] * fraction;
      }
    }

    return result;
  }

  /**
   * Converts Int16Array (16-bit PCM) to Float32Array (-1.0 to 1.0)
   */
  static int16ToFloat32(buffer: Int16Array): Float32Array {
    const result = new Float32Array(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
      const val = buffer[i];
      result[i] = val < 0 ? val / 32768.0 : val / 32767.0;
    }
    return result;
  }

  /**
   * Converts Float32Array (-1.0 to 1.0) to Int16Array (16-bit PCM)
   */
  static float32ToInt16(buffer: Float32Array): Int16Array {
    const result = new Int16Array(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
      const val = Math.max(-1.0, Math.min(1.0, buffer[i]));
      result[i] = Math.round(val < 0 ? val * 32768.0 : val * 32767.0);
    }
    return result;
  }
}
