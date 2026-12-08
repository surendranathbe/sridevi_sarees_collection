import React from 'react';
import BookNavigation from './BookNavigation';

/**
 * Renders either the Left (Information) or Right (Image Showcase + Actions)
 * face of a Saree Collection two-page spread.
 */
export function CollectionLeftContent({ collection, isActive }) {
  const HeadingTag = isActive ? 'h1' : 'h2';

  return (
    <div className="album-left-body">
      <div className="album-temple-arch" aria-hidden="true" />

      <div className="album-left-top">
        <span className="album-chapter-tag">
          {collection.numberLabel} / 06
        </span>
        <span className="album-badge-pill">{collection.tag}</span>
      </div>

      <HeadingTag className="album-collection-heading">{collection.title}</HeadingTag>
      <p className="album-collection-subtitle">{collection.subtitle}</p>

      <div className="album-ornament-rule" aria-hidden="true">
        <span className="album-rule-line" />
        <span className="album-rule-motif">✦</span>
        <span className="album-rule-line" />
      </div>

      <p className="album-collection-desc">{collection.description}</p>

      <div className="album-highlights-wrap">
        <span className="album-highlights-label">COLLECTION HIGHLIGHTS</span>
        <ul className="album-highlights-grid">
          {(collection.highlights || []).map((hl) => (
            <li key={hl} className="album-highlight-item">
              <span className="album-highlight-dot" aria-hidden="true">◆</span>
              <span>{hl}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="album-page-footer">
        <span className="album-footer-meta">SRIDEVI SAREES • KANDUKUR</span>
        <span className="album-page-num">Page {collection.leftPageNum}</span>
      </div>
    </div>
  );
}

export function CollectionRightContent({
  collection,
  fallbackImage,
  onExplore,
  onNext,
  isFirst
}) {
  return (
    <div className="album-right-body">
      <div className="album-photo-box">
        <img
          src={collection.image}
          alt={`${collection.title} - ${collection.subtitle}`}
          className="album-saree-photo"
          loading={isFirst ? 'eager' : 'lazy'}
          decoding="async"
          onError={(e) => {
            if (fallbackImage && e.currentTarget.src !== fallbackImage) {
              e.currentTarget.src = fallbackImage;
            }
          }}
        />
        <div className="album-photo-frame-line" aria-hidden="true" />
        <div className="album-photo-overlay">
          <div className="album-photo-text">
            <h2 className="album-right-title">{collection.title}</h2>
            <p className="album-right-tagline">{collection.subtitle}</p>
          </div>
          <span className="album-page-num-light">Page {collection.rightPageNum}</span>
        </div>
      </div>

      <BookNavigation
        collectionTitle={collection.title}
        nextLabel={collection.nextLabel}
        onExplore={onExplore}
        onNext={onNext}
      />
    </div>
  );
}
