import { query, resolveSettings } from 'file:///Users/yheng/.codemoss/dependencies/claude-sdk/node_modules/@anthropic-ai/claude-agent-sdk/sdk.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const stage=process.env.MERMAID_BATCH_DIR;
if(!stage)throw new Error('Exact owned batch required');
const identity=JSON.parse(fs.readFileSync(path.join(stage,'fixture-identity.json'),'utf8'));
const sid=identity.same_ID;
const root=path.join(stage,'library/skills');
const alias=identity.alias;
const cwd=path.join(stage,'claude-native-work');
const canonical=fs.realpathSync(alias);
const source=path.join(stage,'fixture-input/mermaid-design-review/SKILL.md');
const baseline=fs.readFileSync(path.join(stage,'complete-baseline/mermaid-design-review/SKILL.md'));
const candidate=fs.readFileSync(path.join(stage,'complete-candidate/mermaid-design-review/SKILL.md'));
const original=await resolveSettings({cwd:process.env.HOME,settingSources:['user','project']});
const model=original.effective.model, effort=original.effective.effortLevel;
if(model!=='claude-opus-5-5'||effort!=='medium')throw new Error('Preserve native selected model/effort');
const record={record_type:'Mermaid-original-Manager-Claude-same-reader-source-lifecycle',sdk_version:'0.3.285',original_CLI:'/opt/homebrew/bin/claude',model,effort,actual_HOME:process.env.HOME,isolated_native_config:process.env.CLAUDE_CONFIG_DIR,model_requests:0,user_session_mutated:false,credential_reads:false,operations:[],reads:[],status:'failed'};
function native(label,...args){
 const argv=['-k','2s','15s','/Users/yheng/.skills-manager/bin/skills-manager-cli','--json','--skills-root',root,...args];
 const p=spawnSync('/opt/homebrew/bin/gtimeout',argv,{encoding:'utf8',timeout:19000,stdio:['ignore','pipe','pipe']});
 record.operations.push({label,argv:['/opt/homebrew/bin/gtimeout',...argv],exit:p.status,stdout:p.stdout,stderr:p.stderr});
 if(p.status!==0)throw new Error(label+': '+p.stderr);
 const x=JSON.parse(p.stdout);
 for(const item of Array.isArray(x)?x:[x])if(item.ok===false||item.held_back_removals?.length||item.error)throw new Error(label+': held/error');
 return x;
}
const controller=new AbortController();let release;
async function* pending(){await new Promise(r=>{release=r;});}
const allow=[alias,canonical].map(base=>`Read(/${path.join(base,'SKILL.md')})`);
const q=query({prompt:pending(),options:{cwd,pathToClaudeCodeExecutable:'/opt/homebrew/bin/claude',settingSources:['project'],settings:{disableAllHooks:true,permissions:{allow}},tools:['Read','Skill'],additionalDirectories:[alias,canonical],skills:['mermaid-design-review'],model,effort,permissionMode:'dontAsk',permissionPrompts:'none',strictMcpConfig:true,mcpServers:{},persistSession:false,abortController:controller}});
const timer=setTimeout(()=>controller.abort(),65000);
function digest(b){return createHash('sha256').update(b).digest('hex');}
async function read(label,expected){
 const sm=native(label+'-Manager','skills','show',sid);
 if(sm.id!==sid||!Buffer.from(sm.markdown).equals(expected))throw new Error(label+': Manager complete body');
 const b=fs.readFileSync(path.join(alias,'SKILL.md'));
 if(!b.equals(expected))throw new Error(label+': deployed body');
 const response=await q.readFile(path.join(alias,'SKILL.md'),{encoding:'base64',maxBytes:expected.length+1024});
 record.reads.push({label,response,bytes:expected.length,sha256:digest(expected)});
 if(!response||response.truncated||!Buffer.from(response.contents,'base64').equals(expected))throw new Error(label+': complete original consumer read');
}
try{
 await q.initializationResult();
 record.catalog=await q.supportedCommands();
 if(!record.catalog.some(x=>x.name==='mermaid-design-review'&&!x.builtin))throw new Error('Exact full Skill not in original catalog');
 await read('baseline',baseline);
 fs.writeFileSync(source,candidate);native('candidate-update','skills','update',sid);
 await read('changed-candidate',candidate);
 record.withdrawal_preview=native('withdrawal-preview','skills','undeploy',sid,'--agent',identity.agent,'--dry-run');
 native('withdrawal','skills','undeploy',sid,'--agent',identity.agent);
 if(fs.existsSync(alias))throw new Error('Manager link survived withdrawal');
 let refused=false;
 try{const response=await q.readFile(path.join(alias,'SKILL.md'),{encoding:'base64',maxBytes:8192});record.reads.push({label:'withdrawn',response});refused=Boolean(response?.error)||response?.contents==null;}
 catch(e){record.reads.push({label:'withdrawn',error:String(e)});refused=true;}
 if(!refused)throw new Error('Native reader failed to refuse withdrawn path');
 native('restore-preview','skills','deploy',sid,'--agent',identity.agent,'--dry-run');
 native('restore','skills','deploy',sid,'--agent',identity.agent);
 await read('restored-candidate',candidate);
 fs.writeFileSync(source,baseline);native('exact-source-rollback','skills','update',sid);
 await read('restored-baseline',baseline);
 fs.writeFileSync(source,candidate);native('readmitted-candidate','skills','update',sid);
 await read('final-candidate',candidate);
 const status=native('same-ID-choice','skills','status',sid);
 if(JSON.stringify(status.deployed_to)!==JSON.stringify([identity.agent]))throw new Error('Choice changed');
 record.status='passed';
 record.scope='Original Manager same-ID source update/withdrawal/restore/rollback and original Claude same-reader complete body/refusal. No model task, running user-session reload or Skill invocation benefit is inferred.';
}catch(e){record.error=String(e);process.exitCode=1;}
finally{release?.();clearTimeout(timer);q.close();await q.return();fs.writeFileSync(path.join(stage,'native-Claude-lifecycle.json'),JSON.stringify(record,null,2)+'\n');}
