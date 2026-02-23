import requests
import json
import time

# 目标 URL / Target URL
url = "http://localhost:4019/v1/images/generations"

# 请务必替换为您实际的 API Key
# Please replace with your actual API Key
api_key = "w8n-B3VXrgUUO8i4KFasqg9nl8f3" 

headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}"
}

# 测试数据 / Test Data
data = {
    "prompt": "A cute pico banana character, 3d render, high quality",
    "size": "1024x1024",
    "n": 1
}

print(f"正在发送请求到 {url} ...")
print(f"请求参数: {json.dumps(data, indent=2, ensure_ascii=False)}")

try:
    start_time = time.time()
    response = requests.post(url, headers=headers, json=data)
    end_time = time.time()
    
    print(f"\nStatus Code: {response.status_code}")
    print(f"Time Taken: {end_time - start_time:.2f}s")
    print("\nResponse Body:")
    print(json.dumps(response.json(), indent=2, ensure_ascii=False))
    
except Exception as e:
    print(f"\nError: {e}")
