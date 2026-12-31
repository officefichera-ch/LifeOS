/** Icons of the bottom menu. The parts with `dock-tone` get a soft fill on the open page. */
export type DockName = 'today' | 'calendar' | 'tasks' | 'coach' | 'more'
export const DockIcon = ({ name }: { name: DockName }) => (
  <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="dock-icon">{{
    today: <><rect x={3.5} y={3.5} width={7.25} height={9.5} rx={2.4} className="dock-tone" /><rect x={13.75} y={3.5} width={6.75} height={5.5} rx={2.2} /><rect x={3.5} y={16} width={7.25} height={4.5} rx={2} /><rect x={13.75} y={12} width={6.75} height={8.5} rx={2.4} className="dock-tone" /></>,
    calendar: <><rect x={3.5} y={5} width={17} height={15.5} rx={4.2} className="dock-tone" /><path d="M8 3v4M16 3v4M3.5 10.2h17" /><circle cx={15.6} cy={15.3} r={1.3} fill="currentColor" stroke="none" /></>,
    tasks: <><rect x={3.5} y={3.5} width={17} height={17} rx={5} className="dock-tone" /><path d="m8 12.3 2.8 2.8 5.4-5.9" /></>,
    coach: <><path d="M10.5 5.5c.8 5 2.6 6.8 7.5 7.5-4.9.7-6.7 2.5-7.5 7.5-.8-5-2.6-6.8-7.5-7.5 4.9-.7 6.7-2.5 7.5-7.5Z" className="dock-tone" /><path d="M18.5 3v4.4M16.3 5.2h4.4" /></>,
    more: [5.4, 12, 18.6].map((x) => <circle key={x} cx={x} cy={12} r={1.9} className="dock-tone" />),
  }[name]}</svg>
)
