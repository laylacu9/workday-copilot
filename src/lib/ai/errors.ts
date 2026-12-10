/** An error whose message is safe and helpful to show to the person using the app. */
export class AiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiError";
  }
}

export function toFriendlyMessage(error: unknown): string {
  if (error instanceof AiError) return error.message;
  if (error instanceof TypeError) {
    return "Couldn't reach the AI service. Check your internet connection and try again.";
  }
  return "Something went wrong while generating. Please try again.";
}
