export function MobileWalletLeatherPocket() {
  return (
    <svg
      className="wallet-leather-pocket-art"
      viewBox="0 0 360 264"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="wallet-pocket-light-leather" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#b77d4e" />
          <stop offset="30%" stopColor="#a66b40" />
          <stop offset="67%" stopColor="#7e4a2b" />
          <stop offset="100%" stopColor="#512c18" />
        </linearGradient>
        <linearGradient id="wallet-pocket-dark-leather" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#514d79" />
          <stop offset="34%" stopColor="#3e3a66" />
          <stop offset="70%" stopColor="#292747" />
          <stop offset="100%" stopColor="#17172f" />
        </linearGradient>
        <radialGradient id="wallet-pocket-light-glow" cx="28%" cy="8%" r="88%">
          <stop offset="0%" stopColor="#f5d2aa" stopOpacity=".48" />
          <stop offset="55%" stopColor="#e2b184" stopOpacity=".12" />
          <stop offset="100%" stopColor="#e2b184" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="wallet-pocket-dark-glow" cx="28%" cy="8%" r="88%">
          <stop offset="0%" stopColor="#a69bd4" stopOpacity=".26" />
          <stop offset="58%" stopColor="#7770a9" stopOpacity=".08" />
          <stop offset="100%" stopColor="#7770a9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wallet-pocket-light-shade" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#32190d" stopOpacity="0" />
          <stop offset="100%" stopColor="#32190d" stopOpacity=".28" />
        </linearGradient>
        <linearGradient id="wallet-pocket-dark-shade" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#08091d" stopOpacity="0" />
          <stop offset="100%" stopColor="#08091d" stopOpacity=".42" />
        </linearGradient>
        <filter id="wallet-pocket-grain-filter" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".78"
            numOctaves="2"
            seed="17"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>

      <path
        className="wallet-pocket-body"
        d="M3 2 C10 24 78 43 180 46 C282 43 350 24 357 2 L357 218 C357 244 341 261 316 261 H44 C19 261 3 244 3 218 Z"
      />
      <path
        className="wallet-pocket-glow"
        d="M4 4 C22 27 83 44 180 47 C277 44 338 27 356 4 L356 220 C356 244 340 258 316 258 H44 C20 258 4 244 4 220 Z"
      />
      <path
        className="wallet-pocket-shade"
        d="M4 4 C22 27 83 44 180 47 C277 44 338 27 356 4 L356 220 C356 244 340 258 316 258 H44 C20 258 4 244 4 220 Z"
      />
      <path
        className="wallet-pocket-grain"
        d="M3 2 C10 24 78 43 180 46 C282 43 350 24 357 2 L357 218 C357 244 341 261 316 261 H44 C19 261 3 244 3 218 Z"
        filter="url(#wallet-pocket-grain-filter)"
      />
      <path
        className="wallet-pocket-lip"
        d="M4 4 C22 27 83 44 180 47 C277 44 338 27 356 4"
      />
      <path
        className="wallet-pocket-inner-edge"
        d="M10 10 C20 32 87 50 180 53 C273 50 340 32 350 10 L350 216 C350 238 336 253 314 253 H46 C24 253 10 238 10 216 Z"
      />
      <path
        className="wallet-pocket-stitches"
        d="M11 11 C21 33 87 51 180 54 C273 51 339 33 349 11 L349 215 C349 237 335 252 313 252 H47 C25 252 11 237 11 215 Z"
      />
    </svg>
  )
}
