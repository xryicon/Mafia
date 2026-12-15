import {test,expect} from "@playwright/test";
import {cookie,token} from "../fixtures/identity.mjs";
test("item artwork loads across inventory and market views",async({page,context,request})=>{
 test.skip(process.env.GAME_TEST_FIXTURE!=="1");
 const headers={Authorization:"Bearer "+token};
 await request.post("http://127.0.0.1:54329/__reset_world",{headers});
 await request.post("http://127.0.0.1:54329/__inventory_setup",{headers,data:{storage:true,full:true}});
 await context.addCookies([{name:"sb-127-auth-token",value:cookie,domain:"localhost",path:"/"}]);
 for(const [route,selector,file] of [["/inventory",".inv-slot","bag"],["/market?view=inventory",".market-inventory","market"],["/market?view=history&good=whiskey",".history-item-preview","history"]]){
  await page.goto(route);
  const items=page.locator(selector+" .commodity-art img");
  await expect(items.first()).toBeVisible();
  for(const item of await items.all()){
   await item.scrollIntoViewIfNeeded();
   await expect.poll(()=>item.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await items.first().scrollIntoViewIfNeeded();
  await page.screenshot({path:"test-results/art-"+file+".png"});
  if(file==="history"){
   await page.getByLabel("History item").selectOption("silk");
   await expect(items.first()).toHaveAttribute("src",/silk-256/);
  }
 }
});
