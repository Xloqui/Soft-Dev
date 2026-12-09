import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

// A photo you can click to see full size.
// Takes the same props as <img>. Esc, the close button or a click outside the photo closes it.
export default function ZoomPhoto({ src, alt, className = '', ...rest }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  if (!src) return null;

  return (
    <>
      <button
        type="button"
        className={`zoom-btn ${className}`}
        onClick={() => setOpen(true)}
        aria-label={`View full photo: ${alt}`}
      >
        <img src={src} alt={alt} {...rest} />
        <span className="zoom-hint" aria-hidden="true"><Icon name="expand" size={16} /></span>
      </button>

      {open && (
        <dialog
          ref={ref}
          className="viewer"
          aria-label={alt}
          onClose={() => setOpen(false)}
          // A click on the dark area around the photo lands on the <dialog> itself
          onClick={e => e.target === e.currentTarget && ref.current.close()}
        >
          <img src={src} alt={alt} />
          <button type="button" className="viewer-close" onClick={() => ref.current.close()} aria-label="Close photo">
            <Icon name="close" />
          </button>
          <p className="viewer-caption">{alt}</p>
        </dialog>
      )}
    </>
  );
}
