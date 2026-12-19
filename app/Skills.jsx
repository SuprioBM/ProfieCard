'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import styles from './Skills.module.css';

const skills = [
  {
    label: 'Frontend',
    title: 'Frontend Development',
    icon: <path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16" />,
    tools: [['React.js', 'react'], ['Next.js', 'nextdotjs'], ['Tailwind CSS', 'tailwindcss']],
    description: 'Building responsive and component-driven web interfaces.',
  },
  {
    label: 'Backend',
    title: 'Backend Development',
    icon: <>
      <rect x="3" y="3" width="18" height="7" rx="2" />
      <rect x="3" y="14" width="18" height="7" rx="2" />
      <path d="M7 6.5h.1M7 17.5h.1" />
    </>,
    tools: [
      ['Node.js', 'nodedotjs'], ['Express.js', 'express'], ['TypeScript', 'typescript'],
      ['FastAPI', 'fastapi'],
    ],
    description: 'Developing reliable APIs and server-side applications.',
  },
  {
    label: 'Database',
    title: 'Database Management',
    icon: <>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14a8 3 0 0 0 16 0V5M4 12a8 3 0 0 0 16 0" />
    </>,
    tools: [['PostgreSQL', 'postgresql'], ['MongoDB', 'mongodb'], ['Supabase', 'supabase']],
    description: 'Designing structured and scalable data systems.',
  },
];

function SkillIcon({ icon }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>;
}

export default function Skills() {
  // One selection drives stacking, expansion and the switcher. CSS reverses
  // interrupted transitions without queuing callbacks or retaining old content.
  const [selection, setSelection] = useState(null);
  const active = selection?.index;
  const expanded = selection !== null;
  const section = useRef(null);
  const tiles = useRef([]);
  const switcher = useRef(null);
  const origin = useRef(null);

  // Moving the stack must not leave focus behind on an aria-hidden tile.
  useLayoutEffect(() => {
    if (expanded && tiles.current.includes(document.activeElement)) {
      tiles.current[active].focus({ preventScroll: true });
    }
  }, [active, expanded]);

  function select(index, source) {
    if (source !== 'hover') origin.current = null;
    setSelection({ index, source });
  }

  const dismiss = useCallback(() => {
    origin.current = null;
    if (section.current.contains(document.activeElement)) {
      tiles.current[active]?.focus({ preventScroll: true });
    }
    setSelection(null);
  }, [active]);

  function trackHover(event) {
    if (event.pointerType !== 'mouse' || selection?.source !== 'hover') return;
    const { clientX: x, clientY: y } = event;
    const inside = rect => rect && x >= rect.left && x <= rect.right &&
      y >= rect.top && y <= rect.bottom;
    const tile = tiles.current[active];
    // The button also reserves space for the tallest description. Only its
    // painted parts and the original square should keep a preview open.
    if (inside(origin.current) || inside(switcher.current?.getBoundingClientRect())) return;
    if (inside(tile.getBoundingClientRect()) &&
        (inside(tile.firstElementChild.getBoundingClientRect()) ||
         inside(tile.lastElementChild.getBoundingClientRect()))) return;
    dismiss();
  }

  useEffect(() => {
    if (!expanded) return;
    function outside(event) {
      if (!section.current.contains(event.target)) setSelection(null);
    }
    function escape(event) {
      if (event.key === 'Escape') dismiss();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [expanded, dismiss]);

  function navigate(event, index) {
    const next = {
      ArrowRight: (index + 1) % skills.length,
      ArrowLeft: (index + skills.length - 1) % skills.length,
      Home: 0,
      End: skills.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next, 'keyboard');
    tiles.current[next].focus({ preventScroll: true });
  }

  return (
    <section ref={section} className={styles.skills} aria-labelledby="skills"
      onPointerMove={trackHover}
      onPointerLeave={event => {
        if (event.pointerType === 'mouse' && selection?.source === 'hover') dismiss();
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setSelection(null);
      }}>
      <div className={styles.heading}>
        <h2 id="skills">Technical skills</h2>
      </div>
      <div className={styles.deck} data-open={expanded}>
        {skills.map((skill, index) => {
          const selected = active === index;
          // Stable order for the unselected tiles, with the chosen tile first.
          const rank = !expanded ? index : selected ? 0 : index < active ? index + 1 : index;
          return (
            <button key={skill.label} type="button" className={styles.tile}
              ref={node => { tiles.current[index] = node; }}
              style={{ '--index': index, '--rank': rank }}
              aria-label={skill.title} aria-expanded={selected}
              aria-describedby={selected ? 'skill-' + index : undefined}
              aria-hidden={expanded && !selected}
              tabIndex={expanded && !selected ? -1 : 0}
              onKeyDown={event => navigate(event, index)}
              onClick={event => {
                if (selected) dismiss();
                else select(index, event.detail ? 'tap' : 'keyboard');
              }}>
              <span className={styles.face} onPointerMove={event => {
                if (!expanded && event.pointerType === 'mouse') {
                  origin.current = event.currentTarget.getBoundingClientRect();
                  select(index, 'hover');
                }
              }}>
                <SkillIcon icon={skill.icon} />
                {skill.label}
              </span>
              <span className={styles.info} aria-hidden={!selected}>
                <strong>{skill.title}</strong>
                <span id={'skill-' + index}>
                  <span className={styles.tools}>
                    {skill.tools.map(([name, logo]) => (
                      <span key={name}>
                        <i aria-hidden="true" style={{ maskImage: 'url(/skills/' + logo + '.svg)' }} />
                        {name}
                      </span>
                    ))}
                  </span>
                  <span className={styles.description}>{skill.description}</span>
                </span>
              </span>
            </button>
          );
        })}
        <div className={styles.location} aria-hidden={expanded}>
          <span>
            <SkillIcon icon={<><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" /></>} />
            Dhaka, Bangladesh
          </span>
          <span>
            <SkillIcon icon={<><circle cx="12" cy="12" r="10" /><ellipse cx="12" cy="12" rx="4" ry="10" /><path d="M2 12h20" /></>} />
            Remote worldwide
          </span>
        </div>
      </div>
      {expanded && (
        <div ref={switcher} className={styles.switcher} role="group" aria-label="Switch skill">
          {skills.map(({ label, icon }, index) => (
            <button key={label} type="button" aria-label={'Show ' + label}
              aria-pressed={active === index}
              onPointerEnter={event => {
                if (event.pointerType === 'mouse') select(index, 'hover');
              }}
              onClick={() => select(index, 'switch')}
              onKeyDown={event => navigate(event, index)}>
              <SkillIcon icon={icon} />
            </button>
          ))}
          <button type="button" aria-label="Close skill" onClick={dismiss}>
            <SkillIcon icon={<path d="M6 6l12 12M18 6 6 18" />} />
          </button>
        </div>
      )}
    </section>
  );
}
