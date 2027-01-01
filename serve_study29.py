"""Local, read-only web UI. Trigger a refresh when the installed market dataset changes."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import argparse,os,sys,subprocess,threading,time,shutil
from urllib.parse import urlsplit
from pathlib import Path
from contextlib import suppress
BASE=Path(__file__).resolve().parent
FEED=BASE/'study29/study.json'
INDEX=BASE/'integrated/box-history/index.json'
NEWS=BASE/'daily-news.json'
APP=BASE/'500B-Study-29.html'
lock=threading.Lock()
job=None
last=0
done=None
def refresh():
    global job,last,done
    with lock:
        if not INDEX.is_file():return 'offline'
        if job and job.poll() is None:return 'updating'
        if job:
            if job.returncode:done=None
            job=None
        key=(INDEX.stat().st_mtime_ns,NEWS.stat().st_mtime_ns if NEWS.exists() else 0)
        if done==key and FEED.exists():return 'ready'
        if not os.getenv('KIS_APP_KEY') or not os.getenv('KIS_APP_SECRET'):return 'offline'
        if last and time.monotonic()-last<180:return 'deferred'
        last=time.monotonic()
        done=key
        job=subprocess.Popen([sys.executable,str(BASE/'sync_study29.py')],cwd=BASE,stdin=subprocess.DEVNULL)
        return 'updating'
class Site(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host','').split(':')[0] not in ('127.0.0.1','localhost'):
            return self.send_error(403)
        if self.headers.get('Sec-Fetch-Site')=='cross-site':return self.send_error(403)
        path=urlsplit(self.path).path
        if path in ('/','/500B-Study-29.html'):file=APP;kind='text/html';state='app'
        elif path=='/study29/study.json':
            state=refresh()
            file=FEED;kind='application/json'
            if not file.exists() and state=='updating':
                self.send_response(202);self.end_headers();return
        else:return self.send_error(404)
        if not file.exists():return self.send_error(404)
        with file.open('rb') as fp:
            self.send_response(200)
            self.send_header('Content-Type',kind+'; charset=utf-8')
            self.send_header('Content-Length',str(os.fstat(fp.fileno()).st_size))
            self.send_header('Cache-Control','no-store')
            self.send_header('X-Study-State',state)
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('X-Frame-Options','DENY')
            self.end_headers()
            with suppress(BrokenPipeError,ConnectionResetError):shutil.copyfileobj(fp,self.wfile)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8929)
    args=parser.parse_args()
    if not APP.is_file():raise SystemExit('Missing 500B-Study-29.html')
    with ThreadingHTTPServer(('127.0.0.1',args.port),Site) as server:
        print('http://127.0.0.1:'+str(args.port)+'/#u',flush=True)
        server.serve_forever()
