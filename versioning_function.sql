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

-- Example of how to apply this trigger to a 'users' table.
-- Note: The history table ('users_history') must have the exact same columns
-- as the main table ('users').

-- CREATE TRIGGER users_versioning
-- BEFORE INSERT OR UPDATE OR DELETE ON users
-- FOR EACH ROW EXECUTE FUNCTION versioning('sys_period', 'users_history');