import { DojoBuilding } from './exterior/DojoBuilding';
import { KoiPond } from './exterior/KoiPond';
import { BambooGrove } from './exterior/BambooGrove';
import { ArrivalBell, GardenTrees, GroundDetails, Petals, ToriiGate } from './Garden';
export function Exterior() {
  return (
    <group>
      <DojoBuilding />
      <KoiPond />
      <BambooGrove />
      <GardenTrees />
      <GroundDetails />
      <ArrivalBell />
      <ToriiGate />
      <Petals />
    </group>
  );
}
