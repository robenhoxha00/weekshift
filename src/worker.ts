import { solve } from "./plan";
self.onmessage = ({ data }) => {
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
