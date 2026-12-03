export class CaptureAttempt {
  private controller = new AbortController()

  get cancelled() { return this.controller.signal.aborted }

  releaseWith(cleanup: () => void) {
    if (this.cancelled) cleanup()
    else this.controller.signal.addEventListener('abort', cleanup, { once: true })
  }

  own(stream: MediaStream) {
    this.releaseWith(() => stream.getTracks().forEach(track => track.stop()))
    this.controller.signal.throwIfAborted()
    return stream
  }

  cancel() { this.controller.abort() }
}
