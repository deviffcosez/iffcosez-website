"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { HeroSlideRow } from "@/lib/publicHeroSlides";

const DELAY = 6000;

function HeroButton({ label, url, className }: { label: string; url: string; className: string }) {
  return /^https?:\/\//i.test(url) ? (
    <a className={className} href={url} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  ) : (
    <Link className={className} href={url}>
      {label}
    </Link>
  );
}

// Home page hero. One slide renders like the original fixed banner; several
// rotate on a timer. Slides are managed in Admin > Home Banner.
export default function HeroBanner({ slides }: { slides: HeroSlideRow[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const current = slides[Math.min(index, count - 1)];

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), DELAY);
    return () => clearInterval(timer);
  }, [count, paused, index]);

  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <section
      className="hero hero--slides"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="hero__bgs">
        {slides.map((slide, i) => slide.image_url && (
          <Image
            key={slide.id}
            src={slide.image_url}
            alt={slide.image_alt ?? ""}
            fill
            sizes="100vw"
            priority={i === 0}
            className={`hero__bg${i === index ? " is-active" : ""}`}
          />
        ))}
      </div>

      <div className="container">
        <div className="hero__grid">
          <div className="hero__content" key={current.id}>
            {current.eyebrow && (
              <span className="hero__eyebrow">
                <span className="dot"></span> {current.eyebrow}
              </span>
            )}
            {current.title && <h1>{current.title}</h1>}
            {current.subtitle && <p className="hero__text">{current.subtitle}</p>}
            {((current.primary_label && current.primary_url) ||
              (current.secondary_label && current.secondary_url)) && (
              <div className="hero__actions">
                {current.primary_label && current.primary_url && (
                  <HeroButton
                    className="btn btn--green btn--lg"
                    label={current.primary_label}
                    url={current.primary_url}
                  />
                )}
                {current.secondary_label && current.secondary_url && (
                  <HeroButton
                    className="btn btn--outline btn--lg"
                    label={current.secondary_label}
                    url={current.secondary_url}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {count > 1 && (
        <div className="hero__dots" role="tablist" aria-label="Banner slides">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              className={`hero__dot${i === index ? " is-active" : ""}`}
              aria-label={`Show slide ${i + 1}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
