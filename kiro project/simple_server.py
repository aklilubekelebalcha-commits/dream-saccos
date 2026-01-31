#!/usr/bin/env python3
"""
Simple HTTP Server for DREAM SACCOS Website
Alternative to Node.js server for basic functionality
"""

import http.server
import socketserver
import webbrowser
import os
import sys
from urllib.parse import urlparse, parse_qs
import json
import sqlite3
from datetime import datetime

PORT = 8000

class DreamSaccosHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=os.getcwd(), **kwargs)
    
    def do_GET(self):
        """Handle GET requests"""
        parsed_path = urlparse(self.path)
        
        # API endpoints
        if parsed_path.path.startswith('/api/'):
            self.handle_api_get(parsed_path)
        else:
            # Serve static files
            super().do_GET()
    
    def do_POST(self):
        """Handle POST requests"""
        parsed_path = urlparse(self.path)
        
        if parsed_path.path.startswith('/api/'):
            self.handle_api_post(parsed_path)
        else:
            self.send_error(404, "Not Found")
    
    def handle_api_get(self, parsed_path):
        """Handle API GET requests"""
        if parsed_path.path == '/api/loan-rates':
            rates = {
                'business': {'min': 12, 'max': 18, 'description': 'Business development loans'},
                'emergency': {'min': 15, 'max': 20, 'description': 'Quick emergency loans'},
                'housing': {'min': 10, 'max': 15, 'description': 'Housing and car loans'},
                'personal': {'min': 14, 'max': 22, 'description': 'Personal loans'}
            }
            self.send_json_response(rates)
        else:
            self.send_error(404, "API endpoint not found")
    
    def handle_api_post(self, parsed_path):
        """Handle API POST requests"""
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        
        try:
            data = json.loads(post_data.decode('utf-8'))
        except json.JSONDecodeError:
            self.send_error(400, "Invalid JSON")
            return
        
        if parsed_path.path == '/api/contact':
            self.handle_contact_form(data)
        else:
            # For demo purposes, return success for other endpoints
            response = {
                'message': 'Demo mode: Request received but not processed',
                'note': 'Install Node.js server for full functionality'
            }
            self.send_json_response(response)
    
    def handle_contact_form(self, data):
        """Handle contact form submission"""
        required_fields = ['name', 'email', 'message']
        
        for field in required_fields:
            if field not in data or not data[field]:
                self.send_error(400, f"Missing required field: {field}")
                return
        
        # In a real implementation, you would save to database
        # For demo, just return success
        response = {
            'message': 'Thank you for your message! We will get back to you soon.',
            'messageId': 'demo_' + str(int(datetime.now().timestamp()))
        }
        self.send_json_response(response)
    
    def send_json_response(self, data):
        """Send JSON response"""
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        
        json_data = json.dumps(data, indent=2)
        self.wfile.write(json_data.encode('utf-8'))
    
    def do_OPTIONS(self):
        """Handle CORS preflight requests"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

def main():
    """Start the server"""
    try:
        with socketserver.TCPServer(("", PORT), DreamSaccosHandler) as httpd:
            print(f"🚀 DREAM SACCOS Server starting...")
            print(f"📍 Server running at: http://dreamsaccos.com")
            print(f"🌐 Website: http://dreamsaccos.com/index.html")
            print(f"👨‍💼 Admin Panel: http://dreamsaccos.com/admin.html")
            print(f"📋 Note: This is a simplified server. For full functionality, use Node.js server.")
            print(f"⏹️  Press Ctrl+C to stop the server")
            
            # Try to open browser automatically
            try:
                webbrowser.open(f'http://dreamsaccos.com')
            except:
                pass
            
            httpd.serve_forever()
            
    except KeyboardInterrupt:
        print(f"\n🛑 Server stopped by user")
        sys.exit(0)
    except OSError as e:
        if e.errno == 10048:  # Port already in use on Windows
            print(f"❌ Port {PORT} is already in use. Try a different port or stop other servers.")
            print(f"💡 You can modify the PORT variable in this script to use a different port.")
        else:
            print(f"❌ Error starting server: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    print("=" * 60)
    print("🏦 DREAM SACCOS LTD - Simple Python Server")
    print("=" * 60)
    main()