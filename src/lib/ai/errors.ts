/** An error whose message is safe and helpful to show to the person using the app. */
export class AiError extends Error {
  /** True when the provider reported a temporary overload or outage worth retrying. */
  readonly retryable: boolean;

  constructor(message: string, options: { retryable?: boolean } = {}) {
    super(message);
    this.name = "AiError";
    this.retryable = options.retryable ?? false;
  }
}

export function toFriendlyMessage(error: unknown): string {
  if (error instanceof AiError) return error.message;
  if (error instanceof TypeError) {
    return "Couldn't reach the AI service. Check your internet connection and try again.";
  }
  const detail = error instanceof Error && error.message ? ` (${error.message})` : "";
  return `Something went wrong while generating.${detail} Please try again.`;
}
