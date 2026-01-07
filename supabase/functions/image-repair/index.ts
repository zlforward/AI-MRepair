// 图片修复Edge Function
// 使用图片生成与编辑API修复穿帮图片

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RepairRequest {
  imageBase64: string; // 纯Base64字符串（不含前缀）
  mimeType: string; // image/png, image/jpeg, image/webp
  defectDescription: string; // 穿帮描述
  defectType: string; // 穿帮类型
}

Deno.serve(async (req) => {
  // 处理CORS预检请求
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageBase64, mimeType, defectDescription, defectType }: RepairRequest = await req.json();

    if (!imageBase64 || !mimeType) {
      return new Response(
        JSON.stringify({ error: '缺少必要参数' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 生成修复提示词
    const repairPrompt = generateRepairPrompt(defectDescription, defectType);

    console.log('提交图片修复任务...');
    console.log('提示词:', repairPrompt);

    // 1. 提交图片生成任务
    const submitResponse = await fetch(
      'https://api-integrations.appmiaoda.com/app-8rhthg2zdzi9/api-BYdwzE2qzDDL/image-generation/submit',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                inline_data: {
                  mime_type: mimeType,
                  data: imageBase64 // 纯Base64字符串
                }
              },
              {
                text: repairPrompt
              }
            ]
          }]
        })
      }
    );

    const submitResult = await submitResponse.json();

    if (submitResult.status !== 0) {
      throw new Error(submitResult.message || '提交任务失败');
    }

    const taskId = submitResult.data.taskId;
    console.log('任务ID:', taskId);

    // 2. 轮询查询任务状态（最多10分钟）
    const maxAttempts = 60; // 10分钟 / 10秒
    let attempts = 0;

    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 10000)); // 等待10秒

      console.log(`查询任务状态 (${attempts + 1}/${maxAttempts})...`);

      const queryResponse = await fetch(
        'https://api-integrations.appmiaoda.com/app-8rhthg2zdzi9/api-eLMlJRg7r4j9/image-generation/task',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ taskId })
        }
      );

      const queryResult = await queryResponse.json();

      if (queryResult.status !== 0) {
        throw new Error(queryResult.message || '查询任务失败');
      }

      const taskStatus = queryResult.data.status;

      if (taskStatus === 'SUCCESS') {
        console.log('任务成功完成');
        return new Response(
          JSON.stringify({
            success: true,
            taskId,
            imageUrl: queryResult.data.result.imageUrl,
            prompt: repairPrompt
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      } else if (taskStatus === 'FAILED' || taskStatus === 'TIMEOUT') {
        const errorMsg = queryResult.data.error?.message || '任务失败';
        throw new Error(errorMsg);
      }

      attempts++;
    }

    // 超时
    throw new Error('任务处理超时（10分钟）');

  } catch (error) {
    console.error('图片修复失败:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : '未知错误',
        success: false
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// 生成修复提示词
function generateRepairPrompt(defectDescription: string, defectType: string): string {
  const typePrompts: Record<string, string> = {
    physics: '修复物理规则违背问题，确保物体运动轨迹、光影效果、力学状态符合真实物理规律',
    temporal: '修复时空逻辑问题，移除不符合场景时代背景的元素，确保场景一致性',
    props: '修复道具着装一致性问题，确保道具和服装在整个场景中保持一致',
    compositing: '修复后期合成瑕疵，消除抠像残留、优化特效融合，使画面自然协调',
    audio_sync: '修复音视频同步问题，调整画面使其与音频匹配'
  };

  const basePrompt = typePrompts[defectType] || '修复图片中的穿帮问题';

  return `${basePrompt}。具体问题：${defectDescription}。要求：保持原图风格和色调，只修复问题区域，确保修复后的画面自然真实，没有明显的编辑痕迹。输出高清画质。`;
}
