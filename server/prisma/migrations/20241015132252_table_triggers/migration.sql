-- This is an empty migration.
CREATE EXTENSION IF NOT EXISTS temporal_tables;


CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "User"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"UserHistory"',
                                          true);

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "ClientCompany"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"ClientCompanyHistory"',
                                          true);


CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "Department"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"DepartmentHistory"',
                                          true);

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "File"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"FileHistory"',
                                          true);

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "Location"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"LocationHistory"',
                                          true);

CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "LocationNeighbours"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"LocationNeighboursHistory"',
                                          true);


CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "Pallet"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"PalletHistory"',
                                          true);


CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "StorageObject"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"StorageObjectHistory"',
                                          true);


CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "StorageObjectType"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"StorageObjectTypeHistory"',
                                          true);


CREATE TRIGGER versioning_trigger
BEFORE INSERT OR UPDATE OR DELETE ON "Warehouse"
FOR EACH ROW EXECUTE PROCEDURE versioning('sys_period',
                                          '"WarehouseHistory"',
                                          true);

