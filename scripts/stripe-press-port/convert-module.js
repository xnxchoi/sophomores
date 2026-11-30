// usage: node convert.js <unminified chunk> <module id> <out file> '<json import map id->path>' <provenance note>
const fs=require("fs"), parser=require("@babel/parser"), traverse=require("@babel/traverse").default, generate=require("@babel/generator").default, t=require("@babel/types");
const [,, chunk, modId, out, mapJson, note]=process.argv;
const map=JSON.parse(mapJson||"{}");
const ast=parser.parse(fs.readFileSync(chunk,"utf8"),{sourceType:"script"});
let factory=null;
traverse(ast,{ArrayExpression(p){
  const el=p.node.elements;
  for(let k=0;k<el.length-1;k++){
    if(t.isNumericLiteral(el[k])&&String(el[k].value)===String(modId)){
      let j=k+1; while(j<el.length&&t.isNumericLiteral(el[j])) j++;      // several ids can share one factory
      if(j<el.length&&(t.isArrowFunctionExpression(el[j])||t.isFunctionExpression(el[j]))){factory=el[j];p.stop();return;}
    }
  }
}});
if(!factory){console.error("module not found",modId);process.exit(1);}
const param=factory.params[0].name;               // the factory's runtime parameter (e)
const imports=new Map(); let exportsCall=null; const unknown=new Set();
const body=t.isBlockStatement(factory.body)?factory.body:t.blockStatement([t.returnStatement(factory.body)]);
const wrapper=t.file(t.program(body.body));
traverse(wrapper,{
  CallExpression(p){
    const c=p.node.callee;
    if(t.isMemberExpression(c)&&t.isIdentifier(c.object,{name:param})&&!p.scope.hasBinding(param,true)){
      const prop=c.property.name;
      if(prop==="i"&&t.isNumericLiteral(p.node.arguments[0])){
        const id=String(p.node.arguments[0].value);
        imports.set(id,"m"+id); p.replaceWith(t.identifier("m"+id)); return;
      }
      if(prop==="s"&&p.parentPath.isExpressionStatement()&&p.parentPath.parentPath.isProgram()){exportsCall=p.parentPath;return;}
      unknown.add(prop);
    }
  }
});
const lines=[];
lines.push(`// @ts-nocheck -- mechanical port of stripe.press module ${modId} (${note||""}), unminified with webcrack; typed and renamed as it is rewritten.`);
lines.push(`// Plan and status: docs/stripe-port/PLAN.md.`);
for(const [id,name] of imports){ lines.push(`import * as ${name} from ${JSON.stringify(map[id]||("./m"+id))};`); }
// exports
const prog=wrapper.program;
let exportsOut=[];
if(exportsCall){
  const arr=exportsCall.node.expression.arguments[0].elements; let k=0, n=0;
  while(k<arr.length){
    const name=arr[k].value; const second=arr[k+1]; let value;
    if(t.isNumericLiteral(second)&&second.value===0){ value=arr[k+2]; k+=3; }
    else { // getter (and optional setter)
      const g=second; value=t.isBlockStatement(g.body)?null:g.body; 
      if(value===null){ const r=g.body.body.find(s=>t.isReturnStatement(s)); value=r?r.argument:t.identifier("undefined"); }
      k+=2; if(arr[k]&&(t.isArrowFunctionExpression(arr[k])||t.isFunctionExpression(arr[k]))) k+=1;
    }
    const safe="__x"+(n++);
    exportsOut.push(`const ${safe} = ${generate(value).code};`);
    exportsOut.push(`export { ${safe} as ${/^[A-Za-z_$][\w$]*$/.test(name)?name:JSON.stringify(name)} };`);
  }
  exportsCall.remove();
}
const code=generate(wrapper.program,{retainLines:false,compact:false}).code;
fs.writeFileSync(out,lines.join("\n")+"\n\n"+code+"\n\n"+exportsOut.join("\n")+"\n");
console.log("wrote",out,"| imports:",[...imports.keys()].join(",")||"none","| exports:",exportsOut.length/2,"| other e.* uses:",[...unknown].join(",")||"none");
