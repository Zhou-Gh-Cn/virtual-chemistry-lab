#!/usr/bin/env python3
import base64
import json
import os
import pathlib
import time
import traceback
import urllib.error
import urllib.parse
import urllib.request

REPO = os.environ['GITHUB_REPOSITORY']
TOKEN = os.environ['GITHUB_TOKEN']
API = 'https://api.github.com'
TITLE = 'v1.6.0 · 试剂库重构至 902 种 + Windows Vulkan 渲染（非商业归档）'


def req(method, url, data=None, content_type=None, timeout=300, quiet=False):
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header('Authorization', 'Bearer ' + TOKEN)
    r.add_header('Accept', 'application/vnd.github+json')
    r.add_header('X-GitHub-Api-Version', '2022-11-28')
    r.add_header('User-Agent', 'vcl-release')
    if content_type:
        r.add_header('Content-Type', content_type)
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            return resp.read(), resp.status
    except urllib.error.HTTPError as exc:
        body = exc.read().decode('utf-8', 'replace')
        if not quiet:
            print(f'HTTP {exc.code} {method} {url}\n{body}', flush=True)
            for key in ('x-accepted-github-permissions', 'x-github-request-id', 'x-ratelimit-remaining'):
                if key in exc.headers:
                    print(f'  {key}: {exc.headers[key]}', flush=True)
        exc.body_text = body
        raise


def put_debug(text):
    try:
        path = '.release-debug-v160.txt'
        sha = None
        try:
            data, _ = req('GET', f'{API}/repos/{REPO}/contents/{path}')
            sha = json.loads(data).get('sha')
        except urllib.error.HTTPError:
            pass
        payload = {'message': 'Record v1.6.0 release API diagnostics', 'content': base64.b64encode(text.encode('utf-8')).decode(), 'branch': 'main'}
        if sha:
            payload['sha'] = sha
        req('PUT', f'{API}/repos/{REPO}/contents/{path}', json.dumps(payload).encode(), content_type='application/json')
    except Exception:
        traceback.print_exc()


def patch_retry(release_id, payload):
    for attempt in range(1, 6):
        try:
            data, _ = req('PATCH', f'{API}/repos/{REPO}/releases/{release_id}',
                          json.dumps(payload, ensure_ascii=False).encode('utf-8'),
                          content_type='application/json', quiet=True)
            return json.loads(data)
        except urllib.error.HTTPError as exc:
            print(f'PATCH attempt {attempt} HTTP {exc.code}: {getattr(exc, "body_text", "")}', flush=True)
            if exc.code == 403 and attempt < 5:
                time.sleep(6)
                continue
            raise


def main():
    notes = pathlib.Path('release-notes-v160.md').read_text(encoding='utf-8')
    data, _ = req('GET', f'{API}/repos/{REPO}/releases/tags/v1.6.0')
    release = json.loads(data)
    print('existing release', release['id'], 'name=', release.get('name'), 'body_len=', len(release.get('body') or ''), flush=True)
    try:
        data = patch_retry(release['id'], {'name': TITLE})
        print('patched name ->', data.get('name'), flush=True)
        data = patch_retry(release['id'], {'body': notes})
        print('patched body len ->', len(data.get('body') or ''), flush=True)
    except Exception:
        info = traceback.format_exc()
        print(info, flush=True)
        put_debug(info)
        raise
    release = data
    existing = {a['name']: a for a in release.get('assets', [])}
    upload_url = release['upload_url'].split('{')[0]
    dist = sorted(pathlib.Path('dist').iterdir())
    total = len(dist)
    print('assets on release:', [(a['name'], a['size']) for a in existing.values()], flush=True)
    for index, path in enumerate(dist, 1):
        name = path.name
        size = path.stat().st_size
        cur = existing.get(name)
        if cur and cur.get('size') == size:
            print(f'[{index}/{total}] {name} already present ({size} bytes), skip', flush=True)
            continue
        print(f'[{index}/{total}] {name} ({size} bytes)', flush=True)
        if cur:
            req('DELETE', f'{API}/repos/{REPO}/releases/assets/{cur["id"]}')
        data = path.read_bytes()
        url = upload_url + '?name=' + urllib.parse.quote(name)
        req('POST', url, data, content_type='application/octet-stream', timeout=600)
        print('  uploaded', flush=True)
    print('all assets ready', flush=True)


if __name__ == '__main__':
    main()
