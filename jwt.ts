#!/usr/bin/env bun

const VERSION = "1.0.0";
const REPO_URL = "https://github.com/bsreeram08/jwt-cli";

const COLORS = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
};

function decodeBase64Url(str: string): string {
  // Replace URL-safe characters with standard base64 characters
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  // Add padding if necessary
  const padding = base64.length % 4;
  if (padding) {
    base64 += "=".repeat(4 - padding);
  }
  return atob(base64);
}

function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  return date.toLocaleString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });
}

function getRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = timestamp * 1000 - now;
  const absDiff = Math.abs(diff);

  const seconds = Math.floor(absDiff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  let relative: string;
  if (days > 0) {
    relative = `${days} day${days > 1 ? "s" : ""}`;
  } else if (hours > 0) {
    relative = `${hours} hour${hours > 1 ? "s" : ""}`;
  } else if (minutes > 0) {
    relative = `${minutes} minute${minutes > 1 ? "s" : ""}`;
  } else {
    relative = `${seconds} second${seconds > 1 ? "s" : ""}`;
  }

  return diff > 0 ? `in ${relative}` : `${relative} ago`;
}

function colorizeJson(obj: Record<string, unknown>, indent = 2): string {
  const lines: string[] = [];

  function processValue(value: unknown, currentIndent: number): string {
    const pad = " ".repeat(currentIndent);

    if (value === null) {
      return `${COLORS.dim}null${COLORS.reset}`;
    }

    if (typeof value === "string") {
      return `${COLORS.green}"${value}"${COLORS.reset}`;
    }

    if (typeof value === "number") {
      return `${COLORS.yellow}${value}${COLORS.reset}`;
    }

    if (typeof value === "boolean") {
      return `${COLORS.magenta}${value}${COLORS.reset}`;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) return "[]";
      const items = value.map((v) => processValue(v, currentIndent + indent));
      return `[\n${pad}  ${items.join(`,\n${pad}  `)}\n${pad}]`;
    }

    if (typeof value === "object") {
      const entries = Object.entries(value as Record<string, unknown>);
      if (entries.length === 0) return "{}";

      const props = entries.map(([k, v]) => {
        const processedValue = processValue(v, currentIndent + indent);
        return `${pad}  ${COLORS.cyan}"${k}"${COLORS.reset}: ${processedValue}`;
      });

      return `{\n${props.join(",\n")}\n${pad}}`;
    }

    return String(value);
  }

  return processValue(obj, 0);
}

function decodeJwt(token: string) {
  const parts = token.split(".");

  if (parts.length !== 3) {
    console.error(
      `${COLORS.red}Error: Invalid JWT format. Expected 3 parts separated by dots.${COLORS.reset}`
    );
    process.exit(1);
  }

  const [headerB64, payloadB64, signature] = parts;

  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;

  try {
    header = JSON.parse(decodeBase64Url(headerB64));
  } catch {
    console.error(
      `${COLORS.red}Error: Failed to decode JWT header${COLORS.reset}`
    );
    process.exit(1);
  }

  try {
    payload = JSON.parse(decodeBase64Url(payloadB64));
  } catch {
    console.error(
      `${COLORS.red}Error: Failed to decode JWT payload${COLORS.reset}`
    );
    process.exit(1);
  }

  // Print header
  console.log(`\n${COLORS.bright}${COLORS.blue}━━━ Header ━━━${COLORS.reset}`);
  console.log(colorizeJson(header));

  // Print payload with timestamp annotations
  console.log(
    `\n${COLORS.bright}${COLORS.blue}━━━ Payload ━━━${COLORS.reset}`
  );

  // Create annotated payload
  const annotatedPayload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if ((key === "iat" || key === "exp" || key === "nbf") && typeof value === "number") {
      annotatedPayload[key] = value;
    } else {
      annotatedPayload[key] = value;
    }
  }

  console.log(colorizeJson(annotatedPayload));

  // Print timestamp details
  const timestamps: Array<{ key: string; label: string; value: number }> = [];
  if (typeof payload.iat === "number") {
    timestamps.push({ key: "iat", label: "Issued At", value: payload.iat });
  }
  if (typeof payload.nbf === "number") {
    timestamps.push({ key: "nbf", label: "Not Before", value: payload.nbf });
  }
  if (typeof payload.exp === "number") {
    timestamps.push({ key: "exp", label: "Expires At", value: payload.exp });
  }

  if (timestamps.length > 0) {
    console.log(
      `\n${COLORS.bright}${COLORS.blue}━━━ Timestamps ━━━${COLORS.reset}`
    );
    for (const ts of timestamps) {
      const formatted = formatTimestamp(ts.value);
      const relative = getRelativeTime(ts.value);
      console.log(
        `${COLORS.cyan}${ts.label} (${ts.key})${COLORS.reset}: ${formatted} ${COLORS.dim}(${relative})${COLORS.reset}`
      );
    }
  }

  // Token validity check
  console.log(`\n${COLORS.bright}${COLORS.blue}━━━ Status ━━━${COLORS.reset}`);

  const now = Math.floor(Date.now() / 1000);
  let isValid = true;
  const issues: string[] = [];

  if (typeof payload.exp === "number" && now > payload.exp) {
    isValid = false;
    issues.push("Token has expired");
  }

  if (typeof payload.nbf === "number" && now < payload.nbf) {
    isValid = false;
    issues.push("Token is not yet valid (nbf)");
  }

  if (isValid) {
    console.log(`${COLORS.green}✓ Token is valid (time-based)${COLORS.reset}`);
    if (typeof payload.exp === "number") {
      const remaining = payload.exp - now;
      const days = Math.floor(remaining / 86400);
      const hours = Math.floor((remaining % 86400) / 3600);
      const minutes = Math.floor((remaining % 3600) / 60);
      console.log(
        `${COLORS.dim}  Expires in: ${days}d ${hours}h ${minutes}m${COLORS.reset}`
      );
    }
  } else {
    console.log(`${COLORS.red}✗ Token is invalid${COLORS.reset}`);
    for (const issue of issues) {
      console.log(`${COLORS.red}  - ${issue}${COLORS.reset}`);
    }
  }

  // Signature info
  console.log(
    `\n${COLORS.bright}${COLORS.blue}━━━ Signature ━━━${COLORS.reset}`
  );
  console.log(`${COLORS.cyan}Algorithm${COLORS.reset}: ${header.alg || "Unknown"}`);
  console.log(
    `${COLORS.cyan}Signature${COLORS.reset}: ${COLORS.dim}${signature.substring(0, 32)}...${COLORS.reset}`
  );
  console.log(
    `${COLORS.yellow}⚠ Signature verification requires the secret/key${COLORS.reset}`
  );

  console.log();
}

async function checkForUpdate(): Promise<void> {
  console.log(`${COLORS.dim}Checking for updates...${COLORS.reset}`);
  console.log(`\nTo update, run:`);
  console.log(`${COLORS.cyan}  curl -fsSL https://raw.githubusercontent.com/bsreeram08/jwt-cli/master/install.sh | bash${COLORS.reset}\n`);
}

function showVersion(): void {
  console.log(`jwt-cli v${VERSION}`);
}

function showHelp(): void {
  console.log(`
${COLORS.bright}JWT Decoder CLI${COLORS.reset} v${VERSION}

${COLORS.cyan}Usage:${COLORS.reset}
  jwt <token>          Decode and display JWT token
  jwt --version, -v    Show version
  jwt --help, -h       Show this help
  jwt --update         Check for updates

${COLORS.cyan}Example:${COLORS.reset}
  jwt eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U
`);
}

// Main
const arg = process.argv[2];

if (!arg) {
  showHelp();
  process.exit(0);
}

switch (arg) {
  case "--version":
  case "-v":
    showVersion();
    break;
  case "--help":
  case "-h":
    showHelp();
    break;
  case "--update":
    await checkForUpdate();
    break;
  default:
    decodeJwt(arg);
}
