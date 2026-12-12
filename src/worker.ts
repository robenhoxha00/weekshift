import { solve } from "./plan";
import type { Plan } from "./sample";
self.onmessage = ({ data }: MessageEvent<Plan>) => {
  try {
    self.postMessage({ solution: solve(data) });
  } catch (error) {
    self.postMessage({
      error:
        error instanceof Error
          ? error.message
          : "Unable to score this schedule.",
    });
  }
};
