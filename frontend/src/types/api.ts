/**
 * API contract derived from swagger.yaml.
 *
 * A tuple is used instead of number[] so requests with no operands are
 * rejected by TypeScript, matching the schema's minItems: 1 constraint.
 */
export type NonEmptyOperands = [number, ...number[]];

export type Operation =
  | "add"
  | "subtract"
  | "multiply"
  | "divide"
  | "exponentiate"
  | "square_root"
  | "percentage";

export type CalculateRequest = {
  operation: Operation;
  operands: NonEmptyOperands;
};

export type CalculateSuccessResponse = {
  success: true;
  result: number;
  error?: never;
};

export type CalculateErrorResponse = {
  success: false;
  error: string;
  result?: never;
};

/** Calculator response, discriminated by `success`. */
export type CalculateResponse =
  | CalculateSuccessResponse
  | CalculateErrorResponse;

/** The health endpoint returns HTTP 200 with no response body. */
export type HealthResponse = void;
