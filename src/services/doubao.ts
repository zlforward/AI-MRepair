// 豆包 API 服务
const DOUBAO_API_KEY = import.meta.env.VITE_DOUBAO_API_KEY;
const DOUBAO_MODEL = import.meta.env.VITE_DOUBAO_MODEL;
const DOUBAO_API_URL = import.meta.env.VITE_DOUBAO_API_URL;

async function preflightVideoUrl(url: string) {
  const MAX_SIZE_BYTES = 500 * 1024 * 1024;
  if (!/^https?:\/\//i.test(url)) {
    return { ok: false, reason: 'URL必须是HTTP或HTTPS可公开访问地址' };
  }
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-1', 'Cache-Control': 'no-cache' },
    });
    if (!res.ok && res.status !== 206) {
      return { ok: false, reason: `视频URL不可达，HTTP ${res.status}` };
    }
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('video')) {
      return { ok: false, reason: 'Content-Type非视频类型' };
    }
    let size = 0;
    const cl = res.headers.get('content-length');
    if (cl) {
      size = Number(cl);
    } else {
      const cr = res.headers.get('content-range');
      const total = cr?.split('/')?.[1];
      size = total ? Number(total) : 0;
    }
    if (size && size > MAX_SIZE_BYTES) {
      return { ok: false, reason: '视频文件过大，建议≤500MB' };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: '无法访问视频URL或跨域受限' };
  }
}

export interface DoubaoDetectionResult {
  defect_type: 'physics' | 'temporal' | 'props' | 'compositing' | 'audio_sync';
  severity: 'minor' | 'moderate' | 'severe';
  start_time: number;
  end_time: number;
  start_frame: number;
  end_frame: number;
  description: string;
  confidence: number;
  bbox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface DoubaoApiLog {
  requestBody: Record<string, unknown>;
  responseBody?: Record<string, unknown>;
  requestTime: string;
  responseTime?: string;
  duration?: number;
  status?: number;
  error?: string;
}

const PROMPT_TEXT = `请检测该视频中的穿帮镜头，并以JSON格式输出结果。要求：
1. 检测物理规则违背（运动轨迹、光影一致性、力学状态）
2. 检测时空逻辑问题（不符合场景的元素）
3. 检测道具着装一致性问题
4. 检测后期合成瑕疵（抠像残留、特效融合）
5. 检测音视频同步问题

请按以下JSON格式返回（返回数组，每个问题一个对象）：
{
  "defects": [
    {
      "defect_type": "physics|temporal|props|compositing|audio_sync",
      "severity": "minor|moderate|severe",
      "start_time": 开始时间（秒）,
      "end_time": 结束时间（秒）,
      "start_frame": 开始帧数,
      "end_frame": 结束帧数,
      "description": "详细描述问题",
      "confidence": 0.0-1.0之间的置信度,
      "bbox": {
        "x": 问题区域左上角X坐标（可选）,
        "y": 问题区域左上角Y坐标（可选）,
        "width": 问题区域宽度（可选）,
        "height": 问题区域高度（可选）
      }
    }
  ]
}`;

async function urlToBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Fetch failed: ${response.statusText}`);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    throw new Error(`视频转Base64失败: ${error instanceof Error ? error.message : String(error)}`);
  }
}

const ARK_BASE_URL = 'https://ark.cn-beijing.volces.com/api/v3';
const FILES_API_URL = `${ARK_BASE_URL}/files`;
const RESPONSES_API_URL = `${ARK_BASE_URL}/responses`;

async function uploadVideoViaFilesAPI(videoUrl: string, onLog?: (log: DoubaoApiLog) => void): Promise<string> {
  if (onLog) {
    onLog({ requestBody: { method: 'files_api', step: 'upload_start', videoUrl, preprocess: { fps: 0.3 } }, requestTime: new Date().toISOString() });
  }
  const fetchResp = await fetch(videoUrl);
  if (!fetchResp.ok) throw new Error(`下载视频失败: ${fetchResp.status} ${fetchResp.statusText}`);
  const blob = await fetchResp.blob();
  const form = new FormData();
  form.append('file', blob, 'video.mp4');
  form.append('purpose', 'user_data');
  form.append('preprocess_configs[video][fps]', String(0.3));
  const uploadResp = await fetch(FILES_API_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${DOUBAO_API_KEY}` },
    body: form
  });
  if (!uploadResp.ok) {
    const t = await uploadResp.text();
    throw new Error(`Files API上传失败: ${uploadResp.status} ${t}`);
  }
  const uploadData = await uploadResp.json();
  const fileId = uploadData?.id;
  if (!fileId) throw new Error('Files API未返回file_id');
  let status = uploadData?.status;
  const startPoll = Date.now();
  while (status === 'processing') {
    await new Promise((r) => setTimeout(r, 1500));
    const statResp = await fetch(`${FILES_API_URL}/${fileId}`, { headers: { 'Authorization': `Bearer ${DOUBAO_API_KEY}` } });
    if (!statResp.ok) break;
    const statData = await statResp.json();
    status = statData?.status;
    if (Date.now() - startPoll > 60000) throw new Error('Files API处理超时');
  }
  if (onLog) {
    onLog({ requestBody: { method: 'files_api', step: 'upload_done', fileId, status }, requestTime: new Date().toISOString() });
  }
  return fileId as string;
}

async function detectViaResponsesAPI(fileId: string, onLog?: (log: DoubaoApiLog) => void): Promise<DoubaoDetectionResult[]> {
  const body = {
    model: DOUBAO_MODEL,
    input: [
      {
        role: 'user',
        content: [
          { type: 'input_video', file_id: fileId },
          { type: 'input_text', text: PROMPT_TEXT }
        ]
      }
    ],
    stream: false,
    store: false
  };
  if (onLog) {
    onLog({ requestBody: { method: 'responses_api', ...body }, requestTime: new Date().toISOString() });
  }
  const resp = await fetch(RESPONSES_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DOUBAO_API_KEY}`
    },
    body: JSON.stringify(body)
  });
  if (!resp.ok) {
    const t = await resp.text();
    if (onLog) {
      onLog({ requestBody: { method: 'responses_api_failed' }, requestTime: new Date().toISOString(), error: `${resp.status} ${t}` });
    }
    throw new Error(`Responses API失败: ${resp.status} ${t}`);
  }
  const json = await resp.json();
  if (onLog) {
    onLog({ responseBody: json, requestTime: new Date().toISOString(), responseTime: new Date().toISOString(), status: 200 });
  }
  let text = json?.output_text || json?.response?.output_text || '';
  if (!text) {
    const out = json?.output || json?.response?.output || json?.response?.output_items || [];
    if (Array.isArray(out)) {
      for (const item of out) {
        if (typeof item?.text === 'string') text += item.text;
        if (Array.isArray(item?.content)) {
          for (const c of item.content) {
            if (typeof c?.text === 'string') text += c.text;
          }
        }
      }
    }
  }
  let parsed: any;
  try {
    parsed = JSON.parse(text);
  } catch {
    const m = typeof text === 'string' ? text.match(/\{[\s\S]*\}/) : null;
    if (m) parsed = JSON.parse(m[0]);
  }
  const defects = parsed?.defects || [];
  if (!Array.isArray(defects)) throw new Error('Responses API返回不包含defects');
  return defects as DoubaoDetectionResult[];
}

/**
 * 调用豆包 API 检测视频穿帮
 * @param videoUrl 视频的公网URL（需无防盗链）
 * @param onLog 日志回调函数
 * @returns 检测结果数组
 */
export async function detectVideoDefects(
  videoUrl: string,
  onLog?: (log: DoubaoApiLog) => void
): Promise<DoubaoDetectionResult[]> {
  const preflight = await preflightVideoUrl(videoUrl);
  if (!preflight.ok) {
    throw new Error(preflight.reason || '视频URL预检失败');
  }
  console.log('=== 豆包API调用开始 ===');
  console.log('视频URL:', videoUrl);
  console.log('API配置:', {
    url: DOUBAO_API_URL,
    model: DOUBAO_MODEL,
    apiKey: DOUBAO_API_KEY ? `${DOUBAO_API_KEY.substring(0, 10)}...` : '未配置'
  });

  // 优先走Files API + Responses API
  try {
    const fileId = await uploadVideoViaFilesAPI(videoUrl, onLog);
    const defects = await detectViaResponsesAPI(fileId, onLog);
    console.log(`Responses API检测到 ${defects.length} 个穿帮问题`);
    return defects;
  } catch (e) {
    console.warn('Files/Responses路径失败，回退到Chat Completions');
    if (onLog) {
      onLog({ requestBody: { method: 'fallback_to_chat' }, requestTime: new Date().toISOString(), error: e instanceof Error ? e.message : String(e) });
    }
  }

  let requestBody = {
    model: DOUBAO_MODEL,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'video_url', video_url: { url: videoUrl } },
          { type: 'text', text: PROMPT_TEXT }
        ]
      }
    ],
    temperature: 0.1,
    stream: true
  };

  console.log('=== 请求报文 ===');
  console.log(JSON.stringify(requestBody, null, 2));

  const requestTime = new Date().toISOString();
  const startTime = Date.now();

  // 初始化日志
  const apiLog: DoubaoApiLog = {
    requestBody,
    requestTime
  };
  if (onLog) {
    onLog(apiLog);
  }

  let response: Response;
  try {
    console.log('发送请求到豆包API...');
    
    response = await fetch(DOUBAO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DOUBAO_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    // 检查是否超时，如果超时则尝试Base64
    if (!response.ok && response.status === 400) {
      const errorText = await response.text();
      // 检查超时相关的错误信息
      if (errorText.includes('Timeout') || errorText.includes('timeout')) {
        console.warn('视频URL处理超时，尝试切换Base64模式...');
        
        // 更新日志
        if (onLog) {
           onLog({
             ...apiLog,
             status: 400,
             error: 'URL超时，切换Base64重试'
           });
        }

        const base64Url = await urlToBase64(videoUrl);
        
        // 更新请求体
        requestBody = {
          ...requestBody,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'video_url', video_url: { url: base64Url } },
                { type: 'text', text: PROMPT_TEXT }
              ]
            }
          ]
        };

        // 重新记录日志（截断Base64）
        if (onLog) {
           const logBody = JSON.parse(JSON.stringify(requestBody));
           if (logBody.messages?.[0]?.content?.[0]?.video_url?.url) {
             logBody.messages[0].content[0].video_url.url = 'data:video/mp4;base64,...(truncated)';
           }
           onLog({
             requestBody: logBody,
             requestTime: new Date().toISOString(),
             error: undefined
           });
        }

        // 重试请求
        response = await fetch(DOUBAO_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${DOUBAO_API_KEY}`
          },
          body: JSON.stringify(requestBody)
        });
      } else {
        // 如果不是超时错误，恢复errorText以便后续抛出
        console.error('=== API错误响应 ===');
        console.error('状态码:', response.status);
        console.error('错误内容:', errorText);
        
        apiLog.status = response.status;
        apiLog.error = `${response.status} ${response.statusText}: ${errorText}`;
        if (onLog) onLog(apiLog);
        
        throw new Error(`API调用失败: ${response.status} ${response.statusText}\n${errorText}`);
      }
    }

    const requestDuration = Date.now() - startTime;
    const responseTime = new Date().toISOString();
    
    apiLog.duration = requestDuration;
    apiLog.responseTime = responseTime;
    apiLog.status = response.status;

    console.log(`请求耗时: ${requestDuration}ms`);
    console.log('响应状态:', response.status, response.statusText);
    console.log('响应头:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorText = await response.text();
      console.error('=== API错误响应 ===');
      console.error('状态码:', response.status);
      console.error('错误内容:', errorText);
      
      apiLog.error = `${response.status} ${response.statusText}: ${errorText}`;
      
      // 调用日志回调
      if (onLog) {
        onLog(apiLog);
      }
      
      throw new Error(`API调用失败: ${response.status} ${response.statusText}\n${errorText}`);
    }

    // 处理流式响应
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    let fullContent = '';

    if (reader) {
      console.log('开始读取流式响应...');
      
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          console.log('流式响应读取完成');
          break;
        }
        
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            
            if (data === '[DONE]') {
              console.log('收到结束标记');
              continue;
            }
            
            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content || '';
              fullContent += content;
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }
    }

    console.log('=== 完整响应内容 ===');
    console.log(fullContent);
    
    // 构造响应体用于日志
    apiLog.responseBody = {
      content: fullContent,
      stream: true
    };
    
    // 调用日志回调
    if (onLog) {
      onLog(apiLog);
    }
    
    // 解析返回的内容
    if (!fullContent) {
      console.error('API返回内容为空');
      throw new Error('API返回内容为空');
    }

    console.log('=== API返回内容 ===');
    console.log(fullContent);

    // 尝试从返回内容中提取JSON
    let parsedResult;
    try {
      // 如果返回的是纯JSON
      parsedResult = JSON.parse(fullContent);
      console.log('成功解析JSON格式响应');
    } catch {
      // 如果返回的是包含JSON的文本，尝试提取
      console.log('尝试从文本中提取JSON...');
      const jsonMatch = fullContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedResult = JSON.parse(jsonMatch[0]);
        console.log('成功从文本中提取JSON');
      } else {
        console.error('无法从返回内容中解析JSON');
        throw new Error('无法从返回内容中解析JSON');
      }
    }

    console.log('=== 解析后的检测结果 ===');
    console.log(JSON.stringify(parsedResult, null, 2));

    const defects = parsedResult.defects || [];
    console.log(`检测到 ${defects.length} 个穿帮问题`);
    console.log('=== 豆包API调用结束 ===');

    return defects;
  } catch (error) {
    console.error('=== 豆包API调用失败 ===');
    console.error('错误类型:', error instanceof Error ? error.constructor.name : typeof error);
    console.error('错误信息:', error instanceof Error ? error.message : String(error));
    console.error('错误堆栈:', error instanceof Error ? error.stack : '无堆栈信息');
    
    // 更新错误日志
    if (!apiLog.error) {
      apiLog.error = error instanceof Error ? error.message : String(error);
    }
    
    // 调用日志回调
    if (onLog) {
      onLog(apiLog);
    }
    
    throw error;
  }
}

/**
 * 调用豆包 API 分析单帧图片
 * @param imageUrl 图片的公网URL
 * @param prompt 分析提示词
 * @returns 分析结果
 */
export async function analyzeFrame(imageUrl: string, prompt: string): Promise<string> {
  try {
    const response = await fetch(DOUBAO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DOUBAO_API_KEY}`
      },
      body: JSON.stringify({
        model: DOUBAO_MODEL,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl
                }
              },
              {
                type: 'text',
                text: prompt
              }
            ]
          }
        ],
        temperature: 0.1,
        max_tokens: 1000,
        stream: false
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('豆包API调用失败:', errorText);
      throw new Error(`API调用失败: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  } catch (error) {
    console.error('分析帧图片失败:', error);
    throw error;
  }
}

/**
 * 生成修复建议
 * @param defectType 穿帮类型
 * @param description 问题描述
 * @returns 修复建议
 */
export async function generateRepairSuggestion(
  defectType: string,
  description: string
): Promise<string> {
  try {
    const response = await fetch(DOUBAO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DOUBAO_API_KEY}`
      },
      body: JSON.stringify({
        model: DOUBAO_MODEL,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `针对以下视频穿帮问题，请提供详细的修复建议：
                
问题类型：${defectType}
问题描述：${description}

请提供：
1. 修复方法
2. 技术实现要点
3. 注意事项`
              }
            ]
          }
        ],
        temperature: 0.3,
        max_tokens: 1000,
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`API调用失败: ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '暂无修复建议';
  } catch (error) {
    console.error('生成修复建议失败:', error);
    return '生成修复建议失败，请稍后重试';
  }
}
