import { describe, expect, it } from "vitest";
import { classifyArc } from "../src/extract/arcClassifier.js";
import type { NormalizedEvent } from "../src/schema/submission.js";

function human(i: number, text: string): NormalizedEvent {
  return { i, role: "user", origin: "human", blocks: [{ type: "text", text }] };
}

function assistant(i: number, text: string): NormalizedEvent {
  return { i, role: "assistant", origin: "sdk", blocks: [{ type: "text", text }] };
}

describe("classifyArc", () => {
  it("does not treat a correction-worded initial prompt as a correction", () => {
    const events = [
      human(0, "Use fetch instead of axios in the client"),
      assistant(1, "Done."),
    ];
    expect(classifyArc(events)).toBeNull();
  });

  it("counts only follow-up corrections when the initial prompt is also correction-worded", () => {
    const events = [
      human(0, "Use fetch instead of axios in the client"),
      assistant(1, "Done."),
      human(2, "No, that's wrong, try again"),
      assistant(3, "Fixed."),
    ];
    const arc = classifyArc(events);
    expect(arc).not.toBeNull();
    expect(arc!.arc_type).toBe("user-correction");
    expect(arc!.correction_event_indices).toEqual([2]);
    expect(arc!.num_attempts).toBe(2);
  });

  it("returns null with no human events", () => {
    expect(classifyArc([assistant(0, "hello")])).toBeNull();
    expect(classifyArc([])).toBeNull();
  });

  it("returns null with a single neutral human event", () => {
    expect(classifyArc([human(0, "Add a login page"), assistant(1, "ok")])).toBeNull();
  });
});
