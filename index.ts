import { greet } from "./src/application/greet";
import { consoleOutput } from "./src/infrastructure/console-output";

greet("World", consoleOutput);
