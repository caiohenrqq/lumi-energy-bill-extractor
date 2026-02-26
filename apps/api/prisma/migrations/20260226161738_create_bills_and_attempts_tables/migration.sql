-- CreateEnum
CREATE TYPE "ProcessingStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILURE');

-- CreateEnum
CREATE TYPE "LlmAttemptStatus" AS ENUM ('SUCCESS', 'FAILURE');

-- CreateTable
CREATE TABLE "bills" (
    "id" UUID NOT NULL,
    "sha256" TEXT NOT NULL,
    "original_filename" TEXT NOT NULL,
    "file_size_bytes" BIGINT NOT NULL,
    "mime_type" TEXT,
    "storage_key" TEXT,
    "status" "ProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "customer_number" TEXT,
    "reference_month" TEXT,
    "reference_month_date" DATE,
    "extracted_json" JSONB,
    "energy_consumption_kwh" DECIMAL(14,3),
    "energy_compensated_kwh" DECIMAL(14,3),
    "total_value_without_gd" DECIMAL(14,2),
    "gd_savings" DECIMAL(14,2),
    "last_error_code" TEXT,
    "last_error_message" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "llm_attempts" (
    "id" UUID NOT NULL,
    "bill_id" UUID NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "request_id" TEXT,
    "duration_ms" INTEGER,
    "tokens_input" INTEGER,
    "tokens_output" INTEGER,
    "status" "LlmAttemptStatus" NOT NULL,
    "error_code" TEXT,
    "error_message" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "llm_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bills_sha256_key" ON "bills"("sha256");

-- CreateIndex
CREATE INDEX "bills_customer_number_idx" ON "bills"("customer_number");

-- CreateIndex
CREATE INDEX "bills_reference_month_date_idx" ON "bills"("reference_month_date");

-- CreateIndex
CREATE INDEX "bills_customer_number_reference_month_date_idx" ON "bills"("customer_number", "reference_month_date");

-- CreateIndex
CREATE INDEX "bills_created_at_idx" ON "bills"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "llm_attempts_bill_id_attempt_number_key" ON "llm_attempts"("bill_id", "attempt_number");

-- AddForeignKey
ALTER TABLE "llm_attempts" ADD CONSTRAINT "llm_attempts_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;
