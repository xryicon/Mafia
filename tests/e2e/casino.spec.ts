import {test,expect} from '@playwright/test';
import {cookie} from '../fixtures/identity.mjs';
test('Casino quick action opens playable poker',async({page,context})=>{
 test.skip(process.env.GAME_TEST_FIXTURE!=='1');
 await context.addCookies([{name:'sb-127-auth-token',value:cookie,domain:'localhost',path:'/'}]);
 await page.goto('/dashboard');
 await page.locator('.command-quick').getByText('Casino').click();
 await page.getByText('Deal me in').click();
 await expect(page.locator('.player .poker-cards span')).toHaveCount(2);
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByText('Fold',{exact:true}).click();
 await page.getByText('Next hand').click();
 await expect(page.locator('.player strong')).toContainText('480');
});
