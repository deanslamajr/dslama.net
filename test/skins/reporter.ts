import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

// Prints what the spec found, also for draft skins, whose tests always pass.
export default class FindingsReporter implements Reporter {
  private lines: string[] = [];

  onTestEnd(test: TestCase, result: TestResult): void {
    result.annotations.forEach(({ type, description }) =>
      this.lines.push(`[${type}] ${test.title}: ${description}`)
    );
  }

  onEnd(): void {
    const lines = this.lines.sort();
    console.log(`\nFindings: ${lines.length}`);
    lines.forEach(line => console.log(`  ${line}`));
  }
}
