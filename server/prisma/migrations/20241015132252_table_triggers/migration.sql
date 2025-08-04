-- First, create the versioning function
-- Drop the old function if it exists, to ensure a clean replacement.
DROP FUNCTION IF EXISTS versioning();

-- Create the new, generic versioning function.
CREATE OR REPLACE FUNCTION versioning()
RETURNS trigger AS $$
DECLARE
    -- Get trigger arguments
    sys_period_column text := TG_ARGV[0];
    history_table_name text := TG_ARGV[1];
    
    -- Variable to hold the row data as a JSON object
    history_record jsonb;
BEGIN
    -- It's good practice to prevent the trigger from firing recursively.
    -- This avoids infinite loops if the history table itself has triggers.
    IF pg_trigger_depth() > 1 THEN
        IF TG_OP = 'DELETE' THEN
            RETURN OLD;
        ELSE
            RETURN NEW;
        END IF;
    END IF;

    -- For UPDATE or DELETE operations, a version of the row must be saved to the history table.
    IF TG_OP = 'UPDATE' OR TG_OP = 'DELETE' THEN
        
        -- Convert the entire OLD row into a JSONB object.
        -- This is the key to making the function generic. It works for any table
        -- without needing to know the column names in advance.
        history_record := to_jsonb(OLD);

        -- Update the system period value within the JSONB object.
        -- This "closes" the effective period of the old row version by setting
        -- its upper bound to the current transaction's timestamp.
        history_record := jsonb_set(
            history_record,
            ARRAY[sys_period_column],
            to_jsonb(tstzrange(lower(OLD.sys_period), current_timestamp, '[)'))
        );

        -- Execute the INSERT into the history table.
        -- The `jsonb_populate_record` function dynamically creates a record
        -- from the JSONB object that matches the history table's structure.
        -- This is what allows the INSERT to work without a hardcoded column list.
        EXECUTE format(
            'INSERT INTO %I SELECT * FROM jsonb_populate_record(null::%I, %L)',
            history_table_name,
            history_table_name,
            history_record
        );
    END IF;

    -- For INSERT or UPDATE operations, the NEW row needs its system period set.
    -- This marks the new version of the row as being valid from the current
    -- timestamp until "infinity" (or until it's next updated/deleted).
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
        NEW.sys_period := tstzrange(current_timestamp, null, '[)');
    END IF;

    -- Return the appropriate record to allow the original operation to proceed.
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- First, create history tables for each table we want to version (if they don't exist)
DO $$ 
BEGIN
    -- User History
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'UserHistory') THEN
        CREATE TABLE "UserHistory" (LIKE "User" INCLUDING ALL);
        ALTER TABLE "UserHistory" ADD COLUMN sys_period tstzrange NOT NULL;
        ALTER TABLE "UserHistory" ADD CONSTRAINT "UserHistory_excl" EXCLUDE USING GIST (id WITH =, sys_period WITH &&);
    END IF;

    -- ClientCompany History
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'ClientCompanyHistory') THEN
        CREATE TABLE "ClientCompanyHistory" (LIKE "ClientCompany" INCLUDING ALL);
        ALTER TABLE "ClientCompanyHistory" ADD COLUMN sys_period tstzrange NOT NULL;
        ALTER TABLE "ClientCompanyHistory" ADD CONSTRAINT "ClientCompanyHistory_excl" EXCLUDE USING GIST (id WITH =, sys_period WITH &&);
    END IF;

    -- Department History
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'DepartmentHistory') THEN
        CREATE TABLE "DepartmentHistory" (LIKE "Department" INCLUDING ALL);
        ALTER TABLE "DepartmentHistory" ADD COLUMN sys_period tstzrange NOT NULL;
        ALTER TABLE "DepartmentHistory" ADD CONSTRAINT "DepartmentHistory_excl" EXCLUDE USING GIST (id WITH =, sys_period WITH &&);
    END IF;

    -- File History
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'FileHistory') THEN
        CREATE TABLE "FileHistory" (LIKE "File" INCLUDING ALL);
        ALTER TABLE "FileHistory" ADD COLUMN sys_period tstzrange NOT NULL;
        ALTER TABLE "FileHistory" ADD CONSTRAINT "FileHistory_excl" EXCLUDE USING GIST (id WITH =, sys_period WITH &&);
    END IF;

    -- Location History
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'LocationHistory') THEN
        CREATE TABLE "LocationHistory" (LIKE "Location" INCLUDING ALL);
        ALTER TABLE "LocationHistory" ADD COLUMN sys_period tstzrange NOT NULL;
        ALTER TABLE "LocationHistory" ADD CONSTRAINT "LocationHistory_excl" EXCLUDE USING GIST (id WITH =, sys_period WITH &&);
    END IF;

    -- LocationNeighbours History
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'LocationNeighboursHistory') THEN
        CREATE TABLE "LocationNeighboursHistory" (LIKE "LocationNeighbours" INCLUDING ALL);
        ALTER TABLE "LocationNeighboursHistory" ADD COLUMN sys_period tstzrange NOT NULL;
        ALTER TABLE "LocationNeighboursHistory" ADD CONSTRAINT "LocationNeighboursHistory_excl" EXCLUDE USING GIST (id WITH =, sys_period WITH &&);
    END IF;

    -- Pallet History
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'PalletHistory') THEN
        CREATE TABLE "PalletHistory" (LIKE "Pallet" INCLUDING ALL);
        ALTER TABLE "PalletHistory" ADD COLUMN sys_period tstzrange NOT NULL;
        ALTER TABLE "PalletHistory" ADD CONSTRAINT "PalletHistory_excl" EXCLUDE USING GIST (id WITH =, sys_period WITH &&);
    END IF;

    -- StorageObject History
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'StorageObjectHistory') THEN
        CREATE TABLE "StorageObjectHistory" (LIKE "StorageObject" INCLUDING ALL);
        ALTER TABLE "StorageObjectHistory" ADD COLUMN sys_period tstzrange NOT NULL;
        ALTER TABLE "StorageObjectHistory" ADD CONSTRAINT "StorageObjectHistory_excl" EXCLUDE USING GIST (id WITH =, sys_period WITH &&);
    END IF;

    -- StorageObjectType History
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'StorageObjectTypeHistory') THEN
        CREATE TABLE "StorageObjectTypeHistory" (LIKE "StorageObjectType" INCLUDING ALL);
        ALTER TABLE "StorageObjectTypeHistory" ADD COLUMN sys_period tstzrange NOT NULL;
        ALTER TABLE "StorageObjectTypeHistory" ADD CONSTRAINT "StorageObjectTypeHistory_excl" EXCLUDE USING GIST (id WITH =, sys_period WITH &&);
    END IF;

    -- Warehouse History
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'WarehouseHistory') THEN
        CREATE TABLE "WarehouseHistory" (LIKE "Warehouse" INCLUDING ALL);
        ALTER TABLE "WarehouseHistory" ADD COLUMN sys_period tstzrange NOT NULL;
        ALTER TABLE "WarehouseHistory" ADD CONSTRAINT "WarehouseHistory_excl" EXCLUDE USING GIST (id WITH =, sys_period WITH &&);
    END IF;
END $$;

-- Add system period column to main tables if they don't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'User' AND column_name = 'sys_period') THEN
        ALTER TABLE "User" ADD COLUMN sys_period tstzrange NOT NULL DEFAULT tstzrange(current_timestamp, null);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ClientCompany' AND column_name = 'sys_period') THEN
        ALTER TABLE "ClientCompany" ADD COLUMN sys_period tstzrange NOT NULL DEFAULT tstzrange(current_timestamp, null);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Department' AND column_name = 'sys_period') THEN
        ALTER TABLE "Department" ADD COLUMN sys_period tstzrange NOT NULL DEFAULT tstzrange(current_timestamp, null);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'File' AND column_name = 'sys_period') THEN
        ALTER TABLE "File" ADD COLUMN sys_period tstzrange NOT NULL DEFAULT tstzrange(current_timestamp, null);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Location' AND column_name = 'sys_period') THEN
        ALTER TABLE "Location" ADD COLUMN sys_period tstzrange NOT NULL DEFAULT tstzrange(current_timestamp, null);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'LocationNeighbours' AND column_name = 'sys_period') THEN
        ALTER TABLE "LocationNeighbours" ADD COLUMN sys_period tstzrange NOT NULL DEFAULT tstzrange(current_timestamp, null);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Pallet' AND column_name = 'sys_period') THEN
        ALTER TABLE "Pallet" ADD COLUMN sys_period tstzrange NOT NULL DEFAULT tstzrange(current_timestamp, null);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'StorageObject' AND column_name = 'sys_period') THEN
        ALTER TABLE "StorageObject" ADD COLUMN sys_period tstzrange NOT NULL DEFAULT tstzrange(current_timestamp, null);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'StorageObjectType' AND column_name = 'sys_period') THEN
        ALTER TABLE "StorageObjectType" ADD COLUMN sys_period tstzrange NOT NULL DEFAULT tstzrange(current_timestamp, null);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Warehouse' AND column_name = 'sys_period') THEN
        ALTER TABLE "Warehouse" ADD COLUMN sys_period tstzrange NOT NULL DEFAULT tstzrange(current_timestamp, null);
    END IF;
END $$;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS versioning_trigger ON "User";
DROP TRIGGER IF EXISTS versioning_trigger ON "ClientCompany";
DROP TRIGGER IF EXISTS versioning_trigger ON "Department";
DROP TRIGGER IF EXISTS versioning_trigger ON "File";
DROP TRIGGER IF EXISTS versioning_trigger ON "Location";
DROP TRIGGER IF EXISTS versioning_trigger ON "LocationNeighbours";
DROP TRIGGER IF EXISTS versioning_trigger ON "Pallet";
DROP TRIGGER IF EXISTS versioning_trigger ON "StorageObject";
DROP TRIGGER IF EXISTS versioning_trigger ON "StorageObjectType";
DROP TRIGGER IF EXISTS versioning_trigger ON "Warehouse";

-- Create triggers for each table
CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "User"
FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'UserHistory');

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "ClientCompany"
FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'ClientCompanyHistory');

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "Department"
FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'DepartmentHistory');

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "File"
FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'FileHistory');

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "Location"
FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'LocationHistory');

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "LocationNeighbours"
FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'LocationNeighboursHistory');

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "Pallet"
FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'PalletHistory');

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "StorageObject"
FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'StorageObjectHistory');

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "StorageObjectType"
FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'StorageObjectTypeHistory');

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "Warehouse"
FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'WarehouseHistory');

