import requests
import json

api_key = "sk-OypyrXqyqmjuCkkcWfYjmdi3AxpXWggZ5zXIXU3b9G67ExJF"
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json"
}

endpoints = [
    "/v1/chat/completions",
    "/v1/video/create",
    "/v1/videos",
    "/v2/videos/generations"
]

# openai format
payload_chat = {
    "model": "veo3.1-fast",
    "messages": [{"role": "user", "content": "A high-speed train driving through a futuristic city"}]
}

# unified video format 
payload_video_create = {
    "model": "veo3.1-fast",
    "prompt": "A high-speed train driving through a futuristic city"
}

# v2 video format
payload_video_v2 = {
    "prompt": "A high-speed train driving through a futuristic city",
    "model": "luma" # 或者根据实际需要的模型填
}

for ep in endpoints:
    url = f"https://api.aittco.com{ep}"
    print(f"\n--- Testing {ep} ---")
    
    if ep == "/v1/chat/completions":
        payload = payload_chat
    elif ep == "/v2/videos/generations":
        payload = payload_video_v2
    else:
        payload = payload_video_create
        
    try:
        resp = requests.post(url, json=payload, headers=headers)
        print(f"Status: {resp.status_code}")
        print(f"Response: {resp.text[:500]}")
    except Exception as e:
        print(f"Error: {e}")
