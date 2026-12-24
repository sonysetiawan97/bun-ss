import { greet } from "../application/greet";
import { EmptyNameError } from "../domain/greeting";

export const routes = {
  "/greetings": {
    GET: (req: Request) => {
      const name = new URL(req.url).searchParams.get("name") ?? "";
      try {
        return Response.json(greet(name));
      } catch (error) {
        if (!(error instanceof EmptyNameError)) throw error;
        return Response.json({ error: error.message }, { status: 400 });
      }
    },
  },
};
