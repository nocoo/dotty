import { describe, expect, it } from "vitest";
import { selectedTestsRejection } from "./require-selected-tests";

describe("selectedTestsRejection", () => {
	it("rejects an empty run", () => {
		expect(selectedTestsRejection([])).toBe("empty");
	});

	it("accepts a run where every test runs and passes or fails", () => {
		expect(
			selectedTestsRejection([
				{ mode: "run", state: "passed" },
				{ mode: "run", state: "failed" },
			]),
		).toBeNull();
	});

	it("rejects a focused run", () => {
		expect(
			selectedTestsRejection([
				{ mode: "only", state: "passed" },
				{ mode: "run", state: "passed" },
			]),
		).toBe("focused");
	});

	it("rejects a skipped test", () => {
		expect(selectedTestsRejection([{ mode: "skip", state: "skipped" }])).toBe("skipped");
	});

	it("rejects a todo test", () => {
		expect(selectedTestsRejection([{ mode: "todo", state: "todo" }])).toBe("skipped");
	});

	it("rejects a test skipped dynamically via ctx.skip()", () => {
		expect(selectedTestsRejection([{ mode: "run", state: "skipped" }])).toBe("skipped");
	});

	it("prioritizes focused over skipped", () => {
		expect(
			selectedTestsRejection([
				{ mode: "only", state: "passed" },
				{ mode: "skip", state: "skipped" },
			]),
		).toBe("focused");
	});

	it("rejects when any single test is skipped among passing ones", () => {
		expect(
			selectedTestsRejection([
				{ mode: "run", state: "passed" },
				{ mode: "run", state: "passed" },
				{ mode: "run", state: "skipped" },
			]),
		).toBe("skipped");
	});
});
