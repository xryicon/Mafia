import {SalvageArtwork} from "./salvage-artwork";
import {GameIcon} from "@/components/game-icon";

const commodityArt:Record<string,string>={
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
 if(['pine-log','oak-log','ash-log'].includes(goodId))return <span className="commodity-art" style={{width:size,height:size}} aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M22 30L72 12L90 63L40 84Z" fill="#775439" stroke="#b59b64" strokeWidth="3"/><ellipse cx="31" cy="57" rx="19" ry="28" fill="#c6a579" stroke="#75583c" strokeWidth="3"/><ellipse cx="31" cy="57" rx="11" ry="19" fill="none" stroke="#866344" strokeWidth="2"/><path d="M50 30L70 23M57 47L79 39M60 62L82 54" stroke="#513c2b" strokeWidth="3"/></svg></span>;
 const salvage:Record<string,string>={"salvaged-wheels":"wheels","salvaged-doors":"doors","car-battery":"battery","salvaged-engine":"engine"};
 if(salvage[goodId])return <span className="commodity-art" style={{width:size,height:size}} aria-hidden="true"><SalvageArtwork part={salvage[goodId]}/></span>;
 const art=commodityArt[goodId];
 const arsenalArt=goodId==="m4-carbine"||goodId==="556x45mm-ammo";
 return <picture className={`commodity-art${arsenalArt?" m4-arsenal-art":""}`} style={{width:size,height:size}} aria-hidden="true">
  {art?<img draggable={false} src={art+"-256.webp"} srcSet={art+"-96.webp 96w, "+art+"-256.webp 256w, "+art+".webp 512w"} sizes={size+"px"} alt="" width={512} height={512} loading="lazy" decoding="async"/>:<GameIcon name="inventory" size={Math.min(32,size*.6)}/>}
 </picture>;
}
