import { describe, it, expect, vi } from 'vitest';
import { SentenceChunker } from './SentenceChunker';

describe('SentenceChunker', () => {
  it('should chunk basic sentences correctly', () => {
    const onSentence = vi.fn();
    const chunker = new SentenceChunker(onSentence);
    
    chunker.push('Hello world. ');
    chunker.push('How are you? ');
    chunker.push('I am fine!');
    chunker.flush();
    
    expect(onSentence).toHaveBeenCalledTimes(3);
    expect(onSentence).toHaveBeenNthCalledWith(1, 'Hello world.');
    expect(onSentence).toHaveBeenNthCalledWith(2, 'How are you?');
    expect(onSentence).toHaveBeenNthCalledWith(3, 'I am fine!');
  });

  it('should not split on ellipses', () => {
    const onSentence = vi.fn();
    const chunker = new SentenceChunker(onSentence);
    
    chunker.push('Wait a minute... ');
    chunker.push('is it working?');
    chunker.flush();
    
    expect(onSentence).toHaveBeenCalledTimes(2);
    expect(onSentence).toHaveBeenNthCalledWith(1, 'Wait a minute...');
    expect(onSentence).toHaveBeenNthCalledWith(2, 'is it working?');
  });

  it('should not split on common abbreviations like Mr. or Dr.', () => {
    const onSentence = vi.fn();
    const chunker = new SentenceChunker(onSentence);
    
    chunker.push('I saw Dr. Smith yesterday. ');
    chunker.push('Mr. Jones was there too.');
    chunker.flush();
    
    expect(onSentence).toHaveBeenCalledTimes(2);
    expect(onSentence).toHaveBeenNthCalledWith(1, 'I saw Dr. Smith yesterday.');
    expect(onSentence).toHaveBeenNthCalledWith(2, 'Mr. Jones was there too.');
  });

  it('should not split on decimal numbers', () => {
    const onSentence = vi.fn();
    const chunker = new SentenceChunker(onSentence);
    
    chunker.push('The version is 3.14 today. ');
    chunker.push('It cost $5.99 in total.');
    chunker.flush();
    
    expect(onSentence).toHaveBeenCalledTimes(2);
    expect(onSentence).toHaveBeenNthCalledWith(1, 'The version is 3.14 today.');
    expect(onSentence).toHaveBeenNthCalledWith(2, 'It cost $5.99 in total.');
  });
  
  it('should split on newlines', () => {
    const onSentence = vi.fn();
    const chunker = new SentenceChunker(onSentence);
    
    chunker.push('First line\n');
    chunker.push('Second line\n');
    chunker.flush();
    
    expect(onSentence).toHaveBeenCalledTimes(2);
    expect(onSentence).toHaveBeenNthCalledWith(1, 'First line');
    expect(onSentence).toHaveBeenNthCalledWith(2, 'Second line');
  });
});
