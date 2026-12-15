import { concatFloats } from './wav.ts';

export interface SampleCapture {
  stop(): Float32Array;
}

/** Two minutes of mono audio at 48 kHz. Longer takes stay in memory and get cut here. */
const MAX_SAMPLES = 120 * 48_000;

export function startSampleCapture(context: AudioContext, source: AudioNode): SampleCapture {
  const chunks: Float32Array[] = [];
  let captured = 0;
  let open = true;
  const processor = context.createScriptProcessor(4096, 2, 2);
  const sink = context.createGain();
  sink.gain.value = 0;

  processor.onaudioprocess = (event) => {
    const output = event.outputBuffer;
    for (let channel = 0; channel < output.numberOfChannels; channel += 1) {
      output.getChannelData(channel).fill(0);
    }
    if (!open || captured >= MAX_SAMPLES) return;

    const left = event.inputBuffer.getChannelData(0);
    const mixed = new Float32Array(left.length);
    if (event.inputBuffer.numberOfChannels > 1) {
      const right = event.inputBuffer.getChannelData(1);
      for (let index = 0; index < left.length; index += 1) {
        mixed[index] = ((left[index] ?? 0) + (right[index] ?? 0)) * 0.5;
      }
    } else {
      mixed.set(left);
    }
    chunks.push(mixed);
    captured += mixed.length;
  };

  source.connect(processor);
  processor.connect(sink);
  // ponytail: ScriptProcessorNode only pulls while connected. A silent sink keeps the callback without doubling the speakers. Upgrade path is an AudioWorklet that posts these same Float32 chunks.
  sink.connect(context.destination);

  return {
    stop() {
      open = false;
      processor.onaudioprocess = null;
      try {
        source.disconnect(processor);
      } catch {
        // The source was already torn down.
      }
      try {
        processor.disconnect();
      } catch {
        // The processor was already disconnected.
      }
      try {
        sink.disconnect();
      } catch {
        // The sink was already disconnected.
      }
      return concatFloats(chunks);
    },
  };
}
