import type { GreetingOutput } from "../application/greet";

export const consoleOutput: GreetingOutput = {
  show: (message) => console.log(message),
};
