// FFmpeg全局管理器 - 单例模式，懒加载
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';

class FFmpegManager {
  private static instance: FFmpegManager;
  private ffmpeg: FFmpeg | null = null;
  private loading: boolean = false;
  private loaded: boolean = false;
  private loadPromise: Promise<FFmpeg> | null = null;

  private constructor() {}

  public static getInstance(): FFmpegManager {
    if (!FFmpegManager.instance) {
      FFmpegManager.instance = new FFmpegManager();
    }
    return FFmpegManager.instance;
  }

  public async getFFmpeg(): Promise<FFmpeg> {
    // 如果已经加载完成，直接返回
    if (this.loaded && this.ffmpeg) {
      return this.ffmpeg;
    }

    // 如果正在加载，等待加载完成
    if (this.loading && this.loadPromise) {
      return this.loadPromise;
    }

    // 开始加载
    this.loading = true;
    this.loadPromise = this.loadFFmpegCore();
    
    try {
      const ffmpeg = await this.loadPromise;
      this.loaded = true;
      this.loading = false;
      return ffmpeg;
    } catch (error) {
      this.loading = false;
      this.loadPromise = null;
      throw error;
    }
  }

  private async loadFFmpegCore(): Promise<FFmpeg> {
    if (this.ffmpeg) {
      return this.ffmpeg;
    }

    this.ffmpeg = new FFmpeg();

    this.ffmpeg.on('log', ({ message }) => {
      console.log('[FFmpeg]', message);
    });

    try {
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
      await this.ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      
      console.log('[FFmpeg] 加载完成');
      return this.ffmpeg;
    } catch (error) {
      console.error('[FFmpeg] 加载失败:', error);
      this.ffmpeg = null;
      throw error;
    }
  }

  public isLoaded(): boolean {
    return this.loaded;
  }

  public isLoading(): boolean {
    return this.loading;
  }
}

export default FFmpegManager;
