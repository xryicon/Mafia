import {test,expect,type Page} from "@playwright/test";
import {cookie,token} from "../fixtures/identity.mjs";
const headers={Authorization:"Bearer "+token},base="http://127.0.0.1:54329";
async function capture(page:Page,name:string){const b=(await page.screenshot({type:"jpeg",quality:72,path:"test-results/"+name+".jpg"})).toString("base64");if(process.env.VISUAL_REVIEW==="1")for(let i=0;i<b.length;i+=12000)console.log("VISUAL_REVIEW_"+name+"_"+Math.floor(i/12000)+":"+b.slice(i,i+12000));}
async function openTable(page:Page,code="25"){
 await page.goto("/districts/the-waterfront?plot=plot-"+code);const sheet=page.getByRole("dialog");
 await sheet.getByRole("button",{name:"Lease this property",exact:true}).click();await sheet.getByRole("button",{name:"Confirm city lease",exact:true}).click();
 await sheet.getByRole("button",{name:"Install crafting station",exact:true}).click();await sheet.getByRole("button",{name:"Confirm installation",exact:true}).click();
 await sheet.getByRole("link",{name:/Open crafting menu/}).click();await expect(page.locator(".cf-bench")).toContainText("Crafting table · W"+code);
}
test.beforeEach(async({context,request})=>{test.skip(process.env.GAME_TEST_FIXTURE!=="1","Isolated fixtures");await request.post(base+"/__reset_world",{headers});await request.post(base+"/__crafting_setup",{headers,data:{grant:{pistol_blueprint:2,bullet_blueprint:1,"iron-ingot":20,"copper-ingot":12}}});await context.addCookies([{name:"sb-127-auth-token",value:cookie,domain:"localhost",path:"/"}]);});
test("installed garage table learns once, queues and stores finished equipment",async({page,request})=>{
 await page.setViewportSize({width:1536,height:1050});await openTable(page);
 await expect(page.getByRole("navigation",{name:"Game navigation"})).toBeVisible();
 await page.getByRole("button",{name:/Homemade pistol Blueprint required/}).click();
 await capture(page,"crafting-desktop");await page.getByRole("button",{name:/Learn recipe/}).click();await capture(page,"crafting-learning");
 await page.getByRole("button",{name:"Confirm learning"}).click();await expect(page.locator(".cf-tag")).toHaveText("Recipe learned");
 await page.reload();await expect(page.locator(".cf-tag")).toHaveText("Recipe learned");
 await page.getByRole("button",{name:/Add to crafting queue/}).click();await page.getByRole("button",{name:"Confirm crafting"}).click();await expect(page.locator(".cf-job")).toHaveCount(1);await expect(page.locator(".cf-job").getByRole("button",{name:"Collect",exact:true})).toBeDisabled();
 let d=await (await request.post(base+"/rest/v1/rpc/crafting_state",{headers,data:{}})).json();
 expect(d.inventory.carried.find((g:any)=>g.good_id==="pistol_blueprint").quantity).toBe(1);expect(d.inventory.carried.find((g:any)=>g.good_id==="iron-ingot").quantity).toBe(16);
 await request.post(base+"/__crafting_setup",{headers,data:{ready:true}});await page.getByRole("button",{name:"Refresh crafting"}).click();await page.getByLabel("Crafted item destination").selectOption("storage");
 await page.locator(".cf-job").getByRole("button",{name:"Collect",exact:true}).click();await page.getByRole("button",{name:"Confirm collection"}).click();await expect(page.locator(".cf-job")).toHaveCount(0);
 await expect(page.locator(".cf-property-column .cf-stock-grid")).toContainText("Homemade pistol");
 const skills=await(await request.post(base+"/rest/v1/rpc/skills_state",{headers,data:{}})).json();expect(skills.skills.find((s:any)=>s.id==="crafting").xp).toBe(25);
 await expect.poll(()=>page.locator(".cf-page .commodity-art img").evaluateAll((imgs:HTMLImageElement[])=>imgs.length>0&&imgs.every(i=>i.complete&&i.naturalWidth>0))).toBe(true);
 d=await (await request.post(base+"/rest/v1/rpc/crafting_state",{headers,data:{}})).json();expect(d.inventory.stores.find((s:any)=>s.id==="building-25").contents.find((g:any)=>g.good_id==="homemade-pistol").quantity).toBe(1);
 await page.goto("/inventory?building=building-25");await page.getByLabel("Search inventory").fill("Homemade pistol");await page.getByRole("button",{name:"Retrieve",exact:true}).click();await page.getByRole("button",{name:"Confirm retrieval"}).click();await expect(page.getByRole("dialog")).toHaveCount(0);
 await page.goto("/inventory");await page.getByLabel("Search inventory").fill("Homemade pistol");await page.getByRole("button",{name:"Homemade pistol, 1 units",exact:true}).click();await page.getByRole("button",{name:"Equip Secondary weapon",exact:true}).click();await page.getByRole("button",{name:"Confirm equipment"}).click();await expect(page.getByRole("dialog")).toHaveCount(0);await expect(page.locator(".inv-equipment")).toContainText("Homemade pistol");
});
test("warehouse mobile crafting, cancellation and responsive layouts",async({page,request})=>{
 await page.setViewportSize({width:390,height:844});await openTable(page,"26");
 await page.getByRole("button",{name:/Homemade bullets Blueprint required/}).click();await page.getByRole("button",{name:/Learn recipe/}).click();await page.getByRole("button",{name:"Confirm learning"}).click();
 await page.getByLabel("Crafting batches").fill("2");await page.getByRole("button",{name:/Add to crafting queue/}).click();await page.getByRole("button",{name:"Confirm crafting"}).click();await expect(page.locator(".cf-job")).toContainText("× 24");
 for(const width of [360,390,768,1024,1536]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"crafting width "+width).toBe(true);}
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>scrollTo(0,0));await capture(page,"crafting-mobile");
 await page.getByRole("button",{name:"Cancel Homemade bullets job"}).click();await capture(page,"crafting-mobile-confirmation");await page.getByRole("button",{name:"Confirm cancellation"}).click();await expect(page.locator(".cf-job")).toHaveCount(0);
 const d=await(await request.post(base+"/rest/v1/rpc/inventory_state",{headers,data:{}})).json();expect(d.deliveries.reduce((n:number,x:any)=>n+x.quantity,0)).toBe(4);
});
test("interrupted learning reply retries the same request without consuming a spare",async({page,request})=>{
 await page.goto("/crafting?recipe=homemade-pistol");await expect(page.locator(".cf-bench")).toContainText("Blueprint library");
 let first="";await page.route("**/rest/v1/rpc/crafting_action",async route=>{if(!first){first=route.request().postData()!;await route.fetch();await route.abort();}else{expect(route.request().postData()).toBe(first);await route.continue();}});
 await page.getByRole("button",{name:/Learn recipe/}).click();await page.getByRole("button",{name:"Confirm learning"}).click();const modal=page.getByRole("dialog");await expect(modal.getByRole("button",{name:"Retry safely"})).toBeVisible();await page.keyboard.press("Escape");await expect(modal).toBeVisible();await modal.getByRole("button",{name:"Retry safely"}).click();await expect(modal).toHaveCount(0);
 await expect(page.getByRole("button",{name:/Add to crafting queue/})).toBeDisabled();
 const d=await(await request.post(base+"/rest/v1/rpc/crafting_state",{headers,data:{}})).json();expect(d.learned).toEqual(["homemade-pistol"]);expect(d.inventory.carried.find((g:any)=>g.good_id==="pistol_blueprint").quantity).toBe(1);
});
test("Owner recipe changes appear at the crafting table",async({page})=>{
 await page.goto("/owner?section=crafting");await page.getByLabel("Edit crafting recipe").selectOption("homemade-bullets");await page.getByLabel("Output units per batch").fill("18");await page.getByLabel("Craft time per batch (seconds)").fill("90");await page.getByLabel("Recipe audit reason").fill("Adjust ammunition production for this season");await page.getByRole("button",{name:"Save crafting recipe"}).click();await expect(page.locator(".cf-owner [role=status]")).toContainText("Recipe saved");
 await page.goto("/crafting?recipe=homemade-bullets");await expect(page.locator(".cf-output")).toContainText("18");await expect(page.locator(".cf-output")).toContainText("1m 30s");
});


test("armour blueprints unlock craftable jackets and vests",async({page,request})=>{
 await request.post(base+"/__crafting_setup",{headers,data:{grant:{reinforced_jacket_blueprint:1,kevlar_vest_blueprint:1,silk:9,steel:6,"copper-ingot":2}}});
 await openTable(page);
 for(const name of ["Reinforced jacket","Kevlar vest"]){
  await page.getByRole("button",{name:name+" Blueprint required",exact:true}).click();
  await expect(page.getByRole("button",{name:/Add to crafting queue/})).toBeDisabled();
  await page.getByRole("button",{name:/Learn recipe/}).click();await page.getByRole("button",{name:"Confirm learning"}).click();
  await expect(page.locator(".cf-tag")).toHaveText("Recipe learned");
  await page.getByRole("button",{name:/Add to crafting queue/}).click();await page.getByRole("button",{name:"Confirm crafting"}).click();
  await request.post(base+"/__crafting_setup",{headers,data:{ready:true}});await page.getByRole("button",{name:"Refresh crafting"}).click();
  await page.getByLabel("Crafted item destination").selectOption("carried");await page.locator(".cf-job").getByRole("button",{name:"Collect",exact:true}).click();await page.getByRole("button",{name:"Confirm collection"}).click();
  await expect(page.locator(".cf-stock-grid").first()).toContainText(name);
 }
 await page.setViewportSize({width:390,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await capture(page,"armour-crafting-mobile");
});

for(const room of ["garage","warehouse"]){
 test.describe(room+" room crafting",()=>{
  test.use({hasTouch:room==="warehouse"});
  test("opens installed station and returns to the room",async({page})=>{
   test.setTimeout(90000);
   await openTable(page,room==="garage"?"25":"26");
   await page.goto("/warehouses");
   await page.getByRole("link",{name:"Enter "+room,exact:true}).click();
   await expect(page.locator(".wh-arrival")).toHaveCount(0,{timeout:20000});
   if(room==="warehouse")await page.setViewportSize({width:390,height:844});
   await expect(page.locator(".ri-bar button")).toHaveCount(6);
   if(room==="garage")await page.keyboard.press("i");
   else await page.locator(".ri-bag").tap();
   const bag=page.getByRole("dialog",{name:"Inventory",exact:true});
   const slot=(i:number)=>page.locator(".ri-bar button").nth(i-1);
   const item=bag.locator(".ri-grid").first().locator("button").first();
   await expect(item).toBeVisible();
   const start=await item.locator(".ri-art").boundingBox(),end=await slot(1).boundingBox();
   const x=start!.x+start!.width/2,y=start!.y+start!.height/2,dx=end!.x+end!.width/2,dy=end!.y+end!.height/2;
   const ghost=bag.locator(".ri-ghost");
   if(room==="garage"){
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(dx,dy,{steps:10});
    await expect(ghost.locator("picture")).toHaveCount(1);
    await expect(ghost).toHaveText("");
    await expect(slot(1)).toHaveAttribute("data-drop","true");
    await capture(page,"drag-"+room);
    await page.mouse.up();
   }else{
    const cdp=await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
    await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:dx,y:dy}]});
    await expect(ghost.locator("picture")).toHaveCount(1);
    await capture(page,"drag-"+room);
    const art=await ghost.boundingBox();
    expect(Math.abs(art!.x+art!.width/2-dx)).toBeLessThan(3);
    expect(Math.abs(art!.y+art!.height/2-dy+44)).toBeLessThan(3);
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await cdp.detach();
   }
   await expect(ghost.locator("picture")).toHaveCount(0);
   await expect(slot(1)).not.toHaveAttribute("aria-label",/Empty/);
   await expect(bag).not.toContainText(/Room furniture|Storage rack|Crafting station/);
   await bag.getByRole("button",{name:/Iron ingots/i}).click();
   await page.keyboard.press("6");
   await expect(slot(6)).toHaveAttribute("aria-label",/Iron ingots/i);
   await capture(page,"inventory-"+room);
   await slot(6).dragTo(slot(1));
   await expect(slot(1)).toHaveAttribute("aria-label",/Iron ingots/i);
   await slot(1).dragTo(slot(6));
   await expect(slot(6)).toHaveAttribute("aria-label",/Iron ingots/i);
   await page.keyboard.press("Escape");
   await page.reload();
   await expect(page.locator(".wh-arrival")).toHaveCount(0,{timeout:20000});
   await expect(slot(6)).toHaveAttribute("aria-label",/Iron ingots/i);
   await expect(slot(1)).not.toHaveAttribute("aria-label",/Empty/);
   await page.keyboard.press("1");
   await expect(slot(1)).toHaveAttribute("aria-pressed","true");
   await expect(bag).toBeHidden();
   await capture(page,"selected-"+room);
   await page.keyboard.press("f");
   await expect(bag).toBeVisible();
   await bag.getByRole("button",{name:"Unpin"}).click();
   await expect(slot(1)).toHaveAttribute("aria-label",/Empty/);
   await page.keyboard.press("Escape");
   await page.keyboard.press("6");
   await expect(slot(6)).toHaveAttribute("aria-pressed","true");
   await expect(page.locator(".wh-move")).toHaveCount(0);
   await page.keyboard.press("f");
   await expect(bag).toBeVisible();
   await page.keyboard.press("Escape");
   await page.evaluate(()=>document.exitPointerLock());
   const menu=page.getByRole("button",{name:"Room menu"});
   await menu.click();
   const craft=page.getByRole("button",{name:"Craft items",exact:true});
   if(room==="warehouse")await craft.tap();else await craft.click();
   const search=page.getByRole("searchbox",{name:"Search recipes"});
   await expect(search).toBeVisible();
   await capture(page,"room-"+room);
   await search.fill("no matches here");
   await expect(page.locator(".cf-recipes")).toContainText("No matching recipes");
   await search.fill("");
   await expect(page.locator(".cf-recipes button").first()).toBeVisible();
   await page.getByRole("button",{name:new RegExp("Back to "+room)}).click();
   await page.keyboard.down("s");
   try{await expect(page.locator(".wh-use")).toContainText("Exit");}finally{await page.keyboard.up("s");}
   await capture(page,"exit-"+room);
   await menu.click();await page.keyboard.press("e");await expect(menu).toHaveAttribute("aria-expanded","true");await menu.click();
   if(room==="warehouse")await page.locator(".wh-use").tap();else await page.keyboard.press("e");
   await expect(page).toHaveURL(/\/warehouses$/);
   await page.getByRole("link",{name:"Enter "+room,exact:true}).click();
   await expect(page.locator(".wh-arrival")).toHaveCount(0,{timeout:20000});
   await page.keyboard.down("w");await page.keyboard.down("d");
   try{await expect(page.locator(".wh-use")).toContainText("Craft items",{timeout:15000});}
   finally{await page.keyboard.up("w");await page.keyboard.up("d");}
   const grab=await page.locator(".wh-grab").boundingBox(),dock=await page.locator(".ri-dock").boundingBox();
   expect(grab!.y+grab!.height).toBeLessThan(dock!.y);
   await capture(page,"station-"+room);
   await page.keyboard.press("e");
   await expect(search).toBeVisible();
   await page.keyboard.press("Escape");
   await expect(search).toBeHidden();
   await page.reload();
   await expect(page.locator(".wh-arrival")).toHaveCount(0,{timeout:20000});
   const canvas=page.locator(".wh-room canvas");
   await canvas.click({position:{x:120,y:160}});
   await expect(page.locator(".wh-reticle")).toBeVisible();
   const aim=async(x:number,y:number)=>{
    await page.evaluate(([movementX,movementY])=>document.dispatchEvent(new MouseEvent("mousemove",{movementX,movementY})),[x,y]);
    await page.waitForTimeout(500);
   };
   const layout=()=>page.evaluate(()=>Object.entries(localStorage).find(([k])=>k.startsWith("blackwater.room.v1."))?.[1]??"");
   const before=await layout();
   await page.keyboard.press("m");
   await expect(page.locator(".wh-move")).toBeVisible();
   await expect(page.locator("dialog[open]")).toHaveCount(0);
   await aim(0,0);
   await expect(page.locator(".wh-save")).toBeDisabled();
   await capture(page,"blocked-"+room);
   await page.keyboard.press("Enter");
   await expect(page.locator(".wh-move")).toBeVisible();
   await page.keyboard.press("Escape");
   await expect(page.locator(".wh-move")).toHaveCount(0);
   expect(await layout()).toBe(before);
   await page.keyboard.press("m");
   await aim(room==="garage"?-390:380,0);
   await expect(page.locator(".wh-save")).toBeEnabled();
   await capture(page,"preview-"+room);
   expect(await layout()).toBe(before);
   if(room==="garage")await page.mouse.click(120,160);
   else {
    await page.evaluate(()=>document.exitPointerLock());
    await page.locator(".wh-save").tap();
   }
   await expect(page.locator(".wh-move")).toHaveCount(0);
   const saved=JSON.parse(await layout());
   expect(Math.abs(saved.placed.bench.x)).toBeCloseTo(room==="garage"?1.96:6.76,2);
   await capture(page,"placed-"+room);
   await page.reload();
   await expect(page.locator(".wh-arrival")).toHaveCount(0,{timeout:20000});
   await canvas.click({position:{x:120,y:160}});
   await expect(page.locator(".wh-reticle")).toBeVisible();
   await page.keyboard.down("w");
   const dir=room==="garage"?"a":"d";
   await page.keyboard.down(dir);
   try{await expect(page.locator(".wh-use")).toContainText("Craft items",{timeout:15000});}
   finally{await page.keyboard.up("w");await page.keyboard.up(dir);}
   await page.keyboard.press("e");await expect(search).toBeVisible();
   await page.getByRole("button",{name:new RegExp("Back to "+room)}).click();
   await expect(page.locator(".wh-reticle")).toBeVisible();
   await page.reload();
   await expect(page.locator(".wh-arrival")).toHaveCount(0,{timeout:20000});
   await canvas.click({position:{x:120,y:160}});
   await expect(page.locator(".wh-reticle")).toBeVisible();
   await page.keyboard.down("w");
   if(room==="warehouse")await page.keyboard.down("a");
   try{await expect(page.locator(".wh-use")).toContainText("Storage",{timeout:15000});}
   finally{await page.keyboard.up("w");await page.keyboard.up("a");}
   await page.keyboard.press("e");
   await expect(page.getByRole("dialog",{name:"Storage"})).toBeVisible();
   await page.keyboard.press("Escape");
   await expect(page.locator(".wh-reticle")).toBeVisible();
   await page.reload();
   await expect(page.locator(".wh-arrival")).toHaveCount(0,{timeout:20000});
   await canvas.click({position:{x:120,y:160}});
   await expect(page.locator(".wh-reticle")).toBeVisible();
   await page.keyboard.press("m");await page.keyboard.press("m");
   await aim(room==="garage"?390:-251,0);
   await capture(page,"rack-preview-"+room);
   await expect(page.locator(".wh-save")).toBeEnabled();
   await page.keyboard.press("Enter");
   const placed=JSON.parse(await layout()).placed;
   expect(placed.bench).toEqual(saved.placed.bench);
   expect(Math.abs(placed.rack.x)).toBeCloseTo(room==="garage"?2.13:6.49,2);
   await capture(page,"rack-placed-"+room);
  });
 });
}
