"""Small development server, with the standard host/port CLI used by previews."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

parser=argparse.ArgumentParser()
parser.add_argument('--host', default='127.0.0.1')
parser.add_argument('--port', type=int, default=8000)
parser.add_argument('--strictPort', action='store_true')
args=parser.parse_args()
class Handler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript','.webmanifest':'application/manifest+json'}
    def __init__(self,*a,**k):
        super().__init__(*a,directory=str(Path(__file__).resolve().parents[1]),**k)
server=ThreadingHTTPServer((args.host,args.port),Handler)
print(f'Local: http://{args.host}:{args.port}',flush=True)
try: server.serve_forever()
except KeyboardInterrupt: pass
finally: server.server_close()
