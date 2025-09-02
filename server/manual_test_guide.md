# Manual Testing Guide for Country Blocking

## Test 1: Russian IP (Should be BLOCKED)
```bash
curl -X POST http://localhost:3000/api/authenticate \
  -H "Content-Type: application/json" \
  -H "X-Forwarded-For: 31.13.31.13" \
  -d '{"username":"test@example.com","password":"testpass"}'
```
**Expected Result**: `403 Forbidden` with `COUNTRY_BLOCKED` error

## Test 2: US IP (Should be ALLOWED)
```bash
curl -X POST http://localhost:3000/api/authenticate \
  -H "Content-Type: application/json" \
  -H "X-Forwarded-For: 8.8.8.8" \
  -d '{"username":"test@example.com","password":"testpass"}'
```
**Expected Result**: `400 Bad Request` (authentication error - means country blocking passed)

## Test 3: Russian IP with Bypass Token (Should be ALLOWED)
```bash
curl -X POST http://localhost:3000/api/authenticate \
  -H "Content-Type: application/json" \
  -H "X-Forwarded-For: 31.13.31.13" \
  -H "bypass_token: true" \
  -d '{"username":"test@example.com","password":"testpass"}'
```
**Expected Result**: `400 Bad Request` (bypass worked, reached auth)

## Test 4: Root Endpoint (Should show country blocking)
```bash
curl -H "X-Forwarded-For: 31.13.31.13" http://localhost:3000/
```
**Expected Result**: `403 Forbidden` with `COUNTRY_BLOCKED` error

## Other Blocked Countries to Test:
- **Vietnam**: `103.1.1.1`
- **Pakistan**: `110.1.1.1` 
- **Syria**: `5.1.1.1`
- **Mongolia**: `202.1.1.1`

## PowerShell Commands:
```powershell
# Russian IP (blocked)
Invoke-RestMethod -Uri "http://localhost:3000/api/authenticate" -Method POST -Headers @{"X-Forwarded-For"="31.13.31.13"} -Body '{"username":"test","password":"test"}' -ContentType "application/json"

# US IP (allowed)
Invoke-RestMethod -Uri "http://localhost:3000/api/authenticate" -Method POST -Headers @{"X-Forwarded-For"="8.8.8.8"} -Body '{"username":"test","password":"test"}' -ContentType "application/json"
```
