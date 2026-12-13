import type {Skill} from './skills';
export type WoodTree={id:string;name:string;level:number;hp:number;logs:number;xp:number;damage:number;token:string;swing_at:string;regrows_at:string};
export type WoodState={season_id:string;server_time:string;tier:number;skill:Skill;trees:WoodTree[];location:{current:{slug:string};journey:unknown;jailed:boolean}};
export const axes=[{name:'Basic axe',price:100,level:1},{name:'Steel axe',price:500,level:5},{name:'Forester axe',price:1500,level:10}];
