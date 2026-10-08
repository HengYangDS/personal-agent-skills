import { query, resolveSettings } from 'file:///Users/yheng/.codemoss/dependencies/claude-sdk/node_modules/@anthropic-ai/claude-agent-sdk/sdk.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const stage='/Users/yheng/projects/personal-agent-skills/build/runtime/work/agent-reach-original-20261009';
const cwd=path.join(stage,'claude-native-reader-work');
const alias=path.join(cwd,'.claude/skills/agent-reach');
const canonical=fs.realpathSync(alias);
const original=await resolveSettings({cwd:process.env.HOME,settingSources:['user','project']});
const model=original.effective.model;
const effort=original.effective.effortLevel;
if(model!=='claude-opus-5-5'||effort!=='medium')throw new Error('Explicit native model or effort drift');
const controller=new AbortController();let release;
async function* pending(){await new Promise(r=>{release=r;});}
const files=['SKILL.md','SKILL_en.md','LICENSE','references/career.md','references/dev.md','references/search.md','references/social.md','references/video.md','references/web.md','references/operating-contract.md'];
const allow=files.flatMap(file=>[alias,canonical].map(base=>`Read(/${path.join(base,file)})`));
const q=query({prompt:pending(),options:{cwd,pathToClaudeCodeExecutable:'/opt/homebrew/bin/claude',settingSources:['project'],settings:{disableAllHooks:true,permissions:{allow}},tools:['Read','Skill'],additionalDirectories:[alias,canonical],skills:['agent-reach'],model,effort,permissionMode:'dontAsk',permissionPrompts:'none',strictMcpConfig:true,mcpServers:{},persistSession:false,abortController:controller}});
const records=[];let outcome={status:'failed'};
const timer=setTimeout(()=>controller.abort(),45000);
try{
 await q.initializationResult();const commands=await q.supportedCommands();
 records.push({kind:'native_catalog_selected',commands:commands});
 if(!commands.some(x=>x.name==='agent-reach'&&!x.builtin))throw new Error('Exact publisher source not in native catalog');
 for(const file of files){
  const target=path.join(alias,file);const b=fs.readFileSync(target);
  const response=await q.readFile(target,{encoding:'base64',maxBytes:b.length+1024});
  records.push({kind:'native_complete_read',file,path:target,response,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')});
  if(!response||response.truncated||!Buffer.from(response.contents,'base64').equals(b))throw new Error(`Complete original read failed: ${file}`);
 }
 outcome={status:'passed',model_requests:0,complete_native_files:10};
}catch(e){outcome={status:'failed',error:String(e),model_requests:0};process.exitCode=1;}
finally{release?.();clearTimeout(timer);q.close();await q.return();fs.writeFileSync(path.join(stage,'live-Claude-original-complete-reader.json'),JSON.stringify({record_type:'Agent-Reach-original-Claude-candidate-full-read',sdk_version:'0.3.285',original_executable:'/opt/homebrew/bin/claude',model,effort,isolated_config:process.env.CLAUDE_CONFIG_DIR,actual_HOME_preserved:true,credentials_read_copied:false,model_prompt_submitted:false,live_settings_or_user_session_changes:false,claims:'Only original native source catalog and complete file-read boundaries, not configured model task or warm UI acceptance',records,outcome},null,2)+'\n');}
