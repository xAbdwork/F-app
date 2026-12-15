"use client";
import { useMemo } from "react";
import dagre from "dagre";
import { Background, BackgroundVariant, Controls, Handle, MiniMap, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

type MemberData={name:string;role:string;avatar:string;profile:()=>void};
type MemberNode=Node<MemberData,"member">;
export type TreeMember={id:string;name:string;city:string|null;country:string|null;parents:{id:string}[];avatarUrl?:string|null};
function MemberCard({data}:NodeProps<MemberNode>){const avatar=data.avatar.startsWith("photo-")?`https://images.unsplash.com/${data.avatar}?auto=format&fit=crop&w=96&q=80`:data.avatar;return <div className="flow-person" onClick={data.profile} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter"||e.key===" ")data.profile()}}><Handle type="target" position={Position.Top} className="flow-handle"/><img src={avatar} alt=""/><span><b>{data.name}</b><small>{data.role}</small></span><Handle type="source" position={Position.Bottom} className="flow-handle"/></div>}
const nodeTypes={member:MemberCard};
export default function FamilyTreeFlow({members,onProfile}:{members:TreeMember[];onProfile:(name:string)=>void}){
 const {nodes,edges}=useMemo(()=>{const g=new dagre.graphlib.Graph().setDefaultEdgeLabel(()=>({}));g.setGraph({rankdir:"TB",nodesep:42,ranksep:74,marginx:34,marginy:30});members.forEach(p=>g.setNode(p.id,{width:176,height:66}));const relations=members.flatMap(child=>child.parents.filter(parent=>members.some(person=>person.id===parent.id)).map(parent=>({parent:parent.id,child:child.id})));relations.forEach(edge=>g.setEdge(edge.parent,edge.child));if(!members.length)return{nodes:[],edges:[]};dagre.layout(g);const ns:MemberNode[]=members.map(p=>{const pos=g.node(p.id);return{id:p.id,type:"member",data:{name:p.name,role:[p.city,p.country].filter(Boolean).join(" · ")||"Family member",avatar:p.avatarUrl||"/icon.svg",profile:()=>onProfile(p.name)},position:{x:pos.x-88,y:pos.y-33}}});const es:Edge[]=relations.map(edge=>({id:`${edge.parent}-${edge.child}`,source:edge.parent,target:edge.child,type:"smoothstep",style:{stroke:"#aeb59f",strokeWidth:1.5}}));return{nodes:ns,edges:es}},[members,onProfile]);
 if(!members.length)return <div className="empty-tree">Add family members and their parent relationships to begin the family tree.</div>;
 return <div className="tree-flow"><ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{padding:.23}} nodesConnectable={false} proOptions={{hideAttribution:true}} minZoom={.42} maxZoom={1.6}><Background variant={BackgroundVariant.Dots} gap={17} size={1} color="#dedfd7"/><MiniMap pannable zoomable nodeColor="#b4bba6" maskColor="#f8f8f3a0"/><Controls showInteractive={false}/></ReactFlow></div>
}
