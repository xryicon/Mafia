import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

test("range export includes both animated hands, surface maps and baked shading",()=>{
 const file=readFileSync("public/art/range-props.glb");
 assert.equal(file.toString("ascii",0,4),"glTF");
 assert.equal(file.readUInt32LE(8),file.length);
 const asset=JSON.parse(file.toString("utf8",20,20+file.readUInt32LE(12)));
 const names=new Set(asset.nodes.map((node:{name:string})=>node.name));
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
 const names=new Set(asset.nodes.map((node:{name:string})=>node.name));
 for(const name of ["Floor","West","East","Pendants","Backwall","Partitions","Lettering","Rafters"])assert.ok(names.has(name),name);
});
