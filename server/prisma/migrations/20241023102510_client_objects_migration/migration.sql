-- This is an empty migration.
CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "ClientStorageObject"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"ClientStorageObjectHistory"',
                                          true);