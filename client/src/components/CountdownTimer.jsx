import { useEffect, useRef, useState } from 'react';
import { formatSecondsAsClock } from '../utils/formatSecondsAsClock';
import './CountdownTimer.css';

/**
 * Ticks down to `deadlineAt` (an absolute timestamp, not a duration) so the
 * displayed time is always re-derived from real elapsed time rather than
 * accumulated by decrementing once per tick — a slow tab or a missed
 * interval tick can't make this drift.
 */
export default function CountdownTimer({ deadlineAt, totalSeconds, onExpire }) {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    Math.max(Math.round((deadlineAt - Date.now()) / 1000), 0)
  );
  const hasFiredExpireRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  // Keep the ref pointed at the freshest submit handler after every render,
  // without mutating it during render itself.
  useEffect(() => {
    onExpireRef.current = onExpire;
  });

  useEffect(() => {
    const intervalId = setInterval(() => {
      const secondsLeft = Math.max(Math.round((deadlineAt - Date.now()) / 1000), 0);
      setRemainingSeconds(secondsLeft);

      if (secondsLeft <= 0 && !hasFiredExpireRef.current) {
        hasFiredExpireRef.current = true;
        onExpireRef.current();
      }
    }, 250);

    return () => clearInterval(intervalId);
  }, [deadlineAt]);

  const fractionRemaining = totalSeconds > 0 ? remainingSeconds / totalSeconds : 0;
  const urgency = fractionRemaining <= 0.1 ? 'critical' : fractionRemaining <= 0.25 ? 'warning' : 'normal';

  return (
    <div className={`countdown-timer countdown-timer--${urgency}`} role="timer" aria-live="polite">
      <span className="countdown-timer__readout mono-number">{formatSecondsAsClock(remainingSeconds)}</span>
      <div className="countdown-timer__track">
        <div className="countdown-timer__fill" style={{ width: `${fractionRemaining * 100}%` }} />
      </div>
    </div>
  );
}
