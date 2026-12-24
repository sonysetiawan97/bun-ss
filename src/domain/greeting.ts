export class EmptyNameError extends Error {
  constructor() {
    super("Name must not be empty");
  }
}

export function createGreeting(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) throw new EmptyNameError();
  return `Hello, ${trimmed}!`;
}
