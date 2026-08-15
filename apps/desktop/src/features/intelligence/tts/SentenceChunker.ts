export class SentenceChunker {
  private buffer: string = '';
  private onSentence: (sentence: string) => void;

  constructor(onSentence: (sentence: string) => void) {
    this.onSentence = onSentence;
  }

  push(token: string) {
    this.buffer += token;
    this.process();
  }

  private process() {
    const boundaryPattern = /(?<!\b(?:Mr|Dr|Ms|Mrs|Prof|Sr|Jr|vs|etc))([.!?]+[\s]+|\n+[\s]*)/i;
    let match = this.buffer.match(boundaryPattern);
    
    while (match) {
      const splitIndex = match.index! + match[0].length;
      const chunk = this.buffer.substring(0, splitIndex).trim();
      
      if (chunk) {
        this.onSentence(chunk);
      }
      
      this.buffer = this.buffer.substring(splitIndex);
      match = this.buffer.match(boundaryPattern);
    }
  }

  flush() {
    const chunk = this.buffer.trim();
    if (chunk) {
      this.onSentence(chunk);
    }
    this.buffer = '';
  }
}
