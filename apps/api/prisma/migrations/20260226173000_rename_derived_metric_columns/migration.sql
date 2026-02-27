ALTER TABLE "bills"
  RENAME COLUMN "energy_compensated_kwh" TO "compensated_energy_kwh";

ALTER TABLE "bills"
  RENAME COLUMN "total_value_without_gd" TO "total_amount_without_gd_brl";

ALTER TABLE "bills"
  RENAME COLUMN "gd_savings" TO "gd_savings_brl";
