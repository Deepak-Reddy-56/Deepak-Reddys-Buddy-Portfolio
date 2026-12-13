import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type MouseEvent } from 'react';
import { projects } from '../../content/projects';
import { getSection } from '../../content/sections';
import { BuddySeat } from '../../components/buddy/BuddySeat';
import { SectionLabel } from '../../components/ui/SectionLabel';
import { Icon } from '../../components/ui/Icon';
import { TwoTone } from '../../components/ui/TwoTone';
import { dialogue } from '../../content/dialogue';
import { ProjectArtwork } from './ProjectArtwork';
import section from './section.module.css';
import styles from './WorkSection.module.css';

const count = projects.length;
const wrap = (index: number) => ((index % count) + count) % count;
const pad = (value: number) => String(value).padStart(2, '0');
const offsetOf = (index: number, active: number) => {
  const distance = wrap(index - active);
  return distance > count / 2 ? distance - count : distance;
};

type Gesture = { id: number; x: number; y: number; time: number; dragging: boolean };

export function WorkSection() {
  const { number, label } = getSection('work');
  const [activeIndex, setActiveIndex] = useState(0);
  const active = projects[activeIndex];
  const stage = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const go = useCallback((step: number) => setActiveIndex(index => wrap(index + step)), []);

  // The existing interface studies were designed for a large card. Scale
  // their complete canvas rather than cropping or reflowing miniature text.
  useEffect(() => {
    const root = stage.current;
    const frame = root?.querySelector<HTMLElement>('[data-gallery-art]');
    if (!root || !frame) return;
    const resize = () => root.style.setProperty('--art-scale', String(frame.clientWidth / 640));
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now(), dragging: false };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const root = event.currentTarget;
    const g = gesture.current;
    if (g?.id === event.pointerId) {
      const dx = event.clientX - g.x;
      const dy = event.clientY - g.y;
      if (!g.dragging && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        g.dragging = true;
        suppressClick.current = true;
        root.setPointerCapture(event.pointerId);
        root.dataset.dragging = '';
        root.style.setProperty('--tilt-x', '0deg');
        root.style.setProperty('--tilt-y', '0deg');
      }
      if (g.dragging) root.style.setProperty('--drag', Math.max(-140, Math.min(140, dx * .65)) + 'px');
      return;
    }
    if (event.pointerType === 'mouse' && window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
      const r = root.getBoundingClientRect();
      root.style.setProperty('--tilt-y', ((event.clientX - r.left) / r.width - .5) * 8 + 'deg');
      root.style.setProperty('--tilt-x', -((event.clientY - r.top) / r.height - .5) * 6 + 'deg');
    }
  };

  const endGesture = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const g = gesture.current;
    if (!g || event.pointerId !== g.id) return;
    gesture.current = null;
    const root = event.currentTarget;
    const dx = event.clientX - g.x;
    const threshold = Math.min(64, root.clientWidth * .13);
    if (!cancelled && g.dragging && (Math.abs(dx) > threshold || (Math.abs(dx) > 24 && performance.now() - g.time < 250))) {
      go(dx < 0 ? 1 : -1);
    }
    delete root.dataset.dragging;
    root.style.setProperty('--drag', '0px');
    if (root.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId);
  };

  const onPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--tilt-x', '0deg');
    event.currentTarget.style.setProperty('--tilt-y', '0deg');
    if (gesture.current && !gesture.current.dragging) gesture.current = null;
  };

  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (suppressClick.current && event.detail !== 0) {
      event.preventDefault();
      event.stopPropagation();
      suppressClick.current = false;
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      go(event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setActiveIndex(event.key === 'Home' ? 0 : count - 1);
    }
  };

  return (
    <section id="work" className={section.section} aria-labelledby="work-label">
      <div className={section.wide}>
        <BuddySeat seat="work" size="inline" line={dialogue.work} className={section.opener} />
        <div className={section.label}>
          <SectionLabel number={number} label={label} id="work-label" />
        </div>
        <TwoTone className={styles.lede} lead="A few things I’ve made."
          rest="Different problems, different tools. The common thread is making the whole thing work." />
      </div>

      <div className={styles.gallery} role="region" aria-roledescription="carousel" aria-label="Selected projects" onKeyDown={onKeyDown}>
        <div className={styles.stage} ref={stage} tabIndex={0}
          aria-label="Project gallery. Use arrow keys, drag or swipe to browse."
          onPointerDown={onPointerDown} onPointerMove={onPointerMove}
          onPointerUp={event => endGesture(event)}
          onPointerCancel={event => endGesture(event, true)}
          onLostPointerCapture={event => { if (event.target === event.currentTarget) endGesture(event, true); }}
          onPointerLeave={onPointerLeave} onClickCapture={onClickCapture}>
          {projects.map((project, index) => {
            const offset = offsetOf(index, activeIndex);
            const selected = offset === 0;
            const hidden = Math.abs(offset) > 1;
            return (
              <div key={project.slug} className={styles.card} data-offset={offset}
                data-hidden={hidden ? '' : undefined} aria-hidden={hidden || undefined}
                style={{ '--offset': offset, '--depth': Math.abs(offset) } as CSSProperties}>
                <div className={styles.surface}>
                  <div className={styles.cardTop} aria-hidden="true">
                    <span>{pad(index + 1)} / {pad(count)}</span><span>PROJECT FILE</span>
                  </div>
                  <div className={styles.artFrame} data-gallery-art aria-hidden="true">
                    <div className={styles.artCanvas}><ProjectArtwork kind={project.slug} /></div>
                  </div>
                  <div className={styles.cardBottom} aria-hidden="true">
                    <span>{project.name}</span><Icon name="arrow-up-right" size={15} />
                  </div>
                  {selected ? (
                    <a className={styles.cardHit} href={project.repo} target="_blank" rel="noopener noreferrer"
                      draggable={false} aria-label={'Open ' + project.name + ' repository in a new tab'} />
                  ) : !hidden ? (
                    <button type="button" className={styles.cardHit} tabIndex={-1}
                      onClick={() => setActiveIndex(index)} aria-label={'Show ' + project.name} />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.navigation}>
          <button type="button" className={styles.arrow} onClick={() => go(-1)} aria-label="Previous project">
            <Icon name="arrow-left" size={19} />
          </button>
          <div className={styles.indicator}>
            <span className={styles.counter}>{pad(activeIndex + 1)} <span>/</span> {pad(count)}</span>
            <div className={styles.dots} aria-label="Choose a project">
              {projects.map((project, index) => (
                <button type="button" key={project.slug} className={styles.dot}
                  aria-label={'Show ' + project.name} aria-current={index === activeIndex ? 'true' : undefined}
                  onClick={() => setActiveIndex(index)}><span /></button>
              ))}
            </div>
          </div>
          <button type="button" className={styles.arrow} onClick={() => go(1)} aria-label="Next project">
            <Icon name="arrow-right" size={19} />
          </button>
        </div>

        <div className={styles.details} aria-live="polite" aria-atomic="true">
          <div className={styles.projectMeta}>
            {active.context ?? active.stack.slice(0, 2).join(' · ')}
            {active.status ? <span> · {active.status}</span> : null}
          </div>
          <div className={styles.detailHeading}>
            <h3>{active.name}</h3>
            <a className={styles.repository} href={active.repo} target="_blank" rel="noopener noreferrer"
              aria-label={'Open ' + active.name + ' GitHub repository in a new tab'}>
              Repository <Icon name="arrow-up-right" size={15} />
            </a>
          </div>
          <p className={styles.summary}>{active.summary}</p>
          <p className={styles.stack}>{active.stack.join(' · ')}</p>
        </div>
        <div className={styles.footerNote}>
          <span>Drag or swipe to explore</span><span>Original interface studies, built in code</span>
        </div>
      </div>
    </section>
  );
}
