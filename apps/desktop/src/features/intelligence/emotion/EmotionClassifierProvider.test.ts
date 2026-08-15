import { describe, expect, it, beforeEach } from 'vitest';
import { CancellationSource } from '@ai-companion/core';
import { EmotionClassifierProvider } from './EmotionClassifierProvider';

describe('EmotionClassifierProvider', () => {
  let provider: EmotionClassifierProvider;

  beforeEach(() => {
    provider = new EmotionClassifierProvider();
  });

  it('classifies neutral text by default', async () => {
    const result = await provider.classify('Hello, how are you doing today?');
    expect(result).toEqual({
      emotion: 'neutral',
      confidence: 0.85,
      intensity: 0.75,
    });
  });

  it('classifies happy emotions correctly', async () => {
    const happyTexts = [
      'I feel happy today!',
      'That is glad news',
      'This is a great day',
      'Filled with joy',
      'I am SO HAPPY!',
    ];

    for (const text of happyTexts) {
      const result = await provider.classify(text);
      expect(result.emotion).toBe('happy');
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.intensity).toBeGreaterThan(0);
    }
  });

  it('classifies sad emotions correctly', async () => {
    const sadTexts = [
      'I am feeling sad',
      'Don’t cry over it',
      'Feeling really down today',
      'Feeling very depressed',
    ];

    for (const text of sadTexts) {
      const result = await provider.classify(text);
      expect(result.emotion).toBe('sad');
    }
  });

  it('classifies angry emotions correctly', async () => {
    const angryTexts = [
      'Why are you so angry?',
      'I am really mad about this',
      'That is so annoyed',
      'I hate when this happens',
    ];

    for (const text of angryTexts) {
      const result = await provider.classify(text);
      expect(result.emotion).toBe('angry');
    }
  });

  it('classifies fear emotions correctly', async () => {
    const fearTexts = [
      'I am scared of the dark',
      'I feel fear',
      'That was terrified experience',
    ];

    for (const text of fearTexts) {
      const result = await provider.classify(text);
      expect(result.emotion).toBe('fear');
    }
  });

  it('classifies surprise emotions correctly', async () => {
    const surpriseTexts = [
      'Wow that was unexpected!',
      'What a nice surprise',
      'I am in shock',
    ];

    for (const text of surpriseTexts) {
      const result = await provider.classify(text);
      expect(result.emotion).toBe('surprise');
    }
  });

  it('rejects with Cancelled error when cancelled before completion', async () => {
    const cancelSource = new CancellationSource();
    const classifyPromise = provider.classify('I am happy', cancelSource.token);

    // Cancel while in-flight
    cancelSource.cancel('User barge-in');

    await expect(classifyPromise).rejects.toThrow('Cancelled');
  });

  it('rejects immediately when passed an already cancelled token', async () => {
    const cancelSource = new CancellationSource();
    cancelSource.cancel('Already cancelled');

    const classifyPromise = provider.classify('I am sad', cancelSource.token);
    await expect(classifyPromise).rejects.toThrow('Cancelled');
  });
});
