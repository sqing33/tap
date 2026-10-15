// test/harness.mjs —— 极简断言测试框架
let passed = 0, failed = 0; const failures = [];
export function test(name, fn) {
  try { fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { failed++; failures.push({ name, e }); console.log(`  ✗ ${name}\n      ${e && e.message}`); }
}
export async function testAsync(name, fn) {
  try { await fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { failed++; failures.push({ name, e }); console.log(`  ✗ ${name}\n      ${e && e.message}`); }
}
export function assert(cond, msg = 'assertion failed') { if (!cond) throw new Error(msg); }
export function eq(a, b, msg) { if (a !== b) throw new Error(`${msg || 'eq'}: expected ${b}, got ${a}`); }
export function summary() {
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) { process.exitCode = 1; }
  return failed === 0;
}
