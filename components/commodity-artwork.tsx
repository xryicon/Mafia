import {GameIcon} from "@/components/game-icon";

const commodityArt:Record<string,string>={
 "palermo-lamp":"/palermo/icon",
 "plant-pot":"/art/garden/plant-pot",
 "soil":"/art/garden/soil",
 "blackwater-seed":"/art/garden/blackwater-seed",
 "watering-can":"/art/garden/watering-can",
 "drying-rack":"/art/garden/drying-rack",
 "scissors":"/art/garden/scissors",
 "large-bag":"/art/garden/large-bag",
 "packed-bag":"/art/garden/packed-bag",
 "white-bag":"/art/garden/white-bag",
 "blackwater-bud":"/art/garden/blackwater-bud",
 "bagged-bud":"/art/garden/bagged-bud",
 "pine-log": "/art/dock-items/pine-log",
 "ash-log": "/art/dock-items/ash-log",
 "oak-log": "/art/dock-items/oak-log",
 "salvaged-doors": "/art/dock-items/doors",
 "salvaged-engine": "/art/dock-items/engine",
 "salvaged-wheels": "/art/dock-items/wheels",
 "car-battery": "/art/dock-items/battery",
 "bandages": "/art/medical/bandages",
 "bandages_blueprint": "/art/medical/bandages-blueprint",
 "m4-carbine": "/art/weapons/m4-carbine",
 "556x45mm-ammo": "/art/weapons/556x45mm-ammo",
 "homemade-pistol": "/art/crafting/homemade-pistol",
 "homemade-bullets": "/art/crafting/homemade-bullets",
 "whiskey": "/art/commodities/whiskey",
 "silk": "/art/commodities/silk",
 "steel": "/art/commodities/steel",
 "iron-ore": "/art/resources/iron-ore",
 "copper-ore": "/art/resources/copper-ore",
 "coal": "/art/resources/coal",
 "stone": "/art/resources/stone",
 "limestone": "/art/resources/limestone",
 "pickaxe": "/art/loot/pickaxe",
 "pistol_blueprint": "/art/loot/pistol_blueprint",
 "bullet_blueprint": "/art/loot/bullet_blueprint",
 "iron-ingot": "/art/resources/iron-ingot",
 "copper-ingot": "/art/resources/copper-ingot",
 "reinforced-jacket": "/art/armour/reinforced-jacket",
 "kevlar-vest": "/art/armour/kevlar-vest",
 "reinforced_jacket_blueprint": "/art/armour/reinforced-jacket-blueprint",
 "kevlar_vest_blueprint": "/art/armour/kevlar-vest-blueprint",
 "lockpick": "/art/loot/lockpick",
 "scrap-metal": "/art/resources/scrap-metal"
};

// These images accompany the database commodity name, so they are decorative.
export function CommodityArtwork({goodId,size=56}:{goodId:string;size?:number}){
 const art=commodityArt[goodId];
 const arsenalArt=goodId==="m4-carbine"||goodId==="556x45mm-ammo";
 return <picture className={`commodity-art${arsenalArt?" m4-arsenal-art":""}`} style={{width:size,height:size}} aria-hidden="true">
  {art?<img draggable={false} src={art+"-256.webp"} srcSet={art+"-96.webp 96w, "+art+"-256.webp 256w, "+art+".webp 512w"} sizes={size+"px"} alt="" width={512} height={512} loading="lazy" decoding="async"/>:<GameIcon name="inventory" size={Math.min(32,size*.6)}/>}
 </picture>;
}
