"use client";
import { useEffect, useRef } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";

type MapMember={name:string;city:string|null;country:string|null;latitude:number|null;longitude:number|null;avatarUrl?:string|null};
const escapeAttribute=(value:string)=>value.replace(/[&"<>']/g,char=>({"&":"&amp;","\"":"&quot;","<":"&lt;",">":"&gt;","'":"&#39;"}[char]!));
export default function LeafletFamilyMap({members}:{members:MapMember[]}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!ref.current)return;const map=L.map(ref.current,{center:[30,7],zoom:2,scrollWheelZoom:false,zoomControl:false,worldCopyJump:true});
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:18}).addTo(map);
  L.control.zoom({position:"bottomright"}).addTo(map);
  const visible=members.filter(person=>person.latitude!==null&&person.longitude!==null);for(const person of visible){const avatar=escapeAttribute(person.avatarUrl||"/icon.svg");const icon=L.divIcon({className:"family-map-marker-wrap",html:`<div class="family-map-marker"><img src="${avatar}" alt=""><i></i></div>`,iconSize:[38,48],iconAnchor:[19,45]});const city=[person.city,person.country].filter(Boolean).join(", ");const popup=document.createElement("div");popup.className="map-popup";const name=document.createElement("strong");name.textContent=person.name;const location=document.createElement("span");location.textContent=city||"Family member";popup.append(name,location);L.marker([person.latitude!,person.longitude!],{icon,keyboard:true,title:person.name}).addTo(map).bindPopup(popup)}
  if(visible.length>1){const bounds=L.latLngBounds(visible.map(person=>[person.latitude!,person.longitude!] as L.LatLngExpression));map.fitBounds(bounds.pad(.45),{maxZoom:5})}
  return()=>{map.remove()};
 },[members]);
 return <div className="leaflet-map" ref={ref} role="application" aria-label="Map showing family members in Lahore, London and Toronto"/>;
}
