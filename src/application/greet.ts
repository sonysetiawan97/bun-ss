import { createGreeting } from "../domain/greeting";

export interface GreetingResult {
  message: string;
}

export function greet(name: string): GreetingResult {
  return { message: createGreeting(name) };
}
