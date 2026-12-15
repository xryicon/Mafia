import {test,expect,type Page} from "@playwright/test";
import {cookie,token} from "../fixtures/identity.mjs";
async function capture(page:Page,name:string){const shot=await page.screenshot({path:"test-results/"+name+".jpg",type:"jpeg",quality:70});if(process.env.VISUAL_REVIEW==="1"){const b=shot.toString("base64");for(let n=0;n<b.length;n+=12000)console.log("VISUAL_REVIEW_"+name+"_"+Math.floor(n/12000)+":"+b.slice(n,n+12000));}}
test.beforeEach(async({context,request})=>{test.skip(process.env.GAME_TEST_FIXTURE!=="1","Isolated mine fixture");await request.post("http://127.0.0.1:54329/__reset_world",{headers:{Authorization:"Bearer "+token}});await context.addCookies([{name:"sb-127-auth-token",value:cookie,domain:"localhost",path:"/",sameSite:"Lax"}]);});
test("all dashboard districts open their destination with a single click",async({page})=>{
 for(const [name,slug]of [["Mines and Quarries","mines-and-quarries"],["Old Town","old-town"],["Downtown","downtown"],["The Waterfront","the-waterfront"],["Industrial Quarter","industrial-quarter"],["Blackwater Island","blackwater-island"],["Drilling Shore","drilling-shore"]]){
  await page.goto("/dashboard");await page.getByRole("button",{name:"Select "+name,exact:true}).click();await expect(page).toHaveURL(new RegExp("/districts/"+slug+"$"));await expect(page.getByRole("heading",{name,exact:true}).first()).toBeVisible();
 }
});
test("public mining requires found equipment, keeps existing tools usable and illustrates resources",async({page,request})=>{
 await page.setViewportSize({width:1672,height:1000});await page.goto("/districts/mines-and-quarries");
 await expect(page.locator(".mine-map")).toHaveCount(0);await expect(page.locator(".mine-cards .mine-card")).toHaveCount(10);
 await page.locator('.mine-resource-strip').scrollIntoViewIfNeeded();
 await expect.poll(()=>page.locator('.mine-resource-strip img').evaluateAll(imgs=>imgs.length===5&&imgs.every(i=>(i as HTMLImageElement).complete&&(i as HTMLImageElement).naturalWidth>0))).toBe(true);await expect(page.locator('.mine-resource-strip')).not.toContainText('Pickaxe');
 await page.getByRole('button',{name:'Show Iron ore sites',exact:true}).click();await expect(page.locator('.mine-cards .mine-card')).toHaveCount(2);await page.getByRole('button',{name:'Clear filters',exact:true}).click();
 await page.getByLabel('Search mine sites').fill('Copperhead');await expect(page.locator('.mine-cards .mine-card')).toHaveCount(1);await page.getByLabel('Search mine sites').fill('');
 await page.getByLabel('Search mine sites').fill('No such claim');await expect(page.getByText('No matching claims.')).toBeVisible();await page.getByRole('button',{name:'Clear filters'}).first().click();await expect(page.locator('.mine-cards .mine-card')).toHaveCount(10);
 await page.getByLabel('Sort mine sites').selectOption('reserves');const reserves=await page.locator('.mine-card-facts>span:first-child>strong').allTextContents();const quantities=reserves.map(x=>Number(x.replace(/[^0-9]/g,'')));expect(quantities).toEqual([...quantities].sort((a,b)=>b-a));await page.getByLabel('Sort mine sites').selectOption('code');
 await capture(page,"mining-focused-desktop");
 await page.getByRole("button",{name:"Open MQ-01 North Ridge Iron Mine",exact:true}).click();
 await expect(page).toHaveURL(/mine=mine-0/);await expect(page.locator(".mine-site-title h1")).toHaveText("North Ridge Iron Mine");await page.reload();await expect(page.locator(".mine-site-scene")).toBeVisible();await capture(page,"dedicated-mine-desktop");
 const detail=page.locator(".mine-desktop-details");await expect(detail).toContainText('Find a spare by bin diving');await expect(page.getByRole('button',{name:/Buy pickaxe|Replace pickaxe/})).toHaveCount(0);await expect(page.locator('.mine-equipment')).toContainText('Not equipped');
 await request.post('http://127.0.0.1:54329/__mining_equipped',{headers:{Authorization:'Bearer '+token}});await page.getByRole('button',{name:'Refresh',exact:true}).click();await expect(page.locator('.header-cash')).toContainText('$10,000');
 await detail.getByRole("button",{name:"Start mining shift",exact:true}).click();
 await expect(page.getByRole("button",{name:"Collect mined resources",exact:true})).toBeDisabled();await expect(page.locator(".mine-equipment")).toContainText("99 condition");await expect(detail).toContainText('+4Mining XP');
 await request.post("http://127.0.0.1:54329/__finish_mining",{headers:{Authorization:"Bearer "+token}});await page.getByRole("button",{name:"Refresh",exact:true}).click();
 await page.getByRole("button",{name:"Collect mined resources",exact:true}).click();await expect(page.locator(".mine-shift")).toHaveCount(0);
 await page.getByRole("button",{name:"Back to Mines & Quarries"}).click();await expect(page).not.toHaveURL(/mine=/);
 await expect(page.locator(".mine-top-stats")).toContainText("4MINING XP");await expect(page.locator(".mine-resource-strip")).not.toContainText(/units mined|inventory/);await expect(page.locator(".mine-nav")).not.toContainText(/Your haul|Local market|Territory/);
 await expect(page.locator(".mine-inventory")).toHaveCount(0);
 await page.goto("/districts/mines-and-quarries");
 for(const width of [1448,1024,768,375]){await page.setViewportSize({width,height:width===375?812:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Mining overflow at "+width).toBe(true);}
 await page.getByRole("button",{name:"Open MQ-04 East Quarry",exact:true}).click();await expect(page.locator(".mine-site-title h1")).toHaveText("East Quarry");await expect(page.locator(".mine-desktop-details")).toContainText("Private extraction rights");await expect(page.getByRole("button",{name:"Start mining shift"})).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await capture(page,"dedicated-mine-mobile");await page.goBack();await expect(page.locator(".mine-site-view")).toHaveCount(0);
 await page.getByRole("button",{name:"District activity",exact:true}).click();await expect(page.locator(".mine-history li")).toHaveCount(10);
});
test("Owner opens a mine and auctions it; a player reserves their bid",async({page,request})=>{
 page.on("pageerror",e=>console.log("MINING_PAGE_ERROR "+e.message));
 await page.setViewportSize({width:1448,height:1100});await page.goto("/owner?section=mines&mine=mine-2");
 await page.getByLabel("Site status",{exact:true}).selectOption("open");await page.getByLabel("Reason for this change").fill("Open the copper mine for auction");await page.getByRole("button",{name:"Save mine settings"}).click();await expect(page.locator(".mine-notice")).toContainText("saved");
 await page.getByLabel("Minimum bid ($)").fill("1000");await page.getByLabel("Auction duration (minutes)").fill("5");await page.getByLabel("Reason for this auction").fill("Release city extraction rights");await page.getByRole("button",{name:"Start mine auction"}).click();await expect(page.getByRole("heading",{name:"Auction in progress"})).toBeVisible();await capture(page,"mining-owner-controls");
 await request.post("http://127.0.0.1:54329/__mining_player",{headers:{Authorization:"Bearer "+token}});await page.goto("/districts/mines-and-quarries?mine=mine-2");
 const detail=page.locator(".mine-desktop-details");await expect(detail.getByRole("link",{name:/Owner site controls/})).toHaveCount(0);await detail.getByLabel("Your bid for the mine ($)").fill("1000");await detail.getByRole("button",{name:"Confirm mine bid"}).click();await expect(page.locator(".header-cash")).toContainText("$8,970");await expect(detail).toContainText("Leading: HarborBoss");await capture(page,"mining-auction-desktop");
});
test("interrupted mining shifts retry safely with one reward reservation",async({page,request})=>{
 await request.post('http://127.0.0.1:54329/__mining_equipped',{headers:{Authorization:'Bearer '+token}});
 await page.goto('/districts/mines-and-quarries?mine=mine-0');let interrupted=false;await page.route('**/rest/v1/rpc/mining_action',async route=>{if(!interrupted){interrupted=true;await route.fetch();await route.abort('failed');}else await route.continue();});
 await page.locator('.mine-desktop-details').getByRole('button',{name:'Start mining shift',exact:true}).click();await page.getByRole('button',{name:'Retry same request'}).click();await expect(page.getByRole('status')).toContainText('Mining shift started');await expect(page.locator('.header-cash')).toContainText('$10,000');await expect(page.locator('.mine-equipment')).toContainText('99 condition');await expect(page.locator('.mine-shift')).toHaveCount(1);
});

test("switch sites without losing filters or starting a shift",async({page})=>{
 await page.goto("/districts/mines-and-quarries");
 await page.getByRole("button",{name:/Open to you/}).click();
 await expect(page.locator(".mine-card")).toHaveCount(4);
 const picker=page.getByLabel("Switch mine");
 await picker.selectOption("mine-0");
 await page.getByRole("button",{name:"Next open site"}).click();
 await expect(page.locator(".mine-site-title h1")).toHaveText("Crown Stone Quarry");
 await picker.selectOption("mine-3");
 await expect(page.locator(".mine-desktop-details")).toContainText("Private extraction rights");
 await page.getByRole("button",{name:"Back to Mines & Quarries"}).click();
 await expect(page.locator(".mine-card")).toHaveCount(4);
 await expect(page.locator(".mine-shift")).toHaveCount(0);
});
