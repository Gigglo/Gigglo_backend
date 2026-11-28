-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "jobs" (
    "id" INTEGER GENERATED ALWAYS AS IDENTITY,
    "title" VARCHAR(255) NOT NULL,
    "budget" INTEGER NOT NULL CHECK ("budget" > 0),

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);
