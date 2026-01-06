#!/bin/bash

set -e

echo "Building jwt-cli binaries..."

# Create dist directory
mkdir -p dist

# Build for different platforms
echo "Building for macOS (arm64)..."
bun build jwt.ts --compile --target=bun-darwin-arm64 --outfile dist/jwt-darwin-arm64

echo "Building for macOS (x64)..."
bun build jwt.ts --compile --target=bun-darwin-x64 --outfile dist/jwt-darwin-x64

echo "Building for Linux (x64)..."
bun build jwt.ts --compile --target=bun-linux-x64 --outfile dist/jwt-linux-x64

echo "Building for Linux (arm64)..."
bun build jwt.ts --compile --target=bun-linux-arm64 --outfile dist/jwt-linux-arm64

echo "Building for Windows (x64)..."
bun build jwt.ts --compile --target=bun-windows-x64 --outfile dist/jwt-windows-x64.exe

echo ""
echo "Build complete! Binaries are in the dist/ directory:"
ls -lh dist/
