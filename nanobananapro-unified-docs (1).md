# 统一格式

标准统一 API 格式。

---

## 创建任务

`POST https://tasks.xiguapi.tech`

提交新的 NanoBanana Pro 绘画任务。

### 参数

| 参数名 | 类型 | 必填 | 描述 |
|---|---|---|---|
| `Authorization` | Header | 是 | Bearer <YOUR_API_KEY> |
| `Content-Type` | Header | 是 | application/json |
| `prompt` | String | 是 | 绘画提示词 |
| `model` | String | 是 | 必须是 'nanobananapro' |
| `aspect_ratio` | String | 否 | 支持的比例: 1:1, 4:3, 3:4, 16:9, 9:16, 3:2, 2:3, 21:9, 5:4, 4:5 |
| `image_urls` | Array | 否 | 参考图片 URL 列表（最多 5 张） |
| `resolution` | String | 否 | 默认: '1K'。支持的值: '1K', '2K', '4K' |

### 示例

#### cURL
```bash
curl -X POST https://tasks.xiguapi.tech/ \
  -H "Authorization: Bearer <YOUR_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "a girl holding a banana",
    "model": "nanobananapro",
    "resolution": "1K",
    "aspect_ratio": "3:4",
    "image_urls": ["https://example.com/image.png"]
  }'
```

#### Python
```python
import requests

url = "https://tasks.xiguapi.tech/"
headers = {
    "Authorization": "Bearer <YOUR_API_KEY>",
    "Content-Type": "application/json"
}
data = {
    "prompt": "a girl holding a banana",
    "model": "nanobananapro",
    "resolution": "1K",
    "aspect_ratio": "3:4",
    "image_urls": ["https://example.com/image.png"]
}

response = requests.post(url, headers=headers, json=data)
print(response.json())
```

#### JavaScript
```javascript
const url = "https://tasks.xiguapi.tech/";
const headers = {
  "Authorization": "Bearer <YOUR_API_KEY>",
  "Content-Type": "application/json"
};
const body = JSON.stringify({
  prompt: "a girl holding a banana",
  model: "nanobananapro",
  resolution: "1K",
  aspect_ratio: "3:4",
  image_urls: ["https://example.com/image.png"]
});

fetch(url, { method: "POST", headers, body })
  .then(res => res.json())
  .then(data => console.log(data));
```

#### Response
```json
{
  "code": 200,
  "status": "running",
  "taskid": "e4b8a1c9-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
}
```

---

## 查询任务

`POST https://tasks.xiguapi.tech/`

检查已提交任务的状态并获取结果。

### 参数

| 参数名 | 类型 | 必填 | 描述 |
|---|---|---|---|
| `Authorization` | Header | 是 | Bearer <YOUR_API_KEY> |
| `Content-Type` | Header | 是 | application/json |
| `taskId` | String | 是 | 创建端点返回的任务 ID |

### 示例

#### cURL
```bash
curl -X POST https://tasks.xiguapi.tech/ \
  -H "Authorization: Bearer <YOUR_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "taskId": "YOUR_TASK_ID_HERE"
  }'
```

#### Python
```python
import requests

url = "https://tasks.xiguapi.tech/"
headers = {
    "Authorization": "Bearer <YOUR_API_KEY>",
    "Content-Type": "application/json"
}
data = {"taskId": "YOUR_TASK_ID_HERE"}

response = requests.post(url, headers=headers, json=data)
print(response.json())
```

#### JavaScript
```javascript
const url = "https://tasks.xiguapi.tech/";
const headers = {
  "Authorization": "Bearer <YOUR_API_KEY>",
  "Content-Type": "application/json"
};
const body = JSON.stringify({ taskId: "YOUR_TASK_ID_HERE" });

fetch(url, { method: "POST", headers, body })
  .then(res => res.json())
  .then(data => console.log(data));
```

#### Response
```json
{
  "success": true,
  "status": "success",
  "result": {
    "images": [
      "https://image-upload.xiguapi.tech/creation/generated/..."
    ]
  },
  "message": "Task already finalized"
}
```

---

