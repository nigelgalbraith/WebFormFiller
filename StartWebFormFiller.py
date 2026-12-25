#==========================================
# WEB FORM FILLER - LOCAL WEB SERVER
#==========================================

import os
import http.server

# Run from the application directory
os.chdir(os.path.dirname(os.path.abspath(__file__)))

# Start local web server
http.server.test(port=8000, bind="127.0.0.1",
                 HandlerClass=http.server.SimpleHTTPRequestHandler)