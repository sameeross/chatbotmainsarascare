#!/bin/bash

# Start the local threaded Python proxy for the Diwali Mela website
# For production, prefer nginx as documented in README_VPS_SETUP.md

echo "Starting Diwali Mela Website Server..."
echo "======================================"

# Check if Python 3 is installed
if ! command -v python3 &> /dev/null; then
    echo "Error: Python 3 is not installed. Please install Python 3 first."
    exit 1
fi

# Make sure we're in the right directory
cd "$(dirname "$0")"

# Check if all required files exist
if [ ! -f "index 3.html" ]; then
    echo "Error: index 3.html not found in current directory"
    exit 1
fi

if [ ! -f "script 3.js" ]; then
    echo "Error: script 3.js not found in current directory"
    exit 1
fi

if [ ! -f "styles.css" ]; then
    echo "Error: styles.css not found in current directory"
    exit 1
fi

if [ ! -f "proxy_server.py" ]; then
    echo "Error: proxy_server.py not found in current directory"
    exit 1
fi

echo "All files found. Starting server..."
echo ""
echo "The server will:"
echo "- Serve your website files"
echo "- Proxy webhook requests to avoid CORS issues"
echo "- Run on port 80 (default HTTP port)"
echo ""
echo "Access your website at: http://$(hostname -I | awk '{print $1}')"
echo "Or: http://localhost"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Start the server
python3 proxy_server.py
