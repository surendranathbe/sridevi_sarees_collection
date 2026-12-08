import React from 'react';

/**
 * Dual-Action In-Book Navigation:
 * 1) Explore <Collection> (redirects to actual category route)
 * 2) Next: <Next Collection> -> (turns the 3D album page)
 */
export default function BookNavigation({
  collectionTitle,
  nextLabel,
  onExplore,
  onNext
}) {
  const shortName = (collectionTitle || 'Saree').replace(/\s*Sarees$/i, '').trim();

  return (
    <div className="album-action-bar">
      <button
        type="button"
        className="album-explore-btn"
        onClick={onExplore}
      >
        <span>Explore {shortName} Collection</span>
      </button>

      <button
        type="button"
        className="album-next-btn"
        onClick={onNext}
        aria-label={nextLabel}
      >
        <span>{nextLabel}</span>
        <span className="album-next-arrow" aria-hidden="true">&rarr;</span>
      </button>
    </div>
  );
}
