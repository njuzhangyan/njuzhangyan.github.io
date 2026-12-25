import { useState, type PointerEvent } from 'react';
import { useLocale } from '@/custom';
import './Mobility.css';

// Amap daily indices, 8–18 September 2024, from real_links_2024.csv and will_links_2024.csv.
// https://github.com/njuzhangyan/Inter_city_mobility_typhoon/tree/813c2b958e3573fb1b0b61a95763bd237d3d1c06/datasets
// The mean across all 1,640 directed links (including zeros) is rebased to 100
// on 8 September for each series separately, then rounded to three decimals.
const observations = [
  { day: 8, actual: 100, intended: 100 },
  { day: 9, actual: 88.190, intended: 95.355 },
  { day: 10, actual: 88.423, intended: 92.166 },
  { day: 11, actual: 86.206, intended: 91.555 },
  { day: 12, actual: 89.207, intended: 94.445 },
  { day: 13, actual: 92.831, intended: 98.425 },
  { day: 14, actual: 113.077, intended: 125.958 },
  { day: 15, actual: 120.680, intended: 125.682 },
  { day: 16, actual: 85.631, intended: 102.709 },
  { day: 17, actual: 115.051, intended: 124.419 },
  { day: 18, actual: 99.948, intended: 111.046 },
];

const last = observations.length - 1;
const x = (index: number) => index * 100 / last;
const y = (value: number) => (130 - value) * 2;
const series = ['actual', 'intended'] as const;
const lines = series.map((key) => observations.map((row, i) => [x(i), y(row[key])].join(',')).join(' '));

export default function Mobility() {
  const zh = useLocale() === 'zh';
  const names = zh ? ['实际出行', '出行意愿'] : ['Actual travel', 'Travel intent'];
  const date = (day: number) => zh ? `9月${day}日` : `${day} Sep`;
  const [index, setIndex] = useState(8);
  const current = observations[index];

  function selectDay(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const nearest = Math.round(((event.clientX - left) / width) * last);
    setIndex(Math.max(0, Math.min(last, nearest)));
  }

  return (
    <figure className="mobility">
      <figcaption>
        {zh ? '长三角城际出行指数 · 2024 年 9 月' : 'Intercity travel in the Yangtze River Delta · September 2024'}
        <span>{zh ? '9 月 8 日 = 100' : '8 Sep = 100'}</span>
      </figcaption>

      <div className="mobility-legend">
        <strong>{date(current.day)}</strong>
        {series.map((key, n) => (
          <span key={key} className={`mobility-${key}`}>
            {names[n]} <b>{current[key].toFixed(1)}</b>
          </span>
        ))}
      </div>

      <div
        className="mobility-plot"
        role="slider"
        aria-label={zh ? '查看每日指数' : 'Explore daily indices'}
        aria-valuemin={observations[0].day}
        aria-valuemax={observations[last].day}
        aria-valuenow={current.day}
        aria-valuetext={`${date(current.day)}, ${names[0]} ${current.actual}, ${names[1]} ${current.intended}`}
        tabIndex={0}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          selectDay(event);
        }}
        onPointerMove={selectDay}
        onKeyDown={(event) => {
          const keys: Record<string, number> = {
            ArrowLeft: index - 1, ArrowRight: index + 1, ArrowDown: index - 1, ArrowUp: index + 1,
            Home: 0, End: last,
          };
          if (Object.hasOwn(keys, event.key)) {
            event.preventDefault();
            setIndex(Math.max(0, Math.min(last, keys[event.key])));
          }
        }}
      >
        {[130, 120, 110, 100, 90, 80].map((value) => (
          <div key={value} className="mobility-gridline" style={{ top: y(value) + '%' }}>
            <span>{value}</span>
          </div>
        ))}
        {observations.map(({ day }, i) => (
          <span className="mobility-day" key={day} style={{ left: x(i) + '%' }}>{day}</span>
        ))}
        <div className="mobility-guide" style={{ left: x(index) + '%' }} />
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {series.map((key, n) => (
            <polyline key={key} className={`mobility-${key}`} points={lines[n]} stroke="currentColor"
              strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" fill="none"
              strokeDasharray={n === 1 ? '6 5' : undefined} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {series.map((key) => (
          <span key={key} className={`mobility-dot mobility-${key}`}
            style={{ left: x(index) + '%', top: y(current[key]) + '%' }} />
        ))}
      </div>

      <details>
        <summary>{zh ? '查看每日数据' : 'View daily values'}</summary>
        <table>
          <thead>
            <tr><th scope="col">{zh ? '日期' : 'Date'}</th>{names.map((name) => <th key={name} scope="col">{name}</th>)}</tr>
          </thead>
          <tbody>
            {observations.map(({ day, actual, intended }) => (
              <tr key={day}>
                <th scope="row">{date(day)}</th>
                <td>{actual.toFixed(3)}</td>
                <td>{intended.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
