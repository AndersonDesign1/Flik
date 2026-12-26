import { expect, test } from "bun:test";
import { FEE_WORDS } from "@/lib/fee-words";

test("the fees read the way the site says them", () => {
  expect(FEE_WORDS.USD).toMatchObject({
    drops: "9% from $1,000 and 8% from $5,000",
    first: "10% + $0.50",
  });
  expect(FEE_WORDS.MOBILE).toMatchObject({
    drops: "6.5% from $1,000 and 6% from $5,000",
    first: "7%",
  });
  expect(FEE_WORDS.NGN).toEqual({
    drops: "4% from ₦1,000,000 and 3.5% from ₦5,000,000",
    first: "5% + ₦100",
    small: "just 5% under ₦2,500",
  });
});
