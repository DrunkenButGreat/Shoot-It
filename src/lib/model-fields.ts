import { z } from "zod";

export const modelRoles = ["model", "fotomodel", "fotomodell"];

export function isModelRole(role: string) {
  return modelRoles.includes(role.trim().toLowerCase());
}

const measure = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      (/^[0-9]{1,3}([.,][0-9])?$/.test(value) &&
        Number(value.replace(",", ".")) > 0),
  );
const link = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return (
        ["https:", "http:"].includes(url.protocol) &&
        !url.username &&
        !url.password
      );
    } catch {
      return false;
    }
  });

export const MAX_AVAILABILITY = 30;
const period = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine(({ from, to }) => from >= "0001-01-01" && from <= to);

// Share the decimal grammar with the browser, including the upper bound.
export const DAILY_FEE_PATTERN =
  "([0-9]{1,6}([.,][0-9]{1,2})?|1000000([.,]0{1,2})?)";
const dailyFee = new RegExp(`^${DAILY_FEE_PATTERN}$`);

export function parseDailyFee(value?: string): number | null {
  return value && dailyFee.test(value) ? Number(value.replace(",", ".")) : null;
}

// All sizes are strings so regional clothing sizes and decimal commas survive editing.
export const modelFieldsSchema = z
  .object({
    height: measure,
    bust: measure,
    waist: measure,
    hips: measure,
    clothingSize: z.string().trim().max(30),
    shoeSize: z.string().trim().max(30),
    hair: z.string().trim().max(50),
    eyes: z.string().trim().max(50),
    city: z.string().trim().max(100),
    travel: z.string().trim().max(150),
    fee: z
      .string()
      .trim()
      .refine((value) => !value || parseDailyFee(value) !== null),
    availability: z.array(period).max(MAX_AVAILABILITY),
    tfp: z.enum(["", "YES", "NO", "ASK"]),
    usage: z.string().trim().max(250),
    experience: z.string().trim().max(500),
    portfolioUrl: link,
    instagramUrl: link,
  })
  .partial();

export type ModelFields = z.infer<typeof modelFieldsSchema>;

export function readModelFields(data: unknown): ModelFields | null {
  const result = modelFieldsSchema.safeParse(data);
  return result.success ? result.data : null;
}

export function hasRequiredMeasurements(
  value: ModelFields | null | undefined,
): boolean {
  return Boolean(value?.height && value.bust && value.waist && value.hips);
}
