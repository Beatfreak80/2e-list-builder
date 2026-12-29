import { weaponName } from '../data/weapons.ts'
import type { Datafax } from '../engine/types.ts'

export function DatafaxView({ fax }: { fax: Datafax }) {
  const sides = fax.armour.some(a => a.side !== undefined)
  return (
    <div className="fax">
      <dl className="spec">
        {fax.slow && <><dt>Speed</dt><dd>Slow {fax.slow}, combat {fax.combat}, fast {fax.fast}. {fax.type}.</dd></>}
        {fax.move && <><dt>Speed</dt><dd>{fax.move}. {fax.type}.</dd></>}
        <dt>Crew</dt><dd>{fax.crew}</dd>
        {fax.transport && <><dt>Carries</dt><dd>{fax.transport}</dd></>}
        <dt>Ram</dt><dd>{fax.ram}</dd>
        <dt>Weapons</dt><dd>{fax.weapons.map(w => <p key={w.id}><b>{w.count ? `${w.count} × ` : ''}{weaponName(w.id)}.</b> {w.mount}.</p>)}</dd>
      </dl>
      <table className="stats armour">
        <thead><tr><th>{fax.die ?? 'D6'}</th><th>Location</th><th>{sides ? 'Front' : 'Armour'}</th>{sides && <th>Side/rear</th>}</tr></thead>
        <tbody>{fax.armour.map(a => <tr key={a.roll}><td>{a.roll}</td><th scope="row">{a.location}</th><td>{a.front}</td>{sides && <td>{a.side}</td>}</tr>)}</tbody>
      </table>
    </div>
  )
}
