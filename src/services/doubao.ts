// 豆包 API 服务
const DOUBAO_API_KEY = import.meta.env.VITE_DOUBAO_API_KEY;
const DOUBAO_MODEL = import.meta.env.VITE_DOUBAO_MODEL;
const DOUBAO_API_URL = import.meta.env.VITE_DOUBAO_API_URL;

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

/**
 * 调用豆包 API 检测视频穿帮
 * @param videoUrl 视频的公网URL（需无防盗链）
 * @returns 检测结果数组
 */
export async function detectVideoDefects(videoUrl: string): Promise<DoubaoDetectionResult[]> {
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
                type: 'video_url',
                video_url: videoUrl
              },
              {
                type: 'text',
                text: `请检测该视频中的穿帮镜头，并以JSON格式输出结果。要求：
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
}`
              }
            ]
          }
        ],
        temperature: 0.1,
        max_tokens: 4000,
        stream: false
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('豆包API调用失败:', errorText);
      throw new Error(`API调用失败: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    // 解析返回的内容
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('API返回内容为空');
    }

    // 尝试从返回内容中提取JSON
    let parsedResult;
    try {
      // 如果返回的是纯JSON
      parsedResult = JSON.parse(content);
    } catch {
      // 如果返回的是包含JSON的文本，尝试提取
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedResult = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('无法从返回内容中解析JSON');
      }
    }

    return parsedResult.defects || [];
  } catch (error) {
    console.error('检测视频穿帮失败:', error);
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
