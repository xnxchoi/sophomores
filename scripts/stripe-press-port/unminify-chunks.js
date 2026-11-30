const {webcrack}=require("webcrack"); const fs=require("fs"); const path=require("path");
const SRC="/Users/seanschoi/orca/workspaces/sphmrs/visible-coordinator-20261118/.tmp/stripe-press-teardown-20261124/src/js/";
const chunks=JSON.parse(fs.readFileSync("/Users/seanschoi/orca/workspaces/sphmrs/ui-commerce/scripts/stripe-press-vendor/chunks.json","utf8"));
(async()=>{
  const index={};
  for (const f of chunks){
    try{
      const code=fs.readFileSync(SRC+f,"utf8");
      const r=await webcrack(code,{deobfuscate:false,unpack:false,unminify:true,jsx:false,mangle:false});
      fs.writeFileSync("un/"+f,r.code);
      for (const m of r.code.matchAll(/^  (?:\[)?(?:.*?\[)?(\d{3,6}), e => \{$/gm)) index[m[1]]=f;
      for (const m of r.code.matchAll(/^  (\d{3,6}), e => \{$/gm)) index[m[1]]=f;
      console.log(f,code.length,"->",r.code.length);
    }catch(err){console.log(f,"ERR",err.message)}
  }
  fs.writeFileSync("module-index.json",JSON.stringify(index));
  console.log("indexed modules:",Object.keys(index).length);
})();
