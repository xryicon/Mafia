import {test,expect} from "@playwright/test";
import {cookie,token} from "../fixtures/identity.mjs";
const headers={Authorization:"Bearer "+token};
test.beforeEach(async({context,request})=>{test.skip(process.env.GAME_TEST_FIXTURE!=="1","Isolated game fixture");await request.post("http://127.0.0.1:54329/__reset_world",{headers});await context.addCookies([{name:"sb-127-auth-token",value:cookie,domain:"localhost",path:"/",sameSite:"Lax"}]);});
test("price history paginates completed trades and resets when item changes",async({page})=>{
 await page.goto("/market?view=history&good=whiskey");await expect(page.locator(".history-table tbody tr")).toHaveCount(10);await expect(page.locator(".history-stats")).toContainText("$100.00");await expect(page.locator(".history-stats")).toContainText("24");
 await page.getByRole("navigation",{name:"Price history pages"}).getByRole("button",{name:"Next"}).click();await expect(page.locator(".history-table tbody tr")).toHaveCount(2);
 await page.getByLabel("History item").selectOption("silk");await expect(page.getByText("No completed trades recorded.")).toBeVisible();await page.getByLabel("History item").selectOption("whiskey");await expect(page.locator(".history-table tbody tr")).toHaveCount(10);
 await page.screenshot({path:"test-results/market-history-desktop.png",fullPage:true});await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:"test-results/market-history-mobile.png",fullPage:true});
});
test("players save independent market alert preferences across reloads",async({page})=>{
 await page.goto("/telegrams");await page.getByText("Alert preferences",{exact:true}).click();await expect(page.getByLabel("Items bought",{exact:true})).toBeChecked();await page.getByLabel("Items bought",{exact:true}).uncheck();await page.getByRole("button",{name:"Save alert preferences"}).click();await expect(page.getByText("Alert preferences saved.",{exact:true})).toBeVisible();await page.reload();await page.getByText("Alert preferences",{exact:true}).click();await expect(page.getByLabel("Items bought",{exact:true})).not.toBeChecked();await expect(page.getByLabel("Items sold",{exact:true})).toBeChecked();
 await page.getByLabel("Items sold",{exact:true}).uncheck();await page.getByRole("button",{name:"Save alert preferences"}).click();await expect(page.getByText("Alert preferences saved.",{exact:true})).toBeVisible();await page.screenshot({path:"test-results/telegram-preferences.png",fullPage:true});
});
test("warehouse overview shows capacity, stock, matching requests and property links",async({page,request})=>{
 await request.post("http://127.0.0.1:54329/__inventory_setup",{headers,data:{storage:true}});await request.post("http://127.0.0.1:54329/__buy_orders_setup",{headers,data:{count:12}});await page.goto("/warehouses");await expect(page.getByRole("heading",{name:"Warehouse overview"})).toBeVisible();await expect(page.locator(".warehouse-card")).toHaveCount(2);await expect(page.locator(".warehouse-totals")).toContainText("2,200");await expect(page.locator(".warehouse-order-list article")).toHaveCount(10);await page.getByRole("navigation",{name:"Matching buy orders pages"}).getByRole("button",{name:"Next"}).click();await expect(page.locator(".warehouse-order-list article")).toHaveCount(2);await page.getByText("View contents (0 item types)").first().click();await expect(page.getByText("No items stored here.").first()).toBeVisible();
 await page.screenshot({path:"test-results/warehouse-overview-desktop.png",fullPage:true});await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:"test-results/warehouse-overview-mobile.png",fullPage:true});await page.getByRole("link",{name:"Manage contents"}).first().click();await expect(page).toHaveURL(/inventory\?building=/);await expect(page.locator(".inv-scope-line")).toContainText("Property contents");
});
test("history and preferences handle failed reads without showing false defaults",async({page})=>{
 await page.route("**/rest/v1/rpc/market_price_history",route=>route.abort());await page.goto("/market?view=history");await expect(page.getByRole("alert").filter({hasText:"Price history could not load"})).toBeVisible();await page.unroute("**/rest/v1/rpc/market_price_history");await page.locator(".price-history").getByRole("button",{name:"Try again"}).click();await expect(page.locator(".history-table tbody tr")).toHaveCount(10);
 await page.route("**/rest/v1/rpc/telegram_preferences",route=>route.abort());await page.goto("/telegrams");await page.getByText("Alert preferences",{exact:true}).click();await expect(page.locator(".tg-preferences").getByRole("alert")).toBeVisible();await expect(page.getByRole("button",{name:"Save alert preferences"})).toHaveCount(0);await page.unroute("**/rest/v1/rpc/telegram_preferences");await page.locator(".tg-preferences").getByRole("button",{name:"Try again"}).click();await expect(page.getByLabel("Items bought",{exact:true})).toBeChecked();
});

test("A ready warehouse opens its private interior and rejects unknown IDs",async({page,request})=>{
 await request.post("http://127.0.0.1:54329/__inventory_setup",{headers,data:{storage:true}});
 await page.goto("/warehouses");
 const door=page.getByRole("link",{name:"Enter warehouse"});
 await expect(door).toHaveCount(1);
 test.setTimeout(90000);
 await page.setViewportSize({width:840,height:640});
 await door.click();
 await expect(page.locator(".wh-room canvas")).toBeVisible();
 await expect(page.locator(".wh-art")).toHaveCount(0);
 await expect(page.locator(".wh-room [role=status]")).toHaveCount(0,{timeout:15000});
 await page.route("**/rest/v1/rpc/district_state",route=>route.fulfill({json:{district:{id:"district"},season:{id:"season"},cash:1000,property_settings:{station_cost:200,station_space:12},property_storage:[{building_id:"cccccccc-6000-4000-8000-000000000001",enabled:true,can_store:true,capacity:2000}]}}));
 const menu=page.getByRole("button",{name:"Room menu"});
 await expect(page.locator(".wh-room footer a").first()).toBeHidden();
 await menu.click();
 await page.getByRole("button",{name:"Install station"}).click();
 const panel=page.getByRole("dialog",{name:"Crafting station"});
 await expect(panel).toContainText("12 storage units");
 await panel.getByRole("button",{name:"Close"}).click();
 await expect(panel).toBeHidden();
 await menu.click();
 await expect(menu).toBeVisible();
 await expect(page.locator(".wh-room canvas")).toBeVisible();
 await expect(page.locator(".wh-room [role=status]")).toHaveCount(0,{timeout:15000});
 await page.keyboard.down("w");
 await page.keyboard.down("a");
 try{await expect(page.locator(".wh-use")).toContainText("Storage",{timeout:20000});}
 finally{await page.keyboard.up("a");await page.keyboard.up("w");}
 await page.keyboard.press("e");
 const storage=page.getByRole("dialog",{name:"Storage",exact:true});
 await expect(storage.getByText("On the shelves")).toBeVisible();
 await page.evaluate(()=>new MutationObserver(records=>{for(const r of records)for(const n of Array.from(r.addedNodes))if(n instanceof Element&&n.matches(".wh-arrival"))document.body.dataset.reloaded="yes";}).observe(document.body,{childList:true,subtree:true}));
 await storage.getByRole("button",{name:"Back to warehouse"}).click();
 await expect(page.locator(".wh-use")).toContainText("Storage");
 await menu.click();
 await page.locator("#wh-links button").filter({hasText:"Storage"}).click();
 await expect(storage.getByText("On the shelves")).toBeVisible();
 await page.keyboard.press("Escape");
 await expect(page.locator("body")).not.toHaveAttribute("data-reloaded","yes");
 await expect(storage).toBeHidden();
 await expect(page.locator(".wh-room canvas")).toBeVisible();
 for(const id of ["unknown"]){
  await page.goto("/warehouses?enter="+id);
  await expect(page.locator(".wh-room")).toHaveCount(0);
 }
});

test("Garage entry opens smaller storage without vehicle or chop shop controls",async({page,request})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:840,height:640});
 await request.post("http://127.0.0.1:54329/__inventory_setup",{headers,data:{storage:true}});
 await page.goto("/warehouses");
 await page.getByRole("link",{name:"Enter garage",exact:true}).click();
 const menu=page.getByRole("button",{name:"Room menu"});
 await menu.click();
 const sound=page.getByRole("button",{name:"Room sound"});
 await expect(sound).toHaveAttribute("aria-pressed","true",{timeout:15000});
 await sound.click();
 await expect(sound).toHaveAttribute("aria-pressed","false");
 await page.reload();
 await menu.click();
 await expect(sound).toHaveAttribute("aria-pressed","false",{timeout:15000});
 await sound.click();
 await expect(page.getByLabel(/Garage interior/)).toBeVisible();
 await expect(page.locator(".wh-room [role=status]")).toHaveCount(0,{timeout:15000});
 await expect(menu).toBeVisible();
 await expect(page.locator(".wh-room footer")).toContainText("0 / 200");
 await menu.click();
 await page.keyboard.down("w");
 try{await expect(page.locator(".wh-use")).toContainText("Storage",{timeout:20000});}
 finally{await page.keyboard.up("w");}
 await page.evaluate(()=>{
  let count=0;
  const start=OscillatorNode.prototype.start;
  OscillatorNode.prototype.start=function(when){
   document.documentElement.dataset.placementCount=String(++count);
   return start.call(this,when);
  };
 });
 const sounds=()=>page.evaluate(()=>Number(document.documentElement.dataset.placementCount??0));
 await page.keyboard.press("e");
 const shelves=page.getByRole("dialog",{name:"Storage",exact:true});
 await expect(shelves.getByText("On the shelves")).toBeVisible();
 await shelves.getByRole("searchbox").fill("zzzzz");
 await expect(shelves.getByText("No matches")).toHaveCount(2);
 await shelves.getByRole("searchbox").clear();
 const stock=shelves.locator(".wh-stock");
 const src=await stock.last().locator(".wh-art").first().boundingBox(),dst=await stock.first().boundingBox();
 await page.mouse.move(src!.x+src!.width/2,src!.y+src!.height/2);await page.mouse.down();
 await page.mouse.move(dst!.x+dst!.width/2,dst!.y+dst!.height/2,{steps:12});
 await expect(shelves.locator(".ri-ghost picture")).toHaveCount(1);
 await expect(stock.first()).toHaveAttribute("data-over","true");
 await page.screenshot({path:"test-results/storage-drag.jpg"});
 await page.mouse.up();
 expect(await sounds()).toBe(0);
 await page.getByRole("button",{name:"Confirm storage"}).click();
 await expect.poll(sounds).toBe(1);
 await expect(shelves.locator(".wh-stock").first().getByRole("button")).toHaveCount(1);
 await stock.first().getByRole("button").first().dragTo(stock.last());
 await expect(page.getByRole("button",{name:"Confirm retrieval"})).toBeVisible();
 await page.keyboard.press("Escape");
 expect(await sounds()).toBe(1);
 await shelves.getByRole("button",{name:"Back to garage"}).click();
 await menu.click();
 await expect(page.locator("#wh-links")).toContainText("1 / 200");
 await expect(page.locator(".wh-garage")).not.toContainText(/Vehicle bays|Chop shop/i);
 await expect(page.locator('.wh-garage a[href="/chop-shop"]')).toHaveCount(0);
 await expect(page.locator(".wh-garage canvas")).toBeVisible();
 await sound.click();
 await menu.click();
 await page.keyboard.press("i");
 const first=page.locator(".ri-goods button").first();
 await first.click();await page.keyboard.press("1");
 await expect(page.locator(".ri-bar button").first()).not.toHaveAttribute("aria-label",/Empty/);
 expect(await sounds()).toBe(1);
 await page.keyboard.press("Escape");
 await menu.click();await sound.click();await menu.click();
 await page.keyboard.press("i");
 await expect(first).toHaveAttribute("aria-pressed","true");
 await page.keyboard.press("2");
 await expect(page.locator(".ri-bar button").nth(1)).toHaveAttribute("aria-pressed","true");
 await expect.poll(sounds).toBe(2);
});

test("hotbar keeps mouse look across selection and inspection",async({page,request})=>{
 await request.post("http://127.0.0.1:54329/__inventory_setup",{headers,data:{storage:true}});
 await page.goto("/warehouses");
 await page.getByRole("link",{name:"Enter garage",exact:true}).click();
 await expect(page.locator(".wh-arrival")).toHaveCount(0,{timeout:20000});
 const captured=()=>page.evaluate(()=>document.pointerLockElement===document.querySelector(".wh-room canvas"));
 await page.locator(".ri-bar button").first().click();
 await expect.poll(captured).toBe(true);
 for(const key of ["2","6","1"]){
  await page.keyboard.press(key);
  await expect(page.locator(".ri-bar button").nth(Number(key)-1)).toHaveAttribute("aria-pressed","true");
  expect(await captured()).toBe(true);
  await page.keyboard.press("f");
  await expect(page.getByRole("dialog",{name:"Inventory"})).toBeVisible();
  await expect.poll(captured).toBe(false);
  if(key==="6")await page.getByRole("button",{name:"Back to room"}).click();
  else await page.keyboard.press("Escape");
  await expect.poll(captured).toBe(true);
 }
 await page.evaluate(()=>document.dispatchEvent(new MouseEvent("mousemove",{movementX:524})));
 await page.waitForTimeout(300);
 await page.keyboard.down("a");
 try{await expect(page.locator(".wh-use")).toContainText("Storage",{timeout:15000});}
 finally{await page.keyboard.up("a");}
});
