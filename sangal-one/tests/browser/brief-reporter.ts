import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

const COLOR_CODES = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
const MAX_MESSAGE_LINES = 6;

/** Prints one line if all tests pass, otherwise only the failures. Measured values follow after the result. */
export default class BriefReporter implements Reporter {
  readonly #failures: string[] = [];
  readonly #measurements: string[] = [];
  #passed = 0;
  readonly #startedAt = Date.now();

  onTestEnd(test: TestCase, result: TestResult): void {
    const title = test.titlePath().filter(Boolean).slice(0, 1).concat(test.title).join(' · ');
    if (result.status === 'passed') this.#passed++;
    else if (result.status !== 'skipped') this.#failures.push(`✗ ${title}\n${shortMessage(result)}`);
    for (const note of test.annotations)
      if (note.type === 'measured') this.#measurements.push(`  ${title}: ${note.description ?? ''}`);
  }

  onError(error: { message?: string }): void {
    this.#failures.push(`✗ ${error.message ?? 'unknown error'}`);
  }

  onEnd(result: FullResult): void {
    const seconds = Math.round((Date.now() - this.#startedAt) / 1000);
    for (const failure of this.#failures) console.log(failure);
    if (this.#measurements.length) console.log(this.#measurements.join('\n'));
    const isGood = result.status === 'passed' && this.#failures.length === 0;
    console.log(
      `${isGood ? 'PASSED' : 'FAILED'}: ${this.#passed} passed, ${this.#failures.length} failed, ${seconds} s` +
        (isGood ? '' : ' (details: test-results/)'),
    );
  }
}

function shortMessage(result: TestResult): string {
  const message = (result.error?.message ?? result.status).replace(COLOR_CODES, '');
  return message
    .split('\n')
    .filter((line) => line.trim())
    .slice(0, MAX_MESSAGE_LINES)
    .map((line) => `    ${line.trim().slice(0, 200)}`)
    .join('\n');
}
