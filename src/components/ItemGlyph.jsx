const shapes = {
  hoe: (
    <>
      <rect x="15" y="5" width="3" height="23" fill="#9a633e" />
      <rect x="16" y="5" width="1" height="23" fill="#d09a5e" />
      <rect x="8" y="5" width="15" height="4" rx="1" fill="#82909b" />
      <rect x="7" y="8" width="5" height="8" fill="#aab8c0" />
    </>
  ),
  pickaxe: (
    <>
      <rect x="15" y="8" width="3" height="20" fill="#96623f" />
      <path d="M5 9c6-5 16-5 22 0v5h-4c-5-4-9-4-14 0H5Z" fill="#8e9ca5" />
      <rect x="6" y="9" width="4" height="7" fill="#b9c5ca" />
      <rect x="22" y="9" width="4" height="7" fill="#76858f" />
    </>
  ),
  axe: (
    <>
      <rect x="15" y="5" width="3" height="23" fill="#96623f" />
      <path d="M16 6h11l3 7-4 8h-10Z" fill="#aab4b4" />
      <path d="M23 7h4l3 6-4 8h-3Z" fill="#d4dcda" />
    </>
  ),
  sword: (
    <>
      <path d="m23 3 5 1 1 5-15 16-5-5Z" fill="#d8ece7" />
      <path d="m23 5 4 1 1 4-13 13-3-3Z" fill="#8bc5ca" />
      <rect x="6" y="20" width="10" height="3" rx="1" transform="rotate(-45 6 20)" fill="#e0ad52" />
      <rect x="5" y="23" width="4" height="7" rx="1" transform="rotate(-45 5 23)" fill="#6d4635" />
    </>
  ),
  radish_seed: (
    <>
      <path d="M8 12h16l-2 15H10Z" fill="#90613d" />
      <path d="M10 12h12l-1 5H11Z" fill="#d29b5c" />
      <rect x="15" y="5" width="2" height="9" fill="#4a8051" />
      <rect x="11" y="7" width="6" height="4" fill="#79b66e" />
      <rect x="16" y="6" width="7" height="4" fill="#9bd17f" />
      <rect x="13" y="17" width="6" height="3" rx="1" fill="#e16a5c" />
    </>
  ),
  pumpkin_seed: (
    <>
      <path d="M8 12h16l-2 15H10Z" fill="#90613d" />
      <path d="M10 12h12l-1 5H11Z" fill="#d29b5c" />
      <rect x="15" y="5" width="2" height="9" fill="#4a8051" />
      <rect x="11" y="7" width="6" height="4" fill="#79b66e" />
      <rect x="16" y="6" width="7" height="4" fill="#9bd17f" />
      <rect x="13" y="17" width="6" height="3" rx="1" fill="#ed9a43" />
    </>
  ),
  radish: (
    <>
      <rect x="15" y="4" width="2" height="9" fill="#4a8051" />
      <path d="M15 9c-7 0-10 4-7 9l7 4-7-4c-3-5 0-9 7-9Z" fill="#75b76a" />
      <path d="M16 9c7 0 10 4 7 9l-7 4 7-4c3-5 0-9-7-9Z" fill="#91cc77" />
      <rect x="9" y="12" width="3" height="9" fill="#5b9860" />
      <rect x="20" y="12" width="3" height="9" fill="#83bf6e" />
      <path d="M10 17c0-5 12-5 12 0 0 6-4 11-6 12-2-1-6-6-6-12Z" fill="#d65b63" />
      <rect x="12" y="18" width="4" height="6" rx="2" fill="#ef8b87" />
    </>
  ),
  pumpkin: (
    <>
      <rect x="14" y="4" width="4" height="7" fill="#507d45" />
      <rect x="18" y="5" width="7" height="4" rx="1" fill="#78a75e" />
      <rect x="5" y="11" width="22" height="17" rx="8" fill="#c95d2d" />
      <rect x="9" y="10" width="14" height="18" rx="7" fill="#e98738" />
      <rect x="13" y="11" width="3" height="17" fill="#c96830" />
      <rect x="20" y="12" width="3" height="17" fill="#bd562b" />
      <rect x="9" y="14" width="4" height="6" rx="2" fill="#f3b45c" />
    </>
  ),
  wood: (
    <>
      <rect x="4" y="8" width="24" height="10" rx="4" fill="#8a5638" />
      <rect x="8" y="11" width="16" height="3" fill="#c18752" />
      <rect x="6" y="18" width="23" height="9" rx="4" fill="#6f452f" />
      <rect x="10" y="21" width="15" height="3" fill="#bc7b4c" />
      <ellipse cx="27" cy="13" rx="3" ry="4" fill="#d9a467" />
      <ellipse cx="28" cy="22" rx="3" ry="4" fill="#c99058" />
    </>
  ),
  stone: (
    <>
      <path d="m5 24 3-12 8-7 9 3 4 13-6 6H10Z" fill="#6e7a7c" />
      <path d="m8 22 3-9 5-5 7 2-3 9-7 5Z" fill="#98a4a1" />
      <path d="m21 12 4 1 3 9-3 3-5-5Z" fill="#7e8a8c" />
      <rect x="11" y="13" width="7" height="3" rx="1" fill="#bec8c4" />
    </>
  ),
  ore: (
    <>
      <path d="m5 25 3-14 10-7 8 7 1 12-8 6H10Z" fill="#536273" />
      <path d="m9 22 3-10 6-5 6 5-3 10-6 4Z" fill="#7a8996" />
      <rect x="11" y="13" width="5" height="11" fill="#45bec0" />
      <rect x="19" y="16" width="4" height="9" fill="#6fe0d5" />
      <rect x="12" y="13" width="2" height="7" fill="#a2f4e7" />
      <rect x="20" y="16" width="2" height="5" fill="#c1fff5" />
    </>
  ),
  slime_ball: (
    <>
      <path d="M7 23c-2-8 2-15 9-15s11 7 9 15c-1 4-5 5-9 5s-8-1-9-5Z" fill="#367c62" />
      <path d="M9 21c-1-6 2-11 7-11s8 5 7 11c-1 3-4 4-7 4s-6-1-7-4Z" fill="#66c67b" />
      <rect x="11" y="14" width="5" height="4" rx="2" fill="#a9e7a0" />
      <circle cx="14" cy="22" r="1.5" fill="#25594c" />
      <circle cx="19" cy="21" r="1.5" fill="#25594c" />
    </>
  ),
};

export function ItemGlyph({ itemId, size = 32 }) {
  return (
    <svg
      className="item-glyph"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {shapes[itemId] ?? <circle cx="16" cy="16" r="5" fill="#b4a58c" />}
    </svg>
  );
}
