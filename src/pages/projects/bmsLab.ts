// Browser-only teaching model of the role, state and custody checks in
// bmsContract.js at 5f2c785d4e9d5cc907a6dd7bf954084160aa065a.
// Required transaction fields and identifiers are assumed valid. No network I/O.
export const stages=['MANUFACTURED','CERTIFIED','SHIPPED','RECEIVED','TRANSFERRED','ASSEMBLED'] as const;
export type Stage=typeof stages[number];
export const roles=['manufacturer','certifier','transporter','warehouse','assembler','auditor','administrator'] as const;
export type Role=typeof roles[number];
export const actions=[
 {id:'certify',label:'Certify component',role:'certifier',from:'MANUFACTURED',to:'CERTIFIED',fn:'CertifyComponent'},
 {id:'ship',label:'Ship component',role:'transporter',from:'CERTIFIED',to:'SHIPPED',fn:'ShipComponent'},
 {id:'receive',label:'Receive shipment',role:'warehouse',from:'SHIPPED',to:'RECEIVED',fn:'ReceiveComponent'},
 {id:'transfer',label:'Transfer custody',role:'warehouse',from:'RECEIVED',to:'TRANSFERRED',fn:'TransferCustody'},
 {id:'assemble',label:'Assemble component',role:'assembler',from:'TRANSFERRED',to:'ASSEMBLED',fn:'AssembleComponent'},
] as const;
export type Action=typeof actions[number]['id']|'history';
export type RecordEntry={stage:Stage;actor:string;fn:string};
export type Model={stage:Stage;custody:string|null;records:RecordEntry[]};
export type Result={model:Model;ok:boolean;write:boolean;message:string;fn:string};
export function initialModel():Model {return {stage:'MANUFACTURED',custody:null,records:[{stage:'MANUFACTURED',actor:'manufacturer1',fn:'CreateComponent'}]};}
export function attempt(model:Model,role:Role,action:Action,assembler:string,recipient:string):Result {
 const reject=(message:string,fn:string):Result=>({model,ok:false,write:false,message,fn});
 if(action==='history'){
  if(role==='administrator')return reject('Administrator is not an allowed chaincode history role in this model.','GetComponentHistory');
  return {model,ok:true,write:false,message:'Read accepted. '+model.records.length+' illustrative records returned; no state changed.',fn:'GetComponentHistory'};
 }
 const op=actions.find(a=>a.id===action)!;
 if(role!==op.role)return reject('Unauthorized role. '+op.role+' is required.',op.fn);
 if(model.stage!==op.from)return reject('Invalid component status: '+model.stage+'. Requires '+op.from+'.',op.fn);
 if(action==='assemble'&&model.custody!==assembler)return reject('Only the assembler recorded in the custody transfer can assemble this component.',op.fn);
 const actor=role==='assembler'?assembler:role+'1';
 const next:Model={stage:op.to,custody:action==='transfer'?recipient:model.custody,records:[...model.records,{stage:op.to,actor,fn:op.fn}]};
 return {model:next,ok:true,write:true,message:'Accepted. '+op.to+' appended to the illustrative ledger.',fn:op.fn};
}
