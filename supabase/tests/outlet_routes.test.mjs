import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
test('weekly route migration and concurrent revision contract execute in PostgreSQL',async()=>{
 const pg=new PGlite();
 try{
  await pg.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;');
  const sql=fs.readFileSync(new URL('../migrations/017_weekly_outlet_routes.sql',import.meta.url),'utf8');
  await pg.exec(sql);await pg.exec(sql);
  const row={id:'1:agent:2026-11-30',company_id:1,agent_id:'agent',week_start:'2026-11-30',days:[['10'],[],[],[],[],[]],updated_by:'admin'};
  const save=(value,revision)=>pg.query('SELECT save_sales_route_plan($1::jsonb,$2::integer)',[JSON.stringify(value),revision]);
  await save(row,0);
  await assert.rejects(()=>save(row,0),/duplicate/);
  await save({...row,days:[[],['10'],[],[],[],[]]},1);
  await assert.rejects(()=>save(row,1),/Another administrator/);
  const result=await pg.query('SELECT days,revision FROM sales_route_plans');
  assert.equal(result.rows[0].revision,2);assert.deepEqual(result.rows[0].days,[[],['10'],[],[],[],[]]);
  const access=await pg.query("SELECT has_table_privilege('authenticated','sales_route_plans','SELECT') AS allowed");
  assert.equal(access.rows[0].allowed,false);
 }finally{await pg.close();}
});
