/** `ms` 안에 끝나지 않으면 `undefined`로 끝난다. 원래 작업은 취소하지 않는다(필요하면 호출자가 `AbortController`로 끊는다). */
export async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
