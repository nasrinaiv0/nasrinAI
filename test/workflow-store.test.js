import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createMemoryStore } from '../src/store/memory-store.js';
import { createSupabaseStore } from '../src/store/supabase-store.js';

test('workflow adapter preserves ordered evidence and owner scope across recovery', async () => {
  let time = 1_000_000;
  const store = createMemoryStore({ now: () => time });
  const tenantId = randomUUID(), ownerId = 'fixture-user';
  const conv = await store.createConversation({ tenantId, ownerType:'user', ownerId });
  const message = await store.addMessage({ conversationId:conv.id,tenantId,role:'user',content:'fictional workflow' });
  const id = randomUUID(), a = randomUUID(), b = randomUUID();
  const scope = { id,tenantId,ownerId };
  const plan = { ...scope,conversationId:conv.id,userMessageId:message.id,version:1,actionIds:[a,b] };
  assert.equal(await store.createWorkflowPlan(plan),'created');
  assert.equal(await store.createWorkflowPlan(plan),'existing');
  assert.equal(await store.createWorkflowPlan({...plan,actionIds:[b,a]}),'conflict');
  assert.equal(await store.workflowStep({...scope,ordinal:2,op:'claim'}),'blocked');
  assert.equal(await store.workflowStep({...scope,ownerId:'other',ordinal:1,op:'claim'}),'not_found');
  const claims = await Promise.all(Array.from({length:12},()=>store.workflowStep({...scope,ordinal:1,op:'claim'})));
  assert.equal(claims.filter(x=>x==='claimed').length,1);
  assert.equal(claims.filter(x=>x==='running').length,11);
  assert.equal(await store.workflowStep({...scope,ordinal:1,op:'observe'}),'running');
  const action = {id:a,conversationId:conv.id,tenantId,ownerType:'user',ownerId,expiresAt:new Date(time+600000).toISOString(),cancel:false};
  await store.claimActionCheckpoint(action);
  await store.finishActionCheckpoint({...action,state:'succeeded'});
  assert.equal(await store.workflowStep({...scope,ordinal:1,op:'observe'}),'succeeded');
  assert.equal(await store.workflowStep({...scope,ordinal:2,op:'claim'}),'claimed');
  await store.claimActionCheckpoint({...action,id:b});
  await store.finishActionCheckpoint({...action,id:b,state:'uncertain'});
  assert.equal(await store.workflowStep({...scope,ordinal:2,op:'observe'}),'uncertain');
  assert.equal((await store.getWorkflowPlan(scope)).status,'blocked');
  assert.equal(await store.getWorkflowPlan({...scope,tenantId:randomUUID()}),null);
  const v2 = {...plan,id:randomUUID(),version:2,actionIds:[a]};
  assert.equal(await store.createWorkflowPlan(v2),'created');
  assert.equal(await store.workflowStep({...scope,id:v2.id,ordinal:1,op:'observe'}),'succeeded');
  assert.equal((await store.getWorkflowPlan({...scope,id:v2.id})).status,'succeeded');
  time += 86_400_001;
  assert.equal(await store.workflowStep({...scope,ordinal:2,op:'claim'}),'expired');
  time += 86_400_001;
  await store.purgeExpired();
  assert.equal(await store.getWorkflowPlan(scope),null);
});

test('workflow memory records are erased with their saved user message or account',async()=>{
  const store=createMemoryStore();
  const tenantId=randomUUID(),ownerId='fixture-user';
  const conv=await store.createConversation({tenantId,ownerType:'user',ownerId});
  const create=async()=>{
    const message=await store.addMessage({conversationId:conv.id,tenantId,role:'user',content:'fictional task'});
    const scope={id:randomUUID(),tenantId,ownerId};
    assert.equal(await store.createWorkflowPlan({...scope,conversationId:conv.id,userMessageId:message.id,version:1,actionIds:[randomUUID()]}),'created');
    return {scope,message};
  };
  const first=await create();
  await store.deleteMessage(conv.id,first.message.id);
  assert.equal(await store.getWorkflowPlan(first.scope),null);
  const second=await create();
  await store.deleteUserData({tenantId,userId:ownerId});
  assert.equal(await store.getWorkflowPlan(second.scope),null);
});

test('Supabase adapter calls owner-scoped RPCs and rejects malformed outcomes',async()=>{
  const calls=[];
  const store=createSupabaseStore({url:'https://fixture.supabase.co',serviceKey:'fixture',fetchImpl:async(url,init)=>{
    calls.push({url,body:JSON.parse(init.body)});
    return Response.json(url.endsWith('/create_workflow_plan')?'created':url.endsWith('/workflow_step')?'claimed':null);
  }});
  const scope={id:randomUUID(),tenantId:randomUUID(),ownerId:'fixture-user'};
  const plan={...scope,conversationId:randomUUID(),userMessageId:randomUUID(),version:1,actionIds:[randomUUID()]};
  assert.equal(await store.createWorkflowPlan(plan),'created');
  assert.equal(await store.workflowStep({...scope,ordinal:1,op:'claim'}),'claimed');
  assert.equal(await store.getWorkflowPlan(scope),null);
  assert.ok(calls.every(c=>c.body.p_owner===scope.ownerId&&c.body.p_tenant===scope.tenantId));
  const malformed=createSupabaseStore({url:'https://fixture.supabase.co',serviceKey:'fixture',fetchImpl:async()=>Response.json('invented')});
  await assert.rejects(malformed.workflowStep({...scope,ordinal:1,op:'claim'}));
});
