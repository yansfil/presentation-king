/** User-input errors: the client did something invalid — answer 4xx, not 500. */
export class UserInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserInputError';
  }
}
