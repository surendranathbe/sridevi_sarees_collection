import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  getPublishedBanner,
  BANNER_UPDATE_EVENT,
  fetchPublishedBanner,
  resolveBannerImageUrl
} from '../data/bannerContent';
import BookCover from './saree-book/BookCover';
import BookPage from './saree-book/BookPage';
import { CollectionLeftContent, CollectionRightContent } from './saree-book/CollectionSpread';
import logoImg from '../assets/logo_2.png';
import silkBannerImg from '../assets/silk-sarees-banner1.jpg';
import cottonBannerImg from '../assets/cotton-sarees-banner1.jpg';
import pattuBannerImg from '../assets/pattu-saree-banner1.jpg';
import designerBannerImg from '../assets/desginer_sarees-banner1.jpg';
import printedBannerImg from '../assets/priented-sarees-banner1.jpg';
import handloomBannerImg from '../assets/handloom-sarees-banner1.jpg';
import './SareeBookHero.css';

const defaultBannerImages = [
  silkBannerImg,
  cottonBannerImg,
  pattuBannerImg,
  designerBannerImg,
  printedBannerImg,
  handloomBannerImg
];

const sareeCollections = [
  {
    id: 1,
    slug: 'silk',
    numberLabel: '01',
    title: 'Silk Sarees',
    subtitle: 'Pure Kanchipuram, Banarasi & Dola Silk',
    description:
      'Experience regal grace with our authentic silk collection, hand-woven with shimmering zari borders and time-honored heritage motifs.',
    image: silkBannerImg,
    highlights: ['Rich Weaves', 'Premium Fabric', 'Elegant Look'],
    tag: 'Premium Collection',
    productUrl: '/our-collections/royal-dola-silk',
    nextLabel: 'Next: Cotton Sarees',
    leftPageNum: '01',
    rightPageNum: '02'
  },
  {
    id: 2,
    slug: 'cotton',
    numberLabel: '02',
    title: 'Cotton Sarees',
    subtitle: 'Soft Cotton, Mulmul, Kota & Lightweight Weaves',
    description:
      'Embrace effortless charm and daily comfort with our ultra-soft cotton sarees, crafted for breezy, all-day sophistication.',
    image: cottonBannerImg,
    highlights: ['Breathable Weave', 'Soft Mulmul', 'All-Day Comfort'],
    tag: 'Everyday Elegance',
    productUrl: '/our-collections/pure-cotton',
    nextLabel: 'Next: Pattu Sarees',
    leftPageNum: '03',
    rightPageNum: '04'
  },
  {
    id: 3,
    slug: 'pattu',
    numberLabel: '03',
    title: 'Pattu Sarees',
    subtitle: 'Sacred Temple Zari & Festive Bridal Drapes',
    description:
      'Celebrate your most auspicious moments in majestic South Indian bridal pattu drapes woven to royal perfection.',
    image: pattuBannerImg,
    highlights: ['Bridal Pattu', 'Temple Zari', 'Festive Heritage'],
    tag: 'Bridal Collection',
    productUrl: '/our-collections/mangalagiri-pattu',
    nextLabel: 'Next: Designer Sarees',
    leftPageNum: '05',
    rightPageNum: '06'
  },
  {
    id: 4,
    slug: 'designer',
    numberLabel: '04',
    title: 'Designer Sarees',
    subtitle: 'Contemporary Silhouettes & Statement Borders',
    description:
      'Make an unforgettable entrance with our high-fashion designer drapes featuring exquisite embellishments and modern glamour.',
    image: designerBannerImg,
    highlights: ['Modern Drapes', 'Party Wear', 'Statement Borders'],
    tag: 'Trending Now',
    productUrl: '/our-collections/designer-silk',
    nextLabel: 'Next: Printed Sarees',
    leftPageNum: '07',
    rightPageNum: '08'
  },
  {
    id: 5,
    slug: 'printed',
    numberLabel: '05',
    title: 'Printed Sarees',
    subtitle: 'Floral Prints, Digital Art & Contemporary Motifs',
    description:
      'Infuse artistic flair into your wardrobe with breezy printed sarees boasting expressive color palettes and lightweight luxury.',
    image: printedBannerImg,
    highlights: ['Floral Prints', 'Digital Art', 'Lightweight Luxury'],
    tag: 'New Arrivals',
    productUrl: '/our-collections/chiffon-georgette',
    nextLabel: 'Next: Handloom Sarees',
    leftPageNum: '09',
    rightPageNum: '10'
  },
  {
    id: 6,
    slug: 'handloom',
    numberLabel: '06',
    title: 'Handloom Sarees',
    subtitle: 'Artisanal Craftsmanship & Heritage Textures',
    description:
      'Cherish timeless hand-woven artistry passed down generations, honoring indigenous weavers and natural organic textures.',
    image: handloomBannerImg,
    highlights: ['Artisan Craft', 'Hand-Woven', 'Natural Textures'],
    tag: 'Heritage Edit',
    productUrl: '/our-collections/pure-handloom',
    nextLabel: 'Return to Silk Sarees',
    leftPageNum: '11',
    rightPageNum: '12'
  }
];

const FLIP_DURATION_MS = 740;
const COVER_OPEN_DURATION_MS = 950;

export default function SareeBookHero({ onNavigate }) {
  const [publishedBanner, setPublishedBanner] = useState(getPublishedBanner);
  // 'closed' -> 'opening' -> 'open'
  const [coverPhase, setCoverPhase] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return 'open';
    }
    return 'closed';
  });
  const [collectionIndex, setCollectionIndex] = useState(0);
  const [flipState, setFlipState] = useState(null);

  const isFlippingRef = useRef(false);
  const flipTimerRef = useRef(null);
  const coverTimerRef = useRef(null);
  const touchStartXRef = useRef(0);
  const touchEndXRef = useRef(0);

  // Preserve CMS & backend banner API integration
  useEffect(() => {
    let isMounted = true;
    fetchPublishedBanner()
      .then((banner) => {
        if (isMounted && banner) {
          setPublishedBanner(banner);
        }
      })
      .catch(() => {
        // Fallback already populated via getPublishedBanner
      });

    const handleBannerUpdate = (e) => {
      if (e && e.detail) {
        setPublishedBanner(e.detail);
      } else {
        setPublishedBanner(getPublishedBanner());
      }
    };

    window.addEventListener(BANNER_UPDATE_EVENT, handleBannerUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener(BANNER_UPDATE_EVENT, handleBannerUpdate);
    };
  }, []);

  // Merge published custom CMS attributes safely into the first collection only
  const collections = useMemo(() => {
    return sareeCollections.map((item, idx) => {
      if (idx === 0 && publishedBanner) {
        const bannerImage = resolveBannerImageUrl(publishedBanner.desktopImage);
        return {
          ...item,
          title: publishedBanner.title || item.title,
          subtitle: publishedBanner.subheadline || item.subtitle,
          description: publishedBanner.description || item.description,
          tag: publishedBanner.tag || item.tag,
          image: bannerImage,
          customUrl: publishedBanner.primaryButtonUrl || null
        };
      }
      return item;
    });
  }, [publishedBanner]);

  const totalCollections = collections.length;

  // Preload cover logo and first collection photo immediately
  useEffect(() => {
    const preloadLogo = new Image();
    preloadLogo.src = logoImg;
    const preloadFirst = new Image();
    preloadFirst.src = collections[0]?.image || silkBannerImg;
  }, [collections]);

  // Clean up all timers on unmount
  useEffect(() => {
    return () => {
      clearTimeout(flipTimerRef.current);
      clearTimeout(coverTimerRef.current);
    };
  }, []);

  // Open the hardcover with realistic 3D rotation
  const handleOpenCover = useCallback(() => {
    if (coverPhase !== 'closed') return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setCoverPhase('open');
      return;
    }

    setCoverPhase('opening');
    clearTimeout(coverTimerRef.current);
    coverTimerRef.current = setTimeout(() => {
      setCoverPhase('open');
    }, COVER_OPEN_DURATION_MS);
  }, [coverPhase]);

  // Execute 3D internal page flip between collections
  const turnToCollection = useCallback(
    (targetIndex, direction) => {
      if (coverPhase !== 'open') return;
      if (targetIndex === collectionIndex || isFlippingRef.current) return;

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (reducedMotion) {
        setCollectionIndex(targetIndex);
        return;
      }

      isFlippingRef.current = true;
      setFlipState({ fromIndex: collectionIndex, toIndex: targetIndex, direction });

      clearTimeout(flipTimerRef.current);
      flipTimerRef.current = setTimeout(() => {
        setCollectionIndex(targetIndex);
        setFlipState(null);
        isFlippingRef.current = false;
      }, FLIP_DURATION_MS);
    },
    [coverPhase, collectionIndex]
  );

  const handleNext = useCallback(() => {
    if (coverPhase === 'closed') {
      handleOpenCover();
      return;
    }
    const nextIdx = (collectionIndex + 1) % totalCollections;
    turnToCollection(nextIdx, 'next');
  }, [coverPhase, collectionIndex, totalCollections, handleOpenCover, turnToCollection]);

  const handlePrev = useCallback(() => {
    if (coverPhase !== 'open') return;
    const prevIdx = (collectionIndex - 1 + totalCollections) % totalCollections;
    turnToCollection(prevIdx, 'prev');
  }, [coverPhase, collectionIndex, totalCollections, turnToCollection]);

  const handleExplore = useCallback(
    (collection) => {
      const targetUrl =
        collection.customUrl && !collection.customUrl.startsWith('#')
          ? collection.customUrl
          : collection.productUrl;

      if (typeof onNavigate === 'function') {
        onNavigate(targetUrl);
      } else if (typeof window !== 'undefined') {
        window.location.assign(targetUrl);
      }
    },
    [onNavigate]
  );

  // Keyboard navigation using ArrowLeft / ArrowRight
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    }
  };

  // Touch & swipe gestures for mobile page turning
  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchEndXRef.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartXRef.current || !touchEndXRef.current) return;
    const distance = touchStartXRef.current - touchEndXRef.current;
    if (distance > 38) {
      handleNext();
    } else if (distance < -38) {
      handlePrev();
    }
    touchStartXRef.current = 0;
    touchEndXRef.current = 0;
  };

  if (publishedBanner && publishedBanner.isVisible === false) {
    return null;
  }

  const baseLeftItem = flipState
    ? flipState.direction === 'next'
      ? collections[flipState.fromIndex]
      : collections[flipState.toIndex]
    : collections[collectionIndex];

  const baseRightItem = flipState
    ? flipState.direction === 'next'
      ? collections[flipState.toIndex]
      : collections[flipState.fromIndex]
    : collections[collectionIndex];

  return (
    <section
      id="home"
      className="saree-book-hero"
      aria-label="Sridevi Sarees 3D Digital Album"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <div className="saree-book-silk-bg" aria-hidden="true" />

      <div
        className="saree-book-stage"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className={`saree-book-perspective ${coverPhase !== 'open' ? 'is-cover-mode' : 'is-open-mode'}`}>
          {/* Subtle Left & Right Carousel Arrows when Book is Open */}
          {coverPhase === 'open' && (
            <>
              <button
                type="button"
                className="album-prev-edge-btn"
                onClick={handlePrev}
                aria-label="Previous Collection Page"
                title="Previous Page"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>

              <button
                type="button"
                className="album-next-edge-btn"
                onClick={handleNext}
                aria-label="Next Collection Page"
                title="Next Page"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </>
          )}

          <div className="saree-book-shell">
            {/* Hardcover Burgundy & Teal Outer Binding */}
            <div className="saree-book-hardcover-back" aria-hidden="true" />

            {/* Two-Page Open Spread */}
            <div className="saree-book-spread">
              <BookPage side="left">
                <CollectionLeftContent
                  collection={baseLeftItem}
                  isActive={baseLeftItem.id === collections[collectionIndex].id}
                />
              </BookPage>

              <div className="album-center-spine" aria-hidden="true" />

              <BookPage side="right">
                <CollectionRightContent
                  collection={baseRightItem}
                  fallbackImage={defaultBannerImages[(baseRightItem.id - 1) % defaultBannerImages.length]}
                  onExplore={() => handleExplore(baseRightItem)}
                  onNext={handleNext}
                  isFirst={baseRightItem.id === 1}
                />
              </BookPage>

              {/* 3D Animated Turning Leaf */}
              {flipState && (
                <div
                  className={`album-turning-leaf ${
                    flipState.direction === 'next' ? 'is-turning-next' : 'is-turning-prev'
                  }`}
                  aria-hidden="true"
                >
                  <div className="album-leaf-face album-leaf-front">
                    <div className="album-paper-grain" />
                    <div className="album-leaf-fold-shadow" />
                    <div className="album-page-inner">
                      <div className="album-gold-border">
                        <span className="album-corner tl" />
                        <span className="album-corner tr" />
                        <span className="album-corner bl" />
                        <span className="album-corner br" />
                      </div>
                      {flipState.direction === 'next' ? (
                        <CollectionRightContent
                          collection={collections[flipState.fromIndex]}
                          fallbackImage={defaultBannerImages[flipState.fromIndex % defaultBannerImages.length]}
                          onExplore={() => {}}
                          onNext={() => {}}
                          isFirst={false}
                        />
                      ) : (
                        <CollectionLeftContent
                          collection={collections[flipState.fromIndex]}
                          isActive={false}
                        />
                      )}
                    </div>
                  </div>

                  <div className="album-leaf-face album-leaf-back">
                    <div className="album-paper-grain" />
                    <div className="album-leaf-fold-shadow" />
                    <div className="album-page-inner">
                      <div className="album-gold-border">
                        <span className="album-corner tl" />
                        <span className="album-corner tr" />
                        <span className="album-corner bl" />
                        <span className="album-corner br" />
                      </div>
                      {flipState.direction === 'next' ? (
                        <CollectionLeftContent
                          collection={collections[flipState.toIndex]}
                          isActive={false}
                        />
                      ) : (
                        <CollectionRightContent
                          collection={collections[flipState.toIndex]}
                          fallbackImage={defaultBannerImages[flipState.toIndex % defaultBannerImages.length]}
                          onExplore={() => {}}
                          onNext={() => {}}
                          isFirst={false}
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Closed Royal Teal Hardcover with 3D Opening Animation */}
            {coverPhase !== 'open' && (
              <BookCover
                isOpening={coverPhase === 'opening'}
                onOpen={handleOpenCover}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
