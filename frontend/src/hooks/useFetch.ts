import { useCallback, useEffect, useRef, useState } from "react";

type FetchState<TData> =
  | { status: "idle"; data?: never; error?: never }
  | { status: "loading"; data?: never; error?: never }
  | { status: "success"; data: TData; error?: never }
  | { status: "error"; data?: never; error: string };

type FetchRequest<TData, TArguments extends unknown[]> = (
  signal: AbortSignal,
  ...arguments_: TArguments
) => Promise<TData>;

type UseFetchOptions = {
  immediate?: boolean;
  attemptTimeoutMs?: number;
  retryForMs?: number;
  initialRetryDelayMs?: number;
  onRetry?: () => void;
};

async function runAttempt<TData, TArguments extends unknown[]>(
  request: FetchRequest<TData, TArguments>,
  arguments_: TArguments,
  parentSignal: AbortSignal,
  timeoutMs: number,
): Promise<TData> {
  const attemptController = new AbortController();
  const abortAttempt = () => attemptController.abort();
  parentSignal.addEventListener("abort", abortAttempt, { once: true });

  let timeoutId: number | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = window.setTimeout(() => {
      reject(new Error("Request timed out"));
      attemptController.abort();
    }, timeoutMs);
  });

  try {
    return await Promise.race([
      request(attemptController.signal, ...arguments_),
      timeout,
    ]);
  } finally {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    parentSignal.removeEventListener("abort", abortAttempt);
  }
}

function wait(delayMs: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timeout = window.setTimeout(resolve, delayMs);

    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timeout);
        resolve();
      },
      { once: true },
    );
  });
}

function getErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return "Unable to connect to the calculator service";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected network error occurred";
}

export function useFetch<TData, TArguments extends unknown[] = []>(
  request: FetchRequest<TData, TArguments>,
  {
    immediate = false,
    attemptTimeoutMs = 10_000,
    retryForMs = 0,
    initialRetryDelayMs = 250,
    onRetry,
  }: UseFetchOptions = {},
) {
  const [state, setState] = useState<FetchState<TData>>({ status: "idle" });
  const controllerRef = useRef<AbortController | null>(null);
  const lastArgumentsRef = useRef<TArguments | null>(null);

  const execute = useCallback(async (...arguments_: TArguments) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    lastArgumentsRef.current = arguments_;
    setState({ status: "loading" });

    const retryDeadline = Date.now() + retryForMs;
    let retryAttempt = 0;

    while (!controller.signal.aborted) {
      try {
        // Cap each request independently. When retries are enabled, the
        // remaining total budget also caps the current attempt.
        const remainingBudget = retryDeadline - Date.now();
        const timeoutMs =
          retryForMs > 0
            ? Math.min(attemptTimeoutMs, Math.max(1, remainingBudget))
            : attemptTimeoutMs;
        const data = await runAttempt(
          request,
          arguments_,
          controller.signal,
          timeoutMs,
        );

        if (!controller.signal.aborted) {
          setState({ status: "success", data });
          return { success: true as const, data };
        }
      } catch (error: unknown) {
        const remainingTime = retryDeadline - Date.now();

        if (controller.signal.aborted || remainingTime <= 0) {
          if (!controller.signal.aborted) {
            const message = getErrorMessage(error);
            setState({ status: "error", error: message });
            return { success: false as const, error: message };
          }
          break;
        }

        onRetry?.();
        const backoff = initialRetryDelayMs * 2 ** retryAttempt;
        await wait(Math.min(backoff, remainingTime), controller.signal);
        retryAttempt += 1;
      }
    }

    return { success: false as const, error: "Request cancelled" };
  }, [attemptTimeoutMs, initialRetryDelayMs, onRetry, request, retryForMs]);

  const retry = useCallback(() => {
    if (lastArgumentsRef.current) {
      void execute(...lastArgumentsRef.current);
    }
  }, [execute]);

  useEffect(() => {
    if (immediate) {
      void execute(...([] as unknown as TArguments));
    }
  }, [execute, immediate]);

  useEffect(
    () => () => {
      controllerRef.current?.abort();
    },
    [],
  );

  return { ...state, execute, retry };
}
