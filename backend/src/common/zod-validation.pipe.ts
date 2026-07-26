import { BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import { ZodSchema } from "zod";

// Validates the incoming request body against a Zod schema (BR-AUTH-13).
// Usage: @Body(new ZodValidationPipe(registrationSchema)) body: RegistrationInput
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown) {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const { fieldErrors, formErrors } = result.error.flatten();
      throw new BadRequestException({
        message: "Validation failed",
        errors: fieldErrors,
        formErrors,
      });
    }
    return result.data;
  }
}
