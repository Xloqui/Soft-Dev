// Small line icons (24×24, drawn with the current text colour).
// Use: <Icon name="lock" />. Decorative by default; pass `label` when the icon is the only content.
const PATHS = {
  // Categories
  bag: 'M6 8h12l1 12H5L6 8Zm3 0V6a3 3 0 0 1 6 0v2',
  headphones: 'M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H5a1 1 0 0 1-1-1v-4Zm16 0h-3v5h2a1 1 0 0 0 1-1v-4Z',
  id: 'M3 6h18v12H3V6Zm4 9c.5-1.5 1.5-2 2.5-2s2 .5 2.5 2M9.5 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM15 10h3m-3 3h3',
  key: 'M8 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm3-4h10m-3 0v3m-3-3v2',
  shirt: 'M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0Z',
  book: 'M4 5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2V5Zm0 15a2 2 0 0 0 2 2h14v-4',
  bottle: 'M10 2h4v3l2 3v13H8V8l2-3V2Zm-2 9h8',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10',
  // Interface
  lock: 'M6 11h12v10H6V11Zm2 0V7a4 4 0 0 1 8 0v4',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 3-4.3-4.3',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4m-4-4h11',
  report: 'M14 3H6v18h12V7l-4-4Zm0 0v4h4M9 13h6m-6 4h4',
  inbox: 'M3 13h5l1 3h6l1-3h5M5 5h14l2 8v6H3v-6l2-8Z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0',
  check: 'M5 12.5 10 17 19 7',
  alert: 'M12 3 2 20h20L12 3Zm0 7v4m0 3v.5',
  tag: 'M3 12V4h8l10 10-8 8L3 12Zm5-4.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z',
  scale: 'M12 4v16M6 20h12M5 8h14M5 8l-3 6a3 3 0 0 0 6 0L5 8Zm14 0-3 6a3 3 0 0 0 6 0l-3-6Z',
  handover: 'M3 15h4l5 3 8-5-1-2-6 3M3 15v5h4m0-5h5l2-2-3-2H7',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7-3 2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2L10 3 7 4l.5 2L6 7.5 4 7 3 10l2 1v2l-2 1 1 3 2-.5L7.5 18 7 20l3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3-2-1v-2Z',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  close: 'M6 6l12 12M18 6 6 18',
  mail: 'M3 5h18v14H3V5Zm0 0 9 7 9-7',
};

export default function Icon({ name, size = 20, label, className = '' }) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={PATHS[name] || PATHS.box} />
    </svg>
  );
}

// Which icon each item category uses.
const CATEGORY = {
  'Bags': 'bag',
  'Electronics': 'headphones',
  'IDs & Cards': 'id',
  'Keys': 'key',
  'Clothing': 'shirt',
  'Books & Notes': 'book',
  'Water Bottles': 'bottle',
  'Other': 'box',
};

export function CategoryIcon({ cat, size }) {
  return <Icon name={CATEGORY[cat] || 'box'} size={size} />;
}
