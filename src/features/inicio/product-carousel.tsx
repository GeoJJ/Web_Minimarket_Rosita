import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/features/catalogo/product-card";
import type { Product } from "@/types/catalog";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { useLocation } from "react-router";
import gsap from "gsap";
const positions = new Map<string, number>();
const wrapAnimations = new WeakMap<HTMLElement, Animation>();
function slideWidth(root: HTMLElement) {
  const first = root.querySelector<HTMLElement>(".home-product-slide");
  return (first?.getBoundingClientRect().width || 300) +
    (parseFloat(getComputedStyle(root).columnGap) || 0);
}
function stopGlide(viewport: HTMLElement) {
  wrapAnimations.get(viewport)?.cancel();
  wrapAnimations.delete(viewport);
  gsap.killTweensOf(viewport, "scrollLeft");
  viewport.classList.remove("is-gliding");
}
function advanceCarousel(viewport: HTMLElement, direction: number, reduced: boolean, glide: boolean) {
  const end = viewport.scrollWidth - viewport.clientWidth;
  if (end <= 3) return;
  const wrap = direction > 0 ? viewport.scrollLeft >= end - 3 : viewport.scrollLeft <= 6;
  if (wrap) {
    if (glide) stopGlide(viewport);
    const target = direction > 0 ? 0 : end;
    if (glide && !reduced) {
      const outgoing = viewport.animate(
        [{ opacity: 1, translate: "0" }, { opacity: 0, translate: `${-direction * 16}px` }],
        { duration: 180, easing: "ease-in" },
      );
      wrapAnimations.set(viewport, outgoing);
      outgoing.onfinish = () => {
        viewport.scrollTo({ left: target, behavior: "instant" });
        const incoming = viewport.animate(
          [{ opacity: 0, translate: `${direction * 20}px` }, { opacity: 1, translate: "0" }],
          { duration: 380, easing: "cubic-bezier(.22,.61,.36,1)" },
        );
        wrapAnimations.set(viewport, incoming);
      };
    } else {
      viewport.scrollTo({ left: target, behavior: "instant" });
    }
    if (!glide && !reduced) {
      viewport.animate(
        [{ opacity: 0.76, transform: `translateX(${direction * 14}px)` }, { opacity: 1, transform: "translateX(0)" }],
        { duration: 300, easing: "cubic-bezier(.22,.61,.36,1)" },
      );
    }
  } else if (glide && !reduced) {
    stopGlide(viewport);
    const step = slideWidth(viewport);
    const padding = parseFloat(getComputedStyle(viewport).paddingLeft) || 0;
    const next = padding + (Math.round((viewport.scrollLeft - padding) / step) + direction) * step;
    viewport.classList.add("is-gliding");
    gsap.to(viewport, {
      scrollLeft: Math.max(0, Math.min(end, next)),
      duration: 0.56,
      ease: "power2.inOut",
      onComplete: () => viewport.classList.remove("is-gliding"),
    });
  } else {
    viewport.scrollBy({ left: direction * slideWidth(viewport), behavior: reduced ? "instant" : "smooth" });
  }
}
function CarouselArrow({ previous = false }: { previous?: boolean }) {
  return (
    <svg className={previous ? "home-arrow-back" : undefined} viewBox="0 0 24 16" aria-hidden="true">
      <path fill="currentColor" d="M2 7.25h13l-2.5-4.5L22 8l-9.5 5.25 2.5-4.5H2z" />
    </svg>
  );
}
export function ProductCarousel({ products }: { products: Product[] }) {
  return (
    <HomeCarousel
      label="Productos destacados"
      itemLabel="Productos"
      summary={`${products.length} productos · elige a tu ritmo`}
      hint="Desliza, compara y agrega. Sin prisa."
      autoAdvance
      glide
      slides={products.map((product) => ({
        id: product.id,
        content: <ProductCard product={product} returnTo="/catalogo" />,
      }))}
    />
  );
}

export function HomeCarousel({ label, itemLabel, summary, hint, slides, autoAdvance = false, intervalMs = 2000, glide = false }: {
  label: string;
  itemLabel: string;
  summary: string;
  hint?: string;
  autoAdvance?: boolean;
  intervalMs?: number;
  glide?: boolean;
  slides: { id: string; content: ReactNode }[];
}) {
  const helpId = useId();
  const carousel = useRef<HTMLDivElement>(null);
  const lastInteraction = useRef(-Infinity);
  const ref = useRef<HTMLDivElement>(null),
    location = useLocation(),
    reduced = useMotionPreference(),
    [canMove, setCanMove] = useState(false),
    [current, setCurrent] = useState(0),
    drag = useRef<{
      id: number;
      x: number;
      y: number;
      scroll: number;
      active: boolean;
    } | null>(null),
    suppress = useRef(0);
  const positionKey = location.key + ":" + label;
  const slideCount = slides.length;
  const canAdvance = autoAdvance && !reduced && slideCount > 1;
  const move = useCallback((direction: number) => {
    if (ref.current) advanceCarousel(ref.current, direction, reduced, glide);
  }, [reduced, glide]);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.scrollLeft = positions.get(positionKey) || 0;
    let frame = 0, step = slideWidth(root);
    const update = () => {
      positions.set(positionKey, root.scrollLeft);
      setCanMove(root.scrollWidth - root.clientWidth > 3);
      setCurrent(Math.min(slideCount - 1, Math.round(root.scrollLeft / step)));
    };
    const scroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const resize = new ResizeObserver(() => {
      step = slideWidth(root);
      scroll();
    });
    resize.observe(root);
    root.addEventListener("scroll", scroll, { passive: true });
    scroll();
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y;
      if (!d.active && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        d.active = true;
        root.setPointerCapture(e.pointerId);
        root.classList.add("is-dragging");
      }
      if (d.active) {
        if (e.cancelable) e.preventDefault();
        root.scrollLeft = d.scroll - dx;
      }
    };
    const end = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      if (d.active) {
        suppress.current = performance.now() + 350;
        if (root.hasPointerCapture(e.pointerId))
          root.releasePointerCapture(e.pointerId);
      }
      root.classList.remove("is-dragging");
      drag.current = null;
      scroll();
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      if (glide) stopGlide(root);
      cancelAnimationFrame(frame);
      resize.disconnect();
      root.removeEventListener("scroll", scroll);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      root.classList.remove("is-dragging");
      if (positions.size > 50) positions.delete(positions.keys().next().value!);
    };
  }, [positionKey, slideCount, glide]);
  useEffect(() => {
    const viewport = ref.current, container = carousel.current;
    if (!canAdvance || !viewport || !container) return;
    let timer: number | undefined;
    const tick = () => {
      if (document.hidden || drag.current || container.querySelector(":focus-visible, :is(a, button):hover") || performance.now() - lastInteraction.current < 2500) return;
      move(1);
    };
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      timer = entry.intersectionRatio >= 0.35 ? window.setInterval(tick, intervalMs) : undefined;
    }, { threshold: 0.35 });
    observer.observe(viewport);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [canAdvance, intervalMs, move]);
  return (
    <div className="home-product-carousel" ref={carousel} onPointerDownCapture={() => {
      lastInteraction.current = performance.now();
      if (glide && ref.current) stopGlide(ref.current);
    }}>
      <div className="home-carousel-toolbar">
        <span>{summary}</span>
        <div>
          <Button
            variant="outline"
            size="icon"
            aria-label={itemLabel + " anteriores"}
            disabled={!canMove}
            onClick={() => move(-1)}
            title="Ver anteriores"
          >
            <CarouselArrow previous />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={itemLabel + " siguientes"}
            disabled={!canMove}
            onClick={() => move(1)}
            title="Ver siguientes"
          >
            <CarouselArrow />
          </Button>
        </div>
      </div>
      <p id={helpId} className="sr-only">
        Usa flechas izquierda y derecha, Inicio
        y Fin cuando el carrusel tenga foco. También puedes deslizar o usar sus
        botones. {canAdvance && "El avance automático se detiene mientras interactúas."}
      </p>
      <div
        ref={ref}
        className="home-products home-carousel-viewport"
        role="region"
        aria-label={label}
        aria-roledescription="carrusel"
        aria-describedby={helpId}
        tabIndex={0}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(e) => {
          if (
            e.pointerType !== "mouse" ||
            e.button !== 0 ||
            (e.target as Element).closest(
              ".product-price,.product-presentation,.product-brand,input,select,textarea",
            )
          )
            return;
          drag.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            scroll: e.currentTarget.scrollLeft,
            active: false,
          };
        }}
        onClickCapture={(e) => {
          if (performance.now() < suppress.current) {
            e.preventDefault();
            e.stopPropagation();
            suppress.current = 0;
          }
        }}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            move(e.key === "ArrowRight" ? 1 : -1);
          }
          if (e.key === "Home" || e.key === "End") {
            e.preventDefault();
            if (glide) stopGlide(e.currentTarget);
            e.currentTarget.scrollTo({
              left: e.key === "Home" ? 0 : e.currentTarget.scrollWidth,
              behavior: reduced ? "instant" : "smooth",
            });
          }
        }}
      >
        {slides.map((slide, i) => (
          <div
            className="home-product-slide"
            key={slide.id}
            data-current={i === current ? "" : undefined}
          >
            {slide.content}
          </div>
        ))}
      </div>
      {hint && <span className="home-carousel-hint">{hint}</span>}
    </div>
  );
}
