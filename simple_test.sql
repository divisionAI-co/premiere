-- Simple test to check if versioning function exists
-- Run this in your PostgreSQL database

-- Check if function exists
SELECT 
    'Function Check' as test_name,
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_name = 'versioning';

-- Check function parameters
SELECT 
    'Function Parameters' as test_name,
    parameter_name,
    parameter_mode,
    data_type
FROM information_schema.parameters 
WHERE specific_name = 'versioning'
ORDER BY ordinal_position;

-- Test if we can call the function (this will fail if it doesn't exist)
SELECT 'Function Call Test' as test_name;
-- This is just to test if the function can be referenced
SELECT versioning IS NOT NULL as function_exists; 