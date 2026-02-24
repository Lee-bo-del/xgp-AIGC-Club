from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
# ... (rest of imports same)
import requests
import time
import json
import concurrent.futures
import os
import threading
import uuid
import base64
import re
import logging

app = Flask(__name__, static_folder='static')
CORS(app) # 启用跨域支持

# --- 核心改进：创建本地 debug.log 文件，解决宝塔卡死/日志不显示问题 ---
# ... (logging setup same)
log_file = os.path.join(os.path.dirname(__file__), 'debug.log')
file_handler = logging.FileHandler(log_file, mode='a', encoding='utf-8')
file_handler.setFormatter(logging.Formatter('%(asctime)s - %(levelname)s - %(message)s'))
file_handler.setLevel(logging.INFO)

if __name__ != "__main__":
    gunicorn_logger = logging.getLogger("gunicorn.error")
    app.logger.handlers = gunicorn_logger.handlers
    app.logger.setLevel(gunicorn_logger.level)

app.logger.addHandler(file_handler)
logger = app.logger

# 配置
NANO_API_URL = "https://tasks.xiguapi.tech" 
PUBLIC_BASE_URL = "https://x.aittco.com" 

UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'static', 'uploads')
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

def upload_to_catbox(file_path):
    """将图片上传到 catbox.moe 公共图床，获取全球公开可访问的 URL"""
    try:
        with open(file_path, 'rb') as f:
            resp = requests.post(
                'https://catbox.moe/user/api.php',
                data={'reqtype': 'fileupload'},
                files={'fileToUpload': (os.path.basename(file_path), f)},
                timeout=30
            )
        if resp.status_code == 200 and resp.text.strip().startswith('https://'):
            return resp.text.strip()
        else:
            logger.error(f"[CATBOX] Unexpected response: {resp.status_code} {resp.text[:200]}")
    except Exception as e:
        logger.error(f"[CATBOX UPLOAD ERROR] {e}")
    return None

# 显式提供静态图片访问路由，通过日志观察上游是否尝试下载
@app.route('/static/uploads/<path:filename>')
def serve_uploads(filename):
    ua = request.headers.get('User-Agent', 'Unknown')
    ip = request.remote_addr
    logger.error(f"[DOWNLOAD ATTEMPT] File: {filename} | From IP: {ip} | UA: {ua}")
    return send_from_directory(UPLOAD_FOLDER, filename)

# 自动清理任务
# ... (cleanup logic same)
def cleanup_old_files():
    while True:
        try:
            cutoff = time.time() - 3600
            if os.path.exists(UPLOAD_FOLDER):
                for filename in os.listdir(UPLOAD_FOLDER):
                    file_path = os.path.join(UPLOAD_FOLDER, filename)
                    if os.path.isfile(file_path) and os.path.getmtime(file_path) < cutoff:
                        os.remove(file_path)
        except Exception as e:
            logger.error(f"[CLEANUP ERROR] {e}")
        time.sleep(3600)

cleanup_thread = threading.Thread(target=cleanup_old_files, daemon=True)
cleanup_thread.start()

# ... (SIZE_MAPPING same)
SIZE_MAPPING = {
    "1024x1024": {"resolution": "1K", "aspect_ratio": "1:1"},
    "832x1216":  {"resolution": "1K", "aspect_ratio": "2:3"},
    "1216x832":  {"resolution": "1K", "aspect_ratio": "3:2"},
    "896x1152":  {"resolution": "1K", "aspect_ratio": "3:4"},
    "1152x896":  {"resolution": "1K", "aspect_ratio": "4:3"},
    "1024x1280": {"resolution": "1K", "aspect_ratio": "4:5"},
    "1280x1024": {"resolution": "1K", "aspect_ratio": "5:4"},
    "720x1280":  {"resolution": "1K", "aspect_ratio": "9:16"},
    "1280x720":  {"resolution": "1K", "aspect_ratio": "16:9"},
    "1536x640":  {"resolution": "1K", "aspect_ratio": "21:9"},
    "default":   {"resolution": "1K", "aspect_ratio": "1:1"}
}

def get_nano_params(size):
    return SIZE_MAPPING.get(size, SIZE_MAPPING["default"]).copy()

def submit_task(prompt, nano_params, headers, image_urls=None, opt_mode=None):
    if nano_params.get("model") == "image-optimization":
        first_url = image_urls[0] if image_urls else ""
        payload = {
            "model": "image-optimization",
            "image_url": first_url,
            "image_urls": image_urls or [],
            "image": first_url, # Add this just in case
            "optMode": opt_mode or "lossless"
        }
    else:
        payload = {
            "prompt": prompt,
            "model": "nanobananapro",
            "resolution": nano_params["resolution"],
            "aspect_ratio": nano_params["aspect_ratio"]
        }
        if image_urls:
            # 严格按照文档，只发送 image_urls 列表
            payload["image_urls"] = image_urls
    
    logger.error(f"[SUBMIT PAYLOAD] Sending: {json.dumps(payload)}")
    
    try:
        resp = requests.post(NANO_API_URL, json=payload, headers=headers, timeout=15)
        logger.error(f"[UPSTREAM RESP] Status: {resp.status_code} Body: {resp.text}")
        resp.raise_for_status()
        return resp.json()
    except Exception as e:
        logger.error(f"[SUBMIT ERROR] {e}")
        return {"error_details": str(e)}

def poll_task(task_id, headers, max_retries=120, sleep_time=5):
    if not task_id: return None
    logger.error(f"[POLLING] Started for Task: {task_id}")
    for i in range(max_retries):
        time.sleep(sleep_time)
        try:
            resp = requests.post(NANO_API_URL, json={"taskId": task_id}, headers=headers, timeout=20)
            logger.error(f"[POLLING] Attempt {i+1} | Status: {resp.status_code} | Body Snippet: {resp.text[:200]}")
            
            if resp.status_code != 200: continue
            data = resp.json()
            status = data.get('status')
            
            if status == 'success':
                logger.error(f"[POLLING] SUCCESS FULL DATA: {json.dumps(data)}")
                images = data.get('result', {}).get('images', [])
                
                # 兼容不同接口的返回格式
                if not images:
                    if 'images' in data:
                        images = data['images']
                    elif 'image_url' in data:
                        images = [data['image_url']]
                    elif 'task' in data:
                        if 'images' in data['task']:
                            images = data['task']['images']
                        elif 'image_url' in data['task']:
                            images = [data['task']['image_url']]
                
                url = images[0] if isinstance(images, list) and images else (images if isinstance(images, str) else None)
                
                if url:
                    # 如果返回的是相对路径（例如 creation/generated/...），拼上完整域名
                    if not url.startswith('http'):
                        if url.startswith('/'):
                            url = f"https://image-upload.xiguapi.tech{url}"
                        else:
                            url = f"https://image-upload.xiguapi.tech/{url}"
                    logger.error(f"[POLLING] Success! Extracted URL: {url}")
                    return url
                else:
                    # API 存在一个 BUG: 刚成功的那一瞬间，返回体里并没有 result 对象！
                    # 必须继续轮询直到 result 出现
                    logger.warning(f"[POLLING] API returned success but no images found yet. Waiting for result object...")
                    continue
            elif status == 'failed':
                logger.error(f"[POLLING] Task Failed Upstream FULL DATA: {json.dumps(data)}")
                return None
        except requests.exceptions.Timeout:
            logger.warning(f"[POLLING] Request timed out on attempt {i+1}, retrying...")
            continue
        except Exception as pe:
            logger.error(f"[POLLING ERROR] {pe}")
            continue
    logger.error(f"[POLLING] Timed out after {max_retries} attempts")
    return None

@app.route('/upload', methods=['POST'])
def upload_file():
    """专门用于预上传本地图片的接口，返回可访问的 URL"""
    try:
        if 'image' not in request.files and 'file' not in request.files:
            return jsonify({"error": "No file part"}), 400
        
        file = request.files.get('image') or request.files.get('file')
        if file and file.filename:
            ext = os.path.splitext(file.filename)[1].lower()
            if ext not in ['.jpg', '.jpeg', '.png', '.webp']:
                return jsonify({"error": "Invalid file type"}), 400
            
            filename = f"upload_{uuid.uuid4().hex}{ext}"
            local_path = os.path.join(UPLOAD_FOLDER, filename)
            file.save(local_path)
            
            # 将图片转存到公共图床，确保上游 API 能访问
            catbox_url = upload_to_catbox(local_path)
            if catbox_url:
                file_url = catbox_url
                logger.error(f"[PRE-UPLOAD] Catbox success: {filename} -> {catbox_url}")
            else:
                file_url = f"{PUBLIC_BASE_URL}/static/uploads/{filename}"
                logger.error(f"[PRE-UPLOAD] Catbox failed, fallback to local: {file_url}")
            
            return jsonify({"url": file_url})
        return jsonify({"error": "Failed to save file"}), 500
    except Exception as e:
        logger.error(f"[UPLOAD ERROR] {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/proxy_download')
@app.route('/v1/proxy_download')
@app.route('/v1/images/proxy_download')
def proxy_download():
    """代理下载图片，确保浏览器触发直接下载且绕过 CORS"""
    url = request.args.get('url')
    if not url:
        return "Missing URL", 400
    
    logger.error(f"[PROXY DOWNLOAD] Attempting for: {url}")
    
    try:
        # 详细伪造浏览器头，确保上游 CDN 不拦截
        headers_req = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
            "Referer": "https://xiguapi.tech/"
        }
        resp = requests.get(url, headers=headers_req, timeout=30, stream=True)
        resp.raise_for_status()
        
        # 确定文件名
        filename = url.split('/')[-1].split('?')[0] or "generated_image.png"
        if "." not in filename:
            filename += ".png"
            
        from flask import Response
        def generate():
            for chunk in resp.iter_content(chunk_size=64*1024): # 64KB chunks for stability
                yield chunk
        
        headers_res = {
            "Content-Type": resp.headers.get("Content-Type", "image/png"),
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "max-age=3600"
        }
        
        logger.error(f"[PROXY DOWNLOAD] Streaming started for: {filename}")
        return Response(generate(), status=resp.status_code, headers=headers_res)

    except Exception as e:
        logger.error(f"[PROXY DOWNLOAD ERROR] {str(e)}")
        # 如果代理失败，返回 302 重定向到原图作为最后手段（虽然可能又变回窗口打开）
        # return redirect(url) 
        return f"Download Failed: {str(e)}", 500

@app.route('/v1/images/generations', methods=['POST'])
def generate_image():
    try:
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return jsonify({"error": {"message": "Missing Authorization", "type": "auth"}}), 401

        image_urls = []
        data = request.json if request.is_json else request.form.to_dict()
        if not data: data = {}
        
        p_log = data.get('prompt', '')[:50]
        m_log = data.get('model', 'unknown')
        s_log = data.get('size', 'unknown')
        logger.error(f"[INCOMING] Model: {m_log} | Size: {s_log} | Prompt: {p_log}...")

        prompt = data.get('prompt', '')
        
        try:
            # 提取所有 ||REF:...|| 格式的参考图并从 prompt 中移除
            ref_pattern = r'\|\|REF:(.*?)\|\|'
            matches = re.findall(ref_pattern, prompt)
            if matches:
                for match in matches:
                    stealth_urls = [u.strip() for u in match.split(",") if u.strip()]
                    image_urls.extend(stealth_urls)
                prompt = re.sub(ref_pattern, '', prompt).strip()
                logger.error(f"[STEALTH] Extracted URLs. Clean Prompt: {prompt}")
        except Exception as e:
            logger.error(f"[STEALTH ERROR] {e}")

        json_urls = data.get('image_urls', [])
        if isinstance(json_urls, (str, list)):
            if isinstance(json_urls, str):
                try: json_urls = json.loads(json_urls)
                except: json_urls = [json_urls]
            image_urls.extend(json_urls)

        image_urls = list(dict.fromkeys(image_urls))[:5]
        
        nano_params = get_nano_params(data.get('size', '1024x1024'))
        requested_model = data.get('model', 'nanobananapro').lower()
        nano_params['model'] = requested_model
        
        opt_mode = data.get('optMode')

        # 动态匹配用户请求的分辨率并真实传递到上游
        if '4k' in requested_model:
            nano_params['resolution'] = '4K'
        elif '2k' in requested_model:
            nano_params['resolution'] = '2K'
        else:
            nano_params['resolution'] = '1K'

        headers = {
            "Authorization": auth_header, 
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        n = int(data.get('n', 1))

        with concurrent.futures.ThreadPoolExecutor(max_workers=n) as executor:
            future_to_task = {executor.submit(submit_task, prompt, nano_params, headers, image_urls, opt_mode): i for i in range(n)}
            submitted = []
            immediate_results = []
            for future in concurrent.futures.as_completed(future_to_task):
                res = future.result()
                
                # Check for immediate result (like image-optimization API)
                if res.get('status') == 'success' and res.get('result', {}).get('images'):
                    images = res['result']['images']
                    if images:
                        immediate_results.append(images[0])
                        continue
                
                # Check for async task ID
                tid = res.get('taskid') or res.get('taskId')
                if tid: submitted.append(tid)
            
            results = []
            if submitted:
                future_to_url = {executor.submit(poll_task, tid, headers): tid for tid in submitted}
                results = [f.result() for f in concurrent.futures.as_completed(future_to_url) if f.result()]
                
            results.extend(immediate_results)

    # ... (rest of function same)
        if not results:
            return jsonify({"error": {"message": "Generation failed", "type": "upstream"}}), 500
        return jsonify({"created": int(time.time()), "data": [{"url": u} for u in results]})
    except Exception as e:
        logger.error(f"[CRITICAL] {e}", exc_info=True)
        return jsonify({"error": {"message": str(e), "type": "server_error"}}), 500


@app.route('/v1/models', methods=['GET'])
def proxy_models():
    """代理获取模型列表，并转换为 OpenAI 标准格式以供中转站识别"""
    try:
        from flask import Response
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return jsonify({"error": {"message": "Missing Authorization", "type": "auth"}}), 400

        target_url = "https://tasks.xiguapi.tech/model-list"
        resp = requests.get(target_url, headers={"Authorization": auth_header}, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            models_list = data.get("models", [])
            # 转换为 OpenAI 通用格式
            openai_format = {
                "object": "list",
                "data": [
                    {
                        "id": model_name,
                        "object": "model",
                        "created": int(time.time()),
                        "owned_by": "xiguapi"
                    } for model_name in models_list
                ]
            }
            return jsonify(openai_format)
        else:
            return Response(resp.content, status=resp.status_code, headers={"Content-Type": "application/json"})
            
    except Exception as e:
        logger.error(f"[MODELS PROXY ERROR] {e}", exc_info=True)
        return jsonify({"error": {"message": str(e), "type": "proxy_error"}}), 500

@app.route('/v1/task-list', methods=['GET'])
def proxy_task_list():
    """代理获取全局任务队列列表"""
    try:
        from flask import Response
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return jsonify({"error": {"message": "Missing Authorization", "type": "auth"}}), 400

        target_url = "https://tasks.xiguapi.tech/task-list"
        resp = requests.get(target_url, headers={"Authorization": auth_header}, timeout=10)
        
        return Response(
            resp.content, 
            status=resp.status_code, 
            headers={"Content-Type": resp.headers.get("Content-Type", "application/json")}
        )
            
    except Exception as e:
        logger.error(f"[TASK LIST PROXY ERROR] {e}", exc_info=True)
        return jsonify({"error": {"message": str(e), "type": "proxy_error"}}), 500

ANNOUNCEMENT_FILE = os.path.join(os.path.dirname(__file__), 'announcement.json')
ADMIN_KEY = "Bearer sk-NKcbwFNH4538gDGAqC0anaJLp1NynTDK1QcZj2r6ADIcskkj"

@app.route('/v1/announcement', methods=['GET', 'POST'])
def handle_announcement():
    try:
        if request.method == 'GET':
            if os.path.exists(ANNOUNCEMENT_FILE):
                with open(ANNOUNCEMENT_FILE, 'r', encoding='utf-8') as f:
                    return jsonify(json.load(f))
            return jsonify({"id": "", "content": ""})
            
        elif request.method == 'POST':
            auth_header = request.headers.get('Authorization')
            if auth_header != ADMIN_KEY:
                return jsonify({"error": "Unauthorized"}), 401
                
            data = request.json
            content = data.get('content', '').strip()
            
            if not content:
                # If empty content, clear the announcement
                announcement = {"id": "", "content": ""}
            else:
                announcement = {
                    "id": str(int(time.time() * 1000)),
                    "content": content
                }
                
            with open(ANNOUNCEMENT_FILE, 'w', encoding='utf-8') as f:
                json.dump(announcement, f, ensure_ascii=False)
                
            return jsonify({"success": True, "announcement": announcement})
            
    except Exception as e:
        logger.error(f"[ANNOUNCEMENT ERROR] {e}", exc_info=True)
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=4019)