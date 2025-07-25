CREATE OR REPLACE FUNCTION versioning()
RETURNS trigger AS $$
DECLARE
    history_row RECORD;
    history_query text;
    sys_period_column text;
    history_table_name text;
BEGIN
    -- Skip if we're in a recursive trigger call
    IF pg_trigger_depth() > 1 THEN
        IF TG_OP = 'DELETE' THEN
            RETURN OLD;
        ELSE
            RETURN NEW;
        END IF;
    END IF;

    -- Get parameters from TG_ARGV
    sys_period_column := TG_ARGV[0];
    history_table_name := TG_ARGV[1];

    IF TG_OP = 'UPDATE' OR TG_OP = 'DELETE' THEN
        -- Insert the old version into history
        EXECUTE format(
            'INSERT INTO %I (id, username, password, email, role, "companyId", "order", "createdAt", "isUserActive", %I) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, tstzrange(lower($10), current_timestamp))',
            history_table_name, sys_period_column)
        USING OLD.id, OLD.username, OLD.password, OLD.email, OLD.role, OLD."companyId", OLD."order", OLD."createdAt", OLD."isUserActive", OLD.sys_period;
    END IF;

    IF TG_OP = 'INSERT' THEN
        -- For new rows, set the system period start time to current timestamp
        NEW.sys_period := tstzrange(current_timestamp, null);
    END IF;

    IF TG_OP = 'UPDATE' THEN
        -- For updated rows, close the old period and start a new one
        NEW.sys_period := tstzrange(current_timestamp, null);
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;