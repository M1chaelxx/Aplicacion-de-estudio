/** Ilustraciones de los lápices del baúl (punta hacia abajo). `c` = color de tinta. */
export default function PenArt({ id, c }: { id: string; c: string }) {
  const O = '#0f172a22'
  const art = (() => {
    switch (id) {
      case 'lapiz': return <>
        <rect x="11" y="3" width="18" height="11" rx="3.5" fill="#f4a6b6" stroke={O} />
        <rect x="11" y="14" width="18" height="8" fill="#cbd2dc" stroke={O} /><path d="M11 17.5h18M11 20h18" stroke="#9aa5b4" strokeWidth=".8" />
        <rect x="11" y="22" width="18" height="60" fill="#f6c93a" stroke={O} /><rect x="11" y="22" width="9" height="60" fill="#fbdc6c" /><rect x="20" y="22" width="9" height="60" fill="#e8b21b" />
        <polygon points="11,82 29,82 20.8,106 19.2,106" fill="#f1d3a1" stroke={O} />
        <polygon points="17.2,98 22.8,98 20.8,106 19.2,106" fill={c} /><polygon points="18.3,102 21.7,102 20,108" fill={c} />
      </>
      case 'boli': return <>
        <rect x="17" y="2" width="6" height="14" rx="2.5" fill={c} />
        <rect x="12.5" y="14" width="15" height="62" rx="5" fill="#f8fafc" stroke="#cbd5e1" /><rect x="26" y="14" width="2.5" height="34" rx="1" fill="#94a3b8" />
        <rect x="12.5" y="62" width="15" height="16" rx="3" fill={c} opacity=".9" />
        <path d="M12.5 78h15l-5 22h-5z" fill="#e2e8f0" stroke="#cbd5e1" /><path d="M18.5 100h3l-1.5 10z" fill="#475569" /><circle cx="20" cy="111" r="1.4" fill={c} />
      </>
      case 'pluma': return <>
        <rect x="12" y="4" width="16" height="64" rx="7" fill="#1e293b" /><rect x="14.5" y="6" width="3" height="58" rx="1.5" fill="#fff" opacity=".18" />
        <rect x="11.5" y="58" width="17" height="6" rx="2" fill="#d4a017" />
        <path d="M14 68h12l-2 14h-8z" fill="#0f172a" />
        <path d="M16 82h8l-4 33z" fill="#e6c25a" stroke="#8a6d1f" strokeWidth=".6" /><path d="M20 92v22" stroke="#8a6d1f" strokeWidth=".9" /><circle cx="20" cy="92" r="1.7" fill="#8a6d1f" />
        <path d="M18.8 108q1.2 7 2.4 0" fill={c} />
      </>
      case 'pincel': return <>
        <path d="M17.5 3h5l2.5 64h-10z" fill="#b8793f" stroke={O} /><path d="M19 4h1.6l1 62h-2z" fill="#d89a5e" opacity=".7" />
        <rect x="14.5" y="67" width="11" height="19" rx="1.5" fill="#c5ccd6" stroke={O} /><path d="M14.5 72h11M14.5 76h11M14.5 80h11" stroke="#8d97a6" strokeWidth=".8" />
        <path d="M14.5 86h11c1.8 11 -1 20 -5.5 31c-4.5 -11 -7.3 -20 -5.5 -31z" fill={c} stroke={O} />
      </>
      case 'marcador': return <>
        <rect x="10" y="4" width="20" height="22" rx="5" fill={c} /><rect x="13" y="7" width="3" height="16" rx="1.5" fill="#fff" opacity=".35" />
        <rect x="10" y="24" width="20" height="54" rx="4" fill="#f8fafc" stroke="#cbd5e1" /><rect x="10" y="40" width="20" height="18" fill={c} opacity=".85" />
        <path d="M12 78h16l-4 22h-8z" fill="#334155" /><rect x="16.5" y="100" width="7" height="12" rx="2.5" fill={c} />
      </>
      case 'grafito': return <>
        <rect x="13" y="6" width="14" height="52" rx="2" fill="#e5e7eb" stroke="#cbd5e1" /><path d="M13 14h14M13 22h14M13 30h14M13 38h14M13 46h14" stroke="#cbd5e1" strokeWidth=".8" />
        <rect x="13" y="58" width="14" height="32" fill="#475569" /><rect x="13" y="58" width="6" height="32" fill="#64748b" />
        <path d="M13 90h14l-3 19h-8z" fill="#334155" /><path d="M16.3 109h7.4l-3.7 5z" fill="#1e293b" />
      </>
      default: return <>  {/* resaltador */}
        <rect x="9" y="4" width="22" height="26" rx="5" fill={c} opacity=".9" />
        <rect x="9" y="28" width="22" height="50" rx="5" fill="#fefce8" stroke="#e5e7eb" /><rect x="9" y="42" width="22" height="14" fill={c} opacity=".5" />
        <path d="M11.5 78h17l-2 20h-13z" fill="#475569" /><path d="M13.5 98h13l-2.5 12l-8 -4z" fill={c} />
      </>
    }
  })()
  return <svg viewBox="0 0 40 118" width="40" height="118" aria-hidden>{art}</svg>
}
