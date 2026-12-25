-- Leave earlier castings unspecified until their owner chooses compensation.
ALTER TABLE "Casting" ADD COLUMN "budgetCents" INTEGER
    CHECK ("budgetCents" >= 0);
