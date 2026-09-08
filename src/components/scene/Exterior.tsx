import { DojoBuilding } from './exterior/DojoBuilding';
import { KoiPond } from './exterior/KoiPond';
import { BambooGrove } from './exterior/BambooGrove';
import { Bonsai } from './exterior/Bonsai';
import { StreamGarden } from './StreamGarden';
import { TeaGarden } from './TeaGarden';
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
      <Bonsai />
      <TeaGarden />
      <StreamGarden />
      <ToriiGate />
      <Petals />
    </group>
  );
}
