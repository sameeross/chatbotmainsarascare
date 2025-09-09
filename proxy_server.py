#!/usr/bin/env python3
"""
Simple proxy server to handle CORS issues with webhook requests.
This server serves static files and proxies webhook requests.
"""

import http.server
import socketserver
import urllib.request
import urllib.parse
import json
import os
import threading
import ssl
import random
from urllib.error import URLError

WEBHOOK_URLS = [
    "https://happy.melbournediwali.net/n8n/webhook/38b6989d-d20c-4084-b4ee-8ee267f4197f",
    "https://happy.melbournediwali.net/n8n/webhook/2b5c182a-b01e-4dbc-a920-6d0173474a70",
    "https://happy.melbournediwali.net/n8n/webhook/282ef3ac-8f4a-4052-8bec-30cc790e04ff",
    "https://happy.melbournediwali.net/n8n/webhook/7ca6fa22-186f-4863-9dd5-ee170efad1e0",
    "https://happy.melbournediwali.net/n8n/webhook/c6c2c4fd-de66-4059-9f8e-f0e8ae04045e",
    "https://happy.melbournediwali.net/n8n/webhook/b0adc509-eec8-4c05-a465-49fd10c1cff4",
    "https://happy.melbournediwali.net/n8n/webhook/ac7558e5-f991-4e91-851b-9aeeb3fa42e0",
    "https://happy.melbournediwali.net/n8n/webhook/b769dbec-c6dd-4b5a-923f-0247eae975b3",
    "https://happy.melbournediwali.net/n8n/webhook/1e5c48f6-ba03-4b59-aa7e-25b47fd2d956",
    "https://happy.melbournediwali.net/n8n/webhook/d98750c8-e54a-4de4-9429-3973dd3075bd",
]

_rr_index = 0
_rr_lock = threading.Lock()


def get_next_webhook_base_url() -> str:
    # Use random selection instead of sequential for better distribution across tabs
    return random.choice(WEBHOOK_URLS)


class ProxyHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        # Handle proxy requests for webhook
        if self.path.startswith('/api/proxy'):
            self.handle_proxy_request()
        else:
            # Serve static files normally
            super().do_GET()
    
    def handle_proxy_request(self):
        try:
            # Extract query parameters
            if '?' in self.path:
                query_string = self.path.split('?', 1)[1]
            else:
                query_string = ''
            
            # Build candidate URLs (start with random pick, then failover across others)
            start_base = get_next_webhook_base_url()
            start_index = WEBHOOK_URLS.index(start_base)
            ordered_bases = WEBHOOK_URLS[start_index:] + WEBHOOK_URLS[:start_index]
            candidate_urls = []
            for base in ordered_bases:
                sep = '&' if '?' in base else '?'
                candidate_urls.append(f"{base}{sep}{query_string}" if query_string else base)

            last_error = None
            data = None
            content_type = 'application/json'

            unverified_ctx = ssl._create_unverified_context()
            for webhook_url in candidate_urls:
                try:
                    print(f"Proxying request to: {webhook_url}")
                    req = urllib.request.Request(
                        webhook_url,
                        method='GET',
                        headers={
                            'Accept': 'application/json',
                            'User-Agent': 'DiwaliChatProxy/1.0 (+https://happy.melbournediwali.net)'
                        }
                    )
                    with urllib.request.urlopen(req, timeout=30, context=unverified_ctx) as response:
                        data = response.read()
                        content_type = response.headers.get('Content-Type', 'application/json')
                        break
                except Exception as e:
                    print(f"GET attempt failed for {webhook_url}: {e}")
                    last_error = e

                    # If 404 or method not allowed, try POST with same params
                    try:
                        print(f"Trying POST to: {webhook_url}")
                        post_data = urllib.parse.urlencode({
                            k: v[0] if isinstance(v, list) else v
                            for k, v in urllib.parse.parse_qs(query_string).items()
                        }).encode()
                        req = urllib.request.Request(
                            webhook_url,
                            data=post_data,
                            method='POST',
                            headers={
                                'Accept': 'application/json',
                                'Content-Type': 'application/x-www-form-urlencoded',
                                'User-Agent': 'DiwaliChatProxy/1.0 (+https://happy.melbournediwali.net)'
                            }
                        )
                        with urllib.request.urlopen(req, timeout=30, context=unverified_ctx) as response:
                            data = response.read()
                            content_type = response.headers.get('Content-Type', 'application/json')
                            break
                    except Exception as e2:
                        print(f"POST attempt failed for {webhook_url}: {e2}")
                        last_error = e2

                        # If URL contains webhook-test, try equivalent /webhook/ path (both POST then GET)
                        if '/webhook-test/' in webhook_url:
                            prod_url = webhook_url.replace('/webhook-test/', '/webhook/')
                            try:
                                print(f"Trying POST to production path: {prod_url}")
                                req = urllib.request.Request(
                                    prod_url,
                                    data=post_data,
                                    method='POST',
                                    headers={
                                        'Accept': 'application/json',
                                        'Content-Type': 'application/x-www-form-urlencoded',
                                        'User-Agent': 'DiwaliChatProxy/1.0 (+https://happy.melbournediwali.net)'
                                    }
                                )
                                with urllib.request.urlopen(req, timeout=30, context=unverified_ctx) as response:
                                    data = response.read()
                                    content_type = response.headers.get('Content-Type', 'application/json')
                                    break
                            except Exception as e3:
                                print(f"POST attempt failed for production path {prod_url}: {e3}")
                                last_error = e3

                                try:
                                    print(f"Trying GET to production path: {prod_url}")
                                    req = urllib.request.Request(
                                        prod_url,
                                        method='GET',
                                        headers={
                                            'Accept': 'application/json',
                                            'User-Agent': 'DiwaliChatProxy/1.0 (+https://happy.melbournediwali.net)'
                                        }
                                    )
                                    with urllib.request.urlopen(req, timeout=30, context=unverified_ctx) as response:
                                        data = response.read()
                                        content_type = response.headers.get('Content-Type', 'application/json')
                                        break
                                except Exception as e4:
                                    print(f"GET attempt failed for production path {prod_url}: {e4}")
                                    last_error = e4

            if data is None:
                raise last_error or Exception("All webhook endpoints failed")
                
            # Send response back to client with CORS headers
            self.send_response(200)
            self.send_header('Content-Type', content_type)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.end_headers()
            self.wfile.write(data)
            
        except URLError as e:
            print(f"Webhook request failed: {e}")
            self.send_error_response(500, f"Webhook request failed: {str(e)}")
        except Exception as e:
            print(f"Proxy error: {e}")
            self.send_error_response(500, f"Proxy error: {str(e)}")
    
    def send_error_response(self, code, message):
        error_response = json.dumps({"error": message}).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(error_response)
    
    def do_OPTIONS(self):
        # Handle preflight requests
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

class ThreadingTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    daemon_threads = True
    allow_reuse_address = True


def run_server(port=80):
    """Run the proxy server on the specified port."""
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    with ThreadingTCPServer(("", port), ProxyHandler) as httpd:
        print(f"Server running on port {port}")
        print(f"Access your site at: http://localhost:{port}")
        print("Press Ctrl+C to stop the server")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")

if __name__ == '__main__':
    run_server()
