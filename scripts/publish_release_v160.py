#!/usr/bin/env python3
import base64
import json
import os
import pathlib
import traceback
import urllib.error
import urllib.parse
import urllib.request

REPO = os.environ['GITHUB_REPOSITORY']
TOKEN = os.environ['GITHUB_TOKEN']
API = 'https://api.github.com'


def req(method, url, data=None, content_type=None, timeout=300):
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
        print(f'HTTP {exc.code} {method} {url}\n{body}', flush=True)
        for key in ('x-accepted-github-permissions', 'x-github-request-id', 'x-ratelimit-remaining'):
            if key in exc.headers:
                print(f'  {key}: {exc.headers[key]}', flush=True)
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


def main():
    notes = pathlib.Path('release-notes-v160.md').read_text(encoding='utf-8')
    release = None
    try:
        data, _ = req('GET', f'{API}/repos/{REPO}/releases/tags/v1.6.0')
        release = json.loads(data)
        print('existing release', release['id'], flush=True)
    except urllib.error.HTTPError:
        release = None
    if release is None:
        payload = {
            'tag_name': 'v1.6.0',
            'target_commitish': 'b547ce439055d5189d2f5b217fe743464d2d9813',
            'name': 'v1.6.0 · 试剂库重构至 902 种 + Windows Vulkan 渲染（非商业归档）',
            'body': notes,
            'draft': False,
            'prerelease': False,
        }
        try:
            data, _ = req('POST', f'{API}/repos/{REPO}/releases',
                          json.dumps(payload, ensure_ascii=False).encode('utf-8'),
                          content_type='application/json')
            release = json.loads(data)
            print('created release', release['id'], flush=True)
        except urllib.error.HTTPError as exc:
            print('full payload failed; trying minimal payload', flush=True)
            try:
                data, _ = req('POST', f'{API}/repos/{REPO}/releases',
                              json.dumps({'tag_name': 'v1.6.0', 'name': 'v1.6.0'}).encode('utf-8'),
                              content_type='application/json')
                release = json.loads(data)
                print('created minimal release', release['id'], flush=True)
            except urllib.error.HTTPError as exc2:
                put_debug('full payload failed:\n' + str(exc) + '\nminimal payload failed:\n' + str(exc2) + '\n' + traceback.format_exc())
                raise
    else:
        payload = {'body': notes, 'name': 'v1.6.0 · 试剂库重构至 902 种 + Windows Vulkan 渲染（非商业归档）'}
        data, _ = req('PATCH', f'{API}/repos/{REPO}/releases/{release["id"]}',
                      json.dumps(payload, ensure_ascii=False).encode('utf-8'),
                      content_type='application/json')
        release = json.loads(data)

    existing = {a['name']: a['id'] for a in release.get('assets', [])}
    upload_url = release['upload_url'].split('{')[0]
    dist = sorted(pathlib.Path('dist').iterdir())
    total = len(dist)
    print('assets on release before upload:', list(existing.keys()), flush=True)
    for index, path in enumerate(dist, 1):
        name = path.name
        print(f'[{index}/{total}] {name} ({path.stat().st_size} bytes)', flush=True)
        if name in existing:
            req('DELETE', f'{API}/repos/{REPO}/releases/assets/{existing[name]}')
        data = path.read_bytes()
        url = upload_url + '?name=' + urllib.parse.quote(name)
        req('POST', url, data, content_type='application/octet-stream', timeout=600)
        print('  uploaded', flush=True)
    print('all assets uploaded', flush=True)


if __name__ == '__main__':
    main()
