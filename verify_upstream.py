import requests
import json

# 直接测试上游 Nano Banana Pro 接口
url = "https://tasks.xiguapi.tech/"
api_key = "w8n-B3VXrgUUO8i4KFasqg9nl8f3"

headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json"
}

data = {
    "prompt": "test",
    "model": "nanobananapro",
    "resolution": "1K",
    "aspect_ratio": "1:1"
}

print(f"Testing direct connection to {url} with key {api_key[:5]}...")

try:
    resp = requests.post(url, headers=headers, json=data, timeout=10)
    print(f"Status Code: {resp.status_code}")
    print(f"Response: {resp.text}")
except Exception as e:
    print(f"Error: {e}")
