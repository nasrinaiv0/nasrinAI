import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { buildTestApp, serve, bearer, USER_TOKEN } from './helpers.js';
import { PLATFORM_TENANT_ID } from '../src/tenants.js';

test('workflow progress route returns only the signed-in conversation owner’s metadata',async()=>{
 const other='other.user.token';
 const built=buildTestApp({verifyUser:async t=>t===USER_TOKEN?{id:'user-1'}:t===other?{id:'user-2'}:null});
 const tenantId=PLATFORM_TENANT_ID, ownerId='user-1';
 const conv=await built.store.createConversation({tenantId,ownerType:'user',ownerId});
 const m=await built.store.addMessage({conversationId:conv.id,tenantId,role:'user',content:'fictional private prompt'});
 const id=randomUUID(),actionId=randomUUID();
 await built.store.createWorkflowPlan({id,conversationId:conv.id,tenantId,ownerId,userMessageId:m.id,version:1,actionIds:[actionId]});
 const server=await serve(built.app);
 try {
  const path=server.url+'/v1/conversations/'+conv.id+'/workflows';
  const r=await fetch(path,{headers:bearer(USER_TOKEN)});
  assert.equal(r.status,200);
  const body=await r.json();
  assert.equal(body.workflows.length,1);
  assert.equal(body.workflows[0].id,id);
  assert.equal(body.workflows[0].status,'pending');
  assert.equal(JSON.stringify(body).includes(actionId),false);
  assert.equal(JSON.stringify(body).includes('fictional private prompt'),false);
  assert.equal((await fetch(path,{headers:bearer(other)})).status,404);
  assert.equal((await fetch(path)).status,401);
 } finally {await server.close();}
});
