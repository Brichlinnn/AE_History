import { COUNTRY_META, importanceLabel } from '../lib/format';
import type { CountryCode, SourceStatus } from '../types/historyAtlas';

interface CountryChipProps {
  country: CountryCode;
  size?: 'sm' | 'md';
}

export function CountryChip({ country, size = 'sm' }: CountryChipProps): JSX.Element {
  return (
    <span className={`country-chip country-chip-${country.toLowerCase()} ${size === 'md' ? 'is-medium' : ''}`}>
      <span className="country-dot" aria-hidden="true" />
      {COUNTRY_META[country].label}
      <span className="country-code">{COUNTRY_META[country].shortEn}</span>
    </span>
  );
}

interface ImportanceMeterProps {
  value: number;
  showLabel?: boolean;
  tone?: 'dark' | 'paper';
}

export function ImportanceMeter({ value, showLabel = false, tone = 'dark' }: ImportanceMeterProps): JSX.Element {
  return (
    <span
      className={`importance-meter tone-${tone}`}
      role="img"
      aria-label={`重要度 ${value} / 5：${importanceLabel(value)}`}
    >
      <span className="importance-pips" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((pip) => (
          <span key={pip} className={`importance-pip ${pip <= value ? 'is-filled' : ''}`} />
        ))}
      </span>
      {showLabel && (
        <span className="importance-copy">
          重要度 {value} / 5 <span>· {importanceLabel(value)}</span>
        </span>
      )}
    </span>
  );
}

export function SourceStatusChip({ status }: { status: SourceStatus }): JSX.Element {
  return (
    <span className={`source-status-chip status-${status}`}>
      <span className="status-indicator" aria-hidden="true" />
      {status === 'seed' ? '演示数据 · 来源待核' : '已核验'}
    </span>
  );
}
