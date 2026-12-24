import { createGreeting } from "../domain/greeting";

export interface GreetingOutput {
  show(message: string): void;
}

export function greet(name: string, output: GreetingOutput): void {
  output.show(createGreeting(name));
}
