import React from 'react';
import logoImg from '../../assets/logo_2.png';

/**
 * Intricate symmetrical Indian floral, lotus & paisley gold foil filigree corner SVG.
 */
function CornerFiligree({ position }) {
  const gradId = `goldFoil-${position}`;
  return (
    <svg
      className={`cover-corner-svg ${position}`}
      viewBox="0 0 140 140"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5DFA8" />
          <stop offset="48%" stopColor="#E5C779" />
          <stop offset="100%" stopColor="#C6A04A" />
        </linearGradient>
      </defs>

      {/* Outer double border extensions connecting cleanly with frame */}
      <path
        d="M3 134 L3 24 C3 12 12 3 24 3 L134 3"
        stroke={`url(#${gradId})`}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M11 118 L11 28 C11 18 18 11 28 11 L118 11"
        stroke="#C6A04A"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Central corner lotus bloom */}
      <path
        d="M16 16 C29 16 39 26 35 39 C24 41 16 31 16 16 Z"
        fill="rgba(229, 199, 121, 0.34)"
        stroke={`url(#${gradId})`}
        strokeWidth="1.6"
      />
      <path
        d="M19 46 C20 35 28 29 38 33 C33 43 26 48 19 46 Z"
        fill="rgba(198, 160, 74, 0.24)"
        stroke={`url(#${gradId})`}
        strokeWidth="1.35"
      />
      <path
        d="M46 19 C35 20 29 28 33 38 C43 33 48 26 46 19 Z"
        fill="rgba(198, 160, 74, 0.24)"
        stroke={`url(#${gradId})`}
        strokeWidth="1.35"
      />

      {/* Traditional Indian paisley motifs along vertical & horizontal axes */}
      <path
        d="M18 58 C27 52 38 58 35 70 C32 80 19 82 17 72 C15 65 22 61 26 65"
        fill="rgba(229, 199, 121, 0.16)"
        stroke={`url(#${gradId})`}
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <path
        d="M58 18 C52 27 58 38 70 35 C80 32 82 19 72 17 C65 15 61 22 65 26"
        fill="rgba(229, 199, 121, 0.16)"
        stroke={`url(#${gradId})`}
        strokeWidth="1.45"
        strokeLinecap="round"
      />

      {/* Secondary swirling filigree tendrils extending along the borders */}
      <path
        d="M16 86 C23 84 28 90 25 97 C22 103 14 102 14 96 M14 108 C18 108 21 112 18 117"
        stroke="#E5C779"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M86 16 C84 23 90 28 97 25 C103 22 102 14 96 14 M108 14 C108 18 112 21 117 18"
        stroke="#E5C779"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Diagonal inner floral crest */}
      <path
        d="M36 36 C45 36 52 43 49 51 C41 53 35 46 36 36 Z"
        fill="rgba(229, 199, 121, 0.25)"
        stroke="#E5C779"
        strokeWidth="1.2"
      />

      {/* Engraved gold bead accents */}
      <circle cx="15" cy="15" r="3" fill="#F5DFA8" />
      <circle cx="49" cy="14" r="2" fill="#E5C779" />
      <circle cx="14" cy="49" r="2" fill="#E5C779" />
      <circle cx="80" cy="14" r="1.8" fill="#C6A04A" />
      <circle cx="14" cy="80" r="1.8" fill="#C6A04A" />
      <circle cx="105" cy="14" r="1.5" fill="#E5C779" />
      <circle cx="14" cy="105" r="1.5" fill="#E5C779" />
    </svg>
  );
}

/**
 * Full-Width Landscape 3D Deep Burgundy Hardcover Book with Sridevi Sarees Logo,
 * Wine-Red Cylindrical Spine, Bottom Layered Ivory Paper Edges, Gold Filigree Corners,
 * and 3D Spine-Hinged Opening Animation.
 */
export default function BookCover({ isOpening, onOpen }) {
  return (
    <div
      className={`book-cover-leaf ${isOpening ? 'is-opening' : ''}`}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      aria-label="Open Sridevi Sarees Digital Album"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      {/* Outer Front Cover Face */}
      <div className="book-cover-front">
        <div className="book-cover-leather-grain" aria-hidden="true" />
        <div className="book-cover-spine-cylinder" aria-hidden="true" />

        <div className="book-cover-gold-frame" aria-hidden="true">
          <CornerFiligree position="tl" />
          <CornerFiligree position="tr" />
          <CornerFiligree position="bl" />
          <CornerFiligree position="br" />
        </div>

        <div className="book-cover-content">
          <div className="book-cover-logo-crest">
            <img
              src={logoImg}
              alt="Sridevi Sarees & Collections"
              className="book-cover-logo-img"
            />
          </div>

          <span className="book-cover-brand-label">SRIDEVI COLLECTIONS</span>
          <h1 className="book-cover-main-title">Sridevi Sarees Collection</h1>

          <div className="book-cover-divider" aria-hidden="true">
            <span className="cover-div-line" />
            <span className="cover-div-gem">✦</span>
            <span className="cover-div-line" />
          </div>

          <p className="book-cover-tagline">
            &ldquo;A Complete Destination for Traditional, Contemporary &amp; Designer Sarees&rdquo;
          </p>

          <span className="book-cover-open-cta">
            <span>OPEN SAREE ALBUM</span>
            <span aria-hidden="true">&rarr;</span>
          </span>
        </div>

        {/* Realistic Bottom Layered Ivory Paper Edges + Burgundy Ribbon Bookmark */}
        <div className="book-cover-paper-thickness" aria-hidden="true">
          <div className="book-cover-ribbon-bookmark" />
        </div>
      </div>

      {/* Inside Front Cover Face (Visible as Cover Swings Open) */}
      <div className="book-cover-inside" aria-hidden="true">
        <div className="album-paper-grain" />
        <div className="book-cover-inside-frame" />
      </div>
    </div>
  );
}
