// 옛 화면 막기: 빌드마다 version.json 에 빌드 번호를 쓰고, 화면을 열거나 다시 볼 때 지금 화면의 번호와 비교한다.

/** latest: 서버의 빌드 번호(못 받으면 null). tried: 이 탭에서 마지막으로 새로고침해 받으려 한 번호. */
export function shouldReload(current: string, latest: string | null, tried: string | null): boolean {
  return !!latest && latest !== current && latest !== tried;
}
