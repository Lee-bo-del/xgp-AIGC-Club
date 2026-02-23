import requests
import json
import time

# 您的云服务器的公网 IP 地址 / Your Cloud Server Public IP
# 根据您的截图，我已经填好了 / Filled in based on your screenshot
host = "154.40.59.105"
port = "4019"
url = f"http://{host}:{port}/v1/images/generations"

# 请务必替换为您实际的 API Key !!!
# Please replace with your actual API Key !!!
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
    
    if response.status_code == 200:
        print("\n成功！Response Body:")
        print(json.dumps(response.json(), indent=2, ensure_ascii=False))
    else:
        print("\n失败。错误信息:")
        print(response.text)
    
except Exception as e:
    print(f"\n连接错误: {e}")
    print("请检查：")
    print("1. 服务器防火墙是否已放行 4019 端口？")
    print("2. 宝塔安全设置是否已放行 4019 端口？")
