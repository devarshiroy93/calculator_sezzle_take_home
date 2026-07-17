import type {
  CalculateRequest,
  CalculateResponse,
  HealthResponse,
} from "../types/api";

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function getHealth(signal: AbortSignal): Promise<HealthResponse> {
  const response = await fetch("/health", { signal });

  if (!response.ok) {
    throw new ApiError("The calculator service is unavailable", response.status);
  }
}

export async function calculate(
  signal: AbortSignal,
  request: CalculateRequest,
): Promise<CalculateResponse> {
  const response = await fetch("/api/v1/calculate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });

  const result = (await response.json()) as CalculateResponse;

  if (response.status >= 500) {
    throw new ApiError("The calculator service failed", response.status);
  }

  if (!response.ok && result.success) {
    throw new ApiError("The calculator request failed", response.status);
  }

  return result;
}
