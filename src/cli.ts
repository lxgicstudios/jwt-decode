#!/usr/bin/env node

import { decodeJwt, getJwtExpiration } from './index.js';
import { readFileSync } from 'fs';

const args = process.argv.slice(2);

const HELP = `
jwt-decode - Decode and inspect JWT tokens from the command line

USAGE:
  npx @lxgicstudios/jwt-decode <token>         Decode a JWT token
  npx @lxgicstudios/jwt-decode -                Read token from stdin
  echo $TOKEN | npx @lxgicstudios/jwt-decode   Pipe token
  npx @lxgicstudios/jwt-decode -f <file>       Read token from file

OPTIONS:
  -f, --file <path>      Read token from file
  -c, --claim <name>     Extract specific claim only
  --header               Show only header
  --payload              Show only payload
  --json                 Output as JSON
  --check                Only check if expired (exit code 1 if expired)
  -h, --help             Show this help message
  -v, --version          Show version

EXAMPLES:
  npx @lxgicstudios/jwt-decode eyJhbGciOiJIUzI1NiIs...
  npx @lxgicstudios/jwt-decode "Bearer eyJhbGci..."
  echo $AUTH_TOKEN | npx @lxgicstudios/jwt-decode
  npx @lxgicstudios/jwt-decode -c sub eyJhbGci...
  npx @lxgicstudios/jwt-decode --check $TOKEN && echo "Valid"

OUTPUT:
  Shows decoded header, payload, expiration status, and more.
  Automatically handles "Bearer " prefix.

Built by LXGIC Studios · https://github.com/lxgicstudios/jwt-decode
`;

function colorize(text: string, color: string): string {
  const colors: Record<string, string> = {
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    magenta: '\x1b[35m',
    dim: '\x1b[2m',
    bold: '\x1b[1m',
    reset: '\x1b[0m',
  };
  return `${colors[color] || ''}${text}${colors.reset}`;
}

function printError(msg: string): void {
  console.error(colorize('✗ ', 'red') + msg);
}

function printSuccess(msg: string): void {
  console.log(colorize('✓ ', 'green') + msg);
}

function printJson(obj: any, indent: number = 0): void {
  const spaces = '  '.repeat(indent);
  
  if (typeof obj !== 'object' || obj === null) {
    if (typeof obj === 'string') {
      console.log(`${spaces}${colorize(`"${obj}"`, 'green')}`);
    } else if (typeof obj === 'number') {
      console.log(`${spaces}${colorize(String(obj), 'yellow')}`);
    } else if (typeof obj === 'boolean') {
      console.log(`${spaces}${colorize(String(obj), 'magenta')}`);
    } else {
      console.log(`${spaces}${colorize(String(obj), 'dim')}`);
    }
    return;
  }
  
  const entries = Object.entries(obj);
  for (const [key, value] of entries) {
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      console.log(`${spaces}${colorize(key, 'cyan')}: {`);
      printJson(value, indent + 1);
      console.log(`${spaces}}`);
    } else if (Array.isArray(value)) {
      console.log(`${spaces}${colorize(key, 'cyan')}: [`);
      for (const item of value) {
        printJson(item, indent + 1);
      }
      console.log(`${spaces}]`);
    } else if (typeof value === 'string') {
      console.log(`${spaces}${colorize(key, 'cyan')}: ${colorize(`"${value}"`, 'green')}`);
    } else if (typeof value === 'number') {
      // Special handling for timestamps
      if ((key === 'exp' || key === 'iat' || key === 'nbf') && value > 1000000000) {
        const date = new Date(value * 1000).toISOString();
        console.log(`${spaces}${colorize(key, 'cyan')}: ${colorize(String(value), 'yellow')} ${colorize(`(${date})`, 'dim')}`);
      } else {
        console.log(`${spaces}${colorize(key, 'cyan')}: ${colorize(String(value), 'yellow')}`);
      }
    } else if (typeof value === 'boolean') {
      console.log(`${spaces}${colorize(key, 'cyan')}: ${colorize(String(value), 'magenta')}`);
    } else {
      console.log(`${spaces}${colorize(key, 'cyan')}: ${colorize(String(value), 'dim')}`);
    }
  }
}

function getArg(flags: string[]): string | undefined {
  for (const flag of flags) {
    const idx = args.indexOf(flag);
    if (idx !== -1 && args[idx + 1]) {
      return args[idx + 1];
    }
  }
  return undefined;
}

function hasFlag(flags: string[]): boolean {
  return flags.some(f => args.includes(f));
}

async function getTokenFromStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', chunk => data += chunk);
    process.stdin.on('end', () => resolve(data.trim()));
    
    // Timeout for non-TTY stdin
    if (!process.stdin.isTTY) {
      setTimeout(() => {
        if (!data) resolve('');
      }, 100);
    } else {
      resolve('');
    }
  });
}

async function main(): Promise<void> {
  if (hasFlag(['-h', '--help'])) {
    console.log(HELP);
    process.exit(0);
  }

  if (hasFlag(['-v', '--version'])) {
    console.log('1.0.0');
    process.exit(0);
  }

  let token: string = '';

  // Get token from file
  const filePath = getArg(['-f', '--file']);
  if (filePath) {
    try {
      token = readFileSync(filePath, 'utf-8').trim();
    } catch (err) {
      printError(`Failed to read file: ${filePath}`);
      process.exit(1);
    }
  }

  // Get token from stdin
  if (!token && (args.includes('-') || !process.stdin.isTTY)) {
    token = await getTokenFromStdin();
  }

  // Get token from argument
  if (!token) {
    const positional = args.find(a => !a.startsWith('-') && a.includes('.'));
    if (positional) {
      token = positional;
    }
  }

  if (!token) {
    printError('No JWT token provided');
    console.log(HELP);
    process.exit(1);
  }

  try {
    const decoded = decodeJwt(token);

    // Check only mode
    if (hasFlag(['--check'])) {
      if (decoded.isExpired) {
        printError('Token is expired');
        process.exit(1);
      } else {
        printSuccess('Token is valid');
        if (decoded.expiresIn) {
          console.log(`  Expires ${decoded.expiresIn}`);
        }
        process.exit(0);
      }
    }

    // JSON output
    if (hasFlag(['--json'])) {
      console.log(JSON.stringify({
        header: decoded.header,
        payload: decoded.payload,
        isExpired: decoded.isExpired,
        expiresIn: decoded.expiresIn,
        issuedAt: decoded.issuedAt
      }, null, 2));
      process.exit(0);
    }

    // Extract specific claim
    const claimName = getArg(['-c', '--claim']);
    if (claimName) {
      const value = decoded.payload[claimName];
      if (value === undefined) {
        printError(`Claim "${claimName}" not found in token`);
        process.exit(1);
      }
      console.log(typeof value === 'object' ? JSON.stringify(value, null, 2) : value);
      process.exit(0);
    }

    // Header only
    if (hasFlag(['--header'])) {
      printJson(decoded.header);
      process.exit(0);
    }

    // Payload only
    if (hasFlag(['--payload'])) {
      printJson(decoded.payload);
      process.exit(0);
    }

    // Full output
    console.log('');
    console.log(colorize('Header', 'bold'));
    console.log(colorize('──────', 'dim'));
    printJson(decoded.header);
    console.log('');

    console.log(colorize('Payload', 'bold'));
    console.log(colorize('───────', 'dim'));
    printJson(decoded.payload);
    console.log('');

    console.log(colorize('Status', 'bold'));
    console.log(colorize('──────', 'dim'));
    if (decoded.isExpired) {
      console.log(`  ${colorize('EXPIRED', 'red')} ${decoded.expiresIn ? colorize(`(${decoded.expiresIn})`, 'dim') : ''}`);
    } else if (decoded.expiresIn) {
      console.log(`  ${colorize('Valid', 'green')} - expires ${decoded.expiresIn}`);
    } else {
      console.log(`  ${colorize('No expiration', 'yellow')}`);
    }
    if (decoded.issuedAt) {
      console.log(`  Issued: ${colorize(decoded.issuedAt, 'dim')}`);
    }
    console.log('');

  } catch (err) {
    printError(err instanceof Error ? err.message : 'Failed to decode token');
    process.exit(1);
  }
}

main().catch(err => {
  printError(err.message || 'An unexpected error occurred');
  process.exit(1);
});
