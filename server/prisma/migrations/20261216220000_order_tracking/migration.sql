ALTER TYPE "OrderStatus" ADD VALUE 'PROCESSING';
ALTER TYPE "OrderStatus" ADD VALUE 'QUALITY_CHECK';

ALTER TABLE "Order"
    ADD COLUMN "idempotencyKey" TEXT,
    ADD COLUMN "estimatedDeliveryDate" TIMESTAMP(3);

CREATE UNIQUE INDEX "Order_userId_idempotencyKey_key"
    ON "Order"("userId", "idempotencyKey");
