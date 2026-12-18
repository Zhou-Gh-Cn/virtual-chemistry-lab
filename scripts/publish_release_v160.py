#!/usr/bin/env python3
import json
import os
import pathlib
import sys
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
        for key in ('x-accepted-github-permissions', 'x-oauth-scopes', 'x-github-request-id', 'x-ratelimit-remaining'):
            if key in exc.headers:
                print(f'  {key}: {exc.headers[key]}', flush=True)
        raise


def main():
    try:
        data, _ = req('GET', f'{API}/repos/{REPO}')
        info = json.loads(data)
        print('token repo permissions:', info.get('permissions'), 'default_branch:', info.get('default_branch'), 'private:', info.get('private'), flush=True)
        data, _ = req('GET', f'{API}/repos/{REPO}/actions/permissions')
        print('actions permissions:', data.decode('utf-8', 'replace'), flush=True)
        data, _ = req('GET', f'{API}/user')
        print('user:', data.decode('utf-8', 'replace')[:300], flush=True)
    except Exception:
        print('diagnostic fetch failed', flush=True)
        traceback.print_exc()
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
        data, _ = req('POST', f'{API}/repos/{REPO}/releases',
                      json.dumps(payload, ensure_ascii=False).encode('utf-8'),
                      content_type='application/json')
        release = json.loads(data)
        print('created release', release['id'], flush=True)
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
