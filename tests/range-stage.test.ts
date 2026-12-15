import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

test("range export includes both animated hands, surface maps and baked shading",()=>{
 const file=readFileSync("public/art/range-props.glb");
 assert.equal(file.toString("ascii",0,4),"glTF");
 assert.equal(file.readUInt32LE(8),file.length);
 const asset=JSON.parse(file.toString("utf8",20,20+file.readUInt32LE(12)));
 const names=new Set<string>(asset.nodes.map((node:{name:string})=>node.name));
 for(const name of ["LeftGlove","RightGlove","ShortProp","LongProp","Spare"])assert.ok(names.has(name),name);
 assert.equal(asset.skins.length,2);
 for(const skin of asset.skins)assert.ok(skin.joints.length>=16);
 for(const side of ["LRig","RRig"]){
  const clip=asset.animations.find((a:{name:string})=>a.name===side);
  assert.ok(clip?.channels.length>=15);
 }
 for(const name of ["Leather","Weathered steel"]){
  const material=asset.materials.find((m:{name:string})=>m.name===name);
  assert.ok(material.normalTexture && material.pbrMetallicRoughness.baseColorTexture && material.pbrMetallicRoughness.metallicRoughnessTexture);
 }
 assert.ok(asset.meshes.some((mesh:{primitives:{attributes:Record<string,number>}[]})=>mesh.primitives.some(p=>"COLOR_0" in p.attributes)));
});

test("the Blender hall retains separate architectural meshes",()=>{
 const file=readFileSync("public/art/range-interior.glb");
 const asset=JSON.parse(file.toString("utf8",20,20+file.readUInt32LE(12)));
 const names=new Set<string>(asset.nodes.map((node:{name:string})=>node.name));
 for(const name of ["Floor","West","East","Pendants","Backwall","Partitions","Lettering","Rafters"])assert.ok(names.has(name),name);
});

test("the interior contains lit, textured geometry independent of the fallback picture",()=>{
 const file=readFileSync("public/art/range-interior.glb");
 const asset=JSON.parse(file.toString("utf8",20,20+file.readUInt32LE(12)));
 for(const name of ["Steel","Slab","Brick","Oak"]){
  const material=asset.materials.find((m:{name:string})=>m.name===name);
  assert.ok(material?.normalTexture && material.pbrMetallicRoughness.baseColorTexture,name);
 }
 for(const mesh of asset.meshes){
  for(const primitive of mesh.primitives){
   assert.ok("NORMAL" in primitive.attributes);
   assert.ok("TEXCOORD_0" in primitive.attributes);
  }
 }
 for(const name of ["Moonlight","Filament"]){
  assert.ok(asset.materials.find((m:{name:string})=>m.name===name)?.emissiveFactor);
 }
});

test("the walkable gallery exports a single display and booth, and Blender target meshes",()=>{
 const file=readFileSync("public/art/range-gallery.glb");
 assert.equal(file.readUInt32LE(8),file.length);
 const asset=JSON.parse(file.toString("utf8",20,20+file.readUInt32LE(12)));
 const names=new Set<string>(asset.nodes.map((node:{name:string})=>node.name));
 for(const name of ["Promenade","HarborWindow","GalleryRails","TargetKit_Card","TargetKit_Walnut","TargetKit_Patina","TargetKit_Riveted"])assert.ok(names.has(name),name);
 assert.deepEqual([...names].filter(name=>/^Stand\d+$/.test(name)),["Stand01"]);
 assert.deepEqual([...names].filter(name=>/^Display\d+$/.test(name)),["Display01"]);
 for(const lane of ["01"]){
  for(const name of ["Stand","Receiver","Pendant"])assert.ok(names.has(name+lane));
  const screen=asset.nodes.find((node:{name:string})=>node.name==="Display"+lane+"_Glass");
  assert.ok("TEXCOORD_0" in asset.meshes[screen.mesh].primitives[0].attributes);
 }
 for(const name of ["Walnut","Parquet"]){
  const m=asset.materials.find((mat:{name:string})=>mat.name===name);
  assert.ok(m.normalTexture&&m.pbrMetallicRoughness.baseColorTexture&&m.pbrMetallicRoughness.metallicRoughnessTexture);
 }
});
