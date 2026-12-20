// The front edge dips 16 units across the 240-unit screen in the supplied artwork.
const lip = 'M0 0 C43 0 65 15.5 120 15.5 S197 0 240 0'
const seam = 'M5 6 V166 Q5 186 25 186 H215 Q235 186 235 166 V6'
const innerSeam = 'M5 6 C45 6 66 21.5 120 21.5 S195 6 235 6'

function Stitching({ path }: { path: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={path} stroke="#10070d" strokeWidth="2.2" opacity=".23" />
      <path d={path} stroke="#10070d" strokeWidth="1.9" strokeDasharray="3.6 2.4" opacity=".68" />
      <path
        d={path}
        stroke="var(--thread)"
        strokeWidth="1.15"
        strokeDasharray="3 3"
        strokeDashoffset="-.3"
        transform="translate(0 -.35)"
      />
    </g>
  )
}

export function WalletLining() {
  return (
    <svg
      className="folio-lining"
      viewBox="0 0 240 52"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        width="240"
        height="52"
        filter="url(#folio-grain)"
        opacity=".45"
        style={{ mixBlendMode: 'soft-light' }}
      />
      <Stitching path="M5 41 V14 Q5 5 14 5 H226 Q235 5 235 14 V41" />
    </svg>
  )
}

export function MobileWalletLeatherPocket() {
  return (
    <svg
      className="folio-leather"
      viewBox="0 0 240 191"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="folio-hide" x1="0" y1="0" x2=".64" y2="1">
          <stop stopColor="var(--hide-light)" />
          <stop offset="1" stopColor="var(--hide-dark)" />
        </linearGradient>
        <filter id="folio-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".68 .93" numOctaves="3" seed="17" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <clipPath id="folio-front">
          <path d={`${lip} V191 H0 Z`} />
        </clipPath>
      </defs>
      <g clipPath="url(#folio-front)">
        <rect width="240" height="191" fill="url(#folio-hide)" />
        <rect
          width="240"
          height="191"
          filter="url(#folio-grain)"
          opacity=".49"
          style={{ mixBlendMode: 'soft-light' }}
        />
        <g fill="none" strokeLinecap="round">
          <path d={lip} stroke="var(--edge)" strokeWidth="3" />
          <path d={lip} transform="translate(0 3)" stroke="#100711" opacity=".21" />
          <path d={lip} transform="translate(0 4)" stroke="var(--edge)" opacity=".6" />
          <Stitching path={innerSeam} />
          <Stitching path={seam} />
        </g>
      </g>
    </svg>
  )
}
