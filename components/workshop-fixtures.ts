import * as T from "three";
import type {Store} from "@/lib/inventory";

// Local +Z faces the player. The room layout handles position and rotation.
export function furnish(bench:T.Group,library:T.Group,store:Store){
 const table=library.getObjectByName("Joiner")!.clone();
 bench.add(table);
 if(store.station_space){
  const vice=library.getObjectByName("Vise")!.clone();
  vice.position.set(-.837,1.06,.38);
  bench.add(vice);
 }
}
