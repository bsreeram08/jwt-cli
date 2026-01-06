#!/bin/bash

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration - UPDATE THESE WITH YOUR ACTUAL VALUES
REPO="sreeram/jwt-cli"  # GitHub username/repo
INSTALL_DIR="/usr/local/bin"
BINARY_NAME="jwt"

echo -e "${CYAN}JWT CLI Installer${NC}"
echo ""

# Detect OS and architecture
detect_platform() {
    local os arch

    case "$(uname -s)" in
        Darwin*)
            os="darwin"
            ;;
        Linux*)
            os="linux"
            ;;
        MINGW*|MSYS*|CYGWIN*)
            os="windows"
            ;;
        *)
            echo -e "${RED}Unsupported operating system: $(uname -s)${NC}"
            exit 1
            ;;
    esac

    case "$(uname -m)" in
        x86_64|amd64)
            arch="x64"
            ;;
        arm64|aarch64)
            arch="arm64"
            ;;
        *)
            echo -e "${RED}Unsupported architecture: $(uname -m)${NC}"
            exit 1
            ;;
    esac

    echo "${os}-${arch}"
}

PLATFORM=$(detect_platform)
echo -e "Detected platform: ${GREEN}${PLATFORM}${NC}"

# Determine binary name
if [[ "$PLATFORM" == *"windows"* ]]; then
    BINARY_FILE="jwt-${PLATFORM}.exe"
    INSTALL_NAME="${BINARY_NAME}.exe"
else
    BINARY_FILE="jwt-${PLATFORM}"
    INSTALL_NAME="${BINARY_NAME}"
fi

# GitHub release download URL
DOWNLOAD_URL="https://github.com/${REPO}/releases/latest/download/${BINARY_FILE}"

echo -e "Downloading from: ${CYAN}${DOWNLOAD_URL}${NC}"

# Create temp directory
TMP_DIR=$(mktemp -d)
trap "rm -rf $TMP_DIR" EXIT

# Download binary
if command -v curl &> /dev/null; then
    curl -fsSL "$DOWNLOAD_URL" -o "$TMP_DIR/$BINARY_FILE" || {
        echo -e "${RED}Failed to download binary.${NC}"
        echo -e "${YELLOW}Make sure you have created a GitHub release with the binaries.${NC}"
        exit 1
    }
elif command -v wget &> /dev/null; then
    wget -q "$DOWNLOAD_URL" -O "$TMP_DIR/$BINARY_FILE" || {
        echo -e "${RED}Failed to download binary.${NC}"
        echo -e "${YELLOW}Make sure you have created a GitHub release with the binaries.${NC}"
        exit 1
    }
else
    echo -e "${RED}Neither curl nor wget found. Please install one of them.${NC}"
    exit 1
fi

# Make executable (not needed for Windows)
if [[ "$PLATFORM" != *"windows"* ]]; then
    chmod +x "$TMP_DIR/$BINARY_FILE"
fi

# Install to system
echo -e "Installing to ${CYAN}${INSTALL_DIR}/${INSTALL_NAME}${NC}"

if [ -w "$INSTALL_DIR" ]; then
    mv "$TMP_DIR/$BINARY_FILE" "$INSTALL_DIR/$INSTALL_NAME"
else
    echo -e "${YELLOW}Need sudo permission to install to ${INSTALL_DIR}${NC}"
    sudo mv "$TMP_DIR/$BINARY_FILE" "$INSTALL_DIR/$INSTALL_NAME"
fi

echo ""
echo -e "${GREEN}Successfully installed jwt-cli!${NC}"
echo ""
echo -e "Run ${CYAN}jwt --help${NC} to get started."
echo -e "Run ${CYAN}jwt --version${NC} to check the version."
