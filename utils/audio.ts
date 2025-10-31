// --- Audio Encoding & Decoding Utilities ---

/**
 * Encodes raw audio bytes into a Base64 string (optimized for large buffers).
 * @param {Uint8Array} bytes The raw audio data.
 * @returns {string} The Base64 encoded string.
 */
export function encode(bytes: Uint8Array): string {
  const CHUNK_SIZE = 0x8000; // 32KB chunks for performance
  let result = '';
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, i + CHUNK_SIZE);
    result += String.fromCharCode.apply(null, chunk as any);
  }
  return btoa(result);
}

/**
 * Decodes a Base64 string into raw audio bytes.
 * @param {string} base64 The Base64 encoded audio string.
 * @returns {Uint8Array} The decoded raw audio data.
 */
export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Decodes raw PCM audio data into an AudioBuffer for playback.
 * Assumes 16-bit little-endian PCM by default.
 *
 * @param {Uint8Array} data The raw PCM audio data.
 * @param {AudioContext} ctx The audio context for creating the buffer.
 * @param {number} sampleRate The sample rate of the audio.
 * @param {number} numChannels The number of audio channels.
 * @param {'int16'|'float32'} [format='int16'] The PCM format.
 * @returns {Promise<AudioBuffer>} A promise resolving to an AudioBuffer.
 */
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
  format: 'int16' | 'float32' = 'int16'
): Promise<AudioBuffer> {
  const frameCount =
    format === 'int16'
      ? new Int16Array(data.buffer).length / numChannels
      : new Float32Array(data.buffer).length / numChannels;

  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      let sample =
        format === 'int16'
          ? (new Int16Array(data.buffer)[i * numChannels + channel] / 32768)
          : new Float32Array(data.buffer)[i * numChannels + channel];
      // Clamp to [-1, 1] to prevent overflow
      channelData[i] = Math.max(-1, Math.min(1, sample));
    }
  }
  return buffer;
}
