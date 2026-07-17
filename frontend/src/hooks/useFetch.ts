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
  retryForMs?: number;
  initialRetryDelayMs?: number;
  onRetry?: () => void;
};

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
        const data = await request(controller.signal, ...arguments_);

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
  }, [initialRetryDelayMs, onRetry, request, retryForMs]);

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
