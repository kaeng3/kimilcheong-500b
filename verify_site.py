import json,threading,urllib.request,urllib.error,tempfile,os
from pathlib import Path
from unittest.mock import patch
import serve_study29 as m
with tempfile.TemporaryDirectory() as tmp:
    m.APP=Path(tmp)/'500B-Study-29.html'
    m.FEED=Path(tmp)/'study.json'
    m.INDEX=Path(tmp)/'index.json'
    m.APP.write_text('hello')
    m.FEED.write_text('{"date":"2026-12-30"}')
    with m.ThreadingHTTPServer(('127.0.0.1',0),m.Site) as s:
        th=threading.Thread(target=s.serve_forever,daemon=True);th.start()
        def get(path):return urllib.request.urlopen(f'http://127.0.0.1:{s.server_port}'+path)
        assert get('/').read()==b'hello'
        assert json.load(get('/study29/study.json'))['date']=='2026-12-30'
        for path in ['/sync_study29.py','/../.env','/integrated/box-history/index.json']:
            try:get(path);raise AssertionError('unexpected route')
            except urllib.error.HTTPError as ex:assert ex.code==404
        m.INDEX.write_text('{}')
        with patch.dict(os.environ,{'KIS_APP_KEY':'mock','KIS_APP_SECRET':'mock'}),patch.object(m.subprocess,'Popen') as proc:
            proc.return_value.poll.return_value=None
            assert get('/study29/study.json').headers['X-Study-State']=='updating'
            assert get('/study29/study.json').headers['X-Study-State']=='updating'
            assert proc.call_count==1
            proc.return_value.poll.return_value=0
            proc.return_value.returncode=0
            assert get('/study29/study.json').headers['X-Study-State']=='ready'
            assert proc.call_count==1
        s.shutdown()
print('server PASS')
