// 정답 목록을 화면 코드에 그대로 두지 않으려고 줄마다 번호로 뒤섞는다.
// 가볍게 숨기기다(그냥 열어 봐서는 안 보이고, 작정하고 풀면 풀린다).

function keystream(i: number): () => number {
  let a = (Math.imul(i + 1, 0x9e3779b1) ^ 0x5a3c96e1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) & 0xff;
  };
}

function mix(bytes: Uint8Array, i: number): Uint8Array {
  const next = keystream(i);
  return bytes.map((b) => b ^ next());
}

export function pack(text: string, i: number): string {
  return btoa(String.fromCharCode(...mix(new TextEncoder().encode(text), i)));
}

export function unpack(code: string, i: number): string {
  return new TextDecoder().decode(mix(Uint8Array.from(atob(code), (c) => c.charCodeAt(0)), i));
}
