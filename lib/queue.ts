
/**
 * A simple queue to limit concurrent asynchronous operations.
 * Useful for rate-limited APIs like Image Generation.
 */
export class AsyncQueue {
  private queue: Array<() => Promise<void>> = [];
  private activeCount = 0;
  private maxConcurrent: number;

  constructor(maxConcurrent: number = 1) {
    this.maxConcurrent = maxConcurrent;
  }

  /**
   * Add a task to the queue.
   * @param task A function that returns a Promise.
   * @returns A Promise that resolves with the task's result.
   */
  async add<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const wrapper = async () => {
        this.activeCount++;
        try {
          const result = await task();
          resolve(result);
        } catch (err) {
          reject(err);
        } finally {
          this.activeCount--;
          this.processNext();
        }
      };

      if (this.activeCount < this.maxConcurrent) {
        wrapper();
      } else {
        this.queue.push(wrapper);
      }
    });
  }

  private processNext() {
    if (this.queue.length > 0 && this.activeCount < this.maxConcurrent) {
      const nextTask = this.queue.shift();
      nextTask?.();
    }
  }
}
