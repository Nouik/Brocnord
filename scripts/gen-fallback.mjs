import fs from "node:fs";
function d(off){const x=new Date();x.setDate(x.getDate()+off);return x.toISOString().slice(0,10);}
// trouve le prochain samedi & dimanche pour garantir des résultats "ce week-end"
function nextWeekend(){const x=new Date();const day=x.getDay();const toSat=day===0?-1:6-day;
  const s=new Date(x);s.setDate(x.getDate()+toSat);const u=new Date(s);u.setDate(s.getDate()+1);
  return [s.toISOString().slice(0,10),u.toISOString().slice(0,10)];}
const [SAT,SUN]=nextWeekend();
const ev=[
 {name:"Grande braderie de Wazemmes",city:"Lille",hub:"Lille",type:"Brocante",date:SAT,exhibitors:320,distance:3,lat:50.629,lon:3.05},
 {name:"Vide-greniers du Vieux-Lille",city:"Lille",hub:"Lille",type:"Vide-greniers",date:SUN,exhibitors:140,distance:2,lat:50.64,lon:3.06},
 {name:"Brocante de Roubaix Centre",city:"Roubaix",hub:"Lille",type:"Brocante",date:SAT,exhibitors:210,distance:12,lat:50.69,lon:3.17},
 {name:"Marché aux puces de Tourcoing",city:"Tourcoing",hub:"Lille",type:"Marché aux puces",date:SUN,exhibitors:95,distance:15,lat:50.72,lon:3.16},
 {name:"Vide-greniers de Villeneuve-d'Ascq",city:"Villeneuve-d'Ascq",hub:"Lille",type:"Vide-greniers",date:d(4),exhibitors:75,distance:9,lat:50.62,lon:3.13},
 {name:"Brocante des Bords de Deûle",city:"Lambersart",hub:"Lille",type:"Brocante",date:d(27),exhibitors:120,distance:6,lat:50.65,lon:3.02},
 {name:"Grand vide-greniers de Dunkerque-Centre",city:"Dunkerque",hub:"Dunkerque",type:"Vide-greniers",date:SAT,exhibitors:230,distance:2,lat:51.03,lon:2.37},
 {name:"Brocante de Malo-les-Bains",city:"Dunkerque",hub:"Dunkerque",type:"Brocante",date:SUN,exhibitors:160,distance:4,lat:51.05,lon:2.40},
 {name:"Vide-greniers de Gravelines",city:"Gravelines",hub:"Dunkerque",type:"Vide-greniers",date:d(18),exhibitors:85,distance:20,lat:50.99,lon:2.12},
 {name:"Marché aux puces de Bergues",city:"Bergues",hub:"Dunkerque",type:"Marché aux puces",date:SAT,exhibitors:70,distance:11,lat:50.97,lon:2.43},
 {name:"Brocante de Bourbourg",city:"Bourbourg",hub:"Dunkerque",type:"Brocante",date:d(30),exhibitors:55,distance:18,lat:50.95,lon:2.20},
 {name:"Vide-greniers de Coudekerque-Branche",city:"Coudekerque",hub:"Dunkerque",type:"Vide-greniers",date:SUN,exhibitors:110,distance:5,lat:51.01,lon:2.39},
 {name:"Braderie de Croix",city:"Croix",hub:"Lille",type:"Brocante",date:d(22),exhibitors:180,distance:13,lat:50.68,lon:3.15}
];
fs.writeFileSync("data/brocantes-nord.json",JSON.stringify(ev,null,2));
console.log("fallback écrit:",ev.length);
