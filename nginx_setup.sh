#!/bin/bash

# Setup script for nginx configuration
# Run this script to configure nginx for the Diwali Chat application

echo "Setting up nginx for Diwali Chat..."
echo "=================================="

# Check if nginx is installed
if ! command -v nginx &> /dev/null; then
    echo "Error: nginx is not installed. Please install nginx first:"
    echo "  Ubuntu/Debian: sudo apt update && sudo apt install nginx"
    echo "  CentOS/RHEL: sudo yum install nginx"
    echo "  macOS: brew install nginx"
    exit 1
fi

# Create web directory
echo "Creating web directory..."
sudo mkdir -p /var/www/diwali_chat

# Copy site files
echo "Copying site files..."
sudo cp "index 3.html" /var/www/diwali_chat/
sudo cp "script 3.js" /var/www/diwali_chat/
sudo cp "styles.css" /var/www/diwali_chat/

# Set permissions
sudo chown -R www-data:www-data /var/www/diwali_chat
sudo chmod -R 755 /var/www/diwali_chat

# Copy nginx configuration
echo "Installing nginx configuration..."
sudo cp nginx.conf /etc/nginx/sites-available/diwali_chat

# Enable the site
echo "Enabling nginx site..."
sudo ln -sf /etc/nginx/sites-available/diwali_chat /etc/nginx/sites-enabled/

# Remove default site if it exists
if [ -f /etc/nginx/sites-enabled/default ]; then
    echo "Disabling default nginx site..."
    sudo rm /etc/nginx/sites-enabled/default
fi

# Test nginx configuration
echo "Testing nginx configuration..."
if sudo nginx -t; then
    echo "Configuration test passed!"
    
    # Reload nginx
    echo "Reloading nginx..."
    sudo systemctl reload nginx
    
    echo ""
    echo "Setup complete!"
    echo "=============="
    echo "Your Diwali Chat application is now running on nginx."
    echo "Access it at: http://localhost"
    echo ""
    echo "Features:"
    echo "- Load balancing across 10 webhook endpoints"
    echo "- Automatic failover if webhooks are down"
    echo "- CORS handling for the chat widget"
    echo "- Gzip compression for better performance"
    echo "- Security headers"
    echo ""
    echo "To stop nginx: sudo systemctl stop nginx"
    echo "To start nginx: sudo systemctl start nginx"
    echo "To restart nginx: sudo systemctl restart nginx"
    echo "To view logs: sudo tail -f /var/log/nginx/access.log"
    echo "To view error logs: sudo tail -f /var/log/nginx/error.log"
else
    echo "Error: nginx configuration test failed!"
    echo "Please check the configuration and try again."
    exit 1
fi
