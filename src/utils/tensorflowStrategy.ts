import type * as tftypes from '@tensorflow/tfjs';
import type { LotofacilResult } from '../game';

// Constants
const NUMBERS_COUNT = 25;
const TIME_STEPS = 5; // Look back at 5 previous games to predict the next
const EPOCHS = 30; // Fast training for browser

// Convert game numbers to a binary vector [0, 1, 0, 0, 1...]
const gameToVector = (numbers: number[]): number[] => {
  const vector = new Array(NUMBERS_COUNT).fill(0);
  numbers.forEach(n => {
    if (n >= 1 && n <= NUMBERS_COUNT) {
      vector[n - 1] = 1;
    }
  });
  return vector;
};

// Main function to generate game using LSTM
export const generateTensorFlowGame = async (
  history: LotofacilResult[],
  quantity: number = 15
): Promise<number[]> => {
  if (history.length < 20) {
    console.warn('Not enough history for TensorFlow training. Returning random.');
    const pool = Array.from({ length: NUMBERS_COUNT }, (_, i) => i + 1);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, Math.min(quantity, NUMBERS_COUNT)).sort((a, b) => a - b);
  }

  // Carrega o TensorFlow sob demanda (lazy) para não pesar o bundle inicial.
  const tf = await import('@tensorflow/tfjs');

  // 1. Prepare Data
  // History is usually sorted Newest -> Oldest. We need Chronological (Oldest -> Newest) for training.
  const chronoHistory = [...history].reverse();
  const dataVectors = chronoHistory.map(g => gameToVector(g.listaDezenas));

  const inputs: number[][][] = [];
  const outputs: number[][] = [];

  // Create sequences
  for (let i = 0; i < dataVectors.length - TIME_STEPS; i++) {
    const sequence = dataVectors.slice(i, i + TIME_STEPS);
    const target = dataVectors[i + TIME_STEPS];
    inputs.push(sequence);
    outputs.push(target);
  }

  // Convert to Tensors
  const xs = tf.tensor3d(inputs);
  const ys = tf.tensor2d(outputs);
  const model = tf.sequential();
  let inputTensor: tftypes.Tensor | null = null;
  let predictionTensor: tftypes.Tensor | null = null;
  let predictionArray: Float32Array;

  try {
    // 2. Build Model
    model.add(tf.layers.lstm({
      units: 32, // Hidden units (reduced for performance)
      inputShape: [TIME_STEPS, NUMBERS_COUNT],
      returnSequences: false
    }));

    // Dropout for regularization (prevent overfitting on small data)
    model.add(tf.layers.dropout({ rate: 0.2 }));

    // Output Layer (Sigmoid for multi-label classification - probability of each number)
    model.add(tf.layers.dense({
      units: NUMBERS_COUNT,
      activation: 'sigmoid'
    }));

    model.compile({
      optimizer: 'adam',
      loss: 'binaryCrossentropy',
      metrics: ['accuracy']
    });

    // 3. Train Model
    // We use a small number of epochs to keep it responsive in the UI
    await model.fit(xs, ys, {
      epochs: EPOCHS,
      batchSize: 16,
      shuffle: true,
      verbose: 0 // Silent training
    });

    // 4. Predict
    // Prepare the latest sequence (the most recent games)
    const lastSequence = dataVectors.slice(dataVectors.length - TIME_STEPS);
    inputTensor = tf.tensor3d([lastSequence]);

    predictionTensor = model.predict(inputTensor) as tftypes.Tensor;
    predictionArray = (await predictionTensor.data()) as Float32Array;
  } finally {
    // Cleanup tensors even if training or prediction throws (frees WebGL memory)
    xs.dispose();
    ys.dispose();
    inputTensor?.dispose();
    predictionTensor?.dispose();
    model.dispose();
  }

  // 5. Select Top Numbers
  const candidates = Array.from(predictionArray).map((prob, index) => ({
    number: index + 1,
    prob: prob
  }));

  // Sort by probability descending
  candidates.sort((a, b) => b.prob - a.prob);

  // Take top quantity
  const selection = candidates.slice(0, quantity).map(c => c.number);

  return selection.sort((a, b) => a - b);
};
