---
name: JWT Decoder CLI
description: Decode and inspect JWT tokens. Header, payload, expiration. Signature verification. Free debugging tool.
tags: [jwt, decode, auth, token, security, cli, debugging]
---

# JWT Decoder CLI

Decode JWTs in your terminal.

**Header. Payload. Expiration. Signature.**

## Quick Start

```bash
npm install -g jwt-decode-cli
```

```bash
# Decode token
jwt-decode eyJhbGciOiJIUzI1NiIs...

# From clipboard
pbpaste | jwt-decode

# Verify signature
jwt-decode TOKEN --verify --secret mysecret
```

## Commands

### Decode
```bash
# Basic decode
jwt-decode "eyJhbGciOiJIUzI1NiIs..."

# Pretty output
jwt-decode TOKEN --pretty

# JSON output
jwt-decode TOKEN -o json

# Specific part only
jwt-decode TOKEN --header
jwt-decode TOKEN --payload
```

### Verify
```bash
# Verify with secret
jwt-decode TOKEN --verify --secret "my-secret"

# Verify with public key
jwt-decode TOKEN --verify --key public.pem

# Check expiration only
jwt-decode TOKEN --check-exp
```

### Analyze
```bash
# Full analysis
jwt-decode TOKEN --analyze

# Time analysis
jwt-decode TOKEN --time
```

## Example Output

```
🔐 JWT Analysis

HEADER
{
  "alg": "HS256",
  "typ": "JWT"
}

PAYLOAD
{
  "sub": "1234567890",
  "name": "John Doe",
  "iat": 1516239022,
  "exp": 1516242622
}

⏱️ TIME
  Issued: 2024-01-18 10:30:22 UTC
  Expires: 2024-01-18 11:30:22 UTC
  Status: ✓ Valid (expires in 45 minutes)

🔒 SIGNATURE
  Algorithm: HS256
  Verified: ✓ (with provided secret)
```

## Options

```bash
# Watch clipboard for tokens
jwt-decode --watch

# Compact output
jwt-decode TOKEN --compact

# Only show if expired
jwt-decode TOKEN --expired-only
```

## When to Use This

- Auth debugging
- Token inspection
- Expiration checking
- Security testing
- API development

---

**Built by [LXGIC Studios](https://lxgicstudios.com)**

🔗 [GitHub](https://github.com/lxgicstudios/jwt-decode) · [Twitter](https://x.com/lxgicstudios)
