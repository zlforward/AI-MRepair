-- 创建视频存储桶
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'videos',
  'videos',
  true,
  524288000, -- 500MB 限制
  ARRAY['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska']
)
ON CONFLICT (id) DO NOTHING;

-- 创建存储策略：允许所有人上传
CREATE POLICY "允许所有人上传视频" ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'videos');

-- 创建存储策略：允许所有人查看视频
CREATE POLICY "允许所有人查看视频" ON storage.objects
FOR SELECT
USING (bucket_id = 'videos');

-- 创建存储策略：允许所有人删除视频
CREATE POLICY "允许所有人删除视频" ON storage.objects
FOR DELETE
USING (bucket_id = 'videos');