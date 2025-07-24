-- version 1.2.0

CREATE OR REPLACE FUNCTION versioning()
RETURNS trigger AS $$
DECLARE
    history_row RECORD;
    history_query text;
    sys_period_column text;
    history_table_name text;
BEGIN
    -- Get parameters from TG_ARGV
    sys_period_column := TG_ARGV[0];
    history_table_name := TG_ARGV[1];

    IF TG_OP = 'UPDATE' OR TG_OP = 'DELETE' THEN
        -- Get the old row as a record
        history_row := OLD;
        
        -- Set the system period end time to current timestamp
        EXECUTE format('UPDATE %I SET %I = tstzrange(lower(%I), current_timestamp) WHERE id = $1',
            TG_TABLE_NAME, sys_period_column, sys_period_column)
        USING OLD.id;
        
        -- Insert the old version into history
        EXECUTE format(
            'INSERT INTO %I SELECT $1.*, tstzrange(lower($1.%I), current_timestamp)',
            history_table_name, sys_period_column)
        USING history_row;
    END IF;

    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
        -- For new/updated rows, set the system period start time to current timestamp
        EXECUTE format('UPDATE %I SET %I = tstzrange(current_timestamp, null) WHERE id = $1',
            TG_TABLE_NAME, sys_period_column)
        USING NEW.id;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;
