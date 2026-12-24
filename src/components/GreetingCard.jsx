import { useEffect, useState } from 'react';
import { play } from '../utils/sfx';
import config from '../config/experienceConfig';

export default function GreetingCard({ onClose }) {
  const [closing, setClosing] = useState(false);
  useEffect(() => play('open'), []);
  const { title, paragraphs, signature } = config.card;
  return (
    <div className={`overlay${closing ? ' closing' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <article className="card" onAnimationEnd={e => closing && e.target === e.currentTarget && onClose()}>
        <div className="flowers" aria-hidden="true">✿ ❀ ʚɞ ❀ ✿</div>
        <h2>{title}</h2>
        {paragraphs.map(p => <p key={p}>{p}</p>)}
        <p className="sign">{signature}</p>
        <div className="flowers" aria-hidden="true">❀ ✿ ❀</div>
        <button className="primary" onClick={() => { play('close'); setClosing(true); }}>Cerrar la carta</button>
      </article>
    </div>
  );
}
