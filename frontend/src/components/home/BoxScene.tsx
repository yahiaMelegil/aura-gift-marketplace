/** Illustrated box that is assembled step by step (.stage rules in scenes.css). */
export function BoxScene({ step }: { step: number }) {
  return (
    <div className="unwrap-stage">
      <div className="halo" aria-hidden="true" />
      <svg viewBox="0 0 400 440" aria-hidden="true" className="stage" data-step={step}>
        <defs>
          <clipPath id="us-above-rim">
            <polygon points="-200,-300 600,-300 600,205 310,205 200,260 90,205 -200,205" />
          </clipPath>
          <clipPath id="us-lid-top">
            <polygon points="200,117.6 318.8,177 200,236.4 81.2,177" />
          </clipPath>
          <linearGradient id="us-gold" x1="0" x2="1">
            <stop offset="0" stopColor="#b98a5e" />
            <stop offset="0.5" stopColor="#f1dcc2" />
            <stop offset="1" stopColor="#d2ac86" />
          </linearGradient>
        </defs>
        <ellipse cx="200" cy="448" rx="128" ry="16" fill="#34232A" opacity="0.14" />
        <g transform="translate(0 66)">
          <g className="stage-float">
            <g className="stage-box">
              {/* body */}
              <polygon points="90,205 200,260 200,370 90,315" style={{ fill: 'var(--c-l)' }} />
              <polygon points="200,260 310,205 310,315 200,370" style={{ fill: 'var(--c-r)' }} />
              <polygon points="90,205 200,150 310,205 200,260" style={{ fill: 'var(--c-in)' }} />
              <polygon points="133,226.5 157,238.5 157,348.5 133,336.5" fill="#b98a5e" />
              <polygon points="243,238.5 267,226.5 267,336.5 243,348.5" fill="#d2ac86" />

              {/* contents, clipped so they rise out of the opening */}
              <g clipPath="url(#us-above-rim)">
                <g className="items">
                  <g className="item item-1">
                    <rect x="142" y="150" width="34" height="110" fill="#FCF6EC" />
                    <rect x="142" y="150" width="11" height="110" fill="#eadfcc" />
                    <ellipse cx="159" cy="150" rx="17" ry="6" fill="#f6ecda" />
                    <line x1="159" y1="150" x2="159" y2="142" stroke="#34232A" strokeWidth="1.5" />
                    <path
                      className="flame"
                      d="M159 141 C152 133 156 127 159 119 C162 127 166 133 159 141Z"
                      fill="#D2AC86"
                    />
                  </g>
                  <g className="item item-2">
                    <rect x="204" y="160" width="42" height="100" rx="6" fill="#e6cda8" />
                    <rect
                      x="210"
                      y="168"
                      width="30"
                      height="46"
                      rx="3"
                      fill="#f7ecd9"
                      opacity="0.85"
                    />
                    <rect x="217" y="144" width="16" height="18" rx="2" fill="#67162D" />
                    <rect x="219" y="139" width="12" height="6" rx="1" fill="#D2AC86" />
                  </g>
                  <g transform="rotate(14 272 205)">
                    <g className="item item-3">
                      <rect x="256" y="160" width="32" height="90" rx="2" fill="#4a2c24" />
                      <path
                        d="M256 183h32M256 206h32M256 229h32M272 160v90"
                        stroke="#6a4337"
                        strokeWidth="1.2"
                        fill="none"
                      />
                      <rect x="256" y="190" width="32" height="12" fill="#D2AC86" />
                    </g>
                  </g>
                  <g className="item item-4">
                    <circle cx="190" cy="236" r="10" fill="#3b2318" />
                    <circle cx="192" cy="216" r="9" fill="#4a2c24" />
                    <path d="M190 206c4-12 12-16 20-14-2 9-9 15-20 14Z" fill="#8a9a6b" />
                  </g>
                </g>
              </g>
            </g>

            {/* lid */}
            <g className="lid stage-box">
              <polygon
                points="81.2,177 200,236.4 200,264.4 81.2,205"
                style={{ fill: 'var(--c-ll)' }}
              />
              <polygon
                points="200,236.4 318.8,177 318.8,205 200,264.4"
                style={{ fill: 'var(--c-lr)' }}
              />
              <polygon
                points="200,117.6 318.8,177 200,236.4 81.2,177"
                style={{ fill: 'var(--c-lt)' }}
              />
              <polygon points="128.6,200.7 152.6,212.7 152.6,240.7 128.6,228.7" fill="#b98a5e" />
              <polygon points="247.4,212.7 271.4,200.7 271.4,228.7 247.4,240.7" fill="#d2ac86" />
              <g clipPath="url(#us-lid-top)">
                <line
                  x1="140.6"
                  y1="147.3"
                  x2="259.4"
                  y2="206.7"
                  stroke="#e6c9a4"
                  strokeWidth="20"
                />
                <line
                  x1="259.4"
                  y1="147.3"
                  x2="140.6"
                  y2="206.7"
                  stroke="#e6c9a4"
                  strokeWidth="20"
                />
              </g>
              <g className="bow-top">
                <path
                  d="M200 172 C168 134 126 148 138 178 C148 200 186 188 200 172Z"
                  fill="url(#us-gold)"
                />
                <path
                  d="M200 172 C232 134 274 148 262 178 C252 200 214 188 200 172Z"
                  fill="url(#us-gold)"
                />
                <path d="M196 176 L174 218 L190 213 L197 227 L205 178Z" fill="#b98a5e" />
                <path d="M204 176 L226 218 L210 213 L203 227 L195 178Z" fill="#d2ac86" />
                <circle cx="200" cy="173" r="10" fill="#f1dcc2" />
              </g>
            </g>

            {/* handwritten card */}
            <g className="card-note">
              <g transform="translate(262 330)">
                <rect
                  x="-64"
                  y="-44"
                  width="128"
                  height="88"
                  rx="3"
                  fill="#FCF6EC"
                  stroke="#D2AC86"
                />
                <path
                  className="card-script"
                  pathLength="160"
                  d="M-46 -18c9-11 13 9 22-2s13-9 22 1 15 8 23-2 12-6 18 0"
                  stroke="#67162D"
                  strokeWidth="1.6"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  className="card-script"
                  pathLength="160"
                  d="M-46 2c8-9 14 8 21-1s14-8 21 1 14 7 21-1"
                  stroke="#67162D"
                  strokeWidth="1.6"
                  fill="none"
                  strokeLinecap="round"
                />
                <circle cx="40" cy="24" r="10" fill="#67162D" />
                <circle cx="40" cy="24" r="6.5" fill="none" stroke="#D2AC86" strokeWidth="1" />
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  )
}
