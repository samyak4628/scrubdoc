import { runAllVerificationTests } from './testSuite';

const results = runAllVerificationTests();
let failed = 0;

for (const test of results) {
  const icon = test.passed ? 'PASS' : 'FAIL';
  console.log(`[${icon}] (${test.durationMs}ms) ${test.name}: ${test.detail}`);
  if (!test.passed) failed++;
}

console.log(`\nSummary: ${results.length - failed}/${results.length} tests passed.`);
if (failed > 0) {
  process.exit(1);
}
