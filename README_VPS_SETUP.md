## NGINX setup (recommended for production)

Create an nginx site config such as `/etc/nginx/sites-available/diwali_chat.conf`:

```
upstream n8n_webhooks {
    zone webhook_zone 64k;
    keepalive 32;
    server happy.melbournediwali.net resolve; # DNS resolution for SNI
}

map $request_uri $webhook_path {
    default "/n8n/webhook-test/e66a783a-3d25-4794-bef8-6c87adf64f71";
}

# Define all 6 endpoints as separate upstreams for round-robin using split_clients
split_clients "$request_id" $webhook_path {
    16.66% "/n8n/webhook-test/e66a783a-3d25-4794-bef8-6c87adf64f71";
    16.66% "/n8n/webhook-test/4a58e5f9-8008-4ac3-9909-18fcbe2f4c95";
    16.66% "/n8n/webhook-test/4a55bc3b-8c9e-45ff-85d1-4b6f70d32764";
    16.66% "/n8n/webhook-test/ff7b2236-80a9-4b03-a818-540723b22f3b";
    16.66% "/n8n/webhook-test/9a5ab3a2-f527-4460-a998-ce9fffb20749";
    *      "/n8n/webhook-test/94cabbb9-8ead-409e-b550-e8fc146b043d";
}

server {
    listen 80;
    server_name _;

    # Serve static files for the site
    root /var/www/diwali_chat;
    index index\ 3.html;

    location = / {
        try_files /index\ 3.html =404;
    }

    location / {
        try_files $uri $uri/ =404;
    }

    # Proxy for the chatbot to avoid CORS and load-balance across 6 webhooks
    location /api/proxy {
        proxy_method GET;
        proxy_set_header Host happy.melbournediwali.net;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;

        # Choose one of the 6 paths using split_clients above
        proxy_pass https://happy.melbournediwali.net$webhook_path$is_args$args;

        add_header Access-Control-Allow-Origin "*" always;
        add_header Access-Control-Allow-Methods "GET, POST, OPTIONS" always;
        add_header Access-Control-Allow-Headers "Content-Type" always;

        # Timeouts
        proxy_connect_timeout 5s;
        proxy_read_timeout 60s;
        proxy_send_timeout 60s;
    }

    # Handle CORS preflight
    if ($request_method = OPTIONS) {
        add_header Access-Control-Allow-Origin "*";
        add_header Access-Control-Allow-Methods "GET, POST, OPTIONS";
        add_header Access-Control-Allow-Headers "Content-Type";
        return 204;
    }
}
```

Steps:
- Place your site files in `/var/www/diwali_chat` (including `index 3.html`, `script 3.js`, `styles.css`).
- `sudo ln -s /etc/nginx/sites-available/diwali_chat.conf /etc/nginx/sites-enabled/`
- `sudo nginx -t && sudo systemctl reload nginx`

Local development remains supported via `python3 proxy_server.py` which now does round-robin across the same 6 webhook URLs with a threaded server for concurrency.
# VPS Setup Instructions for Diwali Mela Website

## Files to Upload

Upload these files to your VPS:

```
├── index 3.html          # Main website file
├── script 3.js           # JavaScript with chat functionality
├── styles 3.css          # CSS styling
├── proxy_server.py       # Python proxy server (handles CORS)
├── start_server.sh       # Startup script
└── README_VPS_SETUP.md   # This file
```

## Quick Setup

### 1. Upload Files to VPS

```bash
# Upload all files to your VPS
scp -r * user@your-vps-ip:/home/user/diwali-mela/
```

### 2. SSH into Your VPS

```bash
ssh user@your-vps-ip
```

### 3. Navigate to Project Directory

```bash
cd /home/user/diwali-mela
```

### 4. Make Script Executable

```bash
chmod +x start_server.sh
```

### 5. Start the Server

```bash
./start_server.sh
```

## Alternative: Manual Start

If the script doesn't work, start manually:

```bash
python3 proxy_server.py
```

## How It Works

1. **Static Files**: The server serves your HTML, CSS, and JS files
2. **Proxy**: When the chat widget makes requests to `/api/proxy`, the server forwards them to your webhook
3. **CORS Fixed**: The proxy adds CORS headers to avoid browser restrictions

## Access Your Website

- **Local**: http://localhost
- **External**: http://your-vps-ip
- **With domain**: http://your-domain.com

## Troubleshooting

### Port 80 Permission Issues
If you get permission errors on port 80:

```bash
# Run with sudo (not recommended for production)
sudo python3 proxy_server.py

# Or use a different port
python3 proxy_server.py 8080
```

### Firewall Issues
Make sure port 80 is open:

```bash
# Ubuntu/Debian
sudo ufw allow 80

# CentOS/RHEL
sudo firewall-cmd --permanent --add-port=80/tcp
sudo firewall-cmd --reload
```

### Python Not Found
Install Python 3:

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install python3

# CentOS/RHEL
sudo yum install python3
```

## Production Setup (Optional)

For production, consider using:

1. **Nginx** as a reverse proxy
2. **Systemd service** to auto-start the server
3. **SSL certificates** for HTTPS
4. **Process manager** like PM2 or supervisor

## Support

The proxy server handles:
- ✅ Static file serving
- ✅ CORS headers for webhook requests
- ✅ Error handling
- ✅ Timeout protection
- ✅ Logging

Your chat widget will work without any CORS issues!
