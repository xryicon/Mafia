import * as T from "three";

// The workshop assets use a floor origin and face the local +Z aisle.
export function furnish(bench:T.Group,table:T.Group,vice?:T.Group){
 bench.add(table);
 if(vice){
  vice.position.set(-.58,.911,.19);
  bench.add(vice);
 }
}
