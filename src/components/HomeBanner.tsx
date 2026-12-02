"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import styles from "./HomeBanner.module.css";

export type BannerFeatureTile = {
  title: string;
  subtitle: string;
  link_url: string;
  background_color?: string;
};

export type Banner = {
  id: number;
  title: string;
  subtitle: string | null;
  image_url: string;
  button_text: string | null;
  link_url: string | null;
  background_color: string | null;
  feature_tiles: BannerFeatureTile[] | null;
  title_font_family?: string | null;
  panel_color?: string | null;
  panel_opacity?: number | null;
};

type HomeBannerProps = {
  banners: Banner[];
};

type SlideTransition = {
  to: number;
  direction: 1 | -1;
};

const AUTOPLAY_DELAY_MS = 5500;
const SLIDE_DURATION_MS = 680;

function BannerArtwork({ banner }: { banner: Banner }) {
  return (
    <div
      className={styles.artwork}
      style={{
        backgroundColor: banner.background_color || "#101827",
        backgroundImage: banner.image_url
          ? `linear-gradient(90deg, rgba(7,12,24,.82) 0%, rgba(7,12,24,.58) 48%, rgba(7,12,24,.22) 100%), url("${banner.image_url}")`
          : undefined,
      }}
      aria-hidden="true"
    />
  );
}

function tileBackground(color?: string) {
  const value = color || "#82878f";
  const match = /^#([0-9a-f]{6})$/i.exec(value);
  if (!match) return "rgba(130, 135, 143, 0.24)";
  const hex = match[1];
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, 0.24)`;
}

function colorWithAlpha(color: string | null | undefined, opacity: number) {
  const match = /^#([0-9a-f]{6})$/i.exec(color || "#82878f");
  const hex = match?.[1] || "82878f";
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${Math.min(0.9, Math.max(0.05, opacity))})`;
}

function BannerSlideContent({ banner }: { banner: Banner }) {
  const tiles = (Array.isArray(banner.feature_tiles) ? banner.feature_tiles : []).slice(0, 3);
  const panelStyle = {
    backgroundColor: colorWithAlpha(banner.panel_color || "#82878f", banner.panel_opacity ?? 0.24),
  } as React.CSSProperties;

  return (
    <div className={styles.slideContent}>
      <div className={styles.leftContent}>
        <p className={styles.brandPill}>Dealstack · Technology Store</p>

        <h1 className={styles.bannerTitle} style={{ fontFamily: banner.title_font_family || "Inter, Arial, sans-serif" }}>{banner.title}</h1>

        {banner.subtitle ? (
          <p className={styles.bannerSubtitle}>{banner.subtitle}</p>
        ) : null}

        <div className={styles.buttonRow}>
          <Link
            href={banner.link_url || "/products"}
            className={styles.primaryButton}
          >
            {banner.button_text || "Shop Products"}
            <span aria-hidden="true"> →</span>
          </Link>

          {/* This second button intentionally remains fixed to the product page. */}
          <Link href="/products" className={styles.secondaryButton}>
            View Catalogue
          </Link>
        </div>
      </div>

      {/* Fixed glass-panel design; the feature tiles inside it are database-managed. */}
      <div className={styles.rightContent}>
        <div className={styles.glassPanel} style={panelStyle}>
          <p className={styles.glassBrand}>DEALSTACK</p>
          <h2 className={styles.glassHeading}>
            Your tech,
            <br />
            simplified.
          </h2>
          <p className={styles.glassDescription}>
            Security, connectivity and accessories in one place.
          </p>

          {tiles.length > 0 ? (
            <div className={`${styles.featureGrid} ${tiles.length === 1 ? styles.featureGridOne : tiles.length === 2 ? styles.featureGridTwo : styles.featureGridThree}`}>
              {tiles.map((tile, index) => (
                <Link
                  key={`${banner.id}-${index}-${tile.title}`}
                  href={tile.link_url || "/products"}
                  className={styles.featureTile}
                  style={{ backgroundColor: tileBackground(tile.background_color) }}
                >
                  <strong>{tile.title}</strong>
                  {tile.subtitle ? <span>{tile.subtitle}</span> : null}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function HomeBanner({ banners }: HomeBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [transition, setTransition] = useState<SlideTransition | null>(null);
  const count = banners.length;

  const beginTransition = useCallback(
    (targetIndex: number, direction: 1 | -1) => {
      if (count < 2 || transition !== null || targetIndex === activeIndex) return;
      if (targetIndex < 0 || targetIndex >= count) return;
      setTransition({ to: targetIndex, direction });
    },
    [activeIndex, count, transition]
  );

  // The animation finishes from a controlled timeout, not from a bubbled
  // animation event. This prevents the slider getting stuck if an event is missed.
  useEffect(() => {
    if (!transition) return;

    const finishTimer = window.setTimeout(() => {
      setActiveIndex(transition.to);
      setTransition(null);
    }, SLIDE_DURATION_MS);

    return () => window.clearTimeout(finishTimer);
  }, [transition]);

  // One 5.5-second timeout starts only after a slide has settled.
  // Manual navigation therefore always receives a fresh full interval.
  useEffect(() => {
    if (count < 2 || transition !== null) return;

    const autoplayTimer = window.setTimeout(() => {
      beginTransition((activeIndex + 1) % count, 1);
    }, AUTOPLAY_DELAY_MS);

    return () => window.clearTimeout(autoplayTimer);
  }, [activeIndex, beginTransition, count, transition]);

  // Keep the active index safe if the admin removes or reorders banners.
  useEffect(() => {
    if (activeIndex >= count) {
      setActiveIndex(0);
      setTransition(null);
    }
  }, [activeIndex, count]);

  if (count === 0) return null;

  const currentBanner = banners[activeIndex] ?? banners[0];
  const incomingBanner = transition ? banners[transition.to] : null;
  const enterClass =
    transition?.direction === 1 ? styles.enterFromRight : styles.enterFromLeft;
  const exitClass =
    transition?.direction === 1 ? styles.exitToLeft : styles.exitToRight;

  const previous = () => {
    beginTransition((activeIndex - 1 + count) % count, -1);
  };

  const next = () => {
    beginTransition((activeIndex + 1) % count, 1);
  };

  return (
    <section className={styles.banner} aria-label="Promotional banners">
      {/* Outgoing/current slide */}
      <div
        key={`current-${currentBanner.id}`}
        className={`${styles.slideLayer} ${transition ? exitClass : ""}`}
      >
        <BannerArtwork banner={currentBanner} />
        <BannerSlideContent banner={currentBanner} />
      </div>

      {/* Incoming slide */}
      {transition && incomingBanner ? (
        <div
          key={`incoming-${incomingBanner.id}`}
          className={`${styles.slideLayer} ${enterClass}`}
        >
          <BannerArtwork banner={incomingBanner} />
          <BannerSlideContent banner={incomingBanner} />
        </div>
      ) : null}

      {count > 1 ? (
        <>
          <button
            type="button"
            className={`${styles.arrow} ${styles.previous}`}
            onClick={previous}
            disabled={transition !== null}
            aria-label="Previous banner"
          >
            ‹
          </button>

          <button
            type="button"
            className={`${styles.arrow} ${styles.next}`}
            onClick={next}
            disabled={transition !== null}
            aria-label="Next banner"
          >
            ›
          </button>

          <div className={styles.dots} aria-label="Choose banner">
            {banners.map((banner, index) => (
              <button
                key={banner.id}
                type="button"
                className={`${styles.dot} ${
                  index === activeIndex ? styles.activeDot : ""
                }`}
                aria-label={`Go to banner ${index + 1}`}
                aria-current={index === activeIndex ? "true" : undefined}
                disabled={transition !== null}
                onClick={() =>
                  beginTransition(index, index > activeIndex ? 1 : -1)
                }
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
