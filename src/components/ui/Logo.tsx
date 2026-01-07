// 专业Logo组件 - 影视AI修复大师
interface LogoProps {
  size?: number;
  className?: string;
  animated?: boolean;
}

export default function Logo({ size = 40, className = '', animated = true }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="logo-gradient-1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="hsl(190, 95%, 50%)" />
          <stop offset="50%" stopColor="hsl(160, 85%, 50%)" />
          <stop offset="100%" stopColor="hsl(210, 95%, 55%)" />
        </linearGradient>
        <linearGradient id="logo-gradient-2" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="hsl(190, 95%, 60%)" />
          <stop offset="100%" stopColor="hsl(160, 85%, 60%)" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      {/* 外圈 - 电影胶片效果 */}
      <circle
        cx="50"
        cy="50"
        r="45"
        stroke="url(#logo-gradient-1)"
        strokeWidth="2"
        fill="none"
        opacity="0.3"
      />
      
      {/* 中圈 - 旋转光环 */}
      <circle
        cx="50"
        cy="50"
        r="38"
        stroke="url(#logo-gradient-2)"
        strokeWidth="1.5"
        fill="none"
        strokeDasharray="8 4"
        opacity="0.5"
      >
        {animated && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 50 50"
            to="360 50 50"
            dur="20s"
            repeatCount="indefinite"
          />
        )}
      </circle>

      {/* 主图标 - 视频帧+AI修复 */}
      <g filter="url(#glow)">
        {/* 视频帧 */}
        <rect
          x="25"
          y="30"
          width="50"
          height="40"
          rx="4"
          stroke="url(#logo-gradient-1)"
          strokeWidth="2.5"
          fill="none"
        />
        
        {/* 胶片孔 */}
        <rect x="28" y="34" width="3" height="3" fill="url(#logo-gradient-1)" rx="1" />
        <rect x="28" y="63" width="3" height="3" fill="url(#logo-gradient-1)" rx="1" />
        <rect x="69" y="34" width="3" height="3" fill="url(#logo-gradient-1)" rx="1" />
        <rect x="69" y="63" width="3" height="3" fill="url(#logo-gradient-1)" rx="1" />

        {/* AI修复符号 - 魔法棒 */}
        <g transform="translate(42, 42)">
          <line
            x1="0"
            y1="16"
            x2="16"
            y2="0"
            stroke="url(#logo-gradient-2)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* 星星闪光 */}
          <circle cx="16" cy="0" r="3" fill="url(#logo-gradient-2)">
            {animated && (
              <animate
                attributeName="opacity"
                values="1;0.3;1"
                dur="2s"
                repeatCount="indefinite"
              />
            )}
          </circle>
          <line x1="16" y1="-5" x2="16" y2="5" stroke="url(#logo-gradient-2)" strokeWidth="1.5" opacity="0.8">
            {animated && (
              <animate
                attributeName="opacity"
                values="0.8;0.2;0.8"
                dur="2s"
                repeatCount="indefinite"
              />
            )}
          </line>
          <line x1="11" y1="0" x2="21" y2="0" stroke="url(#logo-gradient-2)" strokeWidth="1.5" opacity="0.8">
            {animated && (
              <animate
                attributeName="opacity"
                values="0.8;0.2;0.8"
                dur="2s"
                repeatCount="indefinite"
              />
            )}
          </line>
        </g>
      </g>

      {/* 装饰性粒子 */}
      <circle cx="20" cy="20" r="1.5" fill="url(#logo-gradient-1)" opacity="0.6">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.6;0.1;0.6"
            dur="3s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      <circle cx="80" cy="25" r="1" fill="url(#logo-gradient-2)" opacity="0.5">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.5;0.1;0.5"
            dur="2.5s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      <circle cx="75" cy="75" r="1.5" fill="url(#logo-gradient-1)" opacity="0.6">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.6;0.1;0.6"
            dur="3.5s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      <circle cx="25" cy="80" r="1" fill="url(#logo-gradient-2)" opacity="0.5">
        {animated && (
          <animate
            attributeName="opacity"
            values="0.5;0.1;0.5"
            dur="2.8s"
            repeatCount="indefinite"
          />
        )}
      </circle>
    </svg>
  );
}
