import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { bankTransferDetails } from "./checkout";
import { getStoreBankDetails } from "./database.server";

const bankDetailsSchema = z.object({
  bankName: z.string().trim().min(1).max(80),
  accountName: z.string().trim().min(1).max(120),
  accountNumber: z.string().trim().min(1).max(30),
});

export const loadStoreBankDetails = createServerFn({ method: "GET" }).handler(async () => {
  if (!process.env["DATABASE_URL"]) return bankTransferDetails;
  try {
    return bankDetailsSchema.parse(await getStoreBankDetails());
  } catch (error) {
    console.error("Could not load store bank details; using defaults.", error);
    return bankTransferDetails;
  }
});
