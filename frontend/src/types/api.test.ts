import { describe, expectTypeOf, it } from "vitest";
import type {
  CalculateErrorResponse,
  CalculateRequest,
  CalculateSuccessResponse,
} from "./api";

describe("API types", () => {
  it("accepts valid requests and strict responses", () => {
    const request: CalculateRequest = { operation: "add", operands: [1, 2] };
    const squareRoot: CalculateRequest = {
      operation: "square_root",
      operands: [81],
    };
    const percentage: CalculateRequest = {
      operation: "percentage",
      operands: [200, 10],
    };
    expectTypeOf(request).toMatchTypeOf<CalculateRequest>();
    expectTypeOf(squareRoot).toMatchTypeOf<CalculateRequest>();
    expectTypeOf(percentage).toMatchTypeOf<CalculateRequest>();
    expectTypeOf<CalculateSuccessResponse>().toMatchTypeOf<{
      success: true;
      result: number;
    }>();
    expectTypeOf<CalculateErrorResponse>().toMatchTypeOf<{
      success: false;
      error: string;
    }>();
  });

  it("rejects invalid compile-time shapes", () => {
    // @ts-expect-error Unknown operations are outside the Swagger contract.
    const invalidOperation: CalculateRequest = { operation: "power", operands: [2] };
    // @ts-expect-error Swagger requires at least one operand.
    const emptyOperands: CalculateRequest = { operation: "add", operands: [] };
    // @ts-expect-error Successful responses cannot contain an error.
    const mixedResponse: CalculateSuccessResponse = { success: true, result: 2, error: "no" };
    expectTypeOf(invalidOperation).toMatchTypeOf<CalculateRequest>();
    expectTypeOf(emptyOperands).toMatchTypeOf<CalculateRequest>();
    expectTypeOf(mixedResponse).toMatchTypeOf<CalculateSuccessResponse>();
  });
});
