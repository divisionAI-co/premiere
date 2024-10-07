-- AlterTable
ALTER TABLE "User" ADD COLUMN     "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text);

-- CreateTable
CREATE TABLE "UserHistory" (
    "uniqueId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "companyId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "isUserActive" BOOLEAN NOT NULL,
    "sys_period" tstzrange NOT NULL DEFAULT tstzrange(now(), NULL::timestamp with time zone, '[]'::text),

    CONSTRAINT "UserHistory_pkey" PRIMARY KEY ("uniqueId")
);
