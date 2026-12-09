import type { Reporter, TestModule } from "vitest/node";

export type SelectedTestStatus = {
	mode: "run" | "only" | "skip" | "todo";
	state: string;
};

export function selectedTestsRejection(
	tests: SelectedTestStatus[],
): "empty" | "focused" | "skipped" | null {
	if (tests.length === 0) return "empty";
	if (tests.some((test) => test.mode === "only")) return "focused";
	if (
		tests.some((test) => test.mode === "skip" || test.mode === "todo" || test.state === "skipped")
	)
		return "skipped";
	return null;
}

export default class RequireSelectedTests implements Reporter {
	onTestRunEnd(testModules: ReadonlyArray<TestModule>) {
		const tests: SelectedTestStatus[] = [];
		for (const testModule of testModules) {
			for (const testCase of testModule.children.allTests()) {
				tests.push({ mode: testCase.options.mode, state: testCase.result().state });
			}
		}
		const rejection = selectedTestsRejection(tests);
		if (rejection) {
			throw new Error(`required selected tests rejected: ${rejection}`);
		}
	}
}
