// Row-major positions in the five-column dashboard artwork.
const cells = {
  cash:0, heart:1, shield:2, bolt:3, pin:4,
  operations:5, range:6, resources:7, bins:8, refineries:9,
  production:10, jobs:11, casino:12, inventory:13, warehouses:14,
  market:15, bank:16, gangs:17, telegrams:18, skills:19,
  crafting:20
} as const;

export function SidebarIcon({name}:{name:keyof typeof cells}) {
  const cell = cells[name];
  const backgroundPosition = (cell % 5) * 25 + "% " + Math.floor(cell / 5) * 25 + "%";
  return <i aria-hidden="true" className="sidebar-icon" style={{backgroundPosition}}/>;
}
