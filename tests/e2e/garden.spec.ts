import {test,expect} from "@playwright/test";
import {cookie,token} from "../fixtures/identity.mjs";
const headers={Authorization:"Bearer "+token};
test.beforeEach(async({context,request})=>{test.skip(process.env.GAME_TEST_FIXTURE!=="1","Isolated game fixture");await request.post("http://127.0.0.1:54329/__reset_world",{headers});await context.addCookies([{name:"sb-127-auth-token",value:cookie,domain:"localhost",path:"/",sameSite:"Lax"}]);});
for(const [id,count] of [[1,6],[2,2]]){
 test("in-room pot placement "+id,async({page,request})=>{
  test.setTimeout(80000);
  await request.post("http://127.0.0.1:54329/__inventory_setup",{headers,data:{storage:true}});
  await page.addInitScript(()=>{
   const start=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(time){
    document.documentElement.dataset.tones=String(Number(document.documentElement.dataset.tones||0)+1);
    start.call(this,time);
   };
   for(const key of ["drawElements","drawArrays","drawArraysInstanced","drawElementsInstanced"])Object.defineProperty(WebGL2RenderingContext.prototype,key,{value:()=>{}});
  });
  const buds=id===1?4:8;
  const slots=Array.from({length:count},()=>({height:95,spread:110,buds,stage:0,picked:0,x:0,z:0,ready:new Date(),token:"test"}));
  const rack={x:null as number|null,z:null as number|null,started:[],token:"rack"};
  await page.route("**/rpc/property_garden",r=>{
   const {p_action:a,p_slot:i,p_x:x,p_z:z,p_bud:bud}=r.request().postDataJSON();
   if(a==="place-rack"||a==="move-rack"){rack.x=x;rack.z=z;}
   if(a==="take-rack"){rack.x=null;rack.z=null;}
   if(a!=="read"&&i>0){
    const s=slots[i-1];
    if(a==="place"||a==="move"){s.x=x;s.z=z;}
    if(a==="harvest"){
     expect(s.picked&(1<<bud)).toBe(0);
     s.picked|=1<<bud;
     if(s.picked===(1<<buds)-1){s.stage=1;s.picked=0;}
    }else if(a!=="move")s.stage++;
   }
   return r.fulfill({json:{now:new Date(),slots,rack}});
  });
  await page.setViewportSize(id===1?{width:1200,height:910}:{width:390,height:844});
  await page.route("**/rpc/inventory_state",async route=>{
   const response=await route.fetch(),data=await response.json();
   for(const [id,name] of [["drying-rack","Drying rack"],["plant-pot","Plant pot"],["soil","Soil sack"],["blackwater-seed","Blackwater seed"]]){
    data.goods.push({id,name,category:"materials",weight_grams:50});
    data.carried.push({good_id:id,quantity:1});
   }
   await route.fulfill({response,json:data});
  });
  async function inventoryAction(name:string,action:string){
   await page.keyboard.press("i");
   const dialog=page.getByRole("dialog",{name:"Inventory",exact:true});
   await dialog.getByRole("button",{name:new RegExp(name)}).click();
   await dialog.getByRole("button",{name:action,exact:true}).click();
   await expect(dialog).toBeHidden();
  }
  await page.goto("/warehouses?enter=cccccccc-6000-4000-8000-00000000000"+id);
  await page.getByRole("button",{name:/Place pot/}).waitFor();
  await page.getByRole("button",{name:"Room menu"}).click();
  await expect(page.getByRole("button",{name:/^Buy /})).toHaveCount(0);
  await page.getByRole("button",{name:"Room menu"}).click();
  await page.keyboard.press("i");
  const inventory=page.getByRole("dialog",{name:"Inventory",exact:true});
  for(const [name,index] of [["Plant pot","1"],["Drying rack","2"]]){
   await inventory.getByRole("button",{name:new RegExp(name)}).click();
   await page.keyboard.press(index);
  }
  await page.keyboard.press("i");
  const tones=()=>page.evaluate(()=>Number(document.documentElement.dataset.tones||0));
  const before=await tones();
  await page.mouse.move(160,250);
  await page.mouse.wheel(0,-100);
  await expect(page.locator(".ri-bar button").first()).toHaveAttribute("aria-pressed","true");
  await expect(page.locator(".wh-use")).toContainText("Place here");
  await expect.poll(tones).toBeGreaterThan(before);
  await page.mouse.wheel(0,100);
  await expect(page.locator(".ri-bar button").nth(1)).toHaveAttribute("aria-pressed","true");
  await expect(page.locator(".wh-use")).toContainText("Place here · Drying rack");
  await page.keyboard.press("r");
  await expect(page.locator(".wh-use")).toContainText(id===1?"0°":"180°");
  await page.mouse.click(160,250);
  await expect(page.getByRole("button",{name:/Pick up rack/})).toBeVisible();
  await page.getByRole("button",{name:/Pick up rack/}).click();
  await expect(page.locator(".wh-use")).toContainText("Returned");
  await page.getByRole("button",{name:"Room menu"}).click();
  await page.getByRole("button",{name:"Room sound"}).click();
  await page.getByRole("button",{name:"Room menu"}).click();
  const silent=await tones();
  await page.mouse.wheel(0,-100);
  const use=page.locator(".wh-use");
  await expect(use).toContainText("Place here");
  await page.getByRole("button",{name:/Rotate/}).click();
  await expect(use).toContainText("90°");
  await page.keyboard.press("e");
  await expect(use).toContainText("Add soil");
  expect(await tones()).toBe(silent);
  expect(slots[0].z).not.toBe(0);
  await page.keyboard.press("m");
  await expect(use).toContainText("Place here");
  await page.keyboard.press("Escape");
  for(const name of ["Add soil","Plant seed","Water seedling","Water plant"]){
   await expect(use).toContainText(name,{timeout:10000});
   if(name==="Add soil"||name==="Plant seed")await inventoryAction(name==="Add soil"?"Soil sack":"Blackwater seed",name);
   else await use.click();
  }
  await expect(use).toContainText(buds+" left");
  const first=await use.textContent();
  await page.keyboard.press("b");
  await expect(use).not.toHaveText(first!);
  await use.click();
  await expect(use).toContainText((buds-1)+" left");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page.reload();
  await page.getByRole("button",{name:/Place pot/}).waitFor();
  for(let n=buds-1;n>0;n--){
   await expect(use).toContainText(n+" left");
   await use.click();
  }
  await expect(use).toContainText("Last bud collected");
  await expect(use).toContainText("Add soil");
 });
}
