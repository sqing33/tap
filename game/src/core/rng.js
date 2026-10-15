// 确定性随机数（LCG）——保证关卡生成可复现
export function makeRng(seed = 20261014) {
  let s = seed >>> 0;
  return function rng() {
    // Numerical Recipes LCG
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
