import type { GenerationParams } from '../types';
import { useStore } from '../store/useStore';

export const apiService = {
  async uploadFile(file: File): Promise<string> {
    const { pythonServerUrl } = useStore.getState().settings;
    const formData = new FormData();
    formData.append('file', file);
    
    const resp = await fetch(`${pythonServerUrl}/upload`, {
      method: 'POST',
      body: formData,
    });
    
    if (!resp.ok) throw new Error('图片上传失败');
    const data = await resp.json();
    return data.url;
  },

  async generateImage(params: GenerationParams): Promise<string[]> {
    const { apiKey, apiUrl } = useStore.getState().settings;
    if (!apiKey) throw new Error('请先设置 API Key');

    const body: Record<string, any> = {
      model: params.model,
      prompt: params.prompt,
      size: params.size,
      n: params.num,
    };

    if (params.optMode && params.model === 'image-optimization') {
      body.optMode = params.optMode;
    }

    if (params.imageUrls && params.imageUrls.length > 0) {
      // 将所有参考图以 ||REF:url|| 的形式拼接到 prompt 开头
      const refPrefix = params.imageUrls.map(url => `||REF:${url}||`).join(' ');
      body.prompt = `${refPrefix} ${params.prompt}`;
      // 同时保留 image_urls 字段以防未来 API 升级支持
      body.image_urls = params.imageUrls;
    }

    const response = await fetch(`${apiUrl}/v1/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const err = await response.json();
      let errorMsg = err.error?.message || '生成失败';
      
      if (typeof errorMsg === 'string') {
        const lowerMsg = errorMsg.toLowerCase();
        
        // --- 核心报错全量拦截 ---
        if (lowerMsg.includes('token quota is not enough')) {
          errorMsg = '您的API_KEY余额不足，请及时充值！';
        } else if (lowerMsg.includes('invalid api key') || lowerMsg.includes('incorrect api key')) {
          errorMsg = 'API Key 无效或填写错误，请检查设置。';
        } else if (lowerMsg.includes('invalid prompt') || lowerMsg.includes('safety system')) {
          errorMsg = '提示词可能包含违规内容，已被系统拦截。';
        } else if (lowerMsg.includes('rate limit') || lowerMsg.includes('too many requests')) {
          errorMsg = '当前并发请求过多，请稍后再试。';
        } else if (lowerMsg.includes('bad request') && lowerMsg.includes('parameter')) {
          errorMsg = '生成参数错误，请检查分辨率、比例或模型选择。';
        } else if (lowerMsg.includes('timeout') || response.status === 504) {
          errorMsg = '上游服务响应超时，请重试。';
        } else if (response.status === 500 || lowerMsg.includes('internal server error')) {
          errorMsg = '上游底层服务异常，请稍后再试。';
        }
      }
      
      throw new Error(errorMsg);
    }

    const data = await response.json();
    return data.data.map((d: { url: string }) => d.url);
  },

  getDownloadUrl(imageUrl: string): string {
    const { pythonServerUrl } = useStore.getState().settings;
    return `${pythonServerUrl}/proxy_download?url=${encodeURIComponent(imageUrl)}`;
  },

  async checkBalance(apiKey: string): Promise<{ total: number; used: number; remaining: number } | null> {
    const { apiUrl } = useStore.getState().settings;
    if (!apiKey) throw new Error('请先设置 API Key');

    try {
      // 1. 获取总额度
      const subResponse = await fetch(`${apiUrl}/v1/dashboard/billing/subscription`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${apiKey}` },
      });

      if (!subResponse.ok) {
        if (subResponse.status === 401) throw new Error('API Key 无效或未授权 (401)');
        throw new Error(`获取总额度失败 (状态码: ${subResponse.status})`);
      }
      const subData = await subResponse.json();
      
      // 2. 获取已用额度
      const today = new Date();
      const startDate = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
      const endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
      
      const usageResponse = await fetch(`${apiUrl}/v1/dashboard/billing/usage?start_date=${startDate}&end_date=${endDate}`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${apiKey}` },
      });

      let total = 0;
      let used = 0;

      if (subData && typeof subData.hard_limit_usd === 'number') {
        total = subData.hard_limit_usd;
      }

      if (usageResponse.ok) {
        const usageData = await usageResponse.json();
        if (usageData && typeof usageData.total_usage === 'number') {
          // One-API total_usage is in cents, so divide by 100.
          // For standard OpenAI API, total_usage is also sometimes in cents.
          used = usageData.total_usage / 100;
        }
      }

      const remaining = total - used;
      
      if (total > 0) {
        return { total, used, remaining };
      }
      return null;
    } catch (error: unknown) {
      const err = error as Error;
      throw new Error(err.message || '网络异常或请求中断');
    }
  },

  async getTasks(): Promise<any[]> {
    const { apiKey, pythonServerUrl } = useStore.getState().settings;
    if (!apiKey) throw new Error('请先设置 API Key');

    try {
      const response = await fetch(`${pythonServerUrl}/v1/task-list`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error('获取任务列表失败');
      }

      const data = await response.json();
      return data.tasks || [];
    } catch (error) {
      console.error('Failed to get tasks:', error);
      return [];
    }
  },

  async getAnnouncement(): Promise<{ id: string; content: string } | null> {
    const { pythonServerUrl } = useStore.getState().settings;
    try {
      const response = await fetch(`${pythonServerUrl}/v1/announcement`, {
        method: 'GET'
      });
      if (!response.ok) return null;
      const data = await response.json();
      if (data.id && data.content) return data;
      return null;
    } catch {
      return null;
    }
  },

  async publishAnnouncement(content: string, adminKey: string): Promise<boolean> {
    const { pythonServerUrl } = useStore.getState().settings;
    try {
      const response = await fetch(`${pythonServerUrl}/v1/announcement`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminKey}`
        },
        body: JSON.stringify({ content })
      });
      return response.ok;
    } catch {
      return false;
    }
  }
};
