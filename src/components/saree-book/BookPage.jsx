import React, { forwardRef } from 'react';

/**
 * Reusable physical album page wrapper with ivory/cream paper texture,
 * gold ornamental corners, and realistic spine shadow.
 */
const BookPage = forwardRef(function BookPage({ side = 'left', className = '', children }, ref) {
  return (
    <div ref={ref} className={`album-page album-page-${side} ${className}`.trim()}>
      <div className="album-paper-grain" aria-hidden="true" />
      <div className={`album-spine-shadow-${side}`} aria-hidden="true" />
      <div className="album-page-inner">
        <div className="album-gold-border" aria-hidden="true">
          <span className="album-corner tl" />
          <span className="album-corner tr" />
          <span className="album-corner bl" />
          <span className="album-corner br" />
        </div>
        {children}
      </div>
    </div>
  );
});

export default BookPage;
