// Flat illustration of a cosy living room, used on the login page and empty states.
export default function RoomIllustration({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 520 380" role="img" aria-label="Illustration of a cosy living room with a sofa, plant and lamp">
      <rect width="520" height="260" fill="#f0dfc9" />
      <rect y="196" width="520" height="64" fill="#e6cfb2" />
      <rect y="260" width="520" height="120" fill="#c9a07a" />
      {[286, 312, 340, 370].map((y) => <line key={y} x1="0" x2="520" y1={y} y2={y} stroke="#b88e68" strokeWidth="2" />)}
      <rect x="62" y="48" width="132" height="122" rx="8" fill="#d3e8f2" stroke="#fff8ee" strokeWidth="9" />
      <path d="M128 48v122M62 109h132" stroke="#fff8ee" strokeWidth="6" />
      <circle cx="98" cy="80" r="12" fill="#fbe39a" />
      <rect x="300" y="62" width="76" height="96" rx="4" fill="#fff8ee" stroke="#a67c52" strokeWidth="5" />
      <circle cx="338" cy="100" r="16" fill="#e8a77f" /><path d="M312 148l20-30 14 18 12-12 14 24z" fill="#7fa086" />
      <ellipse cx="270" cy="332" rx="178" ry="34" fill="#e3b49b" />
      <ellipse cx="270" cy="332" rx="140" ry="24" fill="#ecc7b1" />
      <rect x="150" y="196" width="240" height="78" rx="18" fill="#5f7d5b" />
      <rect x="140" y="238" width="260" height="52" rx="16" fill="#76987a" />
      <rect x="128" y="214" width="40" height="78" rx="18" fill="#6a8b6e" />
      <rect x="372" y="214" width="40" height="78" rx="18" fill="#6a8b6e" />
      <rect x="178" y="228" width="88" height="40" rx="12" fill="#86a98a" /><rect x="274" y="228" width="88" height="40" rx="12" fill="#86a98a" />
      <rect x="326" y="206" width="38" height="34" rx="8" fill="#e8a77f" />
      <rect x="150" y="290" width="12" height="14" rx="3" fill="#6b4a33" /><rect x="378" y="290" width="12" height="14" rx="3" fill="#6b4a33" />
      <rect x="218" y="318" width="104" height="14" rx="5" fill="#a67c52" />
      <rect x="226" y="330" width="8" height="18" fill="#7a5a3c" /><rect x="306" y="330" width="8" height="18" fill="#7a5a3c" />
      <rect x="262" y="302" width="16" height="16" rx="4" fill="#f2d9a3" />
      <path d="M452 322h42l-6 40h-30z" fill="#b4532f" />
      <ellipse cx="473" cy="300" rx="14" ry="38" fill="#5f7d5b" transform="rotate(-20 473 300)" />
      <ellipse cx="486" cy="296" rx="13" ry="34" fill="#4f6d4c" transform="rotate(22 486 296)" />
      <ellipse cx="470" cy="286" rx="11" ry="32" fill="#76987a" transform="rotate(4 470 286)" />
      <rect x="92" y="226" width="5" height="124" rx="2" fill="#5b4636" />
      <path d="M72 226l12-44h26l12 44z" fill="#f2d9a3" />
      <ellipse cx="94" cy="352" rx="22" ry="6" fill="#5b4636" />
    </svg>
  )
}
